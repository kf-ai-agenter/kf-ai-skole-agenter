import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { RULES_BY_ID, RULES_DATA } from '../data/rules';
import { RuleId } from '../types/fractions';
import { RichMathText, RuleFormulaDisplay } from './MathDisplay';

interface FormulaBookViewProps {
  focusedRuleId: RuleId | null;
  onTrainRule: (ruleId: RuleId) => void;
}

export const FormulaBookView: React.FC<FormulaBookViewProps> = ({
  focusedRuleId,
  onTrainRule,
}) => {
  const [selectedRuleId, setSelectedRuleId] = useState<RuleId>(focusedRuleId ?? 195);

  useEffect(() => {
    if (focusedRuleId) {
      setSelectedRuleId(focusedRuleId);
    }
  }, [focusedRuleId]);

  const activeRule = RULES_BY_ID[selectedRuleId];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#D9E2EC]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#002B49]">
            Formelsamling · Brøkregler (195)–(201)
          </h1>
          <p className="text-xs sm:text-sm text-[#52667A]">
            Vælg en regel i oversigten til venstre for at se forklaring, faldgruber og to gennemregnede eksempler.
          </p>
        </div>
      </div>

      {/* Master-Detail Split Layout fitting cleanly inside a single MacBook Pro viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Compact Reference Sheet Table */}
        <section className="lg:col-span-5 bg-white border border-[#D9E2EC] rounded-xl overflow-hidden">
          <div className="bg-[#BDD5EA] px-4 py-2.5 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#002B49]">Brøkregler</h2>
            <span className="text-[11px] font-medium text-[#002B49]">Klik for detaljer</span>
          </div>
          <div className="divide-y divide-[#EDF2F7]">
            {RULES_DATA.map((rule) => {
              const isSelected = rule.id === selectedRuleId;
              return (
                <button
                  key={rule.id}
                  type="button"
                  onClick={() => setSelectedRuleId(rule.id)}
                  className={`w-full text-left px-4 py-2.5 transition-colors flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#EAF2FA] text-[#002B49]'
                      : 'hover:bg-[#F6F8FB] text-[#0F2942]'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[11px] font-mono-tabular text-[#52667A]">
                      ({rule.id})
                    </div>
                    <div
                      className={`text-xs sm:text-sm leading-snug ${
                        isSelected ? 'font-bold text-[#002B49]' : 'font-medium'
                      }`}
                    >
                      {rule.officialTitle}
                    </div>
                  </div>
                  <div className="shrink-0 text-[#002B49]">
                    <RuleFormulaDisplay ruleId={rule.id} size="sm" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Active Rule Explanation + 2 Worked Examples */}
        <article className="lg:col-span-7 bg-white border border-[#D9E2EC] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EDF2F7]">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-[#2E5A88] font-mono-tabular">
                Regel ({activeRule.id})
              </div>
              <h2 className="text-xl font-bold text-[#002B49]">
                {activeRule.officialTitle}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onTrainRule(activeRule.id)}
              className="px-4 py-2 text-xs font-semibold bg-[#002B49] text-white rounded-lg hover:bg-[#003D66] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>Træn regel ({activeRule.id})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="px-5 py-3 rounded-xl bg-[#EAF2FA] text-[#002B49] flex items-center justify-center shrink-0">
              <RuleFormulaDisplay ruleId={activeRule.id} size="md" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xs font-bold text-[#002B49] inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#2E5A88]" />
                <span>Forklaring</span>
              </h3>
              <p className="text-xs sm:text-sm text-[#0F2942] leading-relaxed">
                <RichMathText text={activeRule.explanation} />
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-[#FFFBEB] border border-[#FDE68A] px-4 py-2.5">
            <p className="text-xs text-[#78350F] leading-relaxed">
              <strong className="text-[#92400E]">Pas på typisk fejl: </strong>
              <RichMathText text={activeRule.watchOut} />
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            {activeRule.examples.map((ex, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-[#F6F8FB] border border-[#E2E8F0] p-3.5 space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-[#52667A]">
                    {ex.title} · {ex.tag}
                  </div>

                  <div className="py-2 px-3 rounded-lg bg-white border border-[#E2E8F0] space-y-1.5 font-math">
                    <div className="text-sm text-[#002B49]">
                      <RichMathText text={ex.expressionLatexLike.left} />
                    </div>
                    {ex.expressionLatexLike.steps.map((st, sIdx) => (
                      <div key={sIdx} className="text-xs sm:text-sm text-[#52667A]">
                        <RichMathText text={st} />
                      </div>
                    ))}
                    <div className="text-sm font-semibold text-[#16794B] pt-1 border-t border-[#F1F5F9]">
                      = <RichMathText text={ex.expressionLatexLike.result} />
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-[#52667A] leading-snug">
                  <RichMathText text={ex.note} />
                </p>
              </div>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
};
