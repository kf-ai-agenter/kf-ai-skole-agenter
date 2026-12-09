import {
  AttemptRecord,
  ErrorCategory,
  EvaluationResult,
  FractionPair,
  FractionTask,
} from '../types/fractions';
import {
  areFractionsEquivalent,
  areFractionsExactSame,
  cleanNum,
  formatNumberDa,
  fracToken,
  simplifyFraction,
} from './mathEngine';

function approxEq(a: number, b: number): boolean {
  return Math.abs(cleanNum(a) - cleanNum(b)) < 1e-6;
}

function fracEq(f: FractionPair, num: number, den: number): boolean {
  return areFractionsEquivalent(f, { num, den });
}

export function evaluateAnswer(
  task: FractionTask,
  submitted: FractionPair
): EvaluationResult {
  const subNum = cleanNum(submitted.num);
  const subDen = cleanNum(submitted.den);
  const expectedDisplay = task.requireExactForm
    ? task.exactAnswer
    : task.simplifiedAnswer;

  if (subDen === 0) {
    return {
      isCorrect: false,
      isEquivalentButNotExact: false,
      submitted,
      expectedDisplay,
      errorCategory: 'zero_denominator',
      headline: 'Nævneren må aldrig være 0',
      explanation:
        'Du har skrevet 0 i nævneren, men man kan ikke dividere med nul i matematik.',
      guidance:
        'Tjek altid at nævneren bliver forskellig fra 0. Hvis tælleren er 0 (og resultatet altså er 0), så skriv 0 i tælleren og 1 i nævneren.',
      steps: task.steps,
    };
  }

  // Exact match check for Forlæng (199) and Forkort (200)
  if (task.requireExactForm) {
    const exactMatch = areFractionsExactSame(submitted, task.exactAnswer);
    if (exactMatch) {
      return {
        isCorrect: true,
        isEquivalentButNotExact: false,
        submitted,
        expectedDisplay,
        errorCategory: 'none',
        headline: 'Helt rigtigt!',
        explanation: `Du har fulgt regel (${task.ruleId}) præcist og fundet brøken ${fracToken(task.exactAnswer)}.`,
        guidance: 'Fortsæt det stærke arbejde — sværhedsgraden tilpasses automatisk.',
        steps: task.steps,
      };
    }

    if (areFractionsEquivalent(submitted, task.exactAnswer)) {
      if (task.operands.kind === 'extend') {
        return {
          isCorrect: false,
          isEquivalentButNotExact: true,
          submitted,
          expectedDisplay,
          errorCategory: 'wrong_operation',
          headline: 'Samme værdi, men ikke forlænget korrekt',
          explanation: `Din brøk ${fracToken(submitted)} har samme værdi, men opgaven bad om at forlænge med ${formatNumberDa(task.operands.c)}.`,
          guidance: `Gang både tæller og nævner med ${formatNumberDa(task.operands.c)}, så svaret bliver ${fracToken(task.exactAnswer)}.`,
          steps: task.steps,
        };
      }
      if (task.operands.kind === 'reduce') {
        return {
          isCorrect: false,
          isEquivalentButNotExact: true,
          submitted,
          expectedDisplay,
          errorCategory: 'not_fully_reduced',
          headline: 'Brøken er ikke forkortet helt ned',
          explanation: `Din brøk ${fracToken(submitted)} har den rigtige værdi, men den kan forkortes yderligere.`,
          guidance: `Find den største fælles divisor (her skal du helt ned til ${fracToken(task.exactAnswer)}), så både tæller og nævner er så små som muligt.`,
          steps: task.steps,
        };
      }
    }
  } else {
    if (areFractionsEquivalent(submitted, task.simplifiedAnswer)) {
      const canReduce =
        !areFractionsExactSame(submitted, task.simplifiedAnswer) &&
        !areFractionsExactSame(submitted, task.exactAnswer);
      const isUnreducedExact =
        areFractionsExactSame(submitted, task.exactAnswer) &&
        !areFractionsExactSame(task.exactAnswer, task.simplifiedAnswer);

      return {
        isCorrect: true,
        isEquivalentButNotExact: false,
        submitted,
        expectedDisplay,
        errorCategory: 'none',
        headline: 'Korrekt svar!',
        explanation:
          isUnreducedExact || canReduce
            ? `Matematisk rigtigt! Tip: ${fracToken(submitted)} kan også forkortes helt ned til ${fracToken(task.simplifiedAnswer)}.`
            : `Flot! Du anvendte regel (${task.ruleId}) korrekt og fandt ${fracToken(submitted)}.`,
        guidance:
          isUnreducedExact || canReduce
            ? 'Øv dig gerne på at forkorte resultatet helt til sidst — det gør videre regning i gymnasiet meget lettere.'
            : 'Du har styr på reglen og fortegnene.',
        steps: task.steps,
      };
    }
  }

  // Rule-specific misconception detection
  const ops = task.operands;
  let errorCategory: ErrorCategory = 'calculation_error';
  let headline = 'Ikke helt rigtigt — lad os se på fejlen';
  let explanation = `Du svarede ${fracToken(submitted)}, men det rigtige svar er ${fracToken(expectedDisplay)}.`;
  let guidance = `Gennemgå regel (${task.ruleId}) trin for trin og tjek mellemregningerne.`;

  if (
    areFractionsEquivalent({ num: -subNum, den: subDen }, task.simplifiedAnswer) &&
    task.simplifiedAnswer.num !== 0
  ) {
    errorCategory = 'sign_error';
    headline = 'Fortegnsfejl (plus og minus)';
    explanation = `Talværdien i dit svar (${fracToken(simplifyFraction(subNum, subDen))}) passer, men fortegnet er omvendt!`;
    guidance =
      'Husk fortegnsreglerne: minus gange minus giver plus, plus gange minus giver minus, og at trække et negativt tal fra svarer til at lægge til.';
  } else {
    switch (ops.kind) {
      case 'add_same': {
        const { a, b, c } = ops;
        if (fracEq(submitted, a + b, c + c)) {
          errorCategory = 'denominator_operated';
          headline = 'Du lagde nævnerne sammen';
          explanation = `Du beregnede [[${formatNumberDa(a)} + ${formatNumberDa(b)}|${formatNumberDa(c)} + ${formatNumberDa(c)}]], så nævneren blev fordoblet.`;
          guidance =
            'Regel (195): Når brøker har samme nævner, må nævneren IKKE lægges sammen. Behold fællesnævneren, og læg kun tællerne sammen.';
        } else if (fracEq(submitted, a - b, c)) {
          errorCategory = 'wrong_operation';
          headline = 'Du trak fra i stedet for at lægge sammen';
          explanation = 'Tælleren svarer til a − b i stedet for a + b.';
          guidance =
            'Tjek regnetegnet mellem brøkerne (+), og vær opmærksom på eventuelle negative tællere.';
        } else if (
          (b < 0 && fracEq(submitted, a - b, c)) ||
          (a < 0 && fracEq(submitted, Math.abs(a) + b, c))
        ) {
          errorCategory = 'sign_error';
          headline = 'Fortegnsfejl i tælleren';
          explanation = 'Et minustegn i tælleren blev mistet eller vendt forkert under additionen.';
          guidance =
            'Når du lægger et negativt tal til, bevæger du dig mod venstre på tallinjen (fx −5 + 2 = −3).';
        }
        break;
      }

      case 'sub_same': {
        const { a, b, c } = ops;
        if (fracEq(submitted, a - b, 0) || subDen === 0) {
          errorCategory = 'denominator_operated';
          headline = 'Du trak nævnerne fra hinanden';
          explanation = 'Nævneren c − c giver 0, hvilket ikke er tilladt.';
          guidance =
            'Regel (196): Nævneren forbliver uændret ved subtraktion. Kun tællerne trækkes fra hinanden.';
        } else if (fracEq(submitted, a + b, c)) {
          errorCategory = b < 0 ? 'sign_error' : 'wrong_operation';
          headline =
            b < 0
              ? 'Fortegnsfejl: minus og minus'
              : 'Du lagde tællerne sammen i stedet for at trække fra';
          explanation =
            b < 0
              ? `Du beregnede ${formatNumberDa(a)} + (${formatNumberDa(b)}), men der står ${formatNumberDa(a)} − (${formatNumberDa(b)}).`
              : 'Tælleren svarer til a + b i stedet for a − b.';
          guidance =
            b < 0
              ? 'Husk: Minus minus giver plus! Så a − (−b) = a + b.'
              : 'Træk den anden tæller fra den første: a − b.';
        } else if (fracEq(submitted, b - a, c)) {
          errorCategory = 'wrong_operation';
          headline = 'Byttede om på rækkefølgen i subtraktionen';
          explanation = `Du regnede ${formatNumberDa(b)} − ${formatNumberDa(a)} i stedet for ${formatNumberDa(a)} − ${formatNumberDa(b)}.`;
          guidance =
            'Ved subtraktion må man ikke bytte om på rækkefølgen: Den første tæller skal altid stå først.';
        }
        break;
      }

      case 'mul_scalar': {
        const { a, b, c } = ops;
        if (a !== 0 && fracEq(submitted, a * b, a * c)) {
          errorCategory = 'multiplied_both_in_scalar';
          headline = 'Du forlængede brøken i stedet for at gange med tallet';
          explanation = `Du gangede både tæller og nævner med ${formatNumberDa(a)}, hvilket svarer til regel (199) Forlænge.`;
          guidance =
            'Regel (197): Når du ganger en brøk med et tal a, skal du KUN gange tallet på tælleren (fordi a = [[a|1]]). Nævneren ændres ikke.';
        } else if (a !== 0 && fracEq(submitted, b, a * c)) {
          errorCategory = 'scalar_in_denominator';
          headline = 'Du gangede tallet i nævneren i stedet for tælleren';
          explanation = `Du gangede ${formatNumberDa(a)} med nævneren ${formatNumberDa(c)} i stedet for med tælleren ${formatNumberDa(b)}.`;
          guidance =
            'Skriv tallet som [[a|1]]. Så ser du, at a står i tælleren og derfor kun skal ganges med brøkens tæller.';
        } else if (fracEq(submitted, a + b, c)) {
          errorCategory = 'wrong_operation';
          headline = 'Du lagde til i stedet for at gange';
          explanation = 'Du lagde tallet og tælleren sammen i stedet for at gange dem.';
          guidance = 'Regnetegnet · betyder multiplikation: beregn a · b i tælleren.';
        }
        break;
      }

      case 'mul_fracs': {
        const { a, b, c, d } = ops;
        if (c !== 0 && fracEq(submitted, a * d, b * c)) {
          errorCategory = 'cross_multiplied_instead';
          headline = 'Du gangede over kors (forvekslede med division)';
          explanation =
            'Du beregnede [[a · d|b · c]], som er metoden til brøkdivision (201) — ikke multiplikation (198).';
          guidance =
            'Regel (198): Når to brøker ganges sammen, ganger man lige ud: tæller · tæller over nævner · nævner.';
        } else if (b + d !== 0 && fracEq(submitted, a + c, b + d)) {
          errorCategory = 'wrong_operation';
          headline = 'Du lagde tællere og nævnere sammen';
          explanation = 'Du har lagt tallene sammen i stedet for at gange.';
          guidance = 'Gang tæller med tæller og nævner med nævner.';
        }
        break;
      }

      case 'extend': {
        const { a, b, c } = ops;
        if (approxEq(subNum, a * c) && approxEq(subDen, b)) {
          errorCategory = 'only_top_or_bottom';
          headline = 'Du gangede kun tælleren med forlængelsesfaktoren';
          explanation = `Tælleren er ganget med ${formatNumberDa(c)}, men nævneren forblev ${formatNumberDa(b)}.`;
          guidance =
            'Regel (199): Når du forlænger en brøk, SKAL både tæller og nævner ganges med det samme tal — ellers ændrer du brøkens værdi.';
        } else if (approxEq(subNum, a) && approxEq(subDen, b * c)) {
          errorCategory = 'only_top_or_bottom';
          headline = 'Du gangede kun nævneren med forlængelsesfaktoren';
          explanation = `Nævneren er ganget med ${formatNumberDa(c)}, men tælleren forblev ${formatNumberDa(a)}.`;
          guidance =
            'Husk at gange BÅDE tæller og nævner med faktoren, så brøken beholder sin værdi.';
        } else if (approxEq(subNum, a + c) && approxEq(subDen, b + c)) {
          errorCategory = 'added_instead_of_scaled';
          headline = 'Du lagde faktoren til i stedet for at gange';
          explanation = `Du lagde ${formatNumberDa(c)} til både tæller og nævner.`;
          guidance =
            'At forlænge betyder altid at GANGE tæller og nævner med det samme tal — aldrig lægge til!';
        }
        break;
      }

      case 'reduce': {
        const { a, b, c } = ops;
        if (approxEq(subNum, a / c) && approxEq(subDen, b)) {
          errorCategory = 'only_top_or_bottom';
          headline = 'Du forkortede kun tælleren';
          explanation = 'Tælleren blev divideret, men nævneren blev glemt.';
          guidance =
            'Regel (200): Du skal dividere BÅDE tæller og nævner med det samme tal.';
        } else if (approxEq(subNum, a) && approxEq(subDen, b / c)) {
          errorCategory = 'only_top_or_bottom';
          headline = 'Du forkortede kun nævneren';
          explanation = 'Nævneren blev divideret, men tælleren blev glemt.';
          guidance =
            'Regel (200): Husk at dividere både tæller og nævner med samme faktor.';
        } else if (approxEq(subNum, a - c) && approxEq(subDen, b - c)) {
          errorCategory = 'added_instead_of_scaled';
          headline = 'Du trak fra i stedet for at dividere';
          explanation = `Du trak ${formatNumberDa(c)} fra tæller og nævner, men forkortning kræver division.`;
          guidance =
            'Man må aldrig trække et tal fra ved forkortning — find en fælles faktor og dividér.';
        }
        break;
      }

      case 'div_fracs': {
        const { a, b, c, d } = ops;
        if (fracEq(submitted, a * c, b * d)) {
          errorCategory = 'multiplied_straight_in_div';
          headline = 'Du gangede brøkerne direkte uden at vende den nederste';
          explanation =
            'Du beregnede [[a · c|b · d]] i stedet for at vende den brøk, du dividerer med.';
          guidance =
            'Regel (201): Når du dividerer med [[c|d]], skal du vende den nederste brøk på hovedet til [[d|c]] og derefter gange: [[a|b]] · [[d|c]].';
        } else if (a !== 0 && d !== 0 && fracEq(submitted, b * c, a * d)) {
          errorCategory = 'flipped_wrong_fraction';
          headline = 'Du vendte den forkerte brøk på hovedet';
          explanation =
            'Det ser ud til, at du vendte den øverste brøk [[a|b]] i stedet for den nederste brøk [[c|d]].';
          guidance =
            'Vend altid KUN brøken i nævneren (den du dividerer med), og behold den første brøk som den er.';
        }
        break;
      }
    }

    if (
      errorCategory === 'calculation_error' &&
      task.level >= 5 &&
      (areFractionsEquivalent({ num: subNum * 10, den: subDen }, task.simplifiedAnswer) ||
        areFractionsEquivalent({ num: subNum, den: subDen * 10 }, task.simplifiedAnswer))
    ) {
      errorCategory = 'decimal_error';
      headline = 'Kommafejl i decimalregningen';
      explanation =
        'Tallene er næsten rigtige, men et komma er rykket en plads for meget eller for lidt.';
      guidance =
        'Tip: Forlæng eventuelt brøken med 2, 4 eller 10 undervejs, så kommatal bliver til hele tal, før du regner videre.';
    }
  }

  return {
    isCorrect: false,
    isEquivalentButNotExact: false,
    submitted,
    expectedDisplay,
    errorCategory,
    headline,
    explanation,
    guidance,
    steps: task.steps,
  };
}

export interface SessionDiagnosticSummary {
  total: number;
  correct: number;
  accuracy: number;
  topErrors: Array<{
    category: ErrorCategory;
    count: number;
    advice: string;
  }>;
  overallRecommendation: string;
}

const ADVICE_BY_CATEGORY: Record<ErrorCategory, string> = {
  denominator_operated:
    'Husk at nævneren ved + og − (med ens nævner) blot angiver størrelsen på delene — behold den uændret.',
  wrong_operation:
    'Læs regnetegnet og opgaveteksten grundigt før du begynder: skeln tydeligt mellem +, −, · og brøkdivision.',
  sign_error:
    'Lav en hurtig fortegnskontrol til sidst: (−)·(−) = (+), (+)·(−) = (−), og a − (−b) = a + b.',
  multiplied_both_in_scalar:
    'Skriv hele tal som [[a|1]], når du ganger med en brøk — så undgår du at gange i nævneren.',
  scalar_in_denominator:
    'Et tal foran en brøk hører til i tælleren (a = [[a|1]]), ikke i nævneren.',
  cross_multiplied_instead:
    'Ved multiplikation (·) ganges lige ud ([[tæller · tæller|nævner · nævner]]) — kun ved division vendes brøken.',
  multiplied_straight_in_div:
    'Skriv brøkdivision om til multiplikation med den omvendte brøk af nævneren som første trin.',
  flipped_wrong_fraction:
    'Marker den nederste brøk før du vender den — den øverste brøk står altid stille.',
  only_top_or_bottom:
    'Ved forlængelse og forkortning skal samme operation udføres på BÅDE tæller og nævner.',
  added_instead_of_scaled:
    'Forlængelse og forkortning handler altid om at gange eller dividere — aldrig lægge til eller trække fra.',
  not_fully_reduced:
    'Tjek altid til sidst om tæller og nævner har en fælles divisor (fx 2, 3 eller 5).',
  zero_denominator:
    'Kontrollér at nævneren aldrig bliver 0 — division med nul er udefineret.',
  decimal_error:
    'Brug regel (199) til at forlænge kommatal væk (fx gange tæller og nævner med 2 eller 10).',
  calculation_error:
    'Regn tæller og nævner ud hver for sig i et roligt mellemtrin, før du skriver slutsvaret.',
  none: 'Ingen fejl registreret.',
};

export function summarizeSessionErrors(
  attempts: AttemptRecord[]
): SessionDiagnosticSummary {
  const total = attempts.length;
  const correct = attempts.filter((a) => a.isCorrect).length;
  const accuracy = total === 0 ? 0 : Math.round((correct / total) * 100);

  const counts = new Map<ErrorCategory, number>();
  for (const att of attempts) {
    if (!att.isCorrect && att.errorCategory !== 'none') {
      counts.set(att.errorCategory, (counts.get(att.errorCategory) || 0) + 1);
    }
  }

  const topErrors = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([category, count]) => ({
      category,
      count,
      advice: ADVICE_BY_CATEGORY[category],
    }));

  let overallRecommendation =
    'Start en opgave for at få personlig fejlanalyse og målrettet vejledning.';
  if (total > 0) {
    if (topErrors.length === 0) {
      overallRecommendation =
        'Stærkt gået! Du har svaret fejlfrit på alle opgaver indtil nu. Prøv eventuelt højere niveauer med negative tal og kommatal.';
    } else {
      overallRecommendation = `Dit vigtigste fokusområde lige nu: ${topErrors[0].advice}`;
    }
  }

  return {
    total,
    correct,
    accuracy,
    topErrors,
    overallRecommendation,
  };
}
