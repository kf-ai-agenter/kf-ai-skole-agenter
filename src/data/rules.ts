import { DifficultyLevel, ErrorCategory, RuleId, RuleMetadata } from '../types/fractions';

export const LEVEL_LABELS: Record<DifficultyLevel, { name: string; description: string }> = {
  1: {
    name: 'Niveau 1 · Positive heltal',
    description: 'Grundlæggende opgaver med små positive hele tal.',
  },
  2: {
    name: 'Niveau 2 · Større heltal',
    description: 'Større positive hele tal og brøker, der kan forkortes.',
  },
  3: {
    name: 'Niveau 3 · Negative tal',
    description: 'Negative tællere, negative nævnere og fortegnsregler.',
  },
  4: {
    name: 'Niveau 4 · Nul og specialtilfælde',
    description: 'Opgaver hvor 0 indgår i tæller eller som faktor.',
  },
  5: {
    name: 'Niveau 5 · Kommatal i brøker',
    description: 'Decimaltal i brøker samt forlængning til hele tal.',
  },
  6: {
    name: 'Niveau 6 · Ekspertblanding',
    description: 'Kombinerede udfordringer med negative tal, kommatal og større brøker.',
  },
};

export const ERROR_CATEGORY_LABELS: Record<ErrorCategory, string> = {
  denominator_operated: 'Nævnerne blev lagt sammen eller trukket fra',
  wrong_operation: 'Forkert regneart anvendt',
  sign_error: 'Fortegnsfejl (plus og minus)',
  multiplied_both_in_scalar: 'Forvekslede gangning med forlængning',
  scalar_in_denominator: 'Ganget tallet i nævneren i stedet for tælleren',
  cross_multiplied_instead: 'Ganget over kors ved multiplikation',
  multiplied_straight_in_div: 'Ganget direkte ved brøkdivision',
  flipped_wrong_fraction: 'Vendte den forkerte brøk ved division',
  only_top_or_bottom: 'Kun ændret tæller eller nævner',
  added_instead_of_scaled: 'Lagt til i stedet for at gange eller dividere',
  not_fully_reduced: 'Brøken kan forkortes yderligere',
  zero_denominator: 'Division med nul i nævneren',
  decimal_error: 'Fejl med kommatal og decimalregning',
  calculation_error: 'Regnefejl i tæller eller nævner',
  none: 'Ingen fejl',
};

export const RULES_DATA: RuleMetadata[] = [
  {
    id: 195,
    shortTitle: 'Addition (samme nævner)',
    officialTitle: 'Lægge to brøker sammen, der har samme nævner',
    symbolicLeft: '[[a|c]] + [[b|c]]',
    symbolicRight: '[[a + b|c]]',
    explanation:
      'Når to brøker har præcis den samme nævner (c ≠ 0), beskriver de dele af samme størrelse. Derfor beholder man den fælles nævner uændret og lægger blot tællerne a og b sammen.',
    watchOut:
      'En klassisk fejl er at lægge både tællere og nævnere sammen. Nævneren må aldrig lægges sammen — den fortæller kun, hvor store delene er.',
    examples: [
      {
        title: 'Eksempel 1 · Positive heltal',
        tag: 'Grundlæggende',
        expressionLatexLike: {
          left: '[[2|7]] + [[3|7]]',
          steps: ['= [[2 + 3|7]]'],
          result: '[[5|7]]',
        },
        note: 'Nævneren 7 bevares, og tællerne 2 og 3 lægges sammen.',
      },
      {
        title: 'Eksempel 2 · Med negative tal og forkortning',
        tag: 'Udvidet',
        expressionLatexLike: {
          left: '[[-5|8]] + [[1|8]]',
          steps: ['= [[-5 + 1|8]]', '= [[-4|8]]'],
          result: '[[-1|2]]',
        },
        note: 'Vi lægger −5 og 1 sammen i tælleren og forkorter bagefter med 4.',
      },
    ],
  },
  {
    id: 196,
    shortTitle: 'Subtraktion (samme nævner)',
    officialTitle: 'Trække to brøker fra hinanden, der har samme nævner',
    symbolicLeft: '[[a|c]] − [[b|c]]',
    symbolicRight: '[[a − b|c]]',
    explanation:
      'Ligesom ved addition beholder man den fælles nævner (c ≠ 0), når man trækker to brøker fra hinanden. Man trækker den anden brøks tæller fra den første brøks tæller.',
    watchOut:
      'Vær særlig opmærksom på fortegn, når tælleren b er negativ! At trække et negativt tal fra svarer til at lægge til: a − (−b) = a + b.',
    examples: [
      {
        title: 'Eksempel 1 · Positive heltal',
        tag: 'Grundlæggende',
        expressionLatexLike: {
          left: '[[7|9]] − [[2|9]]',
          steps: ['= [[7 − 2|9]]'],
          result: '[[5|9]]',
        },
        note: 'Nævneren 9 forbliver uændret, og vi beregner 7 − 2 = 5.',
      },
      {
        title: 'Eksempel 2 · Trække en negativ brøk fra',
        tag: 'Fortegn',
        expressionLatexLike: {
          left: '[[3|5]] − [[-4|5]]',
          steps: ['= [[3 − (−4)|5]]', '= [[3 + 4|5]]'],
          result: '[[7|5]]',
        },
        note: 'Minus minus giver plus i tælleren: 3 − (−4) = 3 + 4 = 7.',
      },
    ],
  },
  {
    id: 197,
    shortTitle: 'Gange brøk med tal',
    officialTitle: 'Gange en brøk med et tal',
    symbolicLeft: 'a · [[b|c]]',
    symbolicRight: '[[a · b|c]]',
    explanation:
      'Når et tal a ganges med en brøk [[b|c]], skal tallet kun ganges på tælleren. Det skyldes, at et helt tal kan skrives som brøken [[a|1]], så nævneren ganges blot med 1.',
    watchOut:
      'Forveksl ikke denne regel med at forlænge en brøk! Hvis du ganger både tæller og nævner med a, ændrer du ikke brøkens værdi.',
    examples: [
      {
        title: 'Eksempel 1 · Positivt heltal',
        tag: 'Grundlæggende',
        expressionLatexLike: {
          left: '4 · [[2|5]]',
          steps: ['= [[4 · 2|5]]'],
          result: '[[8|5]]',
        },
        note: 'Kun tælleren 2 ganges med 4. Nævneren 5 bliver stående.',
      },
      {
        title: 'Eksempel 2 · Med negativ faktor og forkortning',
        tag: 'Udvidet',
        expressionLatexLike: {
          left: '(−3) · [[5|6]]',
          steps: ['= [[−3 · 5|6]]', '= [[-15|6]]'],
          result: '[[-5|2]]',
        },
        note: 'Tælleren bliver −15, og til sidst forkortes brøken med 3.',
      },
    ],
  },
  {
    id: 198,
    shortTitle: 'Gange to brøker',
    officialTitle: 'Gange to brøker sammen',
    symbolicLeft: '[[a|b]] · [[c|d]]',
    symbolicRight: '[[a · c|b · d]]',
    explanation:
      'To brøker ganges sammen ved at gange tæller med tæller og nævner med nævner (b ≠ 0, d ≠ 0). Her behøver brøkerne ikke at have fælles nævner.',
    watchOut:
      'Man skal IKKE finde fælles nævner eller gange over kors ved multiplikation. Tæller gange tæller, nævner gange nævner — og husk at minus gange minus giver plus.',
    examples: [
      {
        title: 'Eksempel 1 · To positive brøker',
        tag: 'Grundlæggende',
        expressionLatexLike: {
          left: '[[2|3]] · [[4|5]]',
          steps: ['= [[2 · 4|3 · 5]]'],
          result: '[[8|15]]',
        },
        note: 'Vi ganger tællerne (2 · 4 = 8) og nævnerne (3 · 5 = 15) hver for sig.',
      },
      {
        title: 'Eksempel 2 · Negative brøker',
        tag: 'Fortegn',
        expressionLatexLike: {
          left: '[[-3|4]] · [[-2|7]]',
          steps: ['= [[(−3) · (−2)|4 · 7]]', '= [[6|28]]'],
          result: '[[3|14]]',
        },
        note: 'Minus gange minus giver plus (+6), og derefter forkorter vi med 2.',
      },
    ],
  },
  {
    id: 199,
    shortTitle: 'Forlænge en brøk',
    officialTitle: 'Forlænge en brøk',
    symbolicLeft: '[[a|b]]',
    symbolicRight: '[[a · c|b · c]]',
    explanation:
      'At forlænge en brøk med et tal c (c ≠ 0) betyder at gange både tæller og nævner med c. Det svarer til at gange brøken med [[c|c]] = 1, så brøkens værdi forbliver uændret, selv om tallene bliver større.',
    watchOut:
      'Du må aldrig lægge c til i tæller og nævner — kun gange! Og c må aldrig være 0, fordi nævneren så ville blive 0.',
    examples: [
      {
        title: 'Eksempel 1 · Forlæng med et heltal',
        tag: 'Grundlæggende',
        expressionLatexLike: {
          left: '[[3|4]] (forlæng med 5)',
          steps: ['= [[3 · 5|4 · 5]]'],
          result: '[[15|20]]',
        },
        note: 'Både 3 og 4 ganges med 5. Brøken [[15|20]] har samme værdi som [[3|4]].',
      },
      {
        title: 'Eksempel 2 · Fjerne kommatal ved forlængning',
        tag: 'Kommatal',
        expressionLatexLike: {
          left: '[[1,5|2]] (forlæng med 2)',
          steps: ['= [[1,5 · 2|2 · 2]]'],
          result: '[[3|4]]',
        },
        note: 'Forlængning med 2 (eller 10) er et stærkt kneb til at fjerne kommatal i brøker.',
      },
    ],
  },
  {
    id: 200,
    shortTitle: 'Forkorte en brøk',
    officialTitle: 'Forkorte en brøk',
    symbolicLeft: '[[a|b]]',
    symbolicRight: '[[a : c|b : c]]',
    explanation:
      'At forkorte en brøk betyder at dividere både tæller og nævner med den samme fælles faktor c (c ≠ 0). Dermed skrives brøken enklere, uden at værdien ændres.',
    watchOut:
      'Man må kun forkorte med en faktor, der går op i BÅDE hele tælleren og hele nævneren — aldrig ved at trække et tal fra.',
    examples: [
      {
        title: 'Eksempel 1 · Forkorte med fælles divisor',
        tag: 'Grundlæggende',
        expressionLatexLike: {
          left: '[[12|18]] (forkort med 6)',
          steps: ['= [[12 : 6|18 : 6]]'],
          result: '[[2|3]]',
        },
        note: '6 går op i både 12 og 18, så brøken er nu forkortet helt ned til [[2|3]].',
      },
      {
        title: 'Eksempel 2 · Med negativt tal',
        tag: 'Fortegn',
        expressionLatexLike: {
          left: '[[-15|25]] (forkort med 5)',
          steps: ['= [[−15 : 5|25 : 5]]'],
          result: '[[-3|5]]',
        },
        note: 'Minustegnet bevares, når vi dividerer både −15 og 25 med 5.',
      },
    ],
  },
  {
    id: 201,
    shortTitle: 'Dividere to brøker',
    officialTitle: 'Dividere en brøk med en anden brøk',
    symbolicLeft: '[[div|a|b|c|d]]',
    symbolicRight: '[[a · d|b · c]]',
    explanation:
      'Man dividerer med en brøk ved at gange med den omvendte (reciprokke) brøk: Den nederste brøk [[c|d]] vendes på hovedet til [[d|c]], hvorefter man bruger reglen for multiplikation af to brøker.',
    watchOut:
      'Vend altid den brøk, der står i nævneren (som man dividerer med) — aldrig den øverste brøk! Desuden må c, b og d ikke være 0.',
    examples: [
      {
        title: 'Eksempel 1 · Standard brøkdivision',
        tag: 'Grundlæggende',
        expressionLatexLike: {
          left: '[[div|2|3|4|5]]',
          steps: ['= [[2|3]] · [[5|4]]', '= [[2 · 5|3 · 4]]', '= [[10|12]]'],
          result: '[[5|6]]',
        },
        note: 'Brøken [[4|5]] vendes til [[5|4]], og så ganger vi tæller med tæller og nævner med nævner.',
      },
      {
        title: 'Eksempel 2 · Med negative tal',
        tag: 'Fortegn',
        expressionLatexLike: {
          left: '[[div|-3|5|6|7]]',
          steps: ['= [[-3|5]] · [[7|6]]', '= [[-21|30]]'],
          result: '[[-7|10]]',
        },
        note: 'Vi vender [[6|7]] til [[7|6]], ganger, og forkorter til sidst med 3.',
      },
    ],
  },
];

export const RULES_BY_ID: Record<RuleId, RuleMetadata> = RULES_DATA.reduce(
  (acc, rule) => {
    acc[rule.id] = rule;
    return acc;
  },
  {} as Record<RuleId, RuleMetadata>
);
