import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
} from 'lucide-react';
import { ERROR_CATEGORY_LABELS, LEVEL_LABELS, RULES_BY_ID, RULES_DATA } from '../data/rules';
import {
  AttemptRecord,
  DifficultyLevel,
  EvaluationResult,
  FractionPair,
  FractionTask,
  RuleId,
} from '../types/fractions';
import { evaluateAnswer, summarizeSessionErrors } from '../utils/errorAnalyzer';
import { generateTask } from '../utils/mathEngine';
import { FractionInput } from './FractionInput';
import { FractionPairDisplay, RichMathText, TaskExpression } from './MathDisplay';

interface QuizViewProps {
  initialRules: RuleId[];
  onRecordAttempt: (attempt: AttemptRecord) => void;
  onTrainWeakRules: (rules: RuleId[]) => void;
}

interface QuizAnswerItem {
  task: FractionTask;
  evaluation: EvaluationResult;
  timeMs: number;
}

export const QuizView: React.FC<QuizViewProps> = ({
  initialRules,
  onRecordAttempt,
  onTrainWeakRules,
}) => {
  const [phase, setPhase] = useState<'setup' | 'running' | 'summary'>('setup');
  const [selectedRules, setSelectedRules] = useState<RuleId[]>(initialRules);
  const [questionCount, setQuestionCount] = useState<7 | 10 | 14>(10);
  const [answerFormat, setAnswerFormat] = useState<'input' | 'mc'>('mc');
  const [difficultyCurve, setDifficultyCurve] = useState<'progressive' | 'mixed' | DifficultyLevel>('progressive');
  const [showTimer, setShowTimer] = useState(true);

  const [tasks, setTasks] = useState<FractionTask[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswerItem[]>([]);
  const [currentEval, setCurrentEval] = useState<EvaluationResult | null>(null);
  const [quizStartMs, setQuizStartMs] = useState(0);
  const [questionStartMs, setQuestionStartMs] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (phase !== 'running') return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - quizStartMs) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [phase, quizStartMs]);

  const toggleRule = (id: RuleId) => {
    if (selectedRules.includes(id)) {
      if (selectedRules.length === 1) return;
      setSelectedRules(selectedRules.filter((r) => r !== id));
    } else {
      setSelectedRules([...selectedRules, id].sort((a, b) => a - b));
    }
  };

  const levelForIndex = (idx: number, total: number): DifficultyLevel => {
    if (typeof difficultyCurve === 'number') return difficultyCurve;
    if (difficultyCurve === 'mixed') {
      return (((idx % 6) + 1) as DifficultyLevel);
    }
    const ratio = idx / Math.max(1, total - 1);
    const lvl = Math.min(6, Math.max(1, Math.floor(ratio * 5.99) + 1));
    return lvl as DifficultyLevel;
  };

  const startQuiz = () => {
    const pool = selectedRules.length > 0 ? selectedRules : ([195, 196, 197, 198, 199, 200, 201] as RuleId[]);
    const generated: FractionTask[] = [];
    for (let i = 0; i < questionCount; i++) {
      const lvl = levelForIndex(i, questionCount);
      const prioritizedRule = pool[i % pool.length];
      generated.push(
        generateTask(
          i < pool.length ? [prioritizedRule] : pool,
          lvl,
          answerFormat === 'mc'
        )
      );
    }

    const now = Date.now();
    setTasks(generated);
    setCurrentIndex(0);
    setAnswers([]);
    setCurrentEval(null);
    setQuizStartMs(now);
    setQuestionStartMs(now);
    setElapsedSec(0);
    setPhase('running');
  };

  const submitAnswer = (submitted: FractionPair) => {
    const task = tasks[currentIndex];
    if (!task || currentEval) return;

    const evalRes = evaluateAnswer(task, submitted);
    const timeMs = Date.now() - questionStartMs;
    setCurrentEval(evalRes);
    setAnswers((prev) => [...prev, { task, evaluation: evalRes, timeMs }]);

    onRecordAttempt({
      id: `quiz-${Date.now()}-${currentIndex}`,
      timestamp: Date.now(),
      ruleId: task.ruleId,
      level: task.level,
      isCorrect: evalRes.isCorrect,
      errorCategory: evalRes.errorCategory,
      headline: evalRes.headline,
      guidance: evalRes.guidance,
      timeMs,
    });
  };

  const goNext = () => {
    if (currentIndex + 1 >= tasks.length) {
      setPhase('summary');
    } else {
      setCurrentIndex((i) => i + 1);
      setCurrentEval(null);
      setQuestionStartMs(Date.now());
    }
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const summaryData = useMemo(() => {
    const attempts: AttemptRecord[] = answers.map((a, idx) => ({
      id: `${idx}`,
      timestamp: Date.now(),
      ruleId: a.task.ruleId,
      level: a.task.level,
      isCorrect: a.evaluation.isCorrect,
      errorCategory: a.evaluation.errorCategory,
      headline: a.evaluation.headline,
      guidance: a.evaluation.guidance,
      timeMs: a.timeMs,
    }));
    const diag = summarizeSessionErrors(attempts);
    const weakRules = Array.from(
      new Set(answers.filter((a) => !a.evaluation.isCorrect).map((a) => a.task.ruleId))
    );
    return { diag, weakRules };
  }, [answers]);

  if (phase === 'setup') {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#D9E2EC]">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#002B49]">
              Sammensæt din brøkquiz
            </h1>
            <p className="text-xs sm:text-sm text-[#52667A]">
              Vælg regler, længde og svarform. Efter quizzen får du en samlet fejlopsummering og vejledning.
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#D9E2EC] rounded-xl p-5 space-y-5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-sm font-bold text-[#002B49]">1. Vælg regler til quizzen</h2>
              <button
                type="button"
                onClick={() => setSelectedRules([195, 196, 197, 198, 199, 200, 201])}
                className="text-xs font-medium text-[#2E5A88] hover:text-[#002B49]"
              >
                Vælg alle 7
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {RULES_DATA.map((r) => {
                const active = selectedRules.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleRule(r.id)}
                    className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-[#EAF2FA] border-[#002B49] text-[#002B49] font-semibold'
                        : 'bg-[#F6F8FB] border-[#D9E2EC] text-[#52667A] hover:border-[#94A3B8]'
                    }`}
                  >
                    <span className="truncate">
                      ({r.id}) {r.shortTitle}
                    </span>
                    <span className="font-mono-tabular text-[11px] shrink-0">
                      {active ? 'Valgt' : '+'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#EDF2F7]">
            <div className="space-y-1.5">
              <h2 className="text-xs font-bold text-[#002B49]">2. Antal spørgsmål</h2>
              <div className="flex gap-2">
                {([7, 10, 14] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`flex-1 py-1.5 text-sm font-mono-tabular font-medium rounded-lg border transition-colors ${
                      questionCount === cnt
                        ? 'bg-[#002B49] border-[#002B49] text-white'
                        : 'bg-white border-[#D9E2EC] text-[#0F2942] hover:bg-[#F6F8FB]'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xs font-bold text-[#002B49]">3. Svarform</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAnswerFormat('mc')}
                  className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    answerFormat === 'mc'
                      ? 'bg-[#002B49] border-[#002B49] text-white'
                      : 'bg-white border-[#D9E2EC] text-[#0F2942] hover:bg-[#F6F8FB]'
                  }`}
                >
                  Multiple choice
                </button>
                <button
                  type="button"
                  onClick={() => setAnswerFormat('input')}
                  className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    answerFormat === 'input'
                      ? 'bg-[#002B49] border-[#002B49] text-white'
                      : 'bg-white border-[#D9E2EC] text-[#0F2942] hover:bg-[#F6F8FB]'
                  }`}
                >
                  Skriv brøk
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xs font-bold text-[#002B49]">4. Sværhedsgrad</h2>
              <select
                value={String(difficultyCurve)}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'progressive' || val === 'mixed') {
                    setDifficultyCurve(val);
                  } else {
                    setDifficultyCurve(Number(val) as DifficultyLevel);
                  }
                }}
                className="w-full bg-white border border-[#D9E2EC] rounded-lg px-3 py-1.5 text-xs sm:text-sm text-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#2E5A88]"
              >
                <option value="progressive">Stigende (Niveau 1 → 6)</option>
                <option value="mixed">Blandet gennem alle niveauer</option>
                {([1, 2, 3, 4, 5, 6] as DifficultyLevel[]).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {LEVEL_LABELS[lvl].name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#EDF2F7]">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#0F2942] cursor-pointer">
              <input
                type="checkbox"
                checked={showTimer}
                onChange={(e) => setShowTimer(e.target.checked)}
                className="w-4 h-4 accent-[#002B49] rounded"
              />
              <span>Vis tidtagning under quizzen</span>
            </label>

            <button
              type="button"
              onClick={startQuiz}
              className="px-6 py-2.5 text-sm font-semibold bg-[#002B49] text-white rounded-lg hover:bg-[#003D66] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>Start quiz ({questionCount} spørgsmål)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'running') {
    const task = tasks[currentIndex];
    const ruleMeta = RULES_BY_ID[task.ruleId];
    const pct = Math.round(((currentIndex + (currentEval ? 1 : 0)) / tasks.length) * 100);

    return (
      <div className="max-w-3xl mx-auto space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs sm:text-sm text-[#52667A]">
            <span className="font-semibold text-[#002B49] font-mono-tabular">
              Spørgsmål {currentIndex + 1} af {tasks.length}
            </span>
            <span aria-hidden="true"> · </span>
            <span>{LEVEL_LABELS[task.level].name}</span>
          </div>

          <div className="flex items-center gap-4 text-xs sm:text-sm font-mono-tabular text-[#002B49]">
            {showTimer && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#2E5A88]" />
                <span>{formatDuration(elapsedSec)}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="text-xs font-sans font-medium text-[#52667A] hover:text-[#B91C1C]"
            >
              Afslut quiz
            </button>
          </div>
        </div>

        <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#002B49] transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="bg-white border border-[#D9E2EC] rounded-xl p-5 space-y-4">
          <div className="space-y-0.5 pb-3 border-b border-[#EDF2F7]">
            <p className="text-xs font-medium text-[#52667A]">
              Regel ({task.ruleId}) · {ruleMeta.officialTitle}
            </p>
            <h2 className="text-lg font-bold text-[#002B49]">{task.prompt}</h2>
          </div>

          <div className="py-4 px-4 rounded-xl bg-[#F6F8FB] flex items-center justify-center min-h-[92px]">
            <TaskExpression operands={task.operands} size="lg" />
          </div>

          {!currentEval ? (
            answerFormat === 'mc' && task.choices ? (
              <div className="grid grid-cols-2 gap-3">
                {task.choices.map((choice, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => submitAnswer(choice)}
                    className="py-3 px-4 rounded-xl border border-[#D9E2EC] bg-white hover:bg-[#EAF2FA] hover:border-[#002B49] transition-colors flex items-center justify-center min-h-[64px]"
                  >
                    <FractionPairDisplay
                      fraction={choice}
                      size="md"
                      collapseOne={!task.requireExactForm}
                    />
                  </button>
                ))}
              </div>
            ) : (
              <FractionInput
                onSubmit={submitAnswer}
                requireDenominator={task.requireExactForm}
                submitLabel="Svar"
              />
            )
          ) : (
            <div className="space-y-3">
              <div
                className={`rounded-xl border p-4 space-y-2 ${
                  currentEval.isCorrect
                    ? 'bg-[#ECFDF3] border-[#86EFAC]'
                    : 'bg-[#FEF2F2] border-[#FECACA]'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    {currentEval.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-[#16794B] shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0" />
                    )}
                    <h3
                      className={`text-sm font-bold ${
                        currentEval.isCorrect ? 'text-[#14532D]' : 'text-[#7F1D1D]'
                      }`}
                    >
                      {currentEval.isCorrect ? 'Korrekt: ' : 'Fejl: '}
                      {currentEval.headline}
                    </h3>
                  </div>

                  {!currentEval.isCorrect && (
                    <div className="text-right shrink-0">
                      <span className="text-[11px] text-[#52667A] block">Rigtigt svar</span>
                      <span className="font-semibold text-[#14532D]">
                        <FractionPairDisplay fraction={currentEval.expectedDisplay} size="sm" />
                      </span>
                    </div>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-[#0F2942]">
                  <RichMathText text={currentEval.explanation} />
                </p>
                <p className="text-xs sm:text-sm font-medium text-[#002B49]">
                  Vejledning: <RichMathText text={currentEval.guidance} />
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={goNext}
                  autoFocus
                  className="px-5 py-2 text-sm font-semibold bg-[#002B49] text-white rounded-lg hover:bg-[#003D66] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>
                    {currentIndex + 1 >= tasks.length ? 'Se quizresultat' : 'Næste spørgsmål'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Summary Phase — 2-column compact layout fitting in MacBook Pro viewport
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#D9E2EC]">
        <div>
          <p className="text-xs font-medium text-[#2E5A88]">Quiz afsluttet</p>
          <h1 className="text-2xl font-bold text-[#002B49]">
            Resultat og fejlopsummering
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {summaryData.weakRules.length > 0 && (
            <button
              type="button"
              onClick={() => onTrainWeakRules(summaryData.weakRules)}
              className="px-4 py-2 text-xs sm:text-sm font-semibold bg-[#16794B] text-white rounded-lg hover:bg-[#13633D] transition-colors whitespace-nowrap shrink-0"
            >
              Træn regler med fejl ({summaryData.weakRules.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="px-4 py-2 text-xs sm:text-sm font-semibold bg-[#002B49] text-white rounded-lg hover:bg-[#003D66] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Ny quiz</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white border border-[#D9E2EC] rounded-xl p-3.5">
              <div className="text-[11px] font-medium text-[#52667A]">Score</div>
              <div className="text-2xl font-bold font-mono-tabular text-[#002B49] mt-0.5">
                {summaryData.diag.correct}/{summaryData.diag.total}
              </div>
            </div>
            <div className="bg-white border border-[#D9E2EC] rounded-xl p-3.5">
              <div className="text-[11px] font-medium text-[#52667A]">Træfsikker</div>
              <div className="text-2xl font-bold font-mono-tabular text-[#16794B] mt-0.5">
                {summaryData.diag.accuracy}%
              </div>
            </div>
            <div className="bg-white border border-[#D9E2EC] rounded-xl p-3.5">
              <div className="text-[11px] font-medium text-[#52667A]">Tid</div>
              <div className="text-2xl font-bold font-mono-tabular text-[#002B49] mt-0.5">
                {formatDuration(elapsedSec)}
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#D9E2EC] rounded-xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#002B49]">
              Opsummering af fejl og vejledning
            </h2>
            <p className="text-xs sm:text-sm text-[#0F2942] bg-[#EAF2FA] rounded-lg p-3">
              <RichMathText text={summaryData.diag.overallRecommendation} />
            </p>

            {summaryData.diag.topErrors.length > 0 && (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {summaryData.diag.topErrors.map((err) => (
                  <div
                    key={err.category}
                    className="border border-[#FECACA] bg-[#FEF2F2] rounded-lg p-3 space-y-0.5"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#7F1D1D]">
                      <span>{ERROR_CATEGORY_LABELS[err.category]}</span>
                      <span className="font-mono-tabular">{err.count} fejl</span>
                    </div>
                    <p className="text-xs text-[#0F2942] leading-snug">
                      <RichMathText text={err.advice} />
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#D9E2EC] rounded-xl p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#002B49]">
            Gennemgang af alle spørgsmål
          </h2>
          <div className="divide-y divide-[#EDF2F7] max-h-[480px] overflow-y-auto pr-2">
            {answers.map((item, idx) => (
              <div
                key={item.task.id}
                className="py-2.5 flex items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] text-[#52667A]">
                    #{idx + 1} · Regel ({item.task.ruleId}) · Niv. {item.task.level}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <TaskExpression operands={item.task.operands} size="md" />
                  </div>
                  {!item.evaluation.isCorrect && (
                    <p className="text-[11px] text-[#B91C1C]">
                      {item.evaluation.headline} — <RichMathText text={item.evaluation.guidance} />
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-4 shrink-0 text-xs">
                  <div>
                    <div className="text-[11px] text-[#52667A]">Dit svar</div>
                    <div
                      className={`font-semibold ${
                        item.evaluation.isCorrect ? 'text-[#16794B]' : 'text-[#B91C1C]'
                      }`}
                    >
                      <FractionPairDisplay fraction={item.evaluation.submitted} size="sm" />
                    </div>
                  </div>
                  {!item.evaluation.isCorrect && (
                    <div>
                      <div className="text-[11px] text-[#52667A]">Facit</div>
                      <div className="font-semibold text-[#14532D]">
                        <FractionPairDisplay fraction={item.evaluation.expectedDisplay} size="sm" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
