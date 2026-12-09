import React from 'react';
import { FractionPair, RuleId, TaskOperands } from '../types/fractions';
import { formatNumberDa } from '../utils/mathEngine';

interface FractionViewProps {
  num: string | number;
  den: string | number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  italicVars?: boolean;
}

export const FractionView: React.FC<FractionViewProps> = ({
  num,
  den,
  size = 'md',
  italicVars = false,
}) => {
  const numStr = typeof num === 'number' ? formatNumberDa(num) : num;
  const denStr = typeof den === 'number' ? formatNumberDa(den) : den;

  const sizeClasses =
    size === 'lg'
      ? 'text-2xl sm:text-3xl px-2'
      : size === 'md'
      ? 'text-lg sm:text-xl px-1.5'
      : size === 'sm'
      ? 'text-sm px-1'
      : 'text-[0.82em] px-0.5 mx-0.5 leading-none';

  const padClasses =
    size === 'lg'
      ? 'py-1'
      : size === 'xs'
      ? 'py-[1px] px-1'
      : 'py-0.5';

  return (
    <span
      className={`inline-flex flex-col items-center justify-center align-middle font-math leading-tight ${sizeClasses} ${
        italicVars ? 'italic' : ''
      }`}
    >
      <span className={`px-1.5 ${padClasses} border-b border-current text-center`}>
        {numStr}
      </span>
      <span className={`px-1.5 ${padClasses} text-center`}>{denStr}</span>
    </span>
  );
};

export const CompoundFractionView: React.FC<{
  a: string | number;
  b: string | number;
  c: string | number;
  d: string | number;
  size?: 'xs' | 'sm' | 'md';
  italicVars?: boolean;
}> = ({ a, b, c, d, size = 'sm', italicVars = false }) => {
  const innerSize = size === 'md' ? 'sm' : 'xs';
  return (
    <span className="inline-flex flex-col items-center justify-center align-middle mx-0.5">
      <span className="px-1.5 pb-0.5 border-b border-current">
        <FractionView num={a} den={b} size={innerSize} italicVars={italicVars} />
      </span>
      <span className="px-1.5 pt-0.5">
        <FractionView num={c} den={d} size={innerSize} italicVars={italicVars} />
      </span>
    </span>
  );
};

/**
 * Parses text containing [[num|den]] or [[div|a|b|c|d]] tokens and renders
 * every fraction with a real horizontal fraction bar (never a slash).
 */
export const RichMathText: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => {
  const parts = text.split(/(\[\[[^\]]+\]\])/g);

  return (
    <span className={`inline leading-[2.1] ${className}`}>
      {parts.map((part, idx) => {
        if (part.startsWith('[[') && part.endsWith(']]')) {
          const inner = part.slice(2, -2);
          const segments = inner.split('|');
          if (segments[0] === 'div' && segments.length === 5) {
            return (
              <CompoundFractionView
                key={idx}
                a={segments[1]}
                b={segments[2]}
                c={segments[3]}
                d={segments[4]}
                size="xs"
              />
            );
          }
          if (segments.length === 2) {
            return (
              <FractionView
                key={idx}
                num={segments[0]}
                den={segments[1]}
                size="xs"
              />
            );
          }
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
};

export const FractionPairDisplay: React.FC<{
  fraction: FractionPair;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  collapseOne?: boolean;
}> = ({ fraction, size = 'md', collapseOne = false }) => {
  if (collapseOne && fraction.den === 1) {
    return (
      <span
        className={`font-math inline-flex items-center ${
          size === 'lg' ? 'text-2xl sm:text-3xl' : size === 'sm' ? 'text-sm' : 'text-lg'
        }`}
      >
        {formatNumberDa(fraction.num)}
      </span>
    );
  }
  return <FractionView num={fraction.num} den={fraction.den} size={size} />;
};

export const TaskExpression: React.FC<{
  operands: TaskOperands;
  size?: 'md' | 'lg';
}> = ({ operands, size = 'lg' }) => {
  const opClass =
    size === 'lg'
      ? 'text-2xl sm:text-3xl font-math mx-2.5 text-[#0F2942]'
      : 'text-lg font-math mx-1.5 text-[#0F2942]';

  const numTextClass =
    size === 'lg' ? 'text-2xl sm:text-3xl font-math' : 'text-lg font-math';

  switch (operands.kind) {
    case 'add_same':
      return (
        <div className="inline-flex items-center flex-wrap justify-center gap-y-2">
          <FractionView num={operands.a} den={operands.c} size={size} />
          <span className={opClass}>+</span>
          <FractionView num={operands.b} den={operands.c} size={size} />
          <span className={opClass}>=</span>
          <span className={`${numTextClass} text-[#52667A]`}>?</span>
        </div>
      );

    case 'sub_same':
      return (
        <div className="inline-flex items-center flex-wrap justify-center gap-y-2">
          <FractionView num={operands.a} den={operands.c} size={size} />
          <span className={opClass}>−</span>
          <FractionView num={operands.b} den={operands.c} size={size} />
          <span className={opClass}>=</span>
          <span className={`${numTextClass} text-[#52667A]`}>?</span>
        </div>
      );

    case 'mul_scalar':
      return (
        <div className="inline-flex items-center flex-wrap justify-center gap-y-2">
          <span className={numTextClass}>
            {operands.a < 0
              ? `(${formatNumberDa(operands.a)})`
              : formatNumberDa(operands.a)}
          </span>
          <span className={opClass}>·</span>
          <FractionView num={operands.b} den={operands.c} size={size} />
          <span className={opClass}>=</span>
          <span className={`${numTextClass} text-[#52667A]`}>?</span>
        </div>
      );

    case 'mul_fracs':
      return (
        <div className="inline-flex items-center flex-wrap justify-center gap-y-2">
          <FractionView num={operands.a} den={operands.b} size={size} />
          <span className={opClass}>·</span>
          <FractionView num={operands.c} den={operands.d} size={size} />
          <span className={opClass}>=</span>
          <span className={`${numTextClass} text-[#52667A]`}>?</span>
        </div>
      );

    case 'extend':
      return (
        <div className="inline-flex items-center flex-wrap justify-center gap-y-2">
          <FractionView num={operands.a} den={operands.b} size={size} />
          <span className={opClass}>=</span>
          <span className="inline-flex flex-col items-center font-math text-lg sm:text-xl px-2 text-[#2E5A88]">
            <span className="border-b border-[#2E5A88] px-2 py-0.5">
              {formatNumberDa(operands.a)} · {operands.c < 0 ? `(${formatNumberDa(operands.c)})` : formatNumberDa(operands.c)}
            </span>
            <span className="px-2 py-0.5">
              {formatNumberDa(operands.b)} · {operands.c < 0 ? `(${formatNumberDa(operands.c)})` : formatNumberDa(operands.c)}
            </span>
          </span>
          <span className={opClass}>=</span>
          <span className={`${numTextClass} text-[#52667A]`}>?</span>
        </div>
      );

    case 'reduce':
      return (
        <div className="inline-flex items-center flex-wrap justify-center gap-y-2">
          <FractionView num={operands.a} den={operands.b} size={size} />
          <span className={opClass}>=</span>
          <span className={`${numTextClass} text-[#52667A]`}>?</span>
        </div>
      );

    case 'div_fracs':
      return (
        <div className="inline-flex items-center flex-wrap justify-center gap-y-2">
          <span className="inline-flex flex-col items-center justify-center align-middle">
            <span className="px-3 pb-1.5 border-b-2 border-[#0F2942]">
              <FractionView
                num={operands.a}
                den={operands.b}
                size={size === 'lg' ? 'md' : 'sm'}
              />
            </span>
            <span className="px-3 pt-1.5">
              <FractionView
                num={operands.c}
                den={operands.d}
                size={size === 'lg' ? 'md' : 'sm'}
              />
            </span>
          </span>
          <span className={opClass}>=</span>
          <span className={`${numTextClass} text-[#52667A]`}>?</span>
        </div>
      );
  }
};

export const RuleFormulaDisplay: React.FC<{
  ruleId: RuleId;
  size?: 'sm' | 'md';
}> = ({ ruleId, size = 'md' }) => {
  const fSize = size === 'sm' ? 'sm' : 'md';
  const eqClass = size === 'sm' ? 'mx-1.5 text-sm font-math' : 'mx-2 text-lg font-math';
  const varClass = size === 'sm' ? 'text-sm font-math italic' : 'text-lg font-math italic';

  switch (ruleId) {
    case 195:
      return (
        <span className="inline-flex items-center">
          <FractionView num="a" den="c" size={fSize} italicVars />
          <span className={eqClass}>+</span>
          <FractionView num="b" den="c" size={fSize} italicVars />
          <span className={eqClass}>=</span>
          <FractionView num="a + b" den="c" size={fSize} italicVars />
        </span>
      );
    case 196:
      return (
        <span className="inline-flex items-center">
          <FractionView num="a" den="c" size={fSize} italicVars />
          <span className={eqClass}>−</span>
          <FractionView num="b" den="c" size={fSize} italicVars />
          <span className={eqClass}>=</span>
          <FractionView num="a − b" den="c" size={fSize} italicVars />
        </span>
      );
    case 197:
      return (
        <span className="inline-flex items-center">
          <span className={varClass}>a</span>
          <span className={eqClass}>·</span>
          <FractionView num="b" den="c" size={fSize} italicVars />
          <span className={eqClass}>=</span>
          <FractionView num="a · b" den="c" size={fSize} italicVars />
        </span>
      );
    case 198:
      return (
        <span className="inline-flex items-center">
          <FractionView num="a" den="b" size={fSize} italicVars />
          <span className={eqClass}>·</span>
          <FractionView num="c" den="d" size={fSize} italicVars />
          <span className={eqClass}>=</span>
          <FractionView num="a · c" den="b · d" size={fSize} italicVars />
        </span>
      );
    case 199:
      return (
        <span className="inline-flex items-center">
          <FractionView num="a" den="b" size={fSize} italicVars />
          <span className={eqClass}>=</span>
          <FractionView num="a · c" den="b · c" size={fSize} italicVars />
        </span>
      );
    case 200:
      return (
        <span className="inline-flex items-center">
          <FractionView num="a" den="b" size={fSize} italicVars />
          <span className={eqClass}>=</span>
          <FractionView num="a : c" den="b : c" size={fSize} italicVars />
        </span>
      );
    case 201:
      return (
        <span className="inline-flex items-center">
          <CompoundFractionView a="a" b="b" c="c" d="d" size={size === 'sm' ? 'sm' : 'md'} italicVars />
          <span className={eqClass}>=</span>
          <FractionView num="a · d" den="b · c" size={fSize} italicVars />
        </span>
      );
  }
};
