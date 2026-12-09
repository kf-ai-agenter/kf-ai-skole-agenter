import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
  Trophy,
  Users,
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

interface DuelViewProps {
  initialRules: RuleId[];
  bestSoloScore: number;
  onSaveSoloBest: (score: number) => void;
  onRecordAttempt: (attempt: AttemptRecord) => void;
}

interface DuelPlayerState {
  id: number;
  name: string;
  score: number;
  streak: number;
  attempts: AttemptRecord[];
}

export const DuelView: React.FC<DuelViewProps> = ({
  initialRules,
  bestSoloScore,
  onSaveSoloBest,
  onRecordAttempt,
}) => {
  const [phase, setPhase] = useState<'setup' | 'handover' | 'turn' | 'podium'>('setup');
  const [playerCount, setPlayerCount] = useState<1 | 2 | 3>(2);
  const [playerNames, setPlayerNames] = useState<[string, string, string]>([
    'Elev 1',
    'Elev 2',
    'Elev 3',
  ]);
  const [selectedRules, setSelectedRules] = useState<RuleId[]>(initialRules);
  const [roundsTotal, setRoundsTotal] = useState<5 | 7 | 10>(5);
  const [answerFormat, setAnswerFormat] = useState<'mc' | 'input'>('mc');

  const [players, setPlayers] = useState<DuelPlayerState[]>([]);
  const [currentRound, setCurrentRound] = useState(1);
  const [currentPlayerIdx, setCurrentPlayerIdx] = useState(0);
  const [currentTask, setCurrentTask] = useState<FractionTask | null>(null);
  const [turnEval, setTurnEval] = useState<{
    res: EvaluationResult;
    pointsEarned: number;
    timeSec: number;
  } | null>(null);
  const [turnStartMs, setTurnStartMs] = useState(0);
  const [turnElapsedSec, setTurnElapsedSec] = useState(0);
  const [activePodiumTab, setActivePodiumTab] = useState(0);

  useEffect(() => {
    if (phase !== 'turn' || turnEval !== null) return;
    const id = window.setInterval(() => {
      setTurnElapsedSec(Math.floor((Date.now() - turnStartMs) / 1000));
    }, 250);
    return () => window.clearInterval(id);
  }, [phase, turnEval, turnStartMs]);

  const toggleRule = (id: RuleId) => {
    if (selectedRules.includes(id)) {
      if (selectedRules.length === 1) return;
      setSelectedRules(selectedRules.filter((r) => r !== id));
    } else {
      setSelectedRules([...selectedRules, id].sort((a, b) => a - b));
    }
  };

  const levelForRound = (round: number, total: number): DifficultyLevel => {
    const ratio = (round - 1) / Math.max(1, total - 1);
    return Math.min(6, Math.max(1, Math.floor(ratio * 5.99) + 1)) as DifficultyLevel;
  };

  const startDuel = () => {
    const initialPlayers: DuelPlayerState[] = Array.from({ length: playerCount }, (_, idx) => ({
      id: idx,
      name: playerNames[idx].trim() || `Elev ${idx + 1}`,
      score: 0,
      streak: 0,
      attempts: [],
    }));
    setPlayers(initialPlayers);
    setCurrentRound(1);
    setCurrentPlayerIdx(0);
    setTurnEval(null);

    if (playerCount === 1) {
      beginTurn(1, 0);
    } else {
      setPhase('handover');
    }
  };

  const beginTurn = (roundNum: number, _playerIdx: number) => {
    const lvl = levelForRound(roundNum, roundsTotal);
    const pool = selectedRules.length > 0 ? selectedRules : ([195, 196, 197, 198, 199, 200, 201] as RuleId[]);
    const task = generateTask(pool, lvl, answerFormat === 'mc');
    setCurrentTask(task);
    setTurnEval(null);
    setTurnStartMs(Date.now());
    setTurnElapsedSec(0);
    setPhase('turn');
  };

  const handleTurnSubmit = (submitted: FractionPair) => {
    if (!currentTask || turnEval) return;
    const elapsedMs = Date.now() - turnStartMs;
    const elapsedS = Math.round(elapsedMs / 100) / 10;
    const res = evaluateAnswer(currentTask, submitted);

    const activePlayer = players[currentPlayerIdx];
    const nextStreak = res.isCorrect ? activePlayer.streak + 1 : 0;
    const speedBonus = res.isCorrect
      ? Math.max(0, Math.round(50 - elapsedS * 3))
      : 0;
    const streakBonus = res.isCorrect && nextStreak > 1 ? (nextStreak - 1) * 20 : 0;
    const pointsEarned = res.isCorrect ? 100 + speedBonus + streakBonus : 0;

    const record: AttemptRecord = {
      id: `duel-${Date.now()}-${currentPlayerIdx}`,
      timestamp: Date.now(),
      ruleId: currentTask.ruleId,
      level: currentTask.level,
      isCorrect: res.isCorrect,
      errorCategory: res.errorCategory,
      headline: res.headline,
      guidance: res.guidance,
      timeMs: elapsedMs,
    };

    onRecordAttempt(record);

    setPlayers((prev) =>
      prev.map((p, idx) =>
        idx === currentPlayerIdx
          ? {
              ...p,
              score: p.score + pointsEarned,
              streak: nextStreak,
              attempts: [...p.attempts, record],
            }
          : p
      )
    );

    setTurnEval({ res, pointsEarned, timeSec: elapsedS });
  };

  const advanceTurn = () => {
    const nextPlayer = currentPlayerIdx + 1;
    if (nextPlayer < players.length) {
      setCurrentPlayerIdx(nextPlayer);
      setPhase('handover');
    } else if (currentRound < roundsTotal) {
      const nextRound = currentRound + 1;
      setCurrentRound(nextRound);
      setCurrentPlayerIdx(0);
      if (players.length === 1) {
        beginTurn(nextRound, 0);
      } else {
        setPhase('handover');
      }
    } else {
      if (players.length === 1 && players[0].score > bestSoloScore) {
        onSaveSoloBest(players[0].score);
      }
      setActivePodiumTab(0);
      setPhase('podium');
    }
  };

  if (phase === 'setup') {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="pb-3 border-b border-[#D9E2EC]">
          <h1 className="text-2xl font-bold tracking-tight text-[#002B49]">
            Dyst mod hinanden (1–3 elever)
          </h1>
          <p className="text-xs sm:text-sm text-[#52667A]">
            Dyst alene mod din egen rekord eller 2–3 elever på samme enhed med point for rigtige svar, hurtighed og stimer.
          </p>
        </div>

        <div className="bg-white border border-[#D9E2EC] rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-5 space-y-1.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-[#002B49]">1. Antal deltagere</h2>
                {playerCount === 1 && bestSoloScore > 0 && (
                  <span className="text-[11px] font-medium text-[#16794B] font-mono-tabular">
                    Rekord: {bestSoloScore} p
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setPlayerCount(cnt)}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                      playerCount === cnt
                        ? 'bg-[#002B49] border-[#002B49] text-white'
                        : 'bg-[#F6F8FB] border-[#D9E2EC] text-[#0F2942] hover:border-[#94A3B8]'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>{cnt === 1 ? '1 elev' : `${cnt} elever`}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {Array.from({ length: playerCount }, (_, idx) => (
                <label key={idx} className="space-y-1">
                  <span className="text-[11px] font-medium text-[#52667A]">
                    Navn på elev {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={playerNames[idx]}
                    maxLength={20}
                    onChange={(e) => {
                      const next = [...playerNames] as [string, string, string];
                      next[idx] = e.target.value;
                      setPlayerNames(next);
                    }}
                    className="w-full px-3 py-1.5 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#2E5A88]"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-[#EDF2F7]">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-[#002B49]">2. Vælg regler til dysten</h2>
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
                        : 'bg-[#F6F8FB] border-[#D9E2EC] text-[#52667A]'
                    }`}
                  >
                    <span className="truncate">
                      ({r.id}) {r.shortTitle}
                    </span>
                    <span className="text-[11px] font-mono-tabular shrink-0">
                      {active ? 'Valgt' : '+'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 pt-4 border-t border-[#EDF2F7]">
            <div className="flex flex-wrap items-center gap-6">
              <div className="space-y-1.5">
                <h2 className="text-xs font-bold text-[#002B49]">3. Antal runder</h2>
                <div className="flex gap-1.5">
                  {([5, 7, 10] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRoundsTotal(r)}
                      className={`px-3 py-1.5 text-xs font-mono-tabular font-medium rounded-lg border transition-colors ${
                        roundsTotal === r
                          ? 'bg-[#002B49] border-[#002B49] text-white'
                          : 'bg-white border-[#D9E2EC] text-[#0F2942]'
                      }`}
                    >
                      {r} runder
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-xs font-bold text-[#002B49]">4. Svarform</h2>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAnswerFormat('mc')}
                    className={`py-1.5 px-3 text-xs font-medium rounded-lg border transition-colors ${
                      answerFormat === 'mc'
                        ? 'bg-[#002B49] border-[#002B49] text-white'
                        : 'bg-white border-[#D9E2EC] text-[#0F2942]'
                    }`}
                  >
                    Multiple choice
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnswerFormat('input')}
                    className={`py-1.5 px-3 text-xs font-medium rounded-lg border transition-colors ${
                      answerFormat === 'input'
                        ? 'bg-[#002B49] border-[#002B49] text-white'
                        : 'bg-white border-[#D9E2EC] text-[#0F2942]'
                    }`}
                  >
                    Skriv brøk
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={startDuel}
              className="px-6 py-2.5 text-sm font-semibold bg-[#002B49] text-white rounded-lg hover:bg-[#003D66] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>Start dyst</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'handover') {
    const activePlayer = players[currentPlayerIdx];
    const roundLvl = levelForRound(currentRound, roundsTotal);

    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {players.map((p, idx) => (
            <div
              key={p.id}
              className={`rounded-xl border p-3.5 bg-white flex items-center justify-between ${
                idx === currentPlayerIdx
                  ? 'border-[#002B49] ring-1 ring-[#002B49]'
                  : 'border-[#D9E2EC]'
              }`}
            >
              <div>
                <div className="text-sm font-bold text-[#002B49]">{p.name}</div>
                <div className="text-xs text-[#52667A] font-mono-tabular">
                  Stime: {p.streak} · {p.attempts.filter((a) => a.isCorrect).length}/{p.attempts.length}
                </div>
              </div>
              <div className="text-lg font-bold font-mono-tabular text-[#002B49]">
                {p.score} p
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white border border-[#D9E2EC] rounded-xl p-8 text-center space-y-5">
          <p className="text-xs font-medium text-[#2E5A88]">
            Runde {currentRound} af {roundsTotal} · {LEVEL_LABELS[roundLvl].name}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#002B49]">
            Nu er det {activePlayer.name}s tur
          </h2>
          <p className="text-sm text-[#52667A] max-w-md mx-auto">
            Overdrag skærmen til {activePlayer.name}. Uret starter først, når du trykker på knappen nedenfor.
          </p>
          <div>
            <button
              type="button"
              onClick={() => beginTurn(currentRound, currentPlayerIdx)}
              autoFocus
              className="px-6 py-2.5 text-sm font-semibold bg-[#002B49] text-white rounded-lg hover:bg-[#003D66] transition-colors inline-flex items-center gap-2"
            >
              <span>Start {activePlayer.name}s opgave</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'turn' && currentTask) {
    const activePlayer = players[currentPlayerIdx];
    const ruleMeta = RULES_BY_ID[currentTask.ruleId];

    return (
      <div className="max-w-3xl mx-auto space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs sm:text-sm text-[#52667A]">
            <span className="font-bold text-[#002B49]">{activePlayer.name}</span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono-tabular">
              Runde {currentRound}/{roundsTotal}
            </span>
            <span aria-hidden="true"> · </span>
            <span>{LEVEL_LABELS[currentTask.level].name}</span>
          </div>

          <div className="flex items-center gap-4 text-xs sm:text-sm font-mono-tabular text-[#002B49]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#2E5A88]" />
              <span>{turnElapsedSec}s</span>
            </span>
            <span className="font-semibold">{activePlayer.score} point</span>
          </div>
        </div>

        <div className="bg-white border border-[#D9E2EC] rounded-xl p-5 space-y-4">
          <div className="space-y-0.5 pb-3 border-b border-[#EDF2F7]">
            <p className="text-xs font-medium text-[#52667A]">
              Regel ({currentTask.ruleId}) · {ruleMeta.officialTitle}
            </p>
            <h2 className="text-lg font-bold text-[#002B49]">{currentTask.prompt}</h2>
          </div>

          <div className="py-4 px-4 rounded-xl bg-[#F6F8FB] flex items-center justify-center min-h-[92px]">
            <TaskExpression operands={currentTask.operands} size="lg" />
          </div>

          {!turnEval ? (
            answerFormat === 'mc' && currentTask.choices ? (
              <div className="grid grid-cols-2 gap-3">
                {currentTask.choices.map((choice, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleTurnSubmit(choice)}
                    className="py-3 px-4 rounded-xl border border-[#D9E2EC] bg-white hover:bg-[#EAF2FA] hover:border-[#002B49] transition-colors flex items-center justify-center min-h-[64px]"
                  >
                    <FractionPairDisplay
                      fraction={choice}
                      size="md"
                      collapseOne={!currentTask.requireExactForm}
                    />
                  </button>
                ))}
              </div>
            ) : (
              <FractionInput
                onSubmit={handleTurnSubmit}
                requireDenominator={currentTask.requireExactForm}
                submitLabel="Lås svar"
              />
            )
          ) : (
            <div className="space-y-3">
              <div
                className={`rounded-xl border p-4 space-y-2 ${
                  turnEval.res.isCorrect
                    ? 'bg-[#ECFDF3] border-[#86EFAC]'
                    : 'bg-[#FEF2F2] border-[#FECACA]'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    {turnEval.res.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-[#16794B] shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0" />
                    )}
                    <h3
                      className={`text-sm font-bold ${
                        turnEval.res.isCorrect ? 'text-[#14532D]' : 'text-[#7F1D1D]'
                      }`}
                    >
                      {turnEval.res.isCorrect
                        ? `Korrekt! +${turnEval.pointsEarned} point (${turnEval.timeSec}s)`
                        : `Fejl: ${turnEval.res.headline}`}
                    </h3>
                  </div>

                  {!turnEval.res.isCorrect && (
                    <div className="text-right shrink-0">
                      <span className="text-[11px] text-[#52667A] block">Facit</span>
                      <span className="font-semibold text-[#14532D]">
                        <FractionPairDisplay fraction={turnEval.res.expectedDisplay} size="sm" />
                      </span>
                    </div>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-[#0F2942]">
                  <RichMathText text={turnEval.res.explanation} />
                </p>
                <p className="text-xs sm:text-sm font-medium text-[#002B49]">
                  Vejledning: <RichMathText text={turnEval.res.guidance} />
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={advanceTurn}
                  autoFocus
                  className="px-5 py-2 text-sm font-semibold bg-[#002B49] text-white rounded-lg hover:bg-[#003D66] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>
                    {currentPlayerIdx + 1 < players.length
                      ? `Videre til ${players[currentPlayerIdx + 1].name}`
                      : currentRound < roundsTotal
                      ? `Næste runde (${currentRound + 1}/${roundsTotal})`
                      : 'Se slutstilling'}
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

  // Podium Phase — compact 2-column layout for MacBook Pro viewport
  const ranked = [...players].sort((a, b) => b.score - a.score);
  const selectedPodiumPlayer = players[activePodiumTab] ?? ranked[0];
  const selectedSummary = summarizeSessionErrors(selectedPodiumPlayer.attempts);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#D9E2EC]">
        <div>
          <p className="text-xs font-medium text-[#2E5A88]">Dyst afsluttet</p>
          <h1 className="text-2xl font-bold text-[#002B49]">
            {players.length === 1
              ? `Slutresultat: ${ranked[0].score} point`
              : `Vinder: ${ranked[0].name} (${ranked[0].score} point)`}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setPhase('setup')}
          className="px-4 py-2 text-xs sm:text-sm font-semibold bg-[#002B49] text-white rounded-lg hover:bg-[#003D66] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Ny dyst</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-3">
          {ranked.map((p, idx) => {
            const correctCnt = p.attempts.filter((a) => a.isCorrect).length;
            return (
              <div
                key={p.id}
                className={`rounded-xl border p-4 bg-white flex items-center justify-between gap-4 ${
                  idx === 0 ? 'border-[#002B49] ring-1 ring-[#002B49]' : 'border-[#D9E2EC]'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52667A]">
                    {idx === 0 && <Trophy className="w-4 h-4 text-[#B45309]" />}
                    <span>{idx === 0 ? '1. plads' : `${idx + 1}. plads`}</span>
                  </div>
                  <div className="text-lg font-bold text-[#002B49]">{p.name}</div>
                  <div className="text-xs text-[#52667A] font-mono-tabular">
                    {correctCnt} af {p.attempts.length} rigtige
                  </div>
                </div>
                <div className="text-2xl font-bold font-mono-tabular text-[#002B49]">
                  {p.score} p
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-7 bg-white border border-[#D9E2EC] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EDF2F7]">
            <h2 className="text-base font-bold text-[#002B49]">
              Personlig fejlopsummering og vejledning
            </h2>
            {players.length > 1 && (
              <div className="flex items-center gap-1 p-1 bg-[#F6F8FB] rounded-lg border border-[#D9E2EC]">
                {players.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActivePodiumTab(idx)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      activePodiumTab === idx
                        ? 'bg-white text-[#002B49] shadow-sm'
                        : 'text-[#52667A] hover:text-[#0F2942]'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <p className="text-xs sm:text-sm text-[#0F2942] bg-[#EAF2FA] rounded-lg p-3.5">
            <span className="font-semibold">{selectedPodiumPlayer.name}: </span>
            <RichMathText text={selectedSummary.overallRecommendation} />
          </p>

          {selectedSummary.topErrors.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
              {selectedSummary.topErrors.map((err) => (
                <div
                  key={err.category}
                  className="border border-[#FECACA] bg-[#FEF2F2] rounded-lg p-3 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#7F1D1D]">
                    <span>{ERROR_CATEGORY_LABELS[err.category]}</span>
                    <span className="font-mono-tabular">{err.count}×</span>
                  </div>
                  <p className="text-xs text-[#0F2942] leading-snug">
                    <RichMathText text={err.advice} />
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm font-medium text-[#16794B]">
              Ingen fejl registreret for {selectedPodiumPlayer.name} i denne dyst!
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
