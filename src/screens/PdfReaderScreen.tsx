import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookmarkedEquation, PdfDocumentItem, PdfPageData } from '../types';
import { StackedMath } from '../components/StackedMath';
import { DiagramSvg } from '../components/DiagramSvg';
import { splitTextByHighlight } from '../utils/sourceCitation';
import { buildBookmarkFromPdfPage, createPageBookmarkId, isEquationBookmarked } from '../utils/bookmarks';

interface PdfReaderScreenProps {
  pdf: PdfDocumentItem;
  autoDetectDiagrams: boolean;
  stackedFractions: boolean;
  bookmarks: BookmarkedEquation[];
  onToggleBookmark: (item: BookmarkedEquation) => void;
  initialPageNumber?: number | null;
  highlightText?: string | null;
  onBack: () => void;
  onAskTutorAboutDiagram: (diagramLabel: string, page: PdfPageData) => void;
}

export const PdfReaderScreen: React.FC<PdfReaderScreenProps> = ({
  pdf,
  autoDetectDiagrams,
  stackedFractions,
  bookmarks,
  onToggleBookmark,
  initialPageNumber,
  highlightText,
  onBack,
  onAskTutorAboutDiagram,
}) => {
  const pages = pdf.pages.length > 0 ? pdf.pages : [];
  const resolveIdx = (targetPage?: number | null) => {
    if (!targetPage || pages.length === 0) return 0;
    const exact = pages.findIndex((p) => p.pageNumber === targetPage);
    return exact >= 0 ? exact : 0;
  };

  const [pageIdx, setPageIdx] = useState(() => resolveIdx(initialPageNumber));
  const [cropSheetOpen, setCropSheetOpen] = useState(false);

  useEffect(() => {
    if (initialPageNumber) {
      setPageIdx(resolveIdx(initialPageNumber));
    }
  }, [initialPageNumber, pdf.id]);

  const currentPage = pages[pageIdx] ?? pages[0];
  const isHighlightedTarget = Boolean(
    initialPageNumber && currentPage && currentPage.pageNumber === initialPageNumber,
  );
  const excerptSegments = currentPage
    ? splitTextByHighlight(currentPage.excerpt, isHighlightedTarget ? highlightText ?? undefined : undefined)
    : [];
  const problemSegments = currentPage
    ? splitTextByHighlight(currentPage.problemLine, isHighlightedTarget ? highlightText ?? undefined : undefined)
    : [];

  if (!currentPage) {
    return (
      <div className="h-full w-full bg-surface flex flex-col items-center justify-center p-lg gap-md">
        <p className="font-body text-body text-ink2">No extracted pages found for {pdf.fileName}.</p>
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

  return (
    <div className="h-full w-full bg-surface relative overflow-hidden flex flex-col">
      {/* Frosted Fixed Topbar */}
      <header className="relative z-20 shrink-0 min-h-[60px] flex items-center justify-between gap-sm px-md py-3 bg-card/85 backdrop-blur-xl border-b border-hairline">
        <div className="flex items-center gap-xs min-w-0">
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
            <h1 className="font-meta text-meta font-semibold text-ink truncate">{pdf.fileName}</h1>
            <span className="font-mono text-caption text-ink2 tabular-nums">
              Page {currentPage.pageNumber} of {pdf.pageCount}
            </span>
          </div>
        </div>
        <motion.button
          whileTap={{ scale: 0.95 }}
          type="button"
          onClick={() => setCropSheetOpen(true)}
          className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
        >
          <span>Crop Diagram</span>
        </motion.button>
      </header>

      {/* PDF Page Canvas ScrollView */}
      <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-md pt-md pb-24">
        <AnimatePresence mode="wait">
          <motion.article
            key={currentPage.pageNumber}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="bg-card border border-hairline rounded-lg p-md flex flex-col gap-md shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-hairline pb-sm">
              <span className="font-caption text-caption text-ink2">{currentPage.chapterLabel}</span>
              <div className="flex items-center gap-xs">
                {isHighlightedTarget && (
                  <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-yellow-pale text-ink">
                    Verified Source
                  </span>
                )}
                <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-blue-pale text-ink">
                  {currentPage.sectionLabel}
                </span>
              </div>
            </div>

            <p className="font-body text-body text-ink text-pretty">
              {excerptSegments.map((seg, i) =>
                seg.highlighted ? (
                  <mark
                    key={i}
                    className="bg-yellow-pale text-ink px-1 py-0.5 rounded-xs ring-1 ring-yellow/60 font-medium"
                  >
                    {seg.text}
                  </mark>
                ) : (
                  <span key={i}>{seg.text}</span>
                ),
              )}
            </p>

            {/* Stacked Textbook Equation with Quick Bookmark */}
            {(() => {
              const pageBmId = createPageBookmarkId(pdf.id, currentPage.pageNumber);
              const pageSaved = isEquationBookmarked(bookmarks, pageBmId);
              return (
                <div className="relative bg-surface rounded-md p-md border border-hairline flex items-center justify-center">
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    type="button"
                    aria-pressed={pageSaved}
                    aria-label={
                      pageSaved
                        ? `Remove equation bookmark from page ${currentPage.pageNumber}`
                        : `Bookmark equation from page ${currentPage.pageNumber}`
                    }
                    onClick={() => onToggleBookmark(buildBookmarkFromPdfPage(pdf, currentPage))}
                    className={`absolute top-2 right-2 w-7 h-7 rounded-pill inline-flex items-center justify-center border transition-colors cursor-pointer ${
                      pageSaved
                        ? 'bg-orange-pale border-orange text-orange-dark'
                        : 'bg-card border-edge text-ink2 hover:text-ink'
                    }`}
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      viewBox="0 0 24 24"
                      fill={pageSaved ? 'currentColor' : 'none'}
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                    </svg>
                  </motion.button>
                  {currentPage.equationNum && currentPage.equationDen ? (
                    <StackedMath
                      lhs={currentPage.equationLhs}
                      num={currentPage.equationNum}
                      den={currentPage.equationDen}
                      stacked={stackedFractions}
                    />
                  ) : (
                    <StackedMath
                      lhs={currentPage.equationLhs}
                      expression={currentPage.equationInline}
                      stacked={stackedFractions}
                    />
                  )}
                </div>
              );
            })()}

            {/* Auto-Detected Diagram Bounding Box */}
            <div
              className={`relative rounded-md p-md flex flex-col items-center gap-sm ${
                autoDetectDiagrams
                  ? 'border-2 border-dashed border-orange bg-orange-pale/20'
                  : 'border border-hairline bg-surface/60'
              }`}
            >
              <div className="w-full flex items-center justify-between">
                <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-orange-pale text-ink">
                  {autoDetectDiagrams ? currentPage.diagramLabel : 'Diagram Preview'}
                </span>
                <span className="font-caption text-caption text-ink2">{currentPage.diagramSubtitle}</span>
              </div>

              <DiagramSvg kind={currentPage.diagramKind} compact />

              {/* Floating Frosted Action Pill */}
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => onAskTutorAboutDiagram(currentPage.diagramLabel.replace(' Detected', ''), currentPage)}
                className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground shadow-sm hover:bg-night2 transition-colors cursor-pointer"
              >
                <span>Ask Tutor About {currentPage.diagramLabel.replace(' Detected', '')} →</span>
              </motion.button>
            </div>

            <p className="font-meta text-meta text-ink2 text-pretty">
              {problemSegments.map((seg, i) =>
                seg.highlighted ? (
                  <mark
                    key={i}
                    className="bg-yellow-pale text-ink px-1 py-0.5 rounded-xs ring-1 ring-yellow/60 font-medium"
                  >
                    {seg.text}
                  </mark>
                ) : (
                  <span key={i}>{seg.text}</span>
                ),
              )}
            </p>
          </motion.article>
        </AnimatePresence>
      </main>

      {/* Bottom Page Scrubber */}
      <footer className="absolute bottom-4 left-4 right-4 z-30">
        <div className="flex items-center justify-between gap-sm p-xs bg-card/90 backdrop-blur-xl border border-card ring-1 ring-line rounded-pill shadow-sm">
          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            disabled={pageIdx === 0}
            onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
            className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 bg-surface text-ink border border-edge disabled:opacity-45 cursor-pointer"
          >
            <span>Prev</span>
          </motion.button>
          <span className="font-mono text-meta text-ink tabular-nums">p. {currentPage.pageNumber}</span>
          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            disabled={pageIdx >= pages.length - 1}
            onClick={() => setPageIdx((p) => Math.min(pages.length - 1, p + 1))}
            className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 bg-night text-night-foreground disabled:opacity-45 cursor-pointer"
          >
            <span>Next</span>
          </motion.button>
        </div>
      </footer>

      {/* Screen 16: Bounded PDF Diagram Crop-to-Ask Sheet */}
      <AnimatePresence>
        {cropSheetOpen && (
          <motion.div
            key="crop-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 z-40 bg-ink/35 backdrop-blur-sm flex items-end justify-center p-md"
            onClick={() => setCropSheetOpen(false)}
          >
            <motion.article
              key="crop-sheet-card"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-card/95 backdrop-blur-2xl rounded-xl border border-card ring-1 ring-line p-md shadow-sm flex flex-col gap-sm"
            >
              <div className="w-10 h-1 bg-edge rounded-pill mx-auto" aria-hidden="true" />
              <div className="flex items-center justify-between">
                <h2 className="font-meta text-meta text-ink font-semibold">PDF Diagram Crop-to-Ask Sheet</h2>
                <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-orange-pale text-ink">
                  Page {currentPage.pageNumber}
                </span>
              </div>
              <div className="bg-surface rounded-base p-sm border border-hairline">
                <svg
                  viewBox="0 0 320 104"
                  className="w-full h-auto"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  role="img"
                  aria-label="PDF page preview with dashed orange crop box around diagram"
                >
                  <rect x="8" y="6" width="304" height="92" rx="8" fill="var(--color-card)" stroke="var(--color-hairline)" strokeWidth="1.5" />
                  <path d="M22 24h90M22 36h110M22 48h80" stroke="var(--color-muted)" strokeWidth="1.5" strokeLinecap="round" />
                  <rect
                    x="150"
                    y="14"
                    width="144"
                    height="74"
                    rx="8"
                    fill="var(--color-orange-pale)"
                    fillOpacity="0.35"
                    stroke="var(--color-orange)"
                    strokeWidth="1.5"
                    strokeDasharray="5 4"
                  />
                  <path d="M174 78L268 78L268 32Z" fill="var(--color-card)" stroke="var(--color-ink)" strokeWidth="1.5" strokeLinejoin="round" />
                  <rect
                    x="212"
                    y="40"
                    width="20"
                    height="14"
                    rx="2"
                    transform="rotate(-26 212 40)"
                    fill="var(--color-blue-pale)"
                    stroke="var(--color-blue)"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
              <div className="flex items-center gap-xs">
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => setCropSheetOpen(false)}
                  className="h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center whitespace-nowrap shrink-0 bg-card text-ink border border-edge cursor-pointer"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => {
                    setCropSheetOpen(false);
                    onAskTutorAboutDiagram(currentPage.diagramLabel.replace(' Detected', ''), currentPage);
                  }}
                  className="flex-1 h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
                >
                  <span>Send Diagram to Chat</span>
                </motion.button>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
