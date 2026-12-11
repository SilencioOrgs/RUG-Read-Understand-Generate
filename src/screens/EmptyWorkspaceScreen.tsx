import React from 'react';
import { motion } from 'motion/react';

interface EmptyWorkspaceScreenProps {
  onImportPdf: () => void;
  onLoadSample: () => void;
  onBackToOverview: () => void;
}

export const EmptyWorkspaceScreen: React.FC<EmptyWorkspaceScreenProps> = ({
  onImportPdf,
  onLoadSample,
  onBackToOverview,
}) => {
  return (
    <div className="h-full w-full bg-surface relative overflow-hidden flex flex-col">
      {/* Subtle Blurred Pastel Orbs */}
      <div
        className="pointer-events-none absolute top-16 -right-12 w-52 h-52 rounded-pill bg-orange-pale blur-3xl opacity-45"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-24 -left-12 w-48 h-48 rounded-pill bg-blue-pale blur-3xl opacity-45"
        aria-hidden="true"
      />

      {/* Frosted Fixed Topbar */}
      <header className="relative z-20 shrink-0 flex items-center justify-between gap-sm px-md py-md bg-card/85 backdrop-blur-xl border-b border-hairline">
        <motion.button
          whileTap={{ scale: 0.95 }}
          type="button"
          onClick={onBackToOverview}
          className="font-wordmark text-wordmark text-ink cursor-pointer"
        >
          RUG
        </motion.button>
        <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-blue-pale text-ink">
          Eng. Suite
        </span>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar flex flex-col justify-center gap-md px-md py-lg">
        {/* Empty State Frosted Card */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="bg-card/85 backdrop-blur-xl border border-card ring-1 ring-line rounded-lg p-lg text-center flex flex-col items-center gap-md shadow-sm"
        >
          <div className="w-14 h-14 rounded-base bg-surface border border-hairline flex items-center justify-center">
            <svg
              className="w-7 h-7 text-ink"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6" />
              <path d="M12 18v-6M9 15h6" />
            </svg>
          </div>

          <div className="flex flex-col gap-xs">
            <h1 className="font-title text-card-title text-ink">Your study shelf is empty</h1>
            <p className="font-body text-body text-ink2 text-pretty">
              Import a lecture PDF or problem set to extract examples, chat with diagrams, and unlock quizzes.
            </p>
          </div>

          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={onImportPdf}
            className="h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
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
            <span>Import PDF</span>
          </motion.button>
        </motion.section>

        {/* "New Here? Try a Sample" Card */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.08 }}
          className="bg-card border border-hairline rounded-base p-md flex flex-col gap-sm"
        >
          <div className="flex items-center justify-between gap-sm">
            <span className="font-title text-section-title text-ink">New Here? Try a Sample</span>
            <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink">
              Physics
            </span>
          </div>

          <div className="flex items-center justify-between gap-sm pt-xs border-t border-hairline">
            <div className="flex flex-col min-w-0">
              <span className="font-meta text-meta text-ink truncate">EngPhys_Ch04_Dynamics.pdf</span>
              <span className="font-caption text-caption text-ink2 tabular-nums">48 pages, 6 diagrams</span>
            </div>
            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={onLoadSample}
              className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
            >
              <span>Load Sample</span>
            </motion.button>
          </div>
        </motion.section>
      </main>
    </div>
  );
};
