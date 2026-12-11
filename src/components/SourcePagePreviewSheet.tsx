import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PdfDocumentItem, SourceCitationRequest } from '../types';
import { resolveSourcePagePreview, splitTextByHighlight } from '../utils/sourceCitation';
import { StackedMath } from './StackedMath';
import { DiagramSvg } from './DiagramSvg';

interface SourcePagePreviewSheetProps {
  pdf: PdfDocumentItem | null;
  citation: SourceCitationRequest | null;
  stackedFractions: boolean;
  onClose: () => void;
  onConfirmAccurate: (pageNumber: number) => void;
  onOpenFullPage: (pageNumber: number, highlightText?: string) => void;
}

const SHEET_SPRING = { type: 'spring' as const, stiffness: 380, damping: 34 };

export const SourcePagePreviewSheet: React.FC<SourcePagePreviewSheetProps> = ({
  pdf,
  citation,
  stackedFractions,
  onClose,
  onConfirmAccurate,
  onOpenFullPage,
}) => {
  const resolved = pdf && citation ? resolveSourcePagePreview(pdf, citation) : null;

  const excerptSegments = resolved
    ? splitTextByHighlight(resolved.page.excerpt, citation?.highlightText)
    : [];
  const problemSegments = resolved
    ? splitTextByHighlight(resolved.page.problemLine, citation?.highlightText)
    : [];
  const hasInlineMatch =
    excerptSegments.some((s) => s.highlighted) || problemSegments.some((s) => s.highlighted);

  return (
    <AnimatePresence>
      {pdf && citation && resolved && (
        <motion.div
          key="source-preview-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="absolute inset-0 z-[60] bg-ink/40 backdrop-blur-sm flex flex-col justify-end"
          onClick={onClose}
        >
          <motion.section
            key="source-preview-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={`Source page preview for page ${resolved.page.pageNumber}`}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SHEET_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[88%] bg-card/95 backdrop-blur-2xl rounded-t-xl border-t border-card p-md pb-lg flex flex-col gap-md shadow-sm"
          >
            <div className="w-10 h-1 bg-edge rounded-pill mx-auto shrink-0" aria-hidden="true" />

            {/* Top Header */}
            <header className="flex items-start justify-between gap-sm shrink-0">
              <div className="flex flex-col gap-xs min-w-0">
                <div className="flex items-center gap-xs flex-wrap">
                  <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center gap-1 whitespace-nowrap shrink-0 bg-green-pale text-ink">
                    <svg
                      className="w-3 h-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                    <span>Source Grounded</span>
                  </span>
                  <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-orange-pale text-ink font-mono tabular-nums">
                    Page {resolved.page.pageNumber} of {pdf.pageCount}
                  </span>
                </div>
                <h2 className="font-title text-section-title text-ink truncate">
                  {citation.claimLabel}
                </h2>
              </div>

              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={onClose}
                aria-label="Close source preview"
                className="w-8 h-8 rounded-pill bg-surface border border-edge flex items-center justify-center shrink-0 text-ink hover:bg-stone transition-colors cursor-pointer"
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
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </motion.button>
            </header>

            {/* Scrollable Miniature PDF Page Preview */}
            <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col gap-sm">
              {/* Simulated PDF Page Card */}
              <article className="bg-card rounded-lg border border-edge shadow-sm overflow-hidden flex flex-col">
                {/* PDF Page Chrome Bar */}
                <div className="bg-surface px-md py-xs border-b border-hairline flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-xs min-w-0">
                    <svg
                      className="w-3.5 h-3.5 text-orange-dark shrink-0"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <path d="M14 2v6h6" />
                    </svg>
                    <span className="font-mono text-[11px] text-ink font-semibold truncate">
                      {pdf.fileName}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-ink2 shrink-0 tabular-nums">
                    p. {resolved.page.pageNumber} · {resolved.page.sectionLabel}
                  </span>
                </div>

                {/* Page Body with Highlighted Citation Region */}
                <div className="p-md flex flex-col gap-sm bg-card">
                  <span className="font-caption text-[11px] uppercase tracking-wider text-ink2">
                    {resolved.page.chapterLabel}
                  </span>

                  {/* Excerpt with Amber Highlight Span */}
                  <p className="font-body text-meta text-ink leading-relaxed">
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

                  {/* Highlighted Extracted Equation Box */}
                  <div className="bg-yellow-pale/35 border border-yellow/70 rounded-md p-sm flex flex-col items-center gap-xs relative">
                    <span className="self-start font-mono text-[10px] font-semibold uppercase tracking-wide text-orange-dark">
                      Extracted Reference · p. {resolved.page.pageNumber}
                    </span>
                    {resolved.page.equationNum && resolved.page.equationDen ? (
                      <StackedMath
                        lhs={resolved.page.equationLhs}
                        num={resolved.page.equationNum}
                        den={resolved.page.equationDen}
                        stacked={stackedFractions}
                      />
                    ) : (
                      <StackedMath
                        lhs={resolved.page.equationLhs}
                        expression={resolved.page.equationInline}
                        stacked={stackedFractions}
                      />
                    )}
                  </div>

                  {/* Compact Detected Diagram Preview */}
                  <div className="rounded-md border border-dashed border-orange/70 bg-orange-pale/15 p-sm flex flex-col items-center gap-xs">
                    <div className="w-full flex items-center justify-between gap-xs">
                      <span className="h-5 px-2 text-[10px] font-semibold rounded-pill inline-flex items-center bg-orange-pale text-ink">
                        {citation.figureLabel || resolved.page.diagramLabel}
                      </span>
                      <span className="font-caption text-[11px] text-ink2">
                        {resolved.page.diagramSubtitle}
                      </span>
                    </div>
                    <DiagramSvg kind={resolved.page.diagramKind} compact />
                  </div>

                  {/* Highlighted Problem / Source Line */}
                  <div
                    className={`rounded-md px-sm py-xs border-l-2 ${
                      hasInlineMatch
                        ? 'bg-surface border-hairline border-l-edge'
                        : 'bg-yellow-pale/55 border-yellow/60 border-l-orange'
                    }`}
                  >
                    <p className="font-meta text-caption text-ink leading-relaxed">
                      {problemSegments.map((seg, i) =>
                        seg.highlighted ? (
                          <mark
                            key={i}
                            className="bg-yellow-pale text-ink px-1 py-0.5 rounded-xs ring-1 ring-yellow/60 font-semibold"
                          >
                            {seg.text}
                          </mark>
                        ) : (
                          <span key={i}>{seg.text}</span>
                        ),
                      )}
                    </p>
                  </div>

                  {!hasInlineMatch && citation.highlightText && (
                    <div className="bg-surface rounded-md px-sm py-xs border border-hairline flex flex-col gap-0.5">
                      <span className="font-caption text-[10px] font-semibold text-ink2 uppercase tracking-wide">
                        Matched Text on Page {resolved.page.pageNumber}
                      </span>
                      <p className="font-meta text-caption text-ink">
                        <mark className="bg-yellow-pale text-ink px-1 py-0.5 rounded-xs">
                          “{citation.highlightText}”
                        </mark>
                      </p>
                    </div>
                  )}
                </div>
              </article>
            </div>

            {/* Footer Action Buttons */}
            <footer className="flex items-center gap-xs shrink-0 pt-xs">
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => onConfirmAccurate(resolved.page.pageNumber)}
                className="h-10 px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
              >
                <span>Looks Accurate</span>
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => onOpenFullPage(resolved.page.pageNumber, citation.highlightText)}
                className="flex-1 h-10 px-4 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
              >
                <span>Open Page {resolved.page.pageNumber} in Reader →</span>
              </motion.button>
            </footer>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
