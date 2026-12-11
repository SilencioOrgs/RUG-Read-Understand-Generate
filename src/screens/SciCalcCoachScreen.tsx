import React, { useState } from 'react';
import { motion } from 'motion/react';
import { CalculatorModel, WorkedExample } from '../types';
import { StackedMath } from '../components/StackedMath';

interface SciCalcCoachScreenProps {
  example: WorkedExample;
  calculatorModel: CalculatorModel;
  onChangeModel: (model: CalculatorModel) => void;
  degRadAlert: boolean;
  stackedFractions: boolean;
  onBackToChat: () => void;
}

export const SciCalcCoachScreen: React.FC<SciCalcCoachScreenProps> = ({
  example,
  calculatorModel,
  onChangeModel,
  degRadAlert,
  stackedFractions,
  onBackToChat,
}) => {
  const [activeKeyIdx, setActiveKeyIdx] = useState<number>(example.calcKeys.length - 1);

  const models: CalculatorModel[] = ['Casio fx-991ES PLUS', 'Canon F-789SGA', 'v2 Preview'];

  const degInstruction =
    calculatorModel === 'Canon F-789SGA'
      ? 'Press DRG until D appears on screen before entering sin(30°).'
      : 'Press SHIFT → MODE → 3 before entering sin(30°).';

  const partialOutput =
    activeKeyIdx >= example.calcKeys.length - 1
      ? example.calcOutput
      : example.calcKeys.slice(0, activeKeyIdx + 1).join('');

  return (
    <div className="h-full w-full bg-surface relative overflow-hidden flex flex-col justify-between">
      {/* Background Solved Engineering Problem (Scrollable if short viewport) */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-md pt-lg pb-md flex flex-col gap-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-sm">
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={onBackToChat}
              aria-label="Go back"
              className="w-9 h-9 rounded-pill bg-card border border-edge flex items-center justify-center shrink-0 text-ink hover:bg-surface transition-colors cursor-pointer"
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </motion.button>
            <span className="font-wordmark text-wordmark text-ink">RUG</span>
          </div>
          <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink">
            {example.title.split(':')[0]}
          </span>
        </div>

        <div className="bg-card border border-hairline rounded-lg p-md flex flex-col gap-sm">
          <span className="font-caption text-caption text-ink2">Governing Substitution</span>
          <div className="font-display text-math-display text-ink flex items-center gap-xs">
            <span>{example.calcExpression}</span>
          </div>
          {example.calcSecondaryExpression && (
            <StackedMath
              lhs={example.calcSecondaryExpression.lhs}
              num={example.calcSecondaryExpression.num}
              den={example.calcSecondaryExpression.den}
              stacked={stackedFractions}
            />
          )}
        </div>
      </div>

      {/* Frosted Scientific Calculator Keystroke Coach Drawer */}
      <motion.section
        initial={{ y: 36, opacity: 0.8 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
        aria-label="Scientific Calculator Keystroke Coach"
        className="relative z-20 shrink-0 bg-card/95 backdrop-blur-xl border-t border-card ring-1 ring-line rounded-t-xl px-md pt-sm pb-lg shadow-sm flex flex-col gap-md"
      >
        <div className="w-10 h-1 bg-edge rounded-pill mx-auto" aria-hidden="true" />

        <div className="flex items-center justify-between gap-sm">
          <h1 className="font-title text-card-title text-ink">Sci-Calc Coach</h1>
          <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-purple-pale text-ink">
            Emulator v2
          </span>
        </div>

        {/* Touch-Friendly Model Pills (Zero native scrollbar) */}
        <div className="flex items-center gap-xs overflow-x-auto no-scrollbar py-0.5">
          {models.map((m) => {
            const active = calculatorModel === m;
            const label = m === 'Casio fx-991ES PLUS' ? 'Casio fx-991ES' : m;
            return (
              <motion.button
                key={m}
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={() => onChangeModel(m)}
                className={`h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-night text-night-foreground'
                    : m === 'v2 Preview'
                      ? 'bg-purple-pale text-ink'
                      : 'bg-card text-ink border border-edge hover:bg-surface'
                }`}
              >
                {label}
              </motion.button>
            );
          })}
        </div>

        {/* Amber DEG Mode Reminder Banner */}
        {degRadAlert && (
          <div className="bg-yellow-pale rounded-md px-md py-sm flex items-center gap-sm">
            <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-card text-ink">
              DEG Mode
            </span>
            <p className="font-caption text-caption text-ink">{degInstruction}</p>
          </div>
        )}

        {/* Dark Monospace Keycap Sequence Card */}
        <div className="bg-calc-shell text-calc-ink border border-calc-border rounded-lg p-md flex flex-col gap-md font-mono">
          <div className="flex items-center justify-between border-b border-calc-border pb-sm">
            <span className="font-mono text-caption text-calc-muted">KEYSTROKE SEQUENCE</span>
            <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-calc-well text-calc-lcd">
              {calculatorModel === 'v2 Preview' ? 'MATH IO' : 'DEG MATH'}
            </span>
          </div>

          {/* Visual Interactive Keycaps */}
          <div className="flex flex-wrap items-center gap-xs">
            {example.calcKeys.map((keyLabel, idx) => {
              const isEquals = keyLabel === '=';
              const isTrig = ['sin', 'cos', 'tan', '∫dx', 'ALPHA'].includes(keyLabel);
              const isCurrent = idx === activeKeyIdx;
              return (
                <motion.button
                  key={`${keyLabel}-${idx}`}
                  whileTap={{ scale: 0.9 }}
                  type="button"
                  onClick={() => setActiveKeyIdx(idx)}
                  className={`px-sm py-xs rounded-sm text-mono transition-colors cursor-pointer ${
                    isEquals
                      ? 'bg-orange text-[#121211] font-bold'
                      : isCurrent
                        ? 'bg-calc-well border border-orange text-orange'
                        : isTrig
                          ? 'bg-calc-well border border-purple text-purple'
                          : 'bg-calc-well border border-calc-border text-calc-ink'
                  }`}
                >
                  {keyLabel}
                </motion.button>
              );
            })}
          </div>

          {/* Exact Screen Output */}
          <div className="bg-calc-well rounded-md p-sm flex items-center justify-between border border-calc-border">
            <span className="font-caption text-caption text-calc-muted">OUTPUT</span>
            <span className="font-mono text-section-title text-calc-lcd tabular-nums">
              {partialOutput}
            </span>
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onBackToChat}
          className="w-full h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
        >
          <span>Back to Tutor Chat</span>
        </motion.button>
      </motion.section>
    </div>
  );
};
