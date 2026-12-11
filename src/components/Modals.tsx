import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PdfDocumentItem } from '../types';

const SHEET_SPRING = { type: 'spring' as const, stiffness: 380, damping: 34 };
const MODAL_SPRING = { type: 'spring' as const, stiffness: 420, damping: 32 };

/* Mock Import Source Picker Sheet (Frontend-Only Workflow) */
interface ImportSourceSheetProps {
  isOpen: boolean;
  catalog: PdfDocumentItem[];
  importedIds: string[];
  onPickMockPdf: (pdf: PdfDocumentItem) => void;
  onPickLocalFile: () => void;
  onClose: () => void;
}

export const ImportSourceSheet: React.FC<ImportSourceSheetProps> = ({
  isOpen,
  catalog,
  importedIds,
  onPickMockPdf,
  onPickLocalFile,
  onClose,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="import-source-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="absolute inset-0 z-50 bg-ink/35 backdrop-blur-sm flex flex-col justify-end"
          onClick={onClose}
        >
          <motion.section
            key="import-source-sheet"
            aria-label="Import PDF Source Picker"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SHEET_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-card/95 backdrop-blur-2xl rounded-t-xl border-t border-card p-lg flex flex-col gap-md shadow-sm"
          >
            <div className="w-10 h-1 bg-edge rounded-pill mx-auto" aria-hidden="true" />

            <header className="flex items-center justify-between gap-sm">
              <div className="flex flex-col">
                <h1 className="font-title text-card-title text-ink">Import Lecture PDF</h1>
                <span className="font-caption text-caption text-ink2">
                  Pick a sample handout or load a local PDF file
                </span>
              </div>
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={onClose}
                aria-label="Close import sheet"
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

            <div className="flex flex-col gap-sm max-h-[340px] overflow-y-auto no-scrollbar">
              {catalog.map((pdf) => {
                const alreadyInShelf = importedIds.includes(pdf.id);
                const badgeBg =
                  pdf.subjectColor === 'blue'
                    ? 'bg-blue-pale'
                    : pdf.subjectColor === 'purple'
                      ? 'bg-purple-pale'
                      : pdf.subjectColor === 'orange'
                        ? 'bg-orange-pale'
                        : 'bg-green-pale';

                return (
                  <motion.button
                    key={pdf.id}
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onPickMockPdf(pdf)}
                    className="w-full text-left bg-surface border border-hairline hover:border-edge rounded-lg p-md flex items-center justify-between gap-sm transition-colors cursor-pointer"
                  >
                    <div className="flex flex-col gap-xs min-w-0">
                      <div className="flex items-center gap-xs">
                        <span
                          className={`h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 ${badgeBg} text-ink`}
                        >
                          {pdf.subject}
                        </span>
                        <span className="font-caption text-caption text-ink2 tabular-nums">
                          {pdf.pageCount} pages
                        </span>
                        {alreadyInShelf && (
                          <span className="h-5 px-2 text-[10px] font-semibold rounded-pill inline-flex items-center bg-card border border-hairline text-ink2">
                            In Shelf
                          </span>
                        )}
                      </div>
                      <span className="font-meta text-meta font-semibold text-ink truncate">
                        {pdf.fileName}
                      </span>
                    </div>
                    <span className="h-8 px-3 text-caption font-semibold rounded-pill inline-flex items-center justify-center shrink-0 bg-night text-night-foreground">
                      Parse
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={onPickLocalFile}
              className="w-full h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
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
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <span>Choose Local .PDF File</span>
            </motion.button>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* Screen 05: Modal — Import PDF & Parsing */
interface ImportPdfModalProps {
  isOpen: boolean;
  fileName: string;
  pageCount: number;
  subjectLabel: string;
  progress: number;
  statusMessage: string;
  errorMessage?: string | null;
  onCancel: () => void;
  onOpenWhenReady: () => void;
}

export const ImportPdfModal: React.FC<ImportPdfModalProps> = ({
  isOpen,
  fileName,
  pageCount,
  subjectLabel,
  progress,
  statusMessage,
  errorMessage,
  onCancel,
  onOpenWhenReady,
}) => {
  const isDone = progress >= 100 && !errorMessage;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="import-parsing-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="absolute inset-0 z-50 bg-ink/35 backdrop-blur-sm flex items-center justify-center px-md"
        >
          <motion.div
            key="import-parsing-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-modal-title"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={MODAL_SPRING}
            className="relative w-full bg-card/95 backdrop-blur-2xl rounded-xl border border-card p-lg shadow-sm flex flex-col gap-md"
          >
            <header className="flex items-center justify-between gap-sm">
              <h1 id="import-modal-title" className="font-title text-card-title text-ink">
                Importing Lecture PDF
              </h1>
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={onCancel}
                aria-label="Close modal"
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

            {/* File Summary Row */}
            <div className="bg-surface rounded-base p-md border border-hairline flex items-center justify-between gap-sm">
              <div className="flex flex-col min-w-0">
                <span className="font-meta text-meta font-semibold text-ink truncate">{fileName}</span>
                <span className="font-caption text-caption text-ink2 tabular-nums">{pageCount} pages</span>
              </div>
              <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink">
                {subjectLabel}
              </span>
            </div>

            {errorMessage ? (
              <div className="bg-red-pale/45 border border-red/40 rounded-md p-md text-meta text-ink">
                {errorMessage}
              </div>
            ) : (
              <div className="flex flex-col gap-sm">
                <div className="flex items-center justify-between gap-sm">
                  <span className="font-meta text-meta text-ink">
                    {progress >= 35 ? '✓ ' : ''}Text &amp; Stacked Equations Parsed
                  </span>
                  <span
                    className={`h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 transition-colors ${
                      progress >= 35 ? 'bg-green-pale text-ink' : 'bg-surface text-ink2 border border-hairline'
                    }`}
                  >
                    {progress >= 35 ? 'Done' : 'Pending'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-sm">
                  <span className="font-meta text-meta text-ink">
                    {progress >= 65 ? '✓ ' : ''}Vector Diagrams Detected
                  </span>
                  <span
                    className={`h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 transition-colors ${
                      progress >= 65 ? 'bg-green-pale text-ink' : 'bg-surface text-ink2 border border-hairline'
                    }`}
                  >
                    {progress >= 65 ? 'Done' : 'Scanning'}
                  </span>
                </div>
                <div className="flex flex-col gap-xs pt-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-meta text-meta font-semibold text-ink">{statusMessage}</span>
                    <span className="font-mono text-caption text-ink2 tabular-nums">{progress}%</span>
                  </div>
                  <div className="h-2 bg-stone rounded-pill overflow-hidden">
                    <motion.div
                      className="h-full bg-orange rounded-pill"
                      initial={{ width: '0%' }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                    />
                  </div>
                </div>
              </div>
            )}

            <footer className="flex items-center justify-end gap-sm pt-xs">
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={onCancel}
                className="h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
              >
                Cancel
              </motion.button>
              <motion.button
                whileTap={isDone ? { scale: 0.96 } : undefined}
                type="button"
                disabled={!isDone}
                onClick={onOpenWhenReady}
                className="h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground disabled:opacity-50 hover:bg-night2 transition-colors cursor-pointer"
              >
                Open When Ready
              </motion.button>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* Screen 08: Modal — PDF Library Switcher */
interface LibrarySwitcherModalProps {
  isOpen: boolean;
  pdfs: PdfDocumentItem[];
  activePdfId: string;
  onSelectPdf: (id: string) => void;
  onDeletePdf: (id: string) => void;
  onImportAnother: () => void;
  onClose: () => void;
}

export const LibrarySwitcherModal: React.FC<LibrarySwitcherModalProps> = ({
  isOpen,
  pdfs,
  activePdfId,
  onSelectPdf,
  onDeletePdf,
  onImportAnother,
  onClose,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="library-switcher-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="absolute inset-0 z-50 bg-ink/35 backdrop-blur-sm flex flex-col justify-end"
          onClick={onClose}
        >
          <motion.section
            key="library-switcher-sheet"
            aria-label="PDF Library and Subject Switcher"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SHEET_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-card/95 backdrop-blur-2xl rounded-t-xl border-t border-card p-lg flex flex-col gap-md shadow-sm"
          >
            <div className="w-10 h-1 bg-edge rounded-pill mx-auto" aria-hidden="true" />

            <header className="flex items-center justify-between gap-sm">
              <h1 className="font-title text-card-title text-ink">
                Study Shelf ({pdfs.length} {pdfs.length === 1 ? 'PDF' : 'PDFs'})
              </h1>
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={onClose}
                aria-label="Close sheet"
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

            <div className="flex flex-col gap-sm max-h-[340px] overflow-y-auto no-scrollbar">
              {pdfs.map((pdf) => {
                const isActive = pdf.id === activePdfId;
                const badgeBg =
                  pdf.subjectColor === 'blue'
                    ? 'bg-blue-pale'
                    : pdf.subjectColor === 'purple'
                      ? 'bg-purple-pale'
                      : pdf.subjectColor === 'orange'
                        ? 'bg-orange-pale'
                        : 'bg-green-pale';

                return (
                  <motion.div
                    key={pdf.id}
                    layout
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onSelectPdf(pdf.id)}
                    className={`rounded-lg p-md flex items-center justify-between gap-sm cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-surface border border-night'
                        : 'bg-card border border-hairline hover:border-edge'
                    }`}
                  >
                    <div className="flex flex-col gap-xs min-w-0">
                      <div className="flex items-center gap-xs">
                        <span
                          className={`h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 ${badgeBg} text-ink`}
                        >
                          {pdf.subject}
                        </span>
                        <span className="font-caption text-caption text-ink2 tabular-nums">
                          {pdf.pageCount} pages
                        </span>
                      </div>
                      <span className="font-meta text-meta font-semibold text-ink truncate">
                        {pdf.fileName}
                      </span>
                    </div>
                    <div className="flex items-center gap-xs shrink-0">
                      {isActive && (
                        <span
                          className="w-7 h-7 rounded-pill bg-night text-night-foreground inline-flex items-center justify-center"
                          aria-label="Active PDF"
                        >
                          <svg
                            className="w-4 h-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M20 6L9 17l-5-5" />
                          </svg>
                        </span>
                      )}
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeletePdf(pdf.id);
                        }}
                        aria-label={`Delete ${pdf.fileName}`}
                        className="w-8 h-8 rounded-pill bg-card border border-edge inline-flex items-center justify-center text-ink2 hover:bg-red-pale hover:text-ink transition-colors cursor-pointer"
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
                          <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={onImportAnother}
              className="w-full h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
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
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span>Import Another PDF</span>
            </motion.button>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* Screen 14: Test Me Summary Modal */
interface TestMeSummaryModalProps {
  isOpen: boolean;
  correctCount: number;
  totalCount: number;
  stepsVerified: number;
  totalSteps: number;
  hasMissed: boolean;
  onReviewMissed: () => void;
  onBackToHub: () => void;
}

export const TestMeSummaryModal: React.FC<TestMeSummaryModalProps> = ({
  isOpen,
  correctCount,
  totalCount,
  stepsVerified,
  totalSteps,
  hasMissed,
  onReviewMissed,
  onBackToHub,
}) => {
  const pct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="test-summary-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="absolute inset-0 z-50 bg-ink/35 backdrop-blur-sm flex items-center justify-center px-md"
        >
          <motion.section
            key="test-summary-card"
            aria-label="Test Me Summary Modal"
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={MODAL_SPRING}
            className="w-full bg-card/95 backdrop-blur-2xl rounded-xl border border-card ring-1 ring-line p-lg shadow-sm flex flex-col gap-md"
          >
            <div className="flex items-center justify-between gap-sm">
              <span className="font-title text-section-title text-ink">Session Complete</span>
              <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink tabular-nums">
                {pct}% Accuracy
              </span>
            </div>

            <div className="bg-surface rounded-lg p-md border border-hairline flex items-baseline justify-between">
              <span className="font-mono text-page-title text-ink font-bold tabular-nums">
                {correctCount} / {totalCount}
              </span>
              <span className="font-caption text-caption text-ink2 tabular-nums">
                {stepsVerified}/{totalSteps} Guided Steps Verified
              </span>
            </div>

            <div className="flex flex-col gap-sm">
              {hasMissed && (
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={onReviewMissed}
                  className="w-full h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
                >
                  <span>Review Missed Question</span>
                </motion.button>
              )}
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={onBackToHub}
                className="w-full h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
              >
                <span>Back to Hub</span>
              </motion.button>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* Screen 14: Clear Cache Confirmation Dialog */
interface ClearCacheModalProps {
  isOpen: boolean;
  cacheSizeMb: number;
  onCancel: () => void;
  onConfirmClear: () => void;
}

export const ClearCacheModal: React.FC<ClearCacheModalProps> = ({
  isOpen,
  cacheSizeMb,
  onCancel,
  onConfirmClear,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="clear-cache-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="absolute inset-0 z-50 bg-ink/35 backdrop-blur-sm flex items-center justify-center px-md"
          onClick={onCancel}
        >
          <motion.article
            key="clear-cache-card"
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={MODAL_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-xl p-md bg-card border border-hairline shadow-sm flex flex-col gap-md"
          >
            <div className="flex items-center justify-between gap-sm">
              <h2 className="font-title text-section-title text-ink">Clear Simulation Cache?</h2>
              <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-red-pale text-ink tabular-nums">
                {cacheSizeMb} MB
              </span>
            </div>
            <p className="font-body text-body text-ink2 text-pretty">
              Clear {cacheSizeMb} MB simulation cache? Your imported PDFs and saved reviewers will stay intact.
            </p>
            <div className="flex items-center justify-end gap-sm">
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={onCancel}
                className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
              >
                Cancel
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={onConfirmClear}
                className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-red-pale text-ink hover:opacity-90 transition-opacity cursor-pointer"
              >
                Clear Cache
              </motion.button>
            </div>
          </motion.article>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* Screen 14: Floating Bottom Dark Pill Toast */
interface FloatingToastProps {
  message: string | null;
}

export const FloatingToast: React.FC<FloatingToastProps> = ({ message }) => {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key="floating-toast"
          initial={{ opacity: 0, y: 18, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={MODAL_SPRING}
          className="absolute bottom-24 left-4 right-4 z-50 flex justify-center pointer-events-none"
        >
          <div
            role="status"
            className="bg-night text-night-foreground rounded-pill px-md py-sm shadow-sm inline-flex items-center gap-xs max-w-full"
          >
            <svg
              className="w-4 h-4 text-green-pale shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
            <span className="font-caption text-caption truncate">{message}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
