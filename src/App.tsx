import React, { useState } from 'react';
import { AttemptRecord, RuleId } from './types/fractions';
import {
  clearStoredProgress,
  getInitialProgress,
  recordAttemptInProgress,
  saveProgress,
  StoredProgress,
} from './utils/storage';
import { PracticeView } from './components/PracticeView';
import { QuizView } from './components/QuizView';
import { DuelView } from './components/DuelView';
import { FormulaBookView } from './components/FormulaBookView';
import { ProgressModal } from './components/ProgressModal';

type AppTab = 'practice' | 'quiz' | 'duel' | 'formulas';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('practice');
  const [selectedRules, setSelectedRules] = useState<RuleId[]>([
    195, 196, 197, 198, 199, 200, 201,
  ]);
  const [focusedFormulaRule, setFocusedFormulaRule] = useState<RuleId | null>(null);
  const [autoStartSignal, setAutoStartSignal] = useState(0);
  const [progress, setProgress] = useState<StoredProgress>(() => getInitialProgress());
  const [showProgressModal, setShowProgressModal] = useState(false);

  const handleRecordAttempt = (attempt: AttemptRecord) => {
    setProgress((prev) => recordAttemptInProgress(prev, attempt));
  };

  const handleSaveSoloBest = (score: number) => {
    setProgress((prev) => {
      const next = { ...prev, bestSoloScore: score };
      saveProgress(next);
      return next;
    });
  };

  const handleOpenFormulaRule = (ruleId: RuleId) => {
    setFocusedFormulaRule(ruleId);
    setActiveTab('formulas');
  };

  const handleTrainSpecificRules = (rules: RuleId[]) => {
    setSelectedRules(rules);
    setActiveTab('practice');
    setAutoStartSignal((s) => s + 1);
  };

  const handleResetProgress = () => {
    setProgress(clearStoredProgress());
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB] text-[#0F2942]">
      {/* Compact 3-zone top bar for MacBook Pro viewport efficiency */}
      <header className="bg-white border-b border-[#D9E2EC] shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('practice');
            }}
            className="text-base font-bold tracking-tight text-[#002B49] whitespace-nowrap shrink-0"
          >
            GladGym BrøkTræner
          </a>

          <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto" aria-label="Hovednavigation">
            <button
              type="button"
              onClick={() => setActiveTab('practice')}
              className={`text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'practice'
                  ? 'border-[#002B49] text-[#002B49] font-semibold'
                  : 'border-transparent text-[#52667A] hover:text-[#002B49]'
              }`}
            >
              Træning
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quiz')}
              className={`text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'quiz'
                  ? 'border-[#002B49] text-[#002B49] font-semibold'
                  : 'border-transparent text-[#52667A] hover:text-[#002B49]'
              }`}
            >
              Quiz
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('duel')}
              className={`text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'duel'
                  ? 'border-[#002B49] text-[#002B49] font-semibold'
                  : 'border-transparent text-[#52667A] hover:text-[#002B49]'
              }`}
            >
              Dyst
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('formulas')}
              className={`text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'formulas'
                  ? 'border-[#002B49] text-[#002B49] font-semibold'
                  : 'border-transparent text-[#52667A] hover:text-[#002B49]'
              }`}
            >
              Formelsamling
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setShowProgressModal(true)}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#002B49] rounded-lg hover:bg-[#003D66] transition-colors whitespace-nowrap shrink-0"
            >
              Min oversigt
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-4">
        {activeTab === 'practice' && (
          <PracticeView
            selectedRules={selectedRules}
            onChangeSelectedRules={setSelectedRules}
            progress={progress}
            onRecordAttempt={handleRecordAttempt}
            onOpenFormulaRule={handleOpenFormulaRule}
            autoStartSignal={autoStartSignal}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizView
            initialRules={selectedRules}
            onRecordAttempt={handleRecordAttempt}
            onTrainWeakRules={handleTrainSpecificRules}
          />
        )}

        {activeTab === 'duel' && (
          <DuelView
            initialRules={selectedRules}
            bestSoloScore={progress.bestSoloScore}
            onSaveSoloBest={handleSaveSoloBest}
            onRecordAttempt={handleRecordAttempt}
          />
        )}

        {activeTab === 'formulas' && (
          <FormulaBookView
            focusedRuleId={focusedFormulaRule}
            onTrainRule={(id) => handleTrainSpecificRules([id])}
          />
        )}
      </main>

      <ProgressModal
        open={showProgressModal}
        onClose={() => setShowProgressModal(false)}
        progress={progress}
        onResetProgress={handleResetProgress}
      />
    </div>
  );
}
