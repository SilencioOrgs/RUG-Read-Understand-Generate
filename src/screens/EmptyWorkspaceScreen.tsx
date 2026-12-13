import React from 'react';
import { motion } from 'motion/react';
import { BUTTON_HOVER_LIFT, BUTTON_TAP_PRESS, SPRING_SECTION } from '../utils/motionPresets';

interface EmptyWorkspaceScreenProps {
  onImportPdf: () => void;
  onBackToOverview: () => void;
  onOpenSettings: () => void;
  onOpenStudyExport: () => void;
  onOpenSciCalcGuide: () => void;
}

export const EmptyWorkspaceScreen: React.FC<EmptyWorkspaceScreenProps> = ({
  onImportPdf,
  onBackToOverview,
  onOpenSettings,
  onOpenStudyExport,
  onOpenSciCalcGuide,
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

      {/* Frosted Glass Fixed Topbar */}
      <header className="relative z-20 shrink-0 min-h-[60px] flex items-center justify-between gap-sm px-md py-3 rug-glass-bar border-b">
        <motion.button
          whileTap={{ scale: 0.95 }}
          type="button"
          onClick={onBackToOverview}
          className="font-wordmark text-wordmark text-ink cursor-pointer"
        >
          RUG
        </motion.button>
        <div className="flex items-center gap-xs">
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={onOpenStudyExport}
            aria-label="Export study summary"
            title="Export study summary (Markdown / PDF)"
            className="h-9 px-3 rounded-pill rug-glass-card border border-edge/70 flex items-center justify-center gap-1.5 shrink-0 text-ink hover:bg-surface transition-colors cursor-pointer"
          >
            <svg
              className="w-3.5 h-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span className="font-meta text-caption font-semibold whitespace-nowrap">Export</span>
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="w-9 h-9 rounded-pill rug-glass-card border border-edge/70 flex items-center justify-center shrink-0 text-ink hover:bg-surface transition-colors cursor-pointer"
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
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </motion.button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar flex flex-col justify-center gap-md px-md py-lg">
        {/* Empty State Frosted Card */}
        <motion.section
          initial={{ opacity: 0, y: 12, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={SPRING_SECTION}
          className="rug-glass-card border rounded-lg p-lg text-center flex flex-col items-center gap-md"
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
              Import a lecture PDF or problem set to start building your study workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-xs w-full pt-xs">
            <motion.button
              whileHover={BUTTON_HOVER_LIFT}
              whileTap={BUTTON_TAP_PRESS}
              type="button"
              onClick={onImportPdf}
              className="h-10 px-5 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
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
            <motion.button
              whileHover={BUTTON_HOVER_LIFT}
              whileTap={BUTTON_TAP_PRESS}
              type="button"
              onClick={onOpenSciCalcGuide}
              className="h-10 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
            >
              <span>Sci-Calc Guide</span>
            </motion.button>
          </div>
        </motion.section>
      </main>
    </div>
  );
};
