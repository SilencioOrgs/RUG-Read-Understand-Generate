import React from 'react';

interface StackedFractionProps {
  lhs?: string;
  num?: string;
  den?: string;
  expression?: string;
  stacked?: boolean;
  highlightResult?: string;
  className?: string;
}

export const StackedMath: React.FC<StackedFractionProps> = ({
  lhs,
  num,
  den,
  expression,
  stacked = true,
  highlightResult,
  className = '',
}) => {
  return (
    <div className={`font-display text-math-display text-ink flex items-center flex-wrap gap-xs ${className}`}>
      {lhs && (
        <>
          <span className={lhs === ' ' ? 'opacity-0 select-none' : ''}>{lhs}</span>
          <span>=</span>
        </>
      )}

      {num !== undefined && den !== undefined ? (
        stacked ? (
          <span className="inline-flex flex-col items-center align-middle mx-xs leading-tight">
            <span className="px-xs border-b border-ink pb-1 text-center">{num}</span>
            <span className="px-xs pt-1 text-center">{den}</span>
          </span>
        ) : (
          <span className="font-mono text-meta">
            ({num}) / ({den})
          </span>
        )
      ) : null}

      {expression && <span>{expression}</span>}

      {highlightResult && (
        <>
          <span>=</span>
          <span className="px-sm py-xs bg-green-pale rounded-sm font-mono text-meta font-semibold text-ink tabular-nums">
            {highlightResult}
          </span>
        </>
      )}
    </div>
  );
};
