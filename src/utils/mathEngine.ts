import {
  DifficultyLevel,
  FractionPair,
  FractionTask,
  RuleId,
  TaskOperands,
} from '../types/fractions';

export function cleanNum(n: number): number {
  const rounded = Math.round(n * 1e9) / 1e9;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/**
 * Converts a fraction whose numerator/denominator may be finite decimals
 * into a canonical reduced integer fraction.
 */
export function simplifyFraction(num: number, den: number): FractionPair {
  if (cleanNum(den) === 0) {
    return { num: cleanNum(num), den: 0 };
  }
  if (cleanNum(num) === 0) {
    return { num: 0, den: 1 };
  }

  let scale = 1;
  const maxDecimals = Math.max(decimalPlaces(num), decimalPlaces(den));
  if (maxDecimals > 0) {
    scale = Math.pow(10, maxDecimals);
  }

  let intNum = Math.round(num * scale);
  let intDen = Math.round(den * scale);

  if (intDen < 0) {
    intNum = -intNum;
    intDen = -intDen;
  }

  const divisor = gcd(intNum, intDen);
  return {
    num: intNum / divisor,
    den: intDen / divisor,
  };
}

function decimalPlaces(n: number): number {
  const cleaned = cleanNum(n);
  const str = cleaned.toString();
  if (str.includes('e-')) {
    const parts = str.split('e-');
    return Number(parts[1]) || 0;
  }
  const idx = str.indexOf('.');
  return idx === -1 ? 0 : str.length - idx - 1;
}

export function areFractionsEquivalent(a: FractionPair, b: FractionPair): boolean {
  if (cleanNum(a.den) === 0 || cleanNum(b.den) === 0) return false;
  const sa = simplifyFraction(a.num, a.den);
  const sb = simplifyFraction(b.num, b.den);
  return sa.num === sb.num && sa.den === sb.den;
}

export function areFractionsExactSame(a: FractionPair, b: FractionPair): boolean {
  return cleanNum(a.num) === cleanNum(b.num) && cleanNum(a.den) === cleanNum(b.den);
}

export function formatNumberDa(n: number): string {
  const c = cleanNum(n);
  return c.toString().replace('.', ',');
}

export function fracToken(f: FractionPair): string {
  const num = cleanNum(f.num);
  const den = cleanNum(f.den);
  return `[[${formatNumberDa(num)}|${formatNumberDa(den)}]]`;
}

export function formatFractionText(f: FractionPair): string {
  return fracToken(f);
}

export function parseDanishNumber(raw: string): number | null {
  const trimmed = raw.trim().replace(/\u2212/g, '-').replace(/\s+/g, '');
  if (!trimmed) return null;
  const normalized = trimmed.replace(',', '.');
  if (!/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(normalized)) {
    return null;
  }
  const val = Number(normalized);
  if (!Number.isFinite(val)) return null;
  return cleanNum(val);
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickNonZeroInt(min: number, max: number): number {
  let n = 0;
  while (n === 0) {
    n = randInt(min, max);
  }
  return n;
}

function pickCoprimePair(min: number, max: number): [number, number] {
  for (let i = 0; i < 30; i++) {
    const a = randInt(min, max);
    const b = randInt(Math.max(2, min), max);
    if (gcd(a, b) === 1 && a !== b) return [a, b];
  }
  return [3, 5];
}

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

const DECIMALS_NICE = [0.5, 1.5, 2.5, 0.2, 0.4, 0.6, 0.8, 1.2, 0.25, 0.75];

function generateOperands(ruleId: RuleId, level: DifficultyLevel): {
  operands: TaskOperands;
  prompt: string;
  subPrompt?: string;
  exactAnswer: FractionPair;
  simplifiedAnswer: FractionPair;
  requireExactForm: boolean;
  steps: string[];
} {
  switch (ruleId) {
    case 195: {
      // a/c + b/c = (a+b)/c
      let a = 1, b = 1, c = 2;
      if (level === 1) {
        c = randInt(3, 9);
        a = randInt(1, c - 1);
        b = randInt(1, c - 1);
      } else if (level === 2) {
        c = randInt(6, 16);
        a = randInt(2, 14);
        b = randInt(2, 14);
      } else if (level === 3) {
        c = pick([randInt(3, 12), -randInt(3, 10)]);
        a = pickNonZeroInt(-12, 12);
        b = pickNonZeroInt(-12, 12);
        if (a > 0 && b > 0) b = -b;
      } else if (level === 4) {
        c = randInt(3, 11);
        const variant = randInt(1, 3);
        if (variant === 1) {
          a = 0;
          b = pickNonZeroInt(-8, 9);
        } else if (variant === 2) {
          a = pickNonZeroInt(-8, 9);
          b = 0;
        } else {
          a = randInt(2, 9);
          b = -a;
        }
      } else if (level === 5) {
        c = pick([2, 3, 4, 5, 10]);
        a = pick(DECIMALS_NICE);
        b = pick(DECIMALS_NICE);
      } else {
        c = pick([2, 4, 5, -2, -4, -5]);
        a = pick([-0.5, -1.5, -2.5, 0.25, -0.75, 1.2, -0.4]);
        b = pick([0.5, -1.5, 2.5, -0.25, 0.75, -1.2, 0.8]);
      }

      const rawNum = cleanNum(a + b);
      const exactAnswer = { num: rawNum, den: cleanNum(c) };
      const simplifiedAnswer = simplifyFraction(rawNum, c);
      const steps = [
        `De to brøker har samme nævner (${formatNumberDa(c)}), så vi beholder nævneren og lægger tællerne sammen.`,
        `Tæller: ${formatNumberDa(a)} + ${b < 0 ? `(${formatNumberDa(b)})` : formatNumberDa(b)} = ${formatNumberDa(rawNum)}`,
        `Resultat efter regel (195): ${formatFractionText(exactAnswer)}${
          !areFractionsExactSame(exactAnswer, simplifiedAnswer)
            ? ` = ${formatFractionText(simplifiedAnswer)} (forkortet)`
            : ''
        }`,
      ];

      return {
        operands: { kind: 'add_same', a, b, c },
        prompt: 'Læg de to brøker sammen',
        exactAnswer,
        simplifiedAnswer,
        requireExactForm: false,
        steps,
      };
    }

    case 196: {
      // a/c - b/c = (a-b)/c
      let a = 3, b = 1, c = 5;
      if (level === 1) {
        c = randInt(3, 9);
        a = randInt(2, 9);
        b = randInt(1, a - 1);
      } else if (level === 2) {
        c = randInt(6, 15);
        a = randInt(3, 16);
        b = randInt(1, 14);
        if (a === b) a += 2;
      } else if (level === 3) {
        c = pick([randInt(3, 12), -randInt(3, 9)]);
        a = pickNonZeroInt(-12, 12);
        b = pickNonZeroInt(-12, -1); // ensures subtracting negative often!
      } else if (level === 4) {
        c = randInt(3, 10);
        const variant = randInt(1, 3);
        if (variant === 1) {
          a = randInt(2, 9);
          b = a;
        } else if (variant === 2) {
          a = 0;
          b = pickNonZeroInt(-7, 8);
        } else {
          a = pickNonZeroInt(-7, 8);
          b = 0;
        }
      } else if (level === 5) {
        c = pick([2, 3, 4, 5, 10]);
        a = pick([1.5, 2.5, 3.5, 1.2, 0.8, 0.75]);
        b = pick([0.5, 0.25, 0.4, 0.2, 1.5]);
      } else {
        c = pick([2, 4, 5, -2, -4, -5]);
        a = pick([-1.5, 0.5, -2.5, 0.75, -0.4]);
        b = pick([-0.5, -1.5, 1.25, -0.6, 0.8]);
      }

      const rawNum = cleanNum(a - b);
      const exactAnswer = { num: rawNum, den: cleanNum(c) };
      const simplifiedAnswer = simplifyFraction(rawNum, c);
      const steps = [
        `De to brøker har samme nævner (${formatNumberDa(c)}), så vi beholder nævneren og trækker tællerne fra hinanden.`,
        `Tæller: ${formatNumberDa(a)} − ${b < 0 ? `(${formatNumberDa(b)})` : formatNumberDa(b)} = ${formatNumberDa(rawNum)}`,
        `Resultat efter regel (196): ${formatFractionText(exactAnswer)}${
          !areFractionsExactSame(exactAnswer, simplifiedAnswer)
            ? ` = ${formatFractionText(simplifiedAnswer)} (forkortet)`
            : ''
        }`,
      ];

      return {
        operands: { kind: 'sub_same', a, b, c },
        prompt: 'Træk den anden brøk fra den første',
        exactAnswer,
        simplifiedAnswer,
        requireExactForm: false,
        steps,
      };
    }

    case 197: {
      // a * (b/c) = (a*b)/c
      let a = 2, b = 3, c = 5;
      if (level === 1) {
        a = randInt(2, 6);
        [b, c] = pickCoprimePair(1, 7);
      } else if (level === 2) {
        a = randInt(3, 12);
        b = randInt(2, 11);
        c = randInt(3, 14);
      } else if (level === 3) {
        a = pickNonZeroInt(-9, 9);
        b = pickNonZeroInt(-9, 9);
        c = pick([randInt(2, 10), -randInt(2, 8)]);
        if (a > 0 && b > 0 && c > 0) a = -a;
      } else if (level === 4) {
        c = randInt(3, 9);
        if (randInt(0, 1) === 0) {
          a = 0;
          b = pickNonZeroInt(-7, 8);
        } else {
          a = pickNonZeroInt(-7, 8);
          b = 0;
        }
      } else if (level === 5) {
        a = pick([0.5, 1.5, 2.5, 0.2, 0.4, 1.2]);
        b = randInt(2, 8);
        c = randInt(3, 9);
      } else {
        a = pick([-0.5, -1.5, 2.5, -0.4, 1.2]);
        b = pick([-0.5, 1.5, -3, 4, -2.5]);
        c = pick([2, 3, 4, 5, -2, -5]);
      }

      const rawNum = cleanNum(a * b);
      const exactAnswer = { num: rawNum, den: cleanNum(c) };
      const simplifiedAnswer = simplifyFraction(rawNum, c);
      const steps = [
        `Ved gangning af et tal med en brøk ganges tallet kun på tælleren (nævneren ${formatNumberDa(c)} beholdes).`,
        `Tæller: ${a < 0 ? `(${formatNumberDa(a)})` : formatNumberDa(a)} · ${b < 0 ? `(${formatNumberDa(b)})` : formatNumberDa(b)} = ${formatNumberDa(rawNum)}`,
        `Resultat efter regel (197): ${formatFractionText(exactAnswer)}${
          !areFractionsExactSame(exactAnswer, simplifiedAnswer)
            ? ` = ${formatFractionText(simplifiedAnswer)} (forkortet)`
            : ''
        }`,
      ];

      return {
        operands: { kind: 'mul_scalar', a, b, c },
        prompt: 'Gang brøken med tallet',
        exactAnswer,
        simplifiedAnswer,
        requireExactForm: false,
        steps,
      };
    }

    case 198: {
      // (a/b) * (c/d) = (a*c)/(b*d)
      let a = 2, b = 3, c = 4, d = 5;
      if (level === 1) {
        [a, b] = pickCoprimePair(1, 6);
        [c, d] = pickCoprimePair(1, 6);
      } else if (level === 2) {
        a = randInt(2, 11);
        b = randInt(2, 12);
        c = randInt(2, 11);
        d = randInt(2, 12);
      } else if (level === 3) {
        a = pickNonZeroInt(-9, 9);
        b = pick([randInt(2, 9), -randInt(2, 8)]);
        c = pickNonZeroInt(-9, 9);
        d = pick([randInt(2, 9), -randInt(2, 8)]);
        if (a > 0 && b > 0 && c > 0 && d > 0) {
          a = -a;
          c = -c;
        }
      } else if (level === 4) {
        b = randInt(2, 9);
        d = randInt(2, 9);
        if (randInt(0, 1) === 0) {
          a = 0;
          c = pickNonZeroInt(-7, 7);
        } else {
          a = pickNonZeroInt(-7, 7);
          c = 0;
        }
      } else if (level === 5) {
        a = pick([0.5, 1.5, 2.5, 0.4, 1.2]);
        b = randInt(2, 6);
        c = pick([2, 4, 0.5, 1.5]);
        d = randInt(2, 7);
      } else {
        a = pick([-0.5, -1.5, 2.5, -1.2]);
        b = pick([2, -3, 4, 5]);
        c = pick([-0.5, 1.5, -4, 3]);
        d = pick([-2, 3, 5, -4]);
      }

      const rawNum = cleanNum(a * c);
      const rawDen = cleanNum(b * d);
      const exactAnswer = { num: rawNum, den: rawDen };
      const simplifiedAnswer = simplifyFraction(rawNum, rawDen);
      const steps = [
        `Gang tæller med tæller og nævner med nævner (regel 198).`,
        `Tæller: ${a < 0 ? `(${formatNumberDa(a)})` : formatNumberDa(a)} · ${c < 0 ? `(${formatNumberDa(c)})` : formatNumberDa(c)} = ${formatNumberDa(rawNum)}`,
        `Nævner: ${b < 0 ? `(${formatNumberDa(b)})` : formatNumberDa(b)} · ${d < 0 ? `(${formatNumberDa(d)})` : formatNumberDa(d)} = ${formatNumberDa(rawDen)}`,
        `Resultat: ${formatFractionText(exactAnswer)}${
          !areFractionsExactSame(exactAnswer, simplifiedAnswer)
            ? ` = ${formatFractionText(simplifiedAnswer)} (forkortet)`
            : ''
        }`,
      ];

      return {
        operands: { kind: 'mul_fracs', a, b, c, d },
        prompt: 'Gang de to brøker sammen',
        exactAnswer,
        simplifiedAnswer,
        requireExactForm: false,
        steps,
      };
    }

    case 199: {
      // Forlænge en brøk: a/b = (a*c)/(b*c)
      let a = 2, b = 3, c = 4;
      if (level === 1) {
        [a, b] = pickCoprimePair(1, 7);
        c = randInt(2, 6);
      } else if (level === 2) {
        [a, b] = pickCoprimePair(2, 11);
        c = randInt(4, 12);
      } else if (level === 3) {
        a = pickNonZeroInt(-9, 9);
        b = randInt(2, 11);
        c = pick([-2, -3, -4, -5, 3, 4]);
        if (a > 0 && c > 0) a = -a;
      } else if (level === 4) {
        a = 0;
        b = randInt(2, 9);
        c = randInt(2, 8);
      } else if (level === 5) {
        if (randInt(0, 1) === 0) {
          a = pick([0.5, 1.5, 2.5, 0.25, 0.75]);
          b = randInt(2, 7);
          c = a === 0.25 || a === 0.75 ? 4 : pick([2, 4, 10]);
        } else {
          [a, b] = pickCoprimePair(2, 8);
          c = pick([0.5, 1.5, 2.5]);
        }
      } else {
        a = pick([-0.5, -1.5, 0.25, -2.5]);
        b = pick([2, 3, -4, 5]);
        c = pick([-2, 4, -10, 0.5]);
      }

      const rawNum = cleanNum(a * c);
      const rawDen = cleanNum(b * c);
      const exactAnswer = { num: rawNum, den: rawDen };
      const simplifiedAnswer = simplifyFraction(rawNum, rawDen);
      const steps = [
        `For at forlænge med ${formatNumberDa(c)} skal både tæller og nævner ganges med ${formatNumberDa(c)} (regel 199).`,
        `Ny tæller: ${formatNumberDa(a)} · ${c < 0 ? `(${formatNumberDa(c)})` : formatNumberDa(c)} = ${formatNumberDa(rawNum)}`,
        `Ny nævner: ${formatNumberDa(b)} · ${c < 0 ? `(${formatNumberDa(c)})` : formatNumberDa(c)} = ${formatNumberDa(rawDen)}`,
        `Forlænget brøk: ${formatFractionText(exactAnswer)}`,
      ];

      return {
        operands: { kind: 'extend', a, b, c },
        prompt: `Forlæng brøken med ${formatNumberDa(c)}`,
        subPrompt: 'Skriv både den nye tæller og den nye nævner.',
        exactAnswer,
        simplifiedAnswer,
        requireExactForm: true,
        steps,
      };
    }

    case 200: {
      // Forkorte en brøk: a/b = (a/c)/(b/c)
      let baseA = 2, baseB = 3, factor = 3;
      let exactFactorRequired = true;
      if (level === 1) {
        [baseA, baseB] = pickCoprimePair(1, 5);
        factor = randInt(2, 5);
      } else if (level === 2) {
        [baseA, baseB] = pickCoprimePair(2, 9);
        factor = randInt(4, 9);
      } else if (level === 3) {
        [baseA, baseB] = pickCoprimePair(1, 7);
        baseA = -baseA;
        factor = randInt(2, 7);
      } else if (level === 4) {
        baseA = 0;
        baseB = 1;
        factor = randInt(3, 12);
        exactFactorRequired = false;
      } else if (level === 5) {
        // Decimal fractions like 1.5 / 3 or 2.5 / 5 -> simplify completely
        [baseA, baseB] = pickCoprimePair(1, 5);
        factor = pick([0.5, 1.5, 2.5]);
        exactFactorRequired = false;
      } else {
        [baseA, baseB] = pickCoprimePair(1, 7);
        baseA = -baseA;
        factor = pick([0.5, 1.5, 2.5, -3, -4]);
        exactFactorRequired = false;
      }

      const a = cleanNum(baseA * factor);
      const b = cleanNum(baseB * factor);
      const exactAnswer = simplifyFraction(a, b);
      const simplifiedAnswer = exactAnswer;

      const steps =
        level === 4
          ? [
              `Tælleren er 0, mens nævneren er ${formatNumberDa(b)} (ikke 0).`,
              `Vi kan forkorte med ${formatNumberDa(b)}: [[0 : ${formatNumberDa(b)}|${formatNumberDa(b)} : ${formatNumberDa(b)}]] = [[0|1]] = 0.`,
            ]
          : exactFactorRequired
          ? [
              `Både ${formatNumberDa(a)} og ${formatNumberDa(b)} går op i ${formatNumberDa(Math.abs(factor))} (regel 200).`,
              `Ny tæller: ${formatNumberDa(a)} : ${formatNumberDa(Math.abs(factor))} = ${formatNumberDa(exactAnswer.num)}`,
              `Ny nævner: ${formatNumberDa(b)} : ${formatNumberDa(Math.abs(factor))} = ${formatNumberDa(exactAnswer.den)}`,
              `Forkortet brøk: ${fracToken(exactAnswer)}`,
            ]
          : [
              `Vi finder en fælles faktor mellem tæller og nævner (fx ved først at forlænge væk fra kommatal, og så forkorte).`,
              `Resultat i fuldt forkortet form: ${fracToken(exactAnswer)}`,
            ];

      return {
        operands: {
          kind: 'reduce',
          a,
          b,
          c: Math.abs(factor),
          exactFactorRequired,
        },
        prompt:
          level <= 3
            ? `Forkort brøken med ${formatNumberDa(Math.abs(factor))} (mest muligt)`
            : 'Forkort brøken mest muligt',
        exactAnswer,
        simplifiedAnswer,
        requireExactForm: true,
        steps,
      };
    }

    case 201: {
      // (a/b) / (c/d) = (a*d)/(b*c)
      let a = 2, b = 3, c = 4, d = 5;
      if (level === 1) {
        [a, b] = pickCoprimePair(1, 6);
        [c, d] = pickCoprimePair(1, 6);
      } else if (level === 2) {
        a = randInt(2, 9);
        b = randInt(2, 10);
        c = randInt(2, 9);
        d = randInt(2, 10);
      } else if (level === 3) {
        a = pickNonZeroInt(-8, 8);
        b = pick([randInt(2, 8), -randInt(2, 7)]);
        c = pickNonZeroInt(-8, 8);
        d = pick([randInt(2, 8), -randInt(2, 7)]);
        if (a > 0 && b > 0 && c > 0 && d > 0) c = -c;
      } else if (level === 4) {
        a = 0;
        b = randInt(2, 8);
        c = pickNonZeroInt(-7, 7); // c cannot be 0!
        d = randInt(2, 8);
      } else if (level === 5) {
        a = pick([0.5, 1.5, 2.5, 0.4]);
        b = randInt(2, 5);
        c = pick([0.5, 1.5, 2, 3]);
        d = randInt(2, 6);
      } else {
        a = pick([-0.5, -1.5, 2.5]);
        b = pick([2, -3, 4]);
        c = pick([-0.5, 1.5, -3]);
        d = pick([-2, 4, 5]);
      }

      const rawNum = cleanNum(a * d);
      const rawDen = cleanNum(b * c);
      const exactAnswer = { num: rawNum, den: rawDen };
      const simplifiedAnswer = simplifyFraction(rawNum, rawDen);
      const steps = [
        `For at dividere med brøken ${formatFractionText({ num: c, den: d })}, vender vi den på hovedet til ${formatFractionText({ num: d, den: c })} og ganger (regel 201).`,
        `Tæller: ${formatNumberDa(a)} · ${d < 0 ? `(${formatNumberDa(d)})` : formatNumberDa(d)} = ${formatNumberDa(rawNum)}`,
        `Nævner: ${formatNumberDa(b)} · ${c < 0 ? `(${formatNumberDa(c)})` : formatNumberDa(c)} = ${formatNumberDa(rawDen)}`,
        `Resultat: ${formatFractionText(exactAnswer)}${
          !areFractionsExactSame(exactAnswer, simplifiedAnswer)
            ? ` = ${formatFractionText(simplifiedAnswer)} (forkortet)`
            : ''
        }`,
      ];

      return {
        operands: { kind: 'div_fracs', a, b, c, d },
        prompt: 'Divider den øverste brøk med den nederste brøk',
        exactAnswer,
        simplifiedAnswer,
        requireExactForm: false,
        steps,
      };
    }
  }
}

function buildChoices(
  operands: TaskOperands,
  correct: FractionPair,
  requireExactForm: boolean
): FractionPair[] {
  const candidates: FractionPair[] = [];

  const addCandidate = (num: number, den: number) => {
    const c = cleanNum(num);
    const d = cleanNum(den);
    if (d === 0) return;
    candidates.push(requireExactForm ? { num: c, den: d } : simplifyFraction(c, d));
  };

  switch (operands.kind) {
    case 'add_same': {
      const { a, b, c } = operands;
      addCandidate(a + b, c + c); // added denominators
      addCandidate(a - b, c); // subtracted instead
      addCandidate(-(a + b), c); // sign flip
      addCandidate(a + b + 1, c);
      addCandidate(a + b, c + 1);
      break;
    }
    case 'sub_same': {
      const { a, b, c } = operands;
      addCandidate(a + b, c); // added instead
      addCandidate(b - a, c); // reversed subtraction
      addCandidate(-(a - b), c); // sign flip
      addCandidate(a - b - 1, c);
      addCandidate(a - b, c + 1);
      break;
    }
    case 'mul_scalar': {
      const { a, b, c } = operands;
      addCandidate(a * b, a * c); // multiplied both (forlæng-fejl)
      addCandidate(b, a * c); // multiplied denominator instead
      addCandidate(-(a * b), c); // sign error
      addCandidate(a + b, c);
      addCandidate(a * b + 1, c);
      break;
    }
    case 'mul_fracs': {
      const { a, b, c, d } = operands;
      addCandidate(a * d, b * c); // cross multiplied
      addCandidate(a + c, b + d); // added straight across
      addCandidate(-(a * c), b * d); // sign error
      addCandidate(a * c + 1, b * d);
      addCandidate(a * c, b * d + 1);
      break;
    }
    case 'extend': {
      const { a, b, c } = operands;
      addCandidate(a * c, b); // only top
      addCandidate(a, b * c); // only bottom
      addCandidate(a + c, b + c); // added c instead of multiplying
      addCandidate(-(a * c), b * c);
      addCandidate(a * c + 1, b * c);
      break;
    }
    case 'reduce': {
      const { a, b, c } = operands;
      addCandidate(a / c, b); // only reduced top
      addCandidate(a, b / c); // only reduced bottom
      addCandidate(a - c, b - c); // subtracted c
      addCandidate(-(correct.num), correct.den);
      addCandidate(correct.num + 1, correct.den + 1);
      break;
    }
    case 'div_fracs': {
      const { a, b, c, d } = operands;
      addCandidate(a * c, b * d); // multiplied straight across
      addCandidate(b * c, a * d); // flipped wrong fraction
      addCandidate(-(a * d), b * c); // sign error
      addCandidate(a * d + 1, b * c);
      addCandidate(a * d, b * c + 1);
      break;
    }
  }

  const chosen: FractionPair[] = [correct];
  const isDuplicate = (cand: FractionPair) =>
    chosen.some((existing) =>
      requireExactForm
        ? areFractionsExactSame(existing, cand)
        : areFractionsEquivalent(existing, cand)
    );

  for (const cand of candidates) {
    if (chosen.length >= 4) break;
    if (!isDuplicate(cand)) {
      chosen.push(cand);
    }
  }

  // Fallback perturbations if still fewer than 4 distinct choices
  let delta = 1;
  while (chosen.length < 4 && delta < 20) {
    const alt1 = { num: cleanNum(correct.num + delta), den: correct.den };
    if (!isDuplicate(alt1)) chosen.push(alt1);
    if (chosen.length >= 4) break;
    const alt2 = { num: correct.num, den: cleanNum(correct.den + delta) || 2 };
    if (!isDuplicate(alt2)) chosen.push(alt2);
    delta++;
  }

  // Deterministic-ish shuffle
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }
  return chosen;
}

export function generateTask(
  ruleIds: RuleId[],
  level: DifficultyLevel,
  withChoices = false
): FractionTask {
  const pool = ruleIds.length > 0 ? ruleIds : ([195, 196, 197, 198, 199, 200, 201] as RuleId[]);
  const ruleId = pick(pool);
  const generated = generateOperands(ruleId, level);

  const displayTarget = generated.requireExactForm
    ? generated.exactAnswer
    : generated.simplifiedAnswer;

  return {
    id: uid(),
    ruleId,
    level,
    prompt: generated.prompt,
    subPrompt: generated.subPrompt,
    operands: generated.operands,
    exactAnswer: generated.exactAnswer,
    simplifiedAnswer: generated.simplifiedAnswer,
    requireExactForm: generated.requireExactForm,
    steps: generated.steps,
    choices: withChoices
      ? buildChoices(generated.operands, displayTarget, generated.requireExactForm)
      : undefined,
  };
}
