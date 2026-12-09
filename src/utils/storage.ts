import { AttemptRecord, DifficultyLevel, RuleId, RuleMastery } from '../types/fractions';

const STORAGE_KEY = 'gladgym_broektraener_v1';

export interface StoredProgress {
  masteryByRule: Record<RuleId, RuleMastery>;
  recentAttempts: AttemptRecord[];
  bestSoloScore: number;
}

const DEFAULT_MASTERY = (): RuleMastery => ({
  attempts: 0,
  correct: 0,
  highestLevel: 1,
  errorCounts: {},
});

export function getInitialProgress(): StoredProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredProgress>;
      if (parsed && parsed.masteryByRule) {
        return {
          masteryByRule: {
            195: parsed.masteryByRule[195] ?? DEFAULT_MASTERY(),
            196: parsed.masteryByRule[196] ?? DEFAULT_MASTERY(),
            197: parsed.masteryByRule[197] ?? DEFAULT_MASTERY(),
            198: parsed.masteryByRule[198] ?? DEFAULT_MASTERY(),
            199: parsed.masteryByRule[199] ?? DEFAULT_MASTERY(),
            200: parsed.masteryByRule[200] ?? DEFAULT_MASTERY(),
            201: parsed.masteryByRule[201] ?? DEFAULT_MASTERY(),
          },
          recentAttempts: Array.isArray(parsed.recentAttempts)
            ? parsed.recentAttempts.slice(0, 60)
            : [],
          bestSoloScore: typeof parsed.bestSoloScore === 'number' ? parsed.bestSoloScore : 0,
        };
      }
    }
  } catch {
    // ignore storage errors
  }

  return {
    masteryByRule: {
      195: DEFAULT_MASTERY(),
      196: DEFAULT_MASTERY(),
      197: DEFAULT_MASTERY(),
      198: DEFAULT_MASTERY(),
      199: DEFAULT_MASTERY(),
      200: DEFAULT_MASTERY(),
      201: DEFAULT_MASTERY(),
    },
    recentAttempts: [],
    bestSoloScore: 0,
  };
}

export function saveProgress(progress: StoredProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore quota errors
  }
}

export function recordAttemptInProgress(
  current: StoredProgress,
  attempt: AttemptRecord
): StoredProgress {
  const prevRule = current.masteryByRule[attempt.ruleId] ?? DEFAULT_MASTERY();
  const nextErrors = { ...prevRule.errorCounts };
  if (!attempt.isCorrect && attempt.errorCategory !== 'none') {
    nextErrors[attempt.errorCategory] = (nextErrors[attempt.errorCategory] || 0) + 1;
  }

  const nextHighest = Math.max(
    prevRule.highestLevel,
    attempt.isCorrect ? attempt.level : 1
  ) as DifficultyLevel;

  const updated: StoredProgress = {
    ...current,
    masteryByRule: {
      ...current.masteryByRule,
      [attempt.ruleId]: {
        attempts: prevRule.attempts + 1,
        correct: prevRule.correct + (attempt.isCorrect ? 1 : 0),
        highestLevel: nextHighest,
        errorCounts: nextErrors,
      },
    },
    recentAttempts: [attempt, ...current.recentAttempts].slice(0, 60),
  };

  saveProgress(updated);
  return updated;
}

export function clearStoredProgress(): StoredProgress {
  const empty: StoredProgress = {
    masteryByRule: {
      195: DEFAULT_MASTERY(),
      196: DEFAULT_MASTERY(),
      197: DEFAULT_MASTERY(),
      198: DEFAULT_MASTERY(),
      199: DEFAULT_MASTERY(),
      200: DEFAULT_MASTERY(),
      201: DEFAULT_MASTERY(),
    },
    recentAttempts: [],
    bestSoloScore: 0,
  };
  saveProgress(empty);
  return empty;
}
