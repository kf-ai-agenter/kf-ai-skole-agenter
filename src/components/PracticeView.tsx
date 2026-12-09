import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  SlidersHorizontal,
  TrendingUp,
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
import { StoredProgress } from '../utils/storage';
import { FractionInput } from './FractionInput';
import { FractionPairDisplay, RichMathText, RuleFormulaDisplay, TaskExpression } from './MathDisplay';

interface PracticeViewProps {
  selectedRules: RuleId[];
  onChangeSelectedRules: (rules: RuleId[]) => void;
  progress: StoredProgress;
  onRecordAttempt: (attempt: AttemptRecord) => void;
  onOpenFormulaRule: (ruleId: RuleId) => void;
  autoStartSignal?: number;
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  selectedRules,
  onChangeSelectedRules,
  progress,
  onRecordAttempt,
  onOpenFormulaRule,
  autoStartSignal = 0,
}) => {
  const [phase, setPhase] = useState<'menu' | 'active'>('menu');
  const [startingLevel, setStartingLevel] = useState<DifficultyLevel>(1);
  const [currentLevel, setCurrentLevel] = useState<DifficultyLevel>(1);
  const [streak, setStreak] = useState(0);
  const [missStreak, setMissStreak] = useState(0);
  const [adaptiveMode, setAdaptiveMode] = useState(true);
  const [currentTask, setCurrentTask] = useState<FractionTask | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [sessionAttempts, setSessionAttempts] = useState<AttemptRecord[]>([]);
  const [levelTransitionMsg, setLevelTransitionMsg] = useState<string | null>(null);

  useEffect(() => {
    if (autoStartSignal > 0 && selectedRules.length > 0) {
      startSession(selectedRules, startingLevel);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartSignal]);

  const toggleRule = (id: RuleId) => {
    if (selectedRules.includes(id)) {
      if (selectedRules.length === 1) return;
      onChangeSelectedRules(selectedRules.filter((r) => r !== id));
    } else {
      onChangeSelectedRules([...selectedRules, id].sort((a, b) => a - b));
    }
  };

  const startSession = (rules: RuleId[], startLvl: DifficultyLevel) => {
    const validRules = rules.length > 0 ? rules : ([195] as RuleId[]);
    setCurrentLevel(startLvl);
    setStreak(0);
    setMissStreak(0);
    setSessionAttempts([]);
    setEvaluation(null);
    setLevelTransitionMsg(null);
    setCurrentTask(generateTask(validRules, startLvl, false));
    setPhase('active');
  };

  const handleAnswerSubmit = (submitted: FractionPair) => {
    if (!currentTask || evaluation) return;

    const result = evaluateAnswer(currentTask, submitted);
    setEvaluation(result);

    const record: AttemptRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      ruleId: currentTask.ruleId,
      level: currentTask.level,
      isCorrect: result.isCorrect,
      errorCategory: result.errorCategory,
      headline: result.headline,
      guidance: result.guidance,
    };

    setSessionAttempts((prev) => [record, ...prev]);
    onRecordAttempt(record);

    if (result.isCorrect) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setMissStreak(0);

      if (adaptiveMode && nextStreak > 0 && nextStreak % 2 === 0 && currentLevel < 6) {
        const upgraded = (currentLevel + 1) as DifficultyLevel;
        setCurrentLevel(upgraded);
        setLevelTransitionMsg(
          `Sværhedsgraden øges til ${LEVEL_LABELS[upgraded].name}.`
        );
      } else {
        setLevelTransitionMsg(null);
      }
    } else {
      setStreak(0);
      const nextMiss = missStreak + 1;
      setMissStreak(nextMiss);

      if (adaptiveMode && nextMiss >= 2 && currentLevel > 1) {
        const downgraded = (currentLevel - 1) as DifficultyLevel;
        setCurrentLevel(downgraded);
        setMissStreak(0);
        setLevelTransitionMsg(
          `Vi justerer et trin ned til ${LEVEL_LABELS[downgraded].name}, så du kan få ro på reglen.`
        );
      } else {
        setLevelTransitionMsg(null);
      }
    }
  };

  const handleNextTask = () => {
    setEvaluation(null);
    setLevelTransitionMsg(null);
    setCurrentTask(generateTask(selectedRules, currentLevel, false));
  };

  const sessionSummary = useMemo(
    () => summarizeSessionErrors(sessionAttempts),
    [sessionAttempts]
  );

  if (phase === 'menu') {
    return (
      <div className="space-y-4">
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-[#D9E2EC]">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#002B49]">
              Vælg brøkregneregler at træne
            </h1>
            <p className="text-sm text-[#52667A]">
              Stigende sværhedsgrad fra positive heltal over negative tal og nul til kommatal — med fejlopsummering efter hver opgave.
            </p>
          </div>

          <button
            type="button"
            onClick={() => startSession(selectedRules, startingLevel)}
            disabled={selectedRules.length === 0}
            className="px-5 py-2.5 text-sm font-semibold bg-[#002B49] text-white rounded-lg hover:bg-[#003D66] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <span>Start træning ({selectedRules.length} {selectedRules.length === 1 ? 'regel' : 'regler'})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 bg-[#EAF2FA] p-1 rounded-lg border border-[#D9E2EC]">
            <button
              type="button"
              onClick={() => onChangeSelectedRules([195, 196, 197, 198, 199, 200, 201])}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedRules.length === 7
                  ? 'bg-white text-[#002B49] shadow-sm'
                  : 'text-[#52667A] hover:text-[#0F2942]'
              }`}
            >
              Alle 7 regler
            </button>
            <button
              type="button"
              onClick={() => onChangeSelectedRules([195, 196])}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedRules.length === 2 &&
                selectedRules.includes(195) &&
                selectedRules.includes(196)
                  ? 'bg-white text-[#002B49] shadow-sm'
                  : 'text-[#52667A] hover:text-[#0F2942]'
              }`}
            >
              Plus & minus (195–196)
            </button>
            <button
              type="button"
              onClick={() => onChangeSelectedRules([197, 198, 201])}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedRules.length === 3 &&
                selectedRules.includes(197) &&
                selectedRules.includes(198) &&
                selectedRules.includes(201)
                  ? 'bg-white text-[#002B49] shadow-sm'
                  : 'text-[#52667A] hover:text-[#0F2942]'
              }`}
            >
              Gange & dividere (197, 198, 201)
            </button>
            <button
              type="button"
              onClick={() => onChangeSelectedRules([199, 200])}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedRules.length === 2 &&
                selectedRules.includes(199) &&
                selectedRules.includes(200)
                  ? 'bg-white text-[#002B49] shadow-sm'
                  : 'text-[#52667A] hover:text-[#0F2942]'
              }`}
            >
              Forlæng & forkort (199–200)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
            <label className="inline-flex items-center gap-2 text-[#0F2942]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#2E5A88]" />
              <span className="font-medium">Startniveau:</span>
              <select
                value={startingLevel}
                onChange={(e) => setStartingLevel(Number(e.target.value) as DifficultyLevel)}
                className="bg-white border border-[#D9E2EC] rounded-lg px-2.5 py-1 text-xs sm:text-sm font-medium text-[#002B49] focus:outline-none focus:ring-2 focus:ring-[#2E5A88]"
              >
                {([1, 2, 3, 4, 5, 6] as DifficultyLevel[]).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {LEVEL_LABELS[lvl].name}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[#0F2942]">
              <input
                type="checkbox"
                checked={adaptiveMode}
                onChange={(e) => setAdaptiveMode(e.target.checked)}
                className="w-4 h-4 accent-[#002B49] rounded"
              />
              <span className="font-medium">Automatisk sværhedsgrad</span>
            </label>
          </div>
        </div>

        {/* 4-column grid so all 7 rules + quick info card fit cleanly in 2 rows on MacBook Pro */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {RULES_DATA.map((rule) => {
            const isSelected = selectedRules.includes(rule.id);
            const stats = progress.masteryByRule[rule.id];
            const accuracy =
              stats && stats.attempts > 0
                ? Math.round((stats.correct / stats.attempts) * 100)
                : null;

            return (
              <div
                key={rule.id}
                onClick={() => toggleRule(rule.id)}
                role="checkbox"
                aria-checked={isSelected}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    toggleRule(rule.id);
                  }
                }}
                className={`group cursor-pointer rounded-xl border p-3.5 transition-colors flex flex-col justify-between gap-2.5 bg-white ${
                  isSelected
                    ? 'border-[#002B49] ring-1 ring-[#002B49]'
                    : 'border-[#D9E2EC] hover:border-[#94A3B8]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-[11px] font-medium text-[#52667A]">
                        Regel ({rule.id})
                        <span aria-hidden="true"> · </span>
                        {accuracy !== null ? `${accuracy}% (${stats.attempts})` : 'Ny'}
                      </p>
                      <h2 className="text-sm font-semibold text-[#002B49] leading-snug line-clamp-2 min-h-[2.4rem]">
                        {rule.officialTitle}
                      </h2>
                    </div>

                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isSelected
                          ? 'bg-[#002B49] border-[#002B49] text-white'
                          : 'bg-white border-[#CBD5E1]'
                      }`}
                      aria-hidden="true"
                    >
                      {isSelected && (
                        <svg viewBox="0 0 16 16" className="w-3 h-3 fill-current">
                          <path d="M13.485 3.929a1 1 0 0 1 .086 1.412l-6 6.75a1 1 0 0 1-1.454.043l-3.25-3.25a1 1 0 1 1 1.414-1.414l2.5 2.5 5.292-5.955a1 1 0 0 1 1.412-.086z" />
                        </svg>
                      )}
                    </span>
                  </div>

                  <div className="py-2 px-3 rounded-lg bg-[#F6F8FB] flex items-center justify-center min-h-[54px] text-[#0F2942]">
                    <RuleFormulaDisplay ruleId={rule.id} size="sm" />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#EDF2F7] text-[11px]">
                  <span className="text-[#52667A] font-mono-tabular">
                    Niv. {stats?.highestLevel ?? 1}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenFormulaRule(rule.id);
                    }}
                    className="font-medium text-[#2E5A88] hover:text-[#002B49] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Formel</span>
                  </button>
                </div>
              </div>
            );
          })}

          {/* 8th Grid Slot: Difficulty Progression & Quick Launch Card */}
          <div className="rounded-xl border border-[#D9E2EC] bg-[#EAF2FA] p-3.5 flex flex-col justify-between gap-2.5">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-[#2E5A88]">
                Adaptiv trinplan
              </p>
              <h2 className="text-sm font-bold text-[#002B49]">
                6 niveauer i stigende sværhedsgrad
              </h2>
              <p className="text-xs text-[#0F2942] leading-relaxed">
                1. Positive heltal · 2. Større tal · 3. Negative tal · 4. Nul · 5. Kommatal · 6. Ekspert
              </p>
            </div>
            <button
              type="button"
              onClick={() => startSession(selectedRules, startingLevel)}
              disabled={selectedRules.length === 0}
              className="w-full py-2 px-3 text-xs font-semibold bg-[#002B49] text-white rounded-lg hover:bg-[#003D66] transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <span>Begynd træning nu</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Training Stage — engineered to fit cleanly in ~700px MacBook Pro viewport
  const activeRuleMeta = currentTask ? RULES_BY_ID[currentTask.ruleId] : null;

  return (
    <div className="space-y-3.5">
      {/* Unified Compact Header + 6-Level Bar */}
      <div className="bg-white border border-[#D9E2EC] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setPhase('menu')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E5A88] hover:text-[#002B49] transition-colors whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Regelvalg</span>
          </button>

          <div className="h-4 w-px bg-[#D9E2EC] hidden sm:block" aria-hidden="true" />

          <div className="flex items-center gap-2 text-xs text-[#52667A]">
            <TrendingUp className="w-3.5 h-3.5 text-[#16794B]" />
            <span className="font-mono-tabular">
              Stime: <strong className="text-[#002B49]">{streak}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              Opgave {sessionAttempts.length + (evaluation ? 0 : 1)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {([1, 2, 3, 4, 5, 6] as DifficultyLevel[]).map((lvl) => {
            const isCurrent = lvl === currentLevel;
            const isPassed = lvl < currentLevel;
            const shortLvl = LEVEL_LABELS[lvl].name.replace(`Niveau ${lvl} · `, '');
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setCurrentLevel(lvl);
                  setStreak(0);
                  setMissStreak(0);
                  setEvaluation(null);
                  setLevelTransitionMsg(null);
                  setCurrentTask(generateTask(selectedRules, lvl, false));
                }}
                title={LEVEL_LABELS[lvl].description}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isCurrent
                    ? 'bg-[#002B49] border-[#002B49] text-white'
                    : isPassed
                    ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#166534]'
                    : 'bg-[#F6F8FB] border-[#D9E2EC] text-[#52667A] hover:border-[#94A3B8]'
                }`}
              >
                <span className="font-mono-tabular">{lvl}.</span> {shortLvl}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Main Interactive Stage */}
        <div className="lg:col-span-8 bg-white border border-[#D9E2EC] rounded-xl p-5 space-y-4">
          {currentTask && activeRuleMeta && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EDF2F7]">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-[#52667A]">
                    Regel ({currentTask.ruleId}) · {activeRuleMeta.officialTitle} · {LEVEL_LABELS[currentTask.level].name}
                  </p>
                  <h2 className="text-lg font-bold text-[#002B49]">
                    {currentTask.prompt}
                    {currentTask.subPrompt && (
                      <span className="text-xs font-normal text-[#52667A] ml-2">
                        ({currentTask.subPrompt})
                      </span>
                    )}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenFormulaRule(currentTask.ruleId)}
                  className="text-xs font-medium text-[#2E5A88] hover:text-[#002B49] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Se formel</span>
                </button>
              </div>

              <div className="py-3.5 px-4 rounded-xl bg-[#F6F8FB] flex items-center justify-center min-h-[88px]">
                <TaskExpression operands={currentTask.operands} size="lg" />
              </div>

              {!evaluation ? (
                <FractionInput
                  onSubmit={handleAnswerSubmit}
                  requireDenominator={currentTask.requireExactForm}
                />
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
                    <div
                      className={`md:col-span-7 rounded-xl border p-4 space-y-2 ${
                        evaluation.isCorrect
                          ? 'bg-[#ECFDF3] border-[#86EFAC]'
                          : 'bg-[#FEF2F2] border-[#FECACA]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2">
                          {evaluation.isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-[#16794B] shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#52667A]">
                              {evaluation.isCorrect ? 'Korrekt' : 'Fejl opdaget'}
                            </div>
                            <h3
                              className={`text-sm font-bold ${
                                evaluation.isCorrect ? 'text-[#14532D]' : 'text-[#7F1D1D]'
                              }`}
                            >
                              {evaluation.headline}
                            </h3>
                          </div>
                        </div>

                        <div className="text-right shrink-0 flex items-center gap-3 text-xs">
                          <div>
                            <span className="text-[#52667A] block">Dit svar</span>
                            <span className="font-semibold text-[#0F2942]">
                              <FractionPairDisplay fraction={evaluation.submitted} size="sm" />
                            </span>
                          </div>
                          {!evaluation.isCorrect && (
                            <div>
                              <span className="text-[#52667A] block">Facit</span>
                              <span className="font-semibold text-[#14532D]">
                                <FractionPairDisplay fraction={evaluation.expectedDisplay} size="sm" />
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-[#0F2942] leading-relaxed">
                        <RichMathText text={evaluation.explanation} />
                      </p>
                      <p className="text-xs font-medium text-[#002B49] pt-1.5 border-t border-black/10">
                        Vejledning: <RichMathText text={evaluation.guidance} />
                      </p>
                    </div>

                    <div className="md:col-span-5 rounded-xl border border-[#E2E8F0] bg-[#F6F8FB] p-4 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <h4 className="text-xs font-bold text-[#002B49]">
                          Løsning trin for trin
                        </h4>
                        <ol className="space-y-1 text-xs text-[#52667A] list-decimal list-inside">
                          {evaluation.steps.map((step, idx) => (
                            <li key={idx} className="leading-snug">
                              <RichMathText text={step} />
                            </li>
                          ))}
                        </ol>
                      </div>

                      <button
                        type="button"
                        onClick={handleNextTask}
                        autoFocus
                        className="w-full px-4 py-2 text-xs font-semibold bg-[#002B49] text-white rounded-lg hover:bg-[#003D66] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <span>Næste opgave</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {levelTransitionMsg && (
                    <div className="rounded-lg bg-[#EAF2FA] border border-[#BDD5EA] px-3.5 py-2 text-xs font-medium text-[#002B49]">
                      {levelTransitionMsg}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Diagnostic Error Summary & Guidance Deck */}
        <aside className="lg:col-span-4 bg-white border border-[#D9E2EC] rounded-xl p-4 sm:p-5 space-y-3.5">
          <div className="pb-2.5 border-b border-[#EDF2F7] flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-bold text-[#002B49]">
              Fejlopsummering og vejledning
            </h3>
            <span className="text-[11px] text-[#52667A]">Denne runde</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="py-2 px-1 rounded-lg bg-[#F6F8FB]">
              <div className="text-base font-bold font-mono-tabular text-[#002B49]">
                {sessionSummary.total}
              </div>
              <div className="text-[11px] text-[#52667A]">Opgaver</div>
            </div>
            <div className="py-2 px-1 rounded-lg bg-[#F6F8FB]">
              <div className="text-base font-bold font-mono-tabular text-[#16794B]">
                {sessionSummary.correct}
              </div>
              <div className="text-[11px] text-[#52667A]">Rigtige</div>
            </div>
            <div className="py-2 px-1 rounded-lg bg-[#F6F8FB]">
              <div className="text-base font-bold font-mono-tabular text-[#002B49]">
                {sessionSummary.accuracy}%
              </div>
              <div className="text-[11px] text-[#52667A]">Træfsikker</div>
            </div>
          </div>

          <p className="text-xs text-[#0F2942] leading-relaxed bg-[#EAF2FA] rounded-lg p-3">
            <RichMathText text={sessionSummary.overallRecommendation} />
          </p>

          {sessionSummary.topErrors.length > 0 && (
            <div className="space-y-2 pt-1 border-t border-[#EDF2F7]">
              <h4 className="text-[11px] font-semibold text-[#52667A]">
                Typiske fejl i denne runde
              </h4>
              <ul className="space-y-2 max-h-36 overflow-y-auto pr-1">
                {sessionSummary.topErrors.map((err) => (
                  <li
                    key={err.category}
                    className="pb-2 border-b border-[#EDF2F7] last:border-b-0 last:pb-0 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#B91C1C]">
                      <span className="truncate">{ERROR_CATEGORY_LABELS[err.category]}</span>
                      <span className="font-mono-tabular shrink-0">{err.count}×</span>
                    </div>
                    <p className="text-[11px] text-[#52667A] leading-snug">
                      <RichMathText text={err.advice} />
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {sessionAttempts.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-[#EDF2F7]">
              <h4 className="text-[11px] font-semibold text-[#52667A]">
                Seneste svar
              </h4>
              <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                {sessionAttempts.slice(0, 6).map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between gap-2 text-xs py-1 border-b border-[#F1F5F9] last:border-b-0"
                  >
                    <span className="text-[#0F2942] truncate">
                      Regel ({att.ruleId}) · Niv. {att.level}
                    </span>
                    <span
                      className={`font-medium shrink-0 ${
                        att.isCorrect ? 'text-[#16794B]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {att.isCorrect ? 'Rigtig' : 'Fejl'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
