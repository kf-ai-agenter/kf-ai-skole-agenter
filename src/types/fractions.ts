export type RuleId = 195 | 196 | 197 | 198 | 199 | 200 | 201;

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface FractionPair {
  num: number;
  den: number;
}

export type TaskOperands =
  | { kind: 'add_same'; a: number; b: number; c: number }
  | { kind: 'sub_same'; a: number; b: number; c: number }
  | { kind: 'mul_scalar'; a: number; b: number; c: number }
  | { kind: 'mul_fracs'; a: number; b: number; c: number; d: number }
  | { kind: 'extend'; a: number; b: number; c: number }
  | { kind: 'reduce'; a: number; b: number; c: number; exactFactorRequired: boolean }
  | { kind: 'div_fracs'; a: number; b: number; c: number; d: number };

export interface FractionTask {
  id: string;
  ruleId: RuleId;
  level: DifficultyLevel;
  prompt: string;
  subPrompt?: string;
  operands: TaskOperands;
  /** Exact target numerator/denominator after applying the rule */
  exactAnswer: FractionPair;
  /** Simplified canonical integer fraction (if representable cleanly) */
  simplifiedAnswer: FractionPair;
  /** Whether exact unreduced form is required (true for rule 199 Forlæng and factor-specific 200) */
  requireExactForm: boolean;
  /** Step-by-step pedagogical solution in Danish */
  steps: string[];
  /** Multiple choice options (used in Quiz / Duel MC mode) */
  choices?: FractionPair[];
}

export type ErrorCategory =
  | 'denominator_operated'
  | 'wrong_operation'
  | 'sign_error'
  | 'multiplied_both_in_scalar'
  | 'scalar_in_denominator'
  | 'cross_multiplied_instead'
  | 'multiplied_straight_in_div'
  | 'flipped_wrong_fraction'
  | 'only_top_or_bottom'
  | 'added_instead_of_scaled'
  | 'not_fully_reduced'
  | 'zero_denominator'
  | 'decimal_error'
  | 'calculation_error'
  | 'none';

export interface EvaluationResult {
  isCorrect: boolean;
  isEquivalentButNotExact: boolean;
  submitted: FractionPair;
  expectedDisplay: FractionPair;
  errorCategory: ErrorCategory;
  headline: string;
  explanation: string;
  guidance: string;
  steps: string[];
}

export interface AttemptRecord {
  id: string;
  timestamp: number;
  ruleId: RuleId;
  level: DifficultyLevel;
  isCorrect: boolean;
  errorCategory: ErrorCategory;
  headline: string;
  guidance: string;
  timeMs?: number;
}

export interface RuleMastery {
  attempts: number;
  correct: number;
  highestLevel: DifficultyLevel;
  errorCounts: Partial<Record<ErrorCategory, number>>;
}

export interface FormulaExample {
  title: string;
  tag: string;
  expressionLatexLike: {
    left: string;
    steps: string[];
    result: string;
  };
  note: string;
}

export interface RuleMetadata {
  id: RuleId;
  shortTitle: string;
  officialTitle: string;
  symbolicLeft: string;
  symbolicRight: string;
  explanation: string;
  watchOut: string;
  examples: FormulaExample[];
}
