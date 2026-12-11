import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookmarkedEquation, PdfDocumentItem, SourceCitationRequest } from '../types';
import { StackedMath } from '../components/StackedMath';
import { buildBookmarkFromFormula, createFormulaBookmarkId, isEquationBookmarked } from '../utils/bookmarks';

interface ReviewerScreenProps {
  pdf: PdfDocumentItem;
  stackedFractions: boolean;
  bookmarks: BookmarkedEquation[];
  onToggleBookmark: (item: BookmarkedEquation) => void;
  onBack: () => void;
  onQuizMe: () => void;
  onOpenSciCalcGuide: () => void;
  onInspectSource: (citation: SourceCitationRequest) => void;
  onOpenCheatSheet: () => void;
}

type ReviewerFilter = 'All Notes' | 'Equations' | 'Bookmarked' | 'Exam Traps' | 'Units Check';

export const ReviewerScreen: React.FC<ReviewerScreenProps> = ({
  pdf,
  stackedFractions,
  bookmarks,
  onToggleBookmark,
  onBack,
  onQuizMe,
  onOpenSciCalcGuide,
  onInspectSource,
  onOpenCheatSheet,
}) => {
  const [filter, setFilter] = useState<ReviewerFilter>('All Notes');
  const [activeTipId, setActiveTipId] = useState<string | null>(null);

  const tabs: ReviewerFilter[] = ['All Notes', 'Equations', 'Bookmarked', 'Exam Traps', 'Units Check'];

  const showEquations = filter === 'All Notes' || filter === 'Equations' || filter === 'Bookmarked';
  const showTraps = filter === 'All Notes' || filter === 'Exam Traps';
  const showUnits = filter === 'All Notes' || filter === 'Units Check';

  const displayedFormulas =
    filter === 'Bookmarked'
      ? pdf.formulas.filter((f) => isEquationBookmarked(bookmarks, createFormulaBookmarkId(pdf.id, f.id)))
      : pdf.formulas;

  const subjectBg =
    pdf.subjectColor === 'blue'
      ? 'bg-blue-pale'
      : pdf.subjectColor === 'purple'
        ? 'bg-purple-pale'
        : pdf.subjectColor === 'orange'
          ? 'bg-orange-pale'
          : 'bg-green-pale';

  return (
    <div className="h-full w-full bg-surface relative overflow-hidden flex flex-col">
      {/* Subtle Blurred Pastel Orbs */}
      <div
        className="pointer-events-none absolute -top-10 -left-10 w-48 h-48 rounded-pill bg-green-pale blur-3xl opacity-45"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-20 -right-10 w-48 h-48 rounded-pill bg-red-pale blur-3xl opacity-40"
        aria-hidden="true"
      />

      {/* Frosted Fixed Topbar */}
      <header className="relative z-20 shrink-0 min-h-[60px] flex items-center justify-between gap-sm px-md py-3 bg-card/85 backdrop-blur-xl border-b border-hairline">
        <div className="flex items-center gap-sm min-w-0">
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
          <div className="flex flex-col min-w-0">
            <span className="font-caption text-caption text-ink2 truncate">{pdf.chapterTitle}</span>
            <h1 className="font-title text-section-title text-ink truncate">{pdf.topicTitle}</h1>
          </div>
        </div>
        <span
          className={`h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 ${subjectBg} text-ink`}
        >
          {pdf.subject}
        </span>
      </header>

      {/* Main ScrollView */}
      <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar flex flex-col gap-md px-md pt-md pb-24">
        {/* Touch-Friendly Filter Chips (Zero native scrollbar) */}
        <div
          role="tablist"
          aria-label="Reviewer filters"
          className="flex items-center gap-xs overflow-x-auto no-scrollbar shrink-0 py-0.5"
        >
          {tabs.map((tab) => {
            const active = filter === tab;
            return (
              <motion.button
                key={tab}
                role="tab"
                aria-selected={active}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => setFilter(tab)}
                className={`relative z-0 h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-night-foreground' : 'bg-card text-ink2 border border-edge hover:bg-surface'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="reviewer-filter-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 bg-night rounded-pill z-0"
                  />
                )}
                <span className="relative z-10">{tab}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Governing Equations Card */}
        {showEquations && (
          <motion.article
            layout
            className="bg-card border border-hairline rounded-lg p-md flex flex-col gap-md"
          >
            <div className="flex items-center justify-between gap-xs">
              <h2 className="font-title text-card-title text-ink truncate">
                {filter === 'Bookmarked' ? 'Bookmarked Equations' : 'Governing Equations'}
              </h2>
              <div className="flex items-center gap-xs shrink-0">
                {bookmarks.length > 0 && (
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={onOpenCheatSheet}
                    aria-label="Open printable formula cheat sheet"
                    className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-surface border border-edge text-ink hover:bg-stone transition-colors cursor-pointer"
                  >
                    Cheat Sheet
                  </motion.button>
                )}
                <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-blue-pale text-ink tabular-nums">
                  {displayedFormulas.length} {displayedFormulas.length === 1 ? 'Formula' : 'Formulas'}
                </span>
              </div>
            </div>

            {displayedFormulas.length === 0 ? (
              <div className="bg-surface rounded-base p-md border border-dashed border-edge text-center flex flex-col items-center gap-xs">
                <span className="font-meta text-meta font-semibold text-ink">
                  No bookmarked equations in this chapter
                </span>
                <span className="font-caption text-caption text-ink2">
                  Switch to Equations and tap the bookmark button to save formulas for quick Study Hub access.
                </span>
              </div>
            ) : (
              displayedFormulas.map((formula) => {
                const tipOpen = activeTipId === formula.id;
                const pageNum = formula.pageNumber ?? pdf.pages[0]?.pageNumber ?? 1;
                const bookmarkId = createFormulaBookmarkId(pdf.id, formula.id);
                const bookmarked = isEquationBookmarked(bookmarks, bookmarkId);

                return (
                  <div
                    key={formula.id}
                    className="bg-surface rounded-base p-md flex flex-col gap-sm border border-hairline"
                  >
                    {/* Header Row: Formula Name + Actions */}
                    <div className="flex items-center justify-between gap-xs">
                      <span className="font-meta text-meta font-semibold text-ink truncate">
                        {formula.name}
                      </span>
                      <div className="flex items-center gap-xs shrink-0">
                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          type="button"
                          onClick={() =>
                            onInspectSource({
                              pageNumber: pageNum,
                              claimLabel: `Formula: ${formula.name}`,
                              highlightText: formula.sourceQuote,
                            })
                          }
                          className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-yellow-pale/85 text-ink border border-yellow/60 hover:bg-yellow-pale transition-colors cursor-pointer"
                          aria-label={`Preview source page ${pageNum} for ${formula.name}`}
                        >
                          Verify · p. {pageNum}
                        </motion.button>
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          type="button"
                          aria-pressed={bookmarked}
                          aria-label={
                            bookmarked
                              ? `Remove bookmark for ${formula.name}`
                              : `Bookmark ${formula.name}`
                          }
                          onClick={() => onToggleBookmark(buildBookmarkFromFormula(pdf, formula))}
                          className={`h-6 w-7 rounded-pill inline-flex items-center justify-center border transition-colors cursor-pointer ${
                            bookmarked
                              ? 'bg-orange-pale border-orange text-orange-dark'
                              : 'bg-card border-edge text-ink2 hover:text-ink'
                          }`}
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            viewBox="0 0 24 24"
                            fill={bookmarked ? 'currentColor' : 'none'}
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                          </svg>
                        </motion.button>
                      </div>
                    </div>

                    {/* Full-Width Uncramped Stacked Equation */}
                    <div className="bg-card rounded-md px-md py-sm border border-hairline flex items-center justify-center overflow-x-auto no-scrollbar">
                      <StackedMath
                        lhs={formula.lhs}
                        num={formula.num}
                        den={formula.den}
                        expression={formula.expression}
                        stacked={stackedFractions}
                        className="flex-nowrap whitespace-nowrap !text-[16px]"
                      />
                    </div>

                    {/* Subtle Footer Row: Units + Sci-Calc Tip Toggle */}
                    <div className="flex items-center justify-between gap-xs">
                      <span className="font-caption text-[11px] text-ink2 truncate">
                        {formula.units}
                      </span>
                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        onClick={() => setActiveTipId(tipOpen ? null : formula.id)}
                        className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-purple-pale text-ink hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        {tipOpen ? 'Hide Tip' : 'Sci-Calc Tip'}
                      </motion.button>
                    </div>

                  <AnimatePresence initial={false}>
                    {tipOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-xs border-t border-hairline flex items-center justify-between gap-sm">
                          <p className="font-caption text-caption text-ink2">{formula.calcTip}</p>
                          <button
                            type="button"
                            onClick={onOpenSciCalcGuide}
                            className="font-caption text-caption font-semibold text-ink underline shrink-0 cursor-pointer"
                          >
                            Open Guide
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  </div>
                );
              })
            )}
          </motion.article>
        )}

        {/* Common Exam Traps Card */}
        {showTraps && (
          <motion.div layout className="flex flex-col gap-sm">
            {pdf.examTraps.map((trap, i) => (
              <article
                key={i}
                className="bg-red-pale/45 border border-red/40 rounded-lg p-md flex flex-col gap-sm"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-title text-section-title text-ink">Common Exam Traps</h2>
                  <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-red-pale text-ink">
                    Exam Trap
                  </span>
                </div>
                <p className="font-body text-body text-ink">{trap}</p>
              </article>
            ))}
          </motion.div>
        )}

        {/* Units Check Card */}
        {showUnits && (
          <motion.article
            layout
            className="bg-card border border-hairline rounded-lg p-md flex flex-col gap-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-title text-section-title text-ink">Dimensional Units Check</h2>
              <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink">
                SI Verified
              </span>
            </div>
            <p className="font-body text-body text-ink2">{pdf.unitsCheck}</p>
          </motion.article>
        )}
      </main>

      {/* Pinned Bottom CTA */}
      <footer className="absolute bottom-4 left-4 right-4 z-30">
        <motion.button
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onQuizMe}
          className="w-full h-11 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground shadow-sm hover:bg-night2 transition-colors cursor-pointer"
        >
          <span>Quiz Me on This Reviewer</span>
        </motion.button>
      </footer>
    </div>
  );
};
