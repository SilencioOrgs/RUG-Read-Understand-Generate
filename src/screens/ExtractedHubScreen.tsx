import React from 'react';
import { motion } from 'motion/react';
import { BookmarkedEquation, PdfDocumentItem, ScreenId, SourceCitationRequest, WorkedExample } from '../types';
import { BottomPillNav } from '../components/BottomPillNav';
import { BookmarkShelf } from '../components/BookmarkShelf';
import {
  BUTTON_HOVER_LIFT,
  BUTTON_TAP_PRESS,
  CARD_HOVER_GENTLE,
  CARD_HOVER_LIFT,
  CARD_TAP_PRESS,
  getCardSlideInTransition,
  SPRING_SECTION,
} from '../utils/motionPresets';

interface ExtractedHubScreenProps {
  activePdf: PdfDocumentItem;
  selectedExampleId: string;
  bookmarks: BookmarkedEquation[];
  stackedFractions: boolean;
  onSelectExample: (exId: string) => void;
  onOpenSettings: () => void;
  onOpenLibrarySwitcher: () => void;
  onImportPdf: () => void;
  onOpenPdfReader: () => void;
  onInspectSource: (citation: SourceCitationRequest) => void;
  onRemoveBookmark: (bookmark: BookmarkedEquation) => void;
  onInspectBookmarkSource: (bookmark: BookmarkedEquation) => void;
  onStartFlashcards: (deck: BookmarkedEquation[], deckLabel?: string) => void;
  onOpenCheatSheet: () => void;
  onOpenStudyExport: () => void;
  onOpenPlotter: (bookmark?: BookmarkedEquation) => void;
  onOpenValidator: (bookmark?: BookmarkedEquation) => void;
  onOpenChat: (ex: WorkedExample) => void;
  onOpenReviewer: () => void;
  onOpenTestMe: () => void;
  onNavigateTab: (screen: ScreenId) => void;
}

export const ExtractedHubScreen: React.FC<ExtractedHubScreenProps> = ({
  activePdf,
  selectedExampleId,
  bookmarks,
  stackedFractions,
  onSelectExample,
  onOpenSettings,
  onOpenLibrarySwitcher,
  onImportPdf,
  onOpenPdfReader,
  onInspectSource,
  onRemoveBookmark,
  onInspectBookmarkSource,
  onStartFlashcards,
  onOpenCheatSheet,
  onOpenStudyExport,
  onOpenPlotter,
  onOpenValidator,
  onOpenChat,
  onOpenReviewer,
  onOpenTestMe,
  onNavigateTab,
}) => {
  const subjectBg =
    activePdf.subjectColor === 'blue'
      ? 'bg-blue-pale'
      : activePdf.subjectColor === 'purple'
        ? 'bg-purple-pale'
        : activePdf.subjectColor === 'orange'
          ? 'bg-orange-pale'
          : 'bg-green-pale';

  const exampleCountLabel = `${activePdf.examples.length} ${
    activePdf.examples.length === 1 ? 'Example' : 'Examples'
  }`;

  return (
    <div className="h-full w-full bg-surface relative overflow-hidden flex flex-col">
      {/* Subtle Blurred Pastel Orbs for Ambient Glass Depth */}
      <div
        className="pointer-events-none absolute -top-12 right-0 w-56 h-56 rounded-pill bg-green-pale blur-3xl opacity-55"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-72 -left-14 w-56 h-56 rounded-pill bg-blue-pale blur-3xl opacity-55"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-16 right-4 w-48 h-48 rounded-pill bg-orange-pale blur-3xl opacity-35"
        aria-hidden="true"
      />

      {/* Frosted Glass Top App Bar */}
      <header className="relative z-20 shrink-0 min-h-[60px] flex items-center justify-between gap-sm px-md py-3 rug-glass-bar border-b">
        <span className="font-wordmark text-wordmark text-ink">RUG</span>
        <div className="flex items-center gap-xs">
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={onOpenPdfReader}
            className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink hover:opacity-90 transition-opacity cursor-pointer"
          >
            {exampleCountLabel}
          </motion.button>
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

      {/* Main ScrollView (bottom padding clears floating pill nav) */}
      <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar flex flex-col gap-md px-md pt-md pb-28">
        {/* Compact PDF Header Card */}
        <motion.section
          initial={{ opacity: 0, y: 10, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={SPRING_SECTION}
          whileHover={CARD_HOVER_GENTLE}
          data-testid="hub-pdf-header-card"
          className="rug-glass-card rug-card-interactive border rounded-lg p-md flex flex-col gap-sm"
        >
          <div className="flex items-center justify-between gap-sm">
            <motion.button
              whileTap={CARD_TAP_PRESS}
              type="button"
              onClick={onOpenLibrarySwitcher}
              className="flex flex-col gap-xs min-w-0 text-left group cursor-pointer"
              title="Switch PDF from Study Shelf"
            >
              <div className="flex items-center gap-xs">
                <span
                  className={`h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 ${subjectBg} text-ink`}
                >
                  {activePdf.subject}
                </span>
                <span className="font-caption text-caption text-ink2 tabular-nums">
                  {activePdf.pageCount}p, {activePdf.diagramCount} diagrams
                </span>
              </div>
              <div className="flex items-center gap-xs min-w-0">
                <h1 className="font-title text-section-title text-ink truncate group-hover:underline">
                  {activePdf.fileName}
                </h1>
                <svg
                  className="w-3.5 h-3.5 text-ink2 shrink-0 transition-transform duration-200 group-hover:translate-y-0.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>
            </motion.button>
          </div>

          <div className="flex items-center gap-xs pt-xs border-t border-hairline">
            <motion.button
              whileHover={BUTTON_HOVER_LIFT}
              whileTap={BUTTON_TAP_PRESS}
              type="button"
              onClick={onOpenPdfReader}
              className="flex-1 h-[34px] px-3 text-caption font-semibold rounded-pill inline-flex items-center justify-center whitespace-nowrap shrink-0 bg-surface text-ink border border-edge hover:bg-stone transition-colors cursor-pointer"
            >
              Read PDF
            </motion.button>
            <motion.button
              whileHover={BUTTON_HOVER_LIFT}
              whileTap={BUTTON_TAP_PRESS}
              type="button"
              onClick={onImportPdf}
              className="flex-1 h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
            >
              <svg
                className="w-3.5 h-3.5"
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
          </div>
        </motion.section>

        {/* Quick-Reference Bookmarked Formulas Shelf */}
        <BookmarkShelf
          bookmarks={bookmarks}
          stackedFractions={stackedFractions}
          onRemoveBookmark={onRemoveBookmark}
          onInspectBookmarkSource={onInspectBookmarkSource}
          onBrowseFormulas={onOpenReviewer}
          onStartFlashcards={onStartFlashcards}
          onOpenCheatSheet={onOpenCheatSheet}
          onOpenPlotter={onOpenPlotter}
          onOpenValidator={onOpenValidator}
        />

        {/* Section Heading */}
        <div className="flex items-center justify-between">
          <h2 className="font-title text-card-title text-ink">Worked Examples</h2>
          <button
            type="button"
            onClick={onOpenTestMe}
            className="font-caption text-caption text-ink2 hover:text-ink underline underline-offset-4 cursor-pointer"
          >
            Test Me Unlocked
          </button>
        </div>

        {/* Example Cards */}
        <div className="flex flex-col gap-md">
          {activePdf.examples.length === 0 ? (
            <motion.article
              initial={{ opacity: 0, y: 10, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={SPRING_SECTION}
              className="rug-glass-card border border-dashed border-edge rounded-lg p-md flex flex-col items-center text-center gap-xs"
            >
              <span className="font-meta text-meta font-semibold text-ink">
                No worked examples extracted yet
              </span>
              <p className="font-caption text-caption text-ink2 text-pretty">
                Connect the backend extraction pipeline to parse step-by-step problems, diagrams, and interactive simulations from {activePdf.fileName}.
              </p>
            </motion.article>
          ) : (
            activePdf.examples.map((ex, idx) => {
            const isExpanded =
              ex.id === selectedExampleId ||
              (idx === 0 && !activePdf.examples.some((e) => e.id === selectedExampleId));

            if (isExpanded) {
              return (
                <motion.article
                  key={ex.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={getCardSlideInTransition(idx)}
                  whileHover={CARD_HOVER_GENTLE}
                  data-testid={`hub-example-card-${ex.id}`}
                  className="rug-glass-card rug-card-interactive border rounded-lg p-md flex flex-col gap-sm"
                >
                  <div className="flex items-center justify-between gap-xs">
                    <div className="flex items-center gap-xs">
                      <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-blue-pale text-ink">
                        {ex.figureLabel}
                      </span>
                      <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-purple-pale text-ink">
                        {ex.simBadge}
                      </span>
                    </div>
                    <motion.button
                      whileHover={BUTTON_HOVER_LIFT}
                      whileTap={BUTTON_TAP_PRESS}
                      type="button"
                      onClick={() =>
                        onInspectSource({
                          pageNumber: ex.pageNumber,
                          claimLabel: ex.title,
                          figureLabel: ex.figureLabel,
                        })
                      }
                      className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center gap-1 whitespace-nowrap shrink-0 bg-yellow-pale/80 text-ink border border-yellow/60 hover:bg-yellow-pale transition-colors cursor-pointer"
                      aria-label={`Verify source on page ${ex.pageNumber} for ${ex.title}`}
                    >
                      <span>Verify · p. {ex.pageNumber}</span>
                    </motion.button>
                  </div>

                  <div>
                    <h3 className="font-title text-section-title text-ink text-balance">{ex.title}</h3>
                    <p className="font-meta text-meta text-ink2 mt-xs">{ex.shortDescription}</p>
                  </div>

                  <footer className="grid grid-cols-3 gap-xs pt-xs">
                    <motion.button
                      whileHover={BUTTON_HOVER_LIFT}
                      whileTap={BUTTON_TAP_PRESS}
                      type="button"
                      onClick={() => onOpenChat(ex)}
                      className="h-[34px] px-3 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
                    >
                      Chat
                    </motion.button>
                    <motion.button
                      whileHover={BUTTON_HOVER_LIFT}
                      whileTap={BUTTON_TAP_PRESS}
                      type="button"
                      onClick={onOpenReviewer}
                      className="h-[34px] px-3 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
                    >
                      Review
                    </motion.button>
                    <motion.button
                      whileHover={BUTTON_HOVER_LIFT}
                      whileTap={BUTTON_TAP_PRESS}
                      type="button"
                      onClick={onOpenTestMe}
                      className="h-[34px] px-3 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-orange-pale text-ink hover:opacity-95 transition-opacity cursor-pointer"
                    >
                      Test Me
                    </motion.button>
                  </footer>
                </motion.article>
              );
            }

            return (
              <motion.article
                key={ex.id}
                layout
                initial={{ opacity: 0, y: 12, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={getCardSlideInTransition(idx)}
                whileHover={CARD_HOVER_LIFT}
                whileTap={CARD_TAP_PRESS}
                onClick={() => onSelectExample(ex.id)}
                data-testid={`hub-example-card-${ex.id}`}
                className="group rug-glass-card rug-card-interactive border rounded-lg p-md flex flex-col gap-sm cursor-pointer"
              >
                <div className="flex items-center gap-xs">
                  <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-blue-pale text-ink">
                    {ex.figureLabel}
                  </span>
                  <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-purple-pale text-ink">
                    {ex.simBadge}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-sm">
                  <div className="min-w-0">
                    <h3 className="font-title text-section-title text-ink text-balance">{ex.title}</h3>
                    <p className="font-caption text-caption text-ink2 mt-xs">{ex.shortDescription}</p>
                  </div>
                  <svg
                    className="w-5 h-5 text-ink2 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </div>
              </motion.article>
            );
          })
          )}
        </div>
      </main>

      <BottomPillNav activeScreen="hub" onNavigate={onNavigateTab} />
    </div>
  );
};
