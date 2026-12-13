import React from 'react';
import { motion } from 'motion/react';
import { CalculatorModel, WorkedExample } from '../types';
import { StackedMath } from '../components/StackedMath';
import { ScientificCalculator } from '../components/ScientificCalculator';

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
  const degInstruction =
    calculatorModel === 'Canon F-789SGA'
      ? 'Press DRG until DEG appears on the LCD before entering trig functions.'
      : 'Confirm DEG is active on the top LCD bar before entering sin/cos/tan.';

  return (
    <div className="h-full w-full bg-surface relative overflow-hidden flex flex-col">
      {/* Frosted Fixed Topbar */}
      <header className="relative z-20 shrink-0 min-h-[60px] flex items-center justify-between gap-sm px-md py-3 rug-glass-bar border-b">
        <div className="flex items-center gap-sm min-w-0">
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={onBackToChat}
            aria-label="Go back"
            className="w-9 h-9 rounded-pill rug-glass-card border border-edge/70 flex items-center justify-center shrink-0 text-ink hover:bg-surface/80 transition-colors cursor-pointer"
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
          <h1 className="font-title text-section-title text-ink truncate">Sci-Calc Coach</h1>
        </div>
        <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink">
          {example.title.split(':')[0]}
        </span>
      </header>

      {/* Scrollable Governing Equation + Live Interactive Casio/Canon Hardware Calculator */}
      <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-md pt-md pb-lg flex flex-col gap-md">
        <div className="rug-glass-card border rounded-lg p-md flex flex-col gap-sm">
          <span className="font-caption text-caption text-ink2">Governing Substitution</span>
          <div className="font-display text-math-display text-ink flex items-center gap-xs break-all">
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

        {degRadAlert && (
          <div className="bg-yellow-pale rounded-md px-md py-sm flex items-center gap-sm">
            <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-card text-ink">
              DEG Mode
            </span>
            <p className="font-caption text-caption text-ink">{degInstruction}</p>
          </div>
        )}

        <ScientificCalculator
          calculatorModel={calculatorModel}
          onChangeCalculatorModel={onChangeModel}
        />

        <motion.button
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onBackToChat}
          className="w-full h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
        >
          <span>Back to Tutor Chat</span>
        </motion.button>
      </main>
    </div>
  );
};
