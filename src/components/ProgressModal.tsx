import React from 'react';
import { Trash2, X } from 'lucide-react';
import { ERROR_CATEGORY_LABELS, RULES_DATA } from '../data/rules';
import { summarizeSessionErrors } from '../utils/errorAnalyzer';
import { StoredProgress } from '../utils/storage';
import { RichMathText } from './MathDisplay';

interface ProgressModalProps {
  open: boolean;
  onClose: () => void;
  progress: StoredProgress;
  onResetProgress: () => void;
}

export const ProgressModal: React.FC<ProgressModalProps> = ({
  open,
  onClose,
  progress,
  onResetProgress,
}) => {
  if (!open) return null;

  const summary = summarizeSessionErrors(progress.recentAttempts);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#002B49]/40 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="progress-modal-title"
    >
      <div className="bg-white border border-[#D9E2EC] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EDF2F7]">
          <div>
            <p className="text-xs font-medium text-[#2E5A88]">Elevoversigt</p>
            <h2 id="progress-modal-title" className="text-2xl font-bold text-[#002B49]">
              Din samlede fremgang og fejlprofil
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#52667A] hover:bg-[#F6F8FB] hover:text-[#002B49] transition-colors"
            aria-label="Luk oversigt"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg bg-[#F6F8FB] p-4">
            <div className="text-xs text-[#52667A]">Seneste opgaver</div>
            <div className="text-2xl font-bold font-mono-tabular text-[#002B49] mt-0.5">
              {summary.total}
            </div>
          </div>
          <div className="rounded-lg bg-[#F6F8FB] p-4">
            <div className="text-xs text-[#52667A]">Træfsikkerhed</div>
            <div className="text-2xl font-bold font-mono-tabular text-[#16794B] mt-0.5">
              {summary.accuracy}%
            </div>
          </div>
          <div className="rounded-lg bg-[#F6F8FB] p-4">
            <div className="text-xs text-[#52667A]">Solo-rekord (Dyst)</div>
            <div className="text-2xl font-bold font-mono-tabular text-[#002B49] mt-0.5">
              {progress.bestSoloScore} p
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-[#002B49]">Mestring pr. regel</h3>
          <div className="divide-y divide-[#EDF2F7] border border-[#E2E8F0] rounded-lg">
            {RULES_DATA.map((rule) => {
              const m = progress.masteryByRule[rule.id];
              const pct =
                m.attempts > 0 ? Math.round((m.correct / m.attempts) * 100) : 0;
              return (
                <div
                  key={rule.id}
                  className="px-4 py-3 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#002B49] truncate">
                      ({rule.id}) {rule.shortTitle}
                    </div>
                    <div className="text-xs text-[#52667A] font-mono-tabular">
                      Bedste niveau: {m.highestLevel} · {m.correct}/{m.attempts} rigtige
                    </div>
                  </div>
                  <div className="text-sm font-bold font-mono-tabular text-[#002B49] shrink-0">
                    {m.attempts > 0 ? `${pct}%` : '—'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {summary.topErrors.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-[#002B49]">
              Hyppigste fejl og vejledning
            </h3>
            <ul className="space-y-2">
              {summary.topErrors.map((err) => (
                <li
                  key={err.category}
                  className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs space-y-1"
                >
                  <div className="flex justify-between font-bold text-[#7F1D1D]">
                    <span>{ERROR_CATEGORY_LABELS[err.category]}</span>
                    <span className="font-mono-tabular">{err.count}×</span>
                  </div>
                  <p className="text-[#0F2942]">
                    <RichMathText text={err.advice} />
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-[#EDF2F7]">
          <button
            type="button"
            onClick={onResetProgress}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] hover:underline"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Nulstil gemt fremgang</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-semibold bg-[#002B49] text-white rounded-lg hover:bg-[#003D66] transition-colors"
          >
            Luk
          </button>
        </div>
      </div>
    </div>
  );
};
