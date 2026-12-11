import React from 'react';
import { motion } from 'motion/react';
import { StudyMode } from '../types';

interface OverviewScreenProps {
  studyMode: StudyMode;
  onSelectStudyMode: (mode: StudyMode) => void;
  onOpenSciCalcGuide: () => void;
  onContinueWithPdf: () => void;
  onExploreSample: () => void;
}

export const OverviewScreen: React.FC<OverviewScreenProps> = ({
  studyMode,
  onSelectStudyMode,
  onOpenSciCalcGuide,
  onContinueWithPdf,
  onExploreSample,
}) => {
  return (
    <div className="h-full w-full bg-surface relative overflow-hidden flex flex-col">
      {/* Subtle Blurred Pastel Orbs */}
      <div
        className="pointer-events-none absolute -top-12 -right-12 w-56 h-56 rounded-pill bg-orange-pale blur-3xl opacity-55"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-64 -left-16 w-52 h-52 rounded-pill bg-blue-pale blur-3xl opacity-50"
        aria-hidden="true"
      />

      {/* Top Bar */}
      <header className="relative z-10 shrink-0 flex items-center justify-between gap-sm px-md pt-lg pb-sm">
        <span className="font-wordmark text-wordmark text-ink">RUG</span>
        <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-blue-pale text-ink">
          Eng. Suite
        </span>
      </header>

      {/* Scrollable Main Content */}
      <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-md py-md flex flex-col justify-center gap-md">
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col gap-xs"
        >
          <h1 className="font-title text-page-title text-ink text-balance">
            Learn Physics &amp; Calculus straight from your PDFs{' '}
            <span className="inline-block bg-orange-pale text-orange-dark px-3 py-0.5 rounded-md mt-1">
              Step-by-Step
            </span>
          </h1>
        </motion.section>

        {/* A. 2-Option Content Selector (Bento Toggle Cards) */}
        <section className="flex flex-col gap-sm">
          <span className="font-caption text-caption text-ink2">Select Study Content Type</span>

          <div className="grid grid-cols-2 gap-sm">
            {/* Card 1: Pure Words / Vocab */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelectStudyMode('words')}
              className={`bg-card rounded-lg p-md flex flex-col gap-xs text-left transition-all cursor-pointer ${
                studyMode === 'words'
                  ? 'border-2 border-night shadow-sm'
                  : 'border border-hairline hover:border-edge'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <svg
                  className="w-5 h-5 text-ink"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
                <span
                  className={`h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 transition-colors ${
                    studyMode === 'words' ? 'bg-orange-pale text-ink' : 'bg-blue-pale text-ink'
                  }`}
                >
                  {studyMode === 'words' ? 'Active' : 'Terms'}
                </span>
              </div>
              <span className="font-title text-section-title text-ink mt-xs">Pure Words / Vocab</span>
              <span className="font-caption text-caption text-ink2">
                Definitions, concepts &amp; theory notes
              </span>
            </motion.button>

            {/* Card 2: Including Math */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelectStudyMode('math')}
              className={`bg-card rounded-lg p-md flex flex-col gap-xs text-left transition-all cursor-pointer ${
                studyMode === 'math'
                  ? 'border-2 border-night shadow-sm'
                  : 'border border-hairline hover:border-edge'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <svg
                  className="w-5 h-5 text-ink"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 4c-2 0-3 2-4 8s-2 8-4 8" />
                  <path d="M6 12h12" />
                </svg>
                <span
                  className={`h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 transition-colors ${
                    studyMode === 'math' ? 'bg-orange-pale text-ink' : 'bg-blue-pale text-ink'
                  }`}
                >
                  {studyMode === 'math' ? 'Active' : 'Formulas'}
                </span>
              </div>
              <span className="font-title text-section-title text-ink mt-xs">Including Math</span>
              <span className="font-caption text-caption text-ink2">
                Stacked formulas, 3D sims &amp; diagrams
              </span>
            </motion.button>
          </div>
        </section>

        {/* B. Bento-Style Feature Card: Sci-Calc Techniques */}
        <motion.article
          whileTap={{ scale: 0.985 }}
          onClick={onOpenSciCalcGuide}
          className="bg-card/85 backdrop-blur-xl border border-edge rounded-xl p-md flex flex-col gap-sm shadow-sm cursor-pointer hover:border-night/40 transition-colors"
        >
          <div className="flex items-start justify-between gap-sm">
            <div className="flex flex-col">
              <h2 className="font-title text-section-title text-ink">Sci-Calc Techniques</h2>
              <p className="font-caption text-caption text-ink2">Animated button-by-button shortcuts</p>
            </div>
            <div className="flex items-center gap-xs shrink-0">
              <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-purple-pale text-ink">
                Interactive
              </span>
              <button
                type="button"
                aria-label="Open Sci-Calc Techniques"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenSciCalcGuide();
                }}
                className="w-8 h-8 bg-surface border border-hairline rounded-pill flex items-center justify-center text-ink hover:bg-stone transition-colors cursor-pointer"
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
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>

          {/* Embedded Animated Keypress Stage */}
          <div className="bg-night text-night-foreground rounded-base p-sm flex items-center justify-between gap-sm">
            <div className="flex items-center gap-xs">
              <span className="bg-night2 border border-muted rounded-sm px-2 py-1 font-mono text-[11px] text-yellow-pale">
                SHIFT
              </span>
              <span className="text-tertiary font-mono text-xs" aria-hidden="true">
                →
              </span>
              <span className="relative animate-key-tap bg-orange text-ink font-bold rounded-sm px-2.5 py-1 font-mono text-[11px] ring-4 ring-orange/35 inline-flex items-center gap-1">
                <span>CALC</span>
                <svg className="w-3 h-3" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <circle cx="8" cy="8" r="6" stroke="#0a0a0a" strokeWidth="1.5" strokeDasharray="3 2" />
                  <circle cx="8" cy="8" r="2" fill="#0a0a0a" />
                </svg>
              </span>
              <span className="text-tertiary font-mono text-xs" aria-hidden="true">
                →
              </span>
              <span className="bg-night2 border border-muted rounded-sm px-2 py-1 font-mono text-[11px] text-green-pale">
                =
              </span>
            </div>
            <span className="font-mono text-[11px] text-green-pale whitespace-nowrap">SOLVE Trick</span>
          </div>
        </motion.article>
      </main>

      {/* C. Bottom Primary CTA */}
      <footer className="relative z-10 shrink-0 px-md pb-lg pt-sm flex flex-col items-center gap-sm">
        <motion.button
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onContinueWithPdf}
          className="w-full h-11 px-4 text-meta font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
        >
          <span>Continue with PDF</span>
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.97 }}
          type="button"
          onClick={onExploreSample}
          className="font-meta text-meta text-ink2 underline underline-offset-4 py-xs hover:text-ink transition-colors cursor-pointer"
        >
          New here? Explore a sample handout
        </motion.button>
      </footer>
    </div>
  );
};
