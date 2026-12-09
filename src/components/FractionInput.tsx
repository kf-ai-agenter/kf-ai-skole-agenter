import React, { useRef, useState } from 'react';
import { FractionPair } from '../types/fractions';
import { parseDanishNumber } from '../utils/mathEngine';

interface FractionInputProps {
  onSubmit: (fraction: FractionPair) => void;
  disabled?: boolean;
  submitLabel?: string;
  requireDenominator?: boolean;
}

export const FractionInput: React.FC<FractionInputProps> = ({
  onSubmit,
  disabled = false,
  submitLabel = 'Tjek svar',
  requireDenominator = false,
}) => {
  const [numText, setNumText] = useState('');
  const [denText, setDenText] = useState('');
  const [activeField, setActiveField] = useState<'num' | 'den'>('num');
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  const numRef = useRef<HTMLInputElement>(null);
  const denRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;

    const parsedNum = parseDanishNumber(numText);
    if (parsedNum === null) {
      setValidationMsg('Skriv et gyldigt tal i tælleren (fx 3, -5 eller 1,5).');
      numRef.current?.focus();
      return;
    }

    let parsedDen: number | null = 1;
    if (denText.trim() !== '') {
      parsedDen = parseDanishNumber(denText);
      if (parsedDen === null) {
        setValidationMsg('Skriv et gyldigt tal i nævneren.');
        denRef.current?.focus();
        return;
      }
    } else if (requireDenominator) {
      setValidationMsg('Skriv også nævneren (fx 1 hvis det er et heltal).');
      denRef.current?.focus();
      return;
    }

    setValidationMsg(null);
    onSubmit({ num: parsedNum, den: parsedDen });
    setNumText('');
    setDenText('');
  };

  const insertToken = (token: string) => {
    if (disabled) return;
    if (activeField === 'num') {
      if (token === '-') {
        setNumText((prev) => (prev.startsWith('-') ? prev.slice(1) : `-${prev}`));
      } else {
        setNumText((prev) => `${prev}${token}`);
      }
      numRef.current?.focus();
    } else {
      if (token === '-') {
        setDenText((prev) => (prev.startsWith('-') ? prev.slice(1) : `-${prev}`));
      } else {
        setDenText((prev) => `${prev}${token}`);
      }
      denRef.current?.focus();
    }
  };

  const handleNumKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === '/') {
      e.preventDefault();
      denRef.current?.focus();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col items-center gap-3">
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="flex flex-col items-center gap-1.5 bg-[#F6F8FB] border border-[#D9E2EC] rounded-xl px-5 py-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-[#52667A] w-12 text-right">
              Tæller
            </span>
            <input
              ref={numRef}
              type="text"
              inputMode="decimal"
              aria-label="Tæller"
              value={numText}
              onFocus={() => setActiveField('num')}
              onChange={(e) => {
                setNumText(e.target.value);
                if (validationMsg) setValidationMsg(null);
              }}
              onKeyDown={handleNumKeyDown}
              disabled={disabled}
              placeholder="fx 5 eller -3"
              autoFocus
              className="w-36 text-center font-mono-tabular text-lg font-medium py-1.5 px-2.5 bg-white border border-[#CBD5E1] rounded-lg text-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#2E5A88] focus:border-[#002B49] disabled:opacity-60"
            />
          </div>

          <div className="flex items-center gap-2 w-full">
            <span className="w-12" aria-hidden="true" />
            <div className="w-36 h-0.5 bg-[#002B49]" aria-hidden="true" />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-[#52667A] w-12 text-right">
              Nævner
            </span>
            <input
              ref={denRef}
              type="text"
              inputMode="decimal"
              aria-label="Nævner"
              value={denText}
              onFocus={() => setActiveField('den')}
              onChange={(e) => {
                setDenText(e.target.value);
                if (validationMsg) setValidationMsg(null);
              }}
              disabled={disabled}
              placeholder={requireDenominator ? 'Nævner' : 'Tom = 1'}
              className="w-36 text-center font-mono-tabular text-lg font-medium py-1.5 px-2.5 bg-white border border-[#CBD5E1] rounded-lg text-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#2E5A88] focus:border-[#002B49] disabled:opacity-60"
            />
          </div>
        </div>

        <div className="flex sm:flex-col items-center gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => insertToken('-')}
              disabled={disabled}
              className="px-2.5 py-1.5 text-xs font-mono-tabular font-medium bg-white border border-[#D9E2EC] text-[#0F2942] rounded-lg hover:bg-[#EAF2FA] transition-colors whitespace-nowrap shrink-0"
              title="Skift fortegn (+/−)"
            >
              +/−
            </button>
            <button
              type="button"
              onClick={() => insertToken(',')}
              disabled={disabled}
              className="px-2.5 py-1.5 text-xs font-mono-tabular font-medium bg-white border border-[#D9E2EC] text-[#0F2942] rounded-lg hover:bg-[#EAF2FA] transition-colors whitespace-nowrap shrink-0"
              title="Indsæt decimalkomma"
            >
              Komma (,)
            </button>
          </div>
          <button
            type="submit"
            disabled={disabled}
            className="w-full px-6 py-2.5 text-sm font-semibold bg-[#002B49] text-white rounded-lg hover:bg-[#003D66] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#002B49] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {submitLabel}
          </button>
        </div>
      </div>

      {validationMsg && (
        <p className="text-xs font-medium text-[#B91C1C]" role="alert">
          {validationMsg}
        </p>
      )}

      <p className="text-[11px] text-[#52667A] text-center">
        Tryk <span className="font-mono-tabular font-medium">/</span> for at hoppe til nævneren ·{' '}
        <span className="font-mono-tabular font-medium">Enter</span> for at aflevere
      </p>
    </form>
  );
};
