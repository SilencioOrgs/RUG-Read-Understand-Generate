import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PdfDocumentItem, SourceCitationRequest } from '../types';
import { StackedMath } from '../components/StackedMath';

interface TestMeScreenProps {
  pdf: PdfDocumentItem;
  stackedFractions: boolean;
  onBack: () => void;
  onOpenReviewer: () => void;
  onInspectSource: (citation: SourceCitationRequest) => void;
  onFinishSession: (result: {
    correctCount: number;
    totalCount: number;
    stepsVerified: number;
    totalSteps: number;
    firstMissedIndex: number | null;
  }) => void;
  reviewQuestionIndex?: number | null;
}

export const TestMeScreen: React.FC<TestMeScreenProps> = ({
  pdf,
  stackedFractions,
  onBack,
  onOpenReviewer,
  onInspectSource,
  onFinishSession,
  reviewQuestionIndex,
}) => {
  const questions = pdf.quizQuestions;
  const [currentIdx, setCurrentIdx] = useState<number>(reviewQuestionIndex ?? 0);
  const [selectedStepOpt, setSelectedStepOpt] = useState<'A' | 'B' | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

  const [correctCount, setCorrectCount] = useState(0);
  const [stepsVerifiedCount, setStepsVerifiedCount] = useState(0);
  const [firstMissedIndex, setFirstMissedIndex] = useState<number | null>(null);

  const q = questions[currentIdx] ?? questions[0];

  if (!q) {
    return (
      <div className="h-full w-full bg-surface flex flex-col items-center justify-center p-lg gap-md">
        <p className="font-body text-body text-ink2">No quiz questions available for this PDF yet.</p>
        <button
          type="button"
          onClick={onBack}
          className="h-10 px-4 text-meta font-semibold rounded-pill bg-night text-night-foreground cursor-pointer"
        >
          Back to Hub
        </button>
      </div>
    );
  }

  const isStepCorrect = selectedStepOpt === q.correctStepOption;
  const isFinalCorrect = selectedChoice === q.correctChoiceIndex;

  const handleCheckOrNext = () => {
    if (!checked) {
      if (selectedChoice === null) return;
      setChecked(true);
      if (selectedChoice === q.correctChoiceIndex) {
        setCorrectCount((c) => c + 1);
      } else if (firstMissedIndex === null) {
        setFirstMissedIndex(currentIdx);
      }
      if (isStepCorrect) {
        setStepsVerifiedCount((s) => s + 2);
      } else {
        setStepsVerifiedCount((s) => s + 1);
      }
      return;
    }

    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1);
      setSelectedStepOpt(null);
      setSelectedChoice(null);
      setChecked(false);
    } else {
      onFinishSession({
        correctCount,
        totalCount: questions.length,
        stepsVerified: stepsVerifiedCount,
        totalSteps: questions.length * 2,
        firstMissedIndex,
      });
    }
  };

  return (
    <div className="h-full w-full bg-surface relative overflow-hidden flex flex-col">
      {/* Subtle Blurred Pastel Orbs */}
      <div
        className="pointer-events-none absolute -top-10 right-0 w-48 h-48 rounded-pill bg-orange-pale blur-3xl opacity-45"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-24 -left-10 w-48 h-48 rounded-pill bg-purple-pale blur-3xl opacity-45"
        aria-hidden="true"
      />

      {/* Top Fixed Header */}
      <header className="relative z-20 shrink-0 min-h-[60px] flex flex-col justify-center gap-sm px-md py-3 bg-card/85 backdrop-blur-xl border-b border-hairline">
        <div className="flex items-center justify-between gap-sm">
          <div className="flex items-center gap-xs">
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={onBack}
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
            <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-orange-pale text-ink tabular-nums">
              Question {currentIdx + 1}/{questions.length}
            </span>
          </div>
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={onOpenReviewer}
            className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
          >
            <span>Formula Reviewer</span>
          </motion.button>
        </div>
      </header>

      {/* Main ScrollView */}
      <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-md pt-md pb-lg">
        <AnimatePresence mode="wait">
          <motion.div
            key={q.id}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col gap-md"
          >
            {/* Problem Card */}
            <article className="bg-card border border-hairline rounded-lg p-md flex flex-col gap-sm">
              <div className="flex items-center justify-between gap-xs">
                <span className="font-caption text-caption text-ink2 truncate">{q.sourceTag}</span>
                <div className="flex items-center gap-xs shrink-0">
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() =>
                      onInspectSource({
                        pageNumber: q.pageNumber ?? pdf.pages[0]?.pageNumber ?? 1,
                        claimLabel: q.sourceTag,
                        highlightText: q.sourceQuote,
                      })
                    }
                    className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-yellow-pale/85 text-ink border border-yellow/60 hover:bg-yellow-pale transition-colors cursor-pointer"
                    aria-label={`Verify question source on page ${q.pageNumber ?? pdf.pages[0]?.pageNumber ?? 1}`}
                  >
                    Verify · p. {q.pageNumber ?? pdf.pages[0]?.pageNumber ?? 1}
                  </motion.button>
                  <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink">
                    {q.subject}
                  </span>
                </div>
              </div>
              <h1 className="font-title text-section-title text-ink text-pretty">{q.prompt}</h1>
            </article>

            {/* Guided Step Check */}
            <section className="bg-card border border-hairline rounded-lg p-md flex flex-col gap-md">
              <h2 className="font-title text-section-title text-ink">Guided Step Check</h2>

              {/* Step 1 Verified */}
              <div className="bg-surface rounded-md p-sm border border-hairline flex items-center justify-between gap-sm">
                <div className="flex flex-col gap-xs">
                  <span className="font-caption text-caption text-ink2">{q.verifiedStepLabel}</span>
                  <span className="font-display text-meta text-ink tabular-nums">{q.verifiedStepMath}</span>
                </div>
                <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink">
                  Verified
                </span>
              </div>

              {/* Step 2 Stacked-Fraction Selector */}
              <div className="flex flex-col gap-sm">
                <p className="font-meta text-meta text-ink">{q.stepPrompt}</p>

                {(['A', 'B'] as const).map((optKey) => {
                  const opt = optKey === 'A' ? q.stepOptionA : q.stepOptionB;
                  const isSelected = selectedStepOpt === optKey;
                  const isRight = optKey === q.correctStepOption;

                  let cardClass = 'bg-surface border border-hairline hover:border-edge';
                  if (isSelected && isRight) {
                    cardClass = 'bg-green-pale/60 border border-green';
                  } else if (isSelected && !isRight) {
                    cardClass = 'bg-red-pale/55 border border-red';
                  }

                  return (
                    <motion.button
                      key={optKey}
                      whileTap={{ scale: 0.985 }}
                      type="button"
                      onClick={() => setSelectedStepOpt(optKey)}
                      className={`w-full text-left rounded-md p-sm flex items-center justify-between gap-sm transition-colors cursor-pointer ${cardClass}`}
                    >
                      <div className="flex items-center gap-xs">
                        <span className="font-body text-caption text-ink2 mr-xs">{optKey}</span>
                        <StackedMath
                          lhs={opt.lhs}
                          num={opt.num}
                          den={opt.den}
                          stacked={stackedFractions}
                        />
                      </div>
                      {isSelected && (
                        <motion.span
                          initial={{ scale: 0.85, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className={`h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 ${
                            isRight ? 'bg-green-pale text-ink' : 'bg-red-pale text-ink'
                          }`}
                        >
                          {isRight ? 'Verified' : 'Re-check'}
                        </motion.span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </section>

            {/* 2x2 Multiple-Choice Final Answer Pills */}
            <section className="bg-card border border-hairline rounded-lg p-md flex flex-col gap-sm">
              <h2 className="font-title text-section-title text-ink">Final Value</h2>
              <div className="grid grid-cols-2 gap-sm">
                {q.choices.map((choice, idx) => {
                  const active = selectedChoice === idx;
                  const isRight = idx === q.correctChoiceIndex;
                  let btnStyle = 'bg-surface text-ink border border-edge hover:bg-stone/60';
                  if (checked) {
                    if (isRight) btnStyle = 'bg-green-pale text-ink border border-green';
                    else if (active && !isRight) btnStyle = 'bg-red-pale text-ink border border-red';
                  } else if (active) {
                    btnStyle = 'bg-night text-night-foreground';
                  }

                  return (
                    <motion.button
                      key={choice}
                      whileTap={!checked ? { scale: 0.96 } : undefined}
                      type="button"
                      disabled={checked}
                      onClick={() => setSelectedChoice(idx)}
                      className={`h-10 px-3 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 font-mono tabular-nums transition-colors cursor-pointer ${btnStyle}`}
                    >
                      {choice}
                    </motion.button>
                  );
                })}
              </div>

              <AnimatePresence>
                {checked && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`rounded-md p-sm text-caption flex flex-col gap-xs ${
                      isFinalCorrect ? 'bg-green-pale/55 text-ink' : 'bg-red-pale/50 text-ink'
                    }`}
                  >
                    <div>
                      <strong>{isFinalCorrect ? 'Correct! ' : 'Missed: '}</strong>
                      {q.explanation}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onInspectSource({
                          pageNumber: q.pageNumber ?? pdf.pages[0]?.pageNumber ?? 1,
                          claimLabel: `Verify Answer · ${q.sourceTag}`,
                          highlightText: q.sourceQuote,
                        })
                      }
                      className="self-start font-caption text-[11px] font-semibold text-ink underline underline-offset-2 cursor-pointer"
                    >
                      Verify on PDF Page {q.pageNumber ?? pdf.pages[0]?.pageNumber ?? 1} →
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                whileTap={selectedChoice !== null ? { scale: 0.98 } : undefined}
                type="button"
                disabled={selectedChoice === null}
                onClick={handleCheckOrNext}
                className="w-full mt-xs h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground disabled:opacity-50 hover:bg-night2 transition-colors cursor-pointer"
              >
                <span>
                  {!checked
                    ? 'Check Final Answer'
                    : currentIdx < questions.length - 1
                      ? 'Next Question →'
                      : 'View Session Summary'}
                </span>
              </motion.button>
            </section>
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};
