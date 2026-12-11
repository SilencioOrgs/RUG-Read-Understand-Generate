import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookmarkedEquation, PdfDocumentItem } from '../types';
import {
  buildCheatSheetSummaryText,
  CheatSheetGroupBy,
  getCheatSheetStats,
  getLoadedTextbookFilters,
  groupBookmarksForCheatSheet,
} from '../utils/cheatSheet';
import { StackedMath } from './StackedMath';

interface FormulaCheatSheetModalProps {
  isOpen: boolean;
  bookmarks: BookmarkedEquation[];
  loadedPdfs: PdfDocumentItem[];
  stackedFractions: boolean;
  onInspectSource: (bookmark: BookmarkedEquation) => void;
  onBrowseFormulas: () => void;
  onCopiedToast: (msg: string) => void;
  onClose: () => void;
}

export const FormulaCheatSheetModal: React.FC<FormulaCheatSheetModalProps> = ({
  isOpen,
  bookmarks,
  loadedPdfs,
  stackedFractions,
  onInspectSource,
  onBrowseFormulas,
  onCopiedToast,
  onClose,
}) => {
  const [groupBy, setGroupBy] = useState<CheatSheetGroupBy>('textbook');
  const [selectedPdfId, setSelectedPdfId] = useState<string>('all');
  const [compactMode, setCompactMode] = useState<boolean>(false);
  const [copiedRecently, setCopiedRecently] = useState<boolean>(false);

  const textbookFilters = useMemo(
    () => getLoadedTextbookFilters(bookmarks, loadedPdfs),
    [bookmarks, loadedPdfs],
  );

  const effectivePdfId =
    selectedPdfId !== 'all' && !textbookFilters.some((f) => f.id === selectedPdfId)
      ? 'all'
      : selectedPdfId;

  const groups = useMemo(
    () => groupBookmarksForCheatSheet(bookmarks, loadedPdfs, groupBy, effectivePdfId),
    [bookmarks, loadedPdfs, groupBy, effectivePdfId],
  );

  const stats = useMemo(() => getCheatSheetStats(groups), [groups]);

  const totalLoadedBookmarks = useMemo(
    () => textbookFilters.reduce((acc, item) => acc + item.count, 0),
    [textbookFilters],
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleCopySheet = async () => {
    if (groups.length === 0) return;
    const dateStr = new Date().toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    const text = buildCheatSheetSummaryText(groups, {
      includeUnits: !compactMode,
      includeTips: !compactMode,
      generatedDate: dateStr,
    });

    let copied = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.top = '0';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedRecently(true);
      onCopiedToast('Formula cheat sheet copied');
      window.setTimeout(() => setCopiedRecently(false), 2000);
    } else {
      onCopiedToast('Unable to copy to clipboard');
    }
  };

  const handlePrint = () => {
    if (groups.length === 0) return;
    window.print();
  };

  const getSubjectTint = (color: PdfDocumentItem['subjectColor']) => {
    switch (color) {
      case 'blue':
        return 'bg-blue-pale';
      case 'purple':
        return 'bg-purple-pale';
      case 'orange':
        return 'bg-orange-pale';
      default:
        return 'bg-green-pale';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="formula-cheat-sheet-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Printable formula cheat sheet"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 360, damping: 34 }}
          className="rug-print-sheet absolute inset-0 z-50 bg-surface flex flex-col overflow-hidden"
        >
          {/* Subtle Warm Corner Glows (Screen Only) */}
          <div
            className="print-hide pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-pill bg-blue-pale blur-3xl opacity-45"
            aria-hidden="true"
          />
          <div
            className="print-hide pointer-events-none absolute bottom-16 -left-12 w-48 h-48 rounded-pill bg-orange-pale blur-3xl opacity-35"
            aria-hidden="true"
          />

          {/* Top Bar (Screen Only) */}
          <header className="print-hide relative z-20 shrink-0 min-h-[60px] px-md py-3 bg-card/90 backdrop-blur-xl border-b border-hairline flex items-center justify-between gap-sm">
            <div className="flex items-center gap-sm min-w-0">
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={onClose}
                aria-label="Close formula cheat sheet"
                className="w-9 h-9 rounded-pill bg-card border border-edge flex items-center justify-center shrink-0 text-ink hover:bg-surface transition-colors cursor-pointer"
              >
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </motion.button>
              <div className="flex flex-col min-w-0">
                <h1 className="font-title text-section-title text-ink truncate">
                  Formula Cheat Sheet
                </h1>
                <span
                  data-testid="cheatsheet-summary-meta"
                  className="font-caption text-[11px] text-ink2 truncate tabular-nums"
                >
                  {stats.totalEquations}{' '}
                  {stats.totalEquations === 1 ? 'equation' : 'equations'} ·{' '}
                  {stats.textbookCount}{' '}
                  {stats.textbookCount === 1 ? 'textbook' : 'textbooks'}
                </span>
              </div>
            </div>

            {groups.length > 0 && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                aria-pressed={compactMode}
                onClick={() => setCompactMode((prev) => !prev)}
                className={`h-8 px-3 rounded-pill border text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  compactMode
                    ? 'bg-night text-night-foreground border-night'
                    : 'bg-card text-ink border-edge hover:bg-surface'
                }`}
              >
                <span>{compactMode ? 'Detailed' : 'Compact'}</span>
              </motion.button>
            )}
          </header>

          {/* Controls Toolbar (Screen Only) */}
          {totalLoadedBookmarks > 0 && (
            <div className="print-hide relative z-10 shrink-0 px-md pt-sm pb-sm bg-surface/95 border-b border-hairline flex flex-col gap-xs">
              {/* Group-By Segmented Control */}
              <div
                role="tablist"
                aria-label="Group cheat sheet equations"
                className="bg-card border border-hairline rounded-pill p-1 grid grid-cols-2 gap-1"
              >
                {(
                  [
                    { id: 'textbook', label: 'By Textbook' },
                    { id: 'subject', label: 'By Subject' },
                  ] as const
                ).map((tab) => {
                  const active = groupBy === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => setGroupBy(tab.id)}
                      className={`relative z-0 h-8 rounded-pill text-caption font-semibold transition-colors cursor-pointer ${
                        active ? 'text-night-foreground' : 'text-ink2 hover:text-ink'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="cheatsheet-group-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 bg-night rounded-pill z-0"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Loaded Textbook Scope Filter Rail */}
              {textbookFilters.length > 1 && (
                <div
                  role="tablist"
                  aria-label="Filter cheat sheet by loaded textbook"
                  className="flex items-center gap-xs overflow-x-auto no-scrollbar py-0.5"
                >
                  <button
                    role="tab"
                    aria-selected={effectivePdfId === 'all'}
                    type="button"
                    onClick={() => setSelectedPdfId('all')}
                    className={`relative z-0 h-7 px-3 text-[11px] font-semibold rounded-pill inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      effectivePdfId === 'all'
                        ? 'text-night-foreground'
                        : 'bg-card text-ink2 border border-hairline hover:border-edge'
                    }`}
                  >
                    {effectivePdfId === 'all' && (
                      <motion.span
                        layoutId="cheatsheet-book-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 bg-night rounded-pill z-0"
                      />
                    )}
                    <span className="relative z-10">All Textbooks</span>
                    <span
                      className={`relative z-10 text-[10px] tabular-nums ${
                        effectivePdfId === 'all' ? 'text-night-foreground/75' : 'text-ink2/75'
                      }`}
                    >
                      {totalLoadedBookmarks}
                    </span>
                  </button>

                  {textbookFilters.map((book) => {
                    const active = effectivePdfId === book.id;
                    return (
                      <button
                        key={book.id}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        title={book.fileName}
                        onClick={() => setSelectedPdfId(book.id)}
                        className={`relative z-0 h-7 px-3 text-[11px] font-semibold rounded-pill inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          active
                            ? 'text-night-foreground'
                            : 'bg-card text-ink2 border border-hairline hover:border-edge'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="cheatsheet-book-pill"
                            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                            className="absolute inset-0 bg-night rounded-pill z-0"
                          />
                        )}
                        <span className="relative z-10 max-w-[130px] truncate">{book.label}</span>
                        <span
                          className={`relative z-10 text-[10px] tabular-nums ${
                            active ? 'text-night-foreground/75' : 'text-ink2/75'
                          }`}
                        >
                          {book.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Printable / Quick-View Paper Body */}
          <main className="rug-print-body relative z-10 flex-1 overflow-y-auto no-scrollbar px-md pt-md pb-6 flex flex-col gap-md">
            {/* Academic Masthead (Clean Editorial Summary on Screen & Print) */}
            {groups.length > 0 && (
              <div className="rug-print-masthead bg-card border border-hairline rounded-lg px-md py-sm flex items-center justify-between gap-sm shadow-[0_1px_3px_rgba(10,10,10,0.04)]">
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-xs">
                    <span className="font-wordmark text-[13px] tracking-tight text-ink">RUG</span>
                    <span className="text-ink2/40" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-caption text-caption font-semibold text-ink">
                      Exam Formula Reference
                    </span>
                  </div>
                  <span className="font-caption text-[11px] text-ink2 truncate tabular-nums">
                    {stats.totalEquations}{' '}
                    {stats.totalEquations === 1 ? 'equation' : 'equations'} · {stats.textbookCount}{' '}
                    {stats.textbookCount === 1 ? 'PDF' : 'PDFs'} ·{' '}
                    {stackedFractions ? 'Stacked Math' : 'Linear Math'}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-ink2 shrink-0 tabular-nums">
                  {compactMode ? 'Quick Scan' : 'Full Notes'}
                </span>
              </div>
            )}

            {/* Empty State */}
            {groups.length === 0 ? (
              <div className="my-auto bg-card border border-dashed border-edge rounded-xl p-lg flex flex-col items-center text-center gap-sm">
                <div className="w-12 h-12 rounded-pill bg-surface border border-hairline flex items-center justify-center text-ink">
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="8" y1="13" x2="16" y2="13" />
                    <line x1="8" y1="17" x2="13" y2="17" />
                  </svg>
                </div>
                <h2 className="font-title text-section-title text-ink">
                  No bookmarked equations yet
                </h2>
                <p className="font-body text-meta text-ink2 max-w-[280px]">
                  Bookmark key formulas from any loaded textbook in Reviewer, Chat, or PDF Reader to build your printable cheat sheet.
                </p>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => {
                    onClose();
                    onBrowseFormulas();
                  }}
                  className="mt-xs h-10 px-5 rounded-pill bg-night text-night-foreground text-caption font-semibold cursor-pointer"
                >
                  Open Formula Reviewer
                </motion.button>
              </div>
            ) : (
              /* Grouped Textbook / Subject Formula Cards */
              <div className="flex flex-col gap-md">
                {groups.map((group) => (
                  <section
                    key={group.id}
                    aria-label={`${group.title} formulas`}
                    className="rug-print-section bg-card border border-hairline rounded-lg overflow-hidden shadow-[0_1px_3px_rgba(10,10,10,0.04)]"
                  >
                    {/* Section Header */}
                    <div className="px-md py-3 bg-surface/65 border-b border-hairline flex items-center justify-between gap-sm">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-xs min-w-0">
                          {groupBy === 'textbook' && (
                            <span
                              className={`h-5 px-2 text-[10px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 ${getSubjectTint(group.subjectColor)} text-ink`}
                            >
                              {group.subject}
                            </span>
                          )}
                          <h2 className="font-title text-meta font-semibold text-ink truncate">
                            {group.title}
                          </h2>
                        </div>
                        {group.subtitle && (
                          <span className="font-caption text-[11px] text-ink2 truncate">
                            {group.subtitle}
                          </span>
                        )}
                      </div>
                      <span
                        className={`h-5 px-2 text-[10px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 tabular-nums ${
                          groupBy === 'subject'
                            ? `${getSubjectTint(group.subjectColor)} text-ink`
                            : 'font-mono text-ink2 bg-card border border-hairline'
                        }`}
                      >
                        {group.count} {group.count === 1 ? 'eq' : 'eqs'}
                      </span>
                    </div>

                    {/* Formula Rows */}
                    <div className="divide-y divide-hairline">
                      {group.items.map((item) => (
                        <article
                          key={item.id}
                          className={`rug-print-item ${
                            compactMode ? 'px-md py-2.5 flex flex-col gap-1.5' : 'p-md flex flex-col gap-sm'
                          }`}
                        >
                          {/* Row Header: Title + Source Page Citation */}
                          <div className="flex items-center justify-between gap-xs">
                            <div className="flex flex-col min-w-0">
                              <h3 className="font-meta text-meta font-semibold text-ink truncate">
                                {item.title}
                              </h3>
                              {compactMode && groupBy === 'subject' && (
                                <span className="font-mono text-[10px] text-ink2 truncate">
                                  {item.pdfFileName}
                                </span>
                              )}
                            </div>

                            <motion.button
                              whileTap={{ scale: 0.94 }}
                              type="button"
                              onClick={() => onInspectSource(item)}
                              aria-label={`Verify ${item.title} on page ${item.pageNumber}`}
                              className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-yellow-pale/85 text-ink border border-yellow/60 hover:bg-yellow-pale transition-colors cursor-pointer"
                            >
                              Verify · p. {item.pageNumber}
                            </motion.button>
                          </div>

                          {/* Math Equation Strip */}
                          <div
                            className={`bg-surface rounded-md border border-hairline flex items-center overflow-x-auto no-scrollbar ${
                              compactMode
                                ? 'px-sm py-1.5 justify-start'
                                : 'px-md py-sm justify-center min-h-[52px]'
                            }`}
                          >
                            <StackedMath
                              lhs={item.lhs}
                              num={item.num}
                              den={item.den}
                              expression={item.expression}
                              stacked={stackedFractions}
                              className={`flex-nowrap whitespace-nowrap ${
                                compactMode ? '!text-[14px]' : '!text-[16px]'
                              }`}
                            />
                          </div>

                          {/* Units & Calculator Tip (Detailed Mode) */}
                          {!compactMode && (item.units || item.calcTip || groupBy === 'subject') && (
                            <div className="flex flex-col gap-1 text-[11px] text-ink2">
                              {(item.units || groupBy === 'subject') && (
                                <div className="flex items-center justify-between gap-sm flex-wrap">
                                  {item.units && (
                                    <span>
                                      <strong className="font-semibold text-ink">Units:</strong>{' '}
                                      {item.units}
                                    </span>
                                  )}
                                  {groupBy === 'subject' && (
                                    <span className="font-mono text-[10px] text-ink2">
                                      {item.pdfFileName}
                                    </span>
                                  )}
                                </div>
                              )}
                              {item.calcTip && (
                                <p className="font-caption text-[11px] text-ink2 leading-relaxed">
                                  <strong className="font-semibold text-ink">Sci-Calc:</strong>{' '}
                                  {item.calcTip}
                                </p>
                              )}
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </main>

          {/* Bottom Export & Print Dock (Screen Only) */}
          {groups.length > 0 && (
            <footer className="print-hide relative z-20 shrink-0 px-md py-3 bg-card/92 backdrop-blur-xl border-t border-hairline grid grid-cols-2 gap-sm">
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={handleCopySheet}
                aria-label="Copy formula cheat sheet as text"
                className="h-11 px-3 rounded-pill bg-surface border border-edge text-meta font-semibold text-ink inline-flex items-center justify-center gap-1.5 hover:bg-stone transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedRecently ? (
                  <>
                    <svg
                      className="w-4 h-4 text-green"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <svg
                      className="w-4 h-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                    <span>Copy Sheet</span>
                  </>
                )}
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={handlePrint}
                aria-label="Print or save formula cheat sheet as PDF"
                className="h-11 px-3 rounded-pill bg-night text-night-foreground text-meta font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-night2 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
              >
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="6 9 6 2 18 2 18 9" />
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <rect x="6" y="14" width="12" height="8" />
                </svg>
                <span>Print / PDF</span>
              </motion.button>
            </footer>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
