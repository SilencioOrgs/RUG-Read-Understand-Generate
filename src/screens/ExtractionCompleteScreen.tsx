import React from 'react';
import { motion } from 'motion/react';
import { PdfDocumentItem } from '../types';

interface ExtractionCompleteScreenProps {
  pdf: PdfDocumentItem;
  onBack: () => void;
  onContinueToChat: () => void;
  onViewHub: () => void;
}

export const ExtractionCompleteScreen: React.FC<ExtractionCompleteScreenProps> = ({
  pdf,
  onBack,
  onContinueToChat,
  onViewHub,
}) => {
  return (
    <div className="h-full w-full bg-surface relative overflow-hidden flex flex-col">
      {/* Subtle Blurred Pastel Orbs */}
      <div
        className="pointer-events-none absolute top-20 -right-12 w-52 h-52 rounded-pill bg-green-pale blur-3xl opacity-55"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-24 -left-12 w-52 h-52 rounded-pill bg-orange-pale blur-3xl opacity-45"
        aria-hidden="true"
      />

      {/* Frosted Fixed Topbar */}
      <header className="relative z-20 shrink-0 flex items-center justify-between gap-sm px-md py-md rug-glass-bar">
        <div className="flex items-center gap-sm">
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={onBack}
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
          <span className="font-wordmark text-wordmark text-ink">RUG</span>
        </div>
        <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink">
          Ready
        </span>
      </header>

      {/* Main ScrollView */}
      <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar flex flex-col justify-center gap-md px-md py-lg">
        <motion.section
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          className="rug-glass-card rounded-xl p-lg flex flex-col gap-md"
        >
          <div className="flex items-center justify-between gap-sm">
            <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink">
              Extraction Complete
            </span>
            <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-blue-pale text-ink">
              {pdf.subject}
            </span>
          </div>

          <div className="flex flex-col gap-xs">
            <h1 className="font-title text-card-title text-ink truncate">{pdf.fileName}</h1>
            <p className="font-meta text-meta text-ink2">{pdf.summary}</p>
          </div>

          <div className="grid grid-cols-2 gap-sm">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rug-glass-card-subtle rounded-base p-md flex flex-col gap-xs"
            >
              <span className="font-title text-card-title text-ink tabular-nums">
                {pdf.examples.length}
              </span>
              <span className="font-caption text-caption text-ink2">Worked Examples</span>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16 }}
              className="rug-glass-card-subtle rounded-base p-md flex flex-col gap-xs"
            >
              <span className="font-title text-card-title text-ink tabular-nums">{pdf.diagramCount}</span>
              <span className="font-caption text-caption text-ink2">Diagrams Detected</span>
            </motion.div>
          </div>

          <div className="flex flex-col gap-sm pt-xs">
            {pdf.examples.length > 0 && (
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={onContinueToChat}
                className="w-full h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
              >
                <span>Continue to Chat</span>
              </motion.button>
            )}
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={onViewHub}
              className={`w-full h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-opacity cursor-pointer ${
                pdf.examples.length > 0
                  ? 'bg-orange-pale text-ink hover:opacity-90'
                  : 'bg-night text-night-foreground hover:bg-night2'
              }`}
            >
              <span>{pdf.examples.length > 0 ? 'View Examples & Test Me' : 'Open Study Hub'}</span>
            </motion.button>
          </div>
        </motion.section>
      </main>
    </div>
  );
};
