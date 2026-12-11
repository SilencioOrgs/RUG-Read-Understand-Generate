import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookmarkedEquation } from '../types';
import {
  filterBookmarks,
  getBookmarkTopic,
  getBookmarkTopics,
} from '../utils/bookmarks';
import { StackedMath } from './StackedMath';
import { CARD_HOVER_TRANSITION, getCardSlideInTransition } from '../utils/motionPresets';

interface BookmarkShelfProps {
  bookmarks: BookmarkedEquation[];
  stackedFractions: boolean;
  onRemoveBookmark: (bookmark: BookmarkedEquation) => void;
  onInspectBookmarkSource: (bookmark: BookmarkedEquation) => void;
  onBrowseFormulas: () => void;
  onStartFlashcards: (deck: BookmarkedEquation[], deckLabel?: string) => void;
  onOpenCheatSheet: () => void;
  onOpenPlotter: (bookmark?: BookmarkedEquation) => void;
}

export const BookmarkShelf: React.FC<BookmarkShelfProps> = ({
  bookmarks,
  stackedFractions,
  onRemoveBookmark,
  onInspectBookmarkSource,
  onBrowseFormulas,
  onStartFlashcards,
  onOpenCheatSheet,
  onOpenPlotter,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [expandedTipId, setExpandedTipId] = useState<string | null>(null);

  const availableTopics = useMemo(() => getBookmarkTopics(bookmarks), [bookmarks]);

  const topicCounts = useMemo(() => {
    const counts: Record<string, number> = { All: bookmarks.length };
    for (const bm of bookmarks) {
      const topic = getBookmarkTopic(bm);
      counts[topic] = (counts[topic] ?? 0) + 1;
    }
    return counts;
  }, [bookmarks]);

  const effectiveTopic =
    topicFilter !== 'All' && !availableTopics.includes(topicFilter) ? 'All' : topicFilter;

  const visibleBookmarks = useMemo(
    () => filterBookmarks(bookmarks, { query: searchQuery, topic: effectiveTopic }),
    [bookmarks, searchQuery, effectiveTopic],
  );

  const isFiltered = searchQuery.trim().length > 0 || effectiveTopic !== 'All';

  const handleResetFilters = () => {
    setSearchQuery('');
    setTopicFilter('All');
  };

  return (
    <section aria-label="Bookmarked Formulas Quick Reference" className="flex flex-col gap-sm">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-sm">
        <div className="flex items-center gap-xs min-w-0">
          <h2 className="font-title text-card-title text-ink truncate">Bookmarked Formulas</h2>
          <span
            data-testid="bookmark-count-badge"
            className="h-5 px-2 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-orange-pale text-ink tabular-nums"
          >
            {isFiltered ? `${visibleBookmarks.length} of ${bookmarks.length}` : bookmarks.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onBrowseFormulas}
          className="font-caption text-caption text-ink2 hover:text-ink underline underline-offset-4 shrink-0 cursor-pointer"
        >
          All
        </button>
      </div>

      {/* Quick Study Actions: Plot Curves, Cheat Sheet & Flashcards */}
      {bookmarks.length > 0 && (
        <div className="rug-glass-dock p-1 rounded-pill grid grid-cols-3 gap-xs">
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={() => onOpenPlotter(visibleBookmarks[0] ?? bookmarks[0])}
            aria-label="Open interactive curve plotter"
            className="h-8 px-2 text-[11px] font-semibold rounded-pill inline-flex items-center justify-center gap-1 whitespace-nowrap bg-orange-pale text-ink border border-orange/35 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <svg
              className="w-3.5 h-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 3v18h18" />
              <path d="M7 15c2-5 4-7 6-4s4 1 6-6" />
            </svg>
            <span>Plot Curve</span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={onOpenCheatSheet}
            aria-label="Open formula cheat sheet"
            className="h-8 px-2 text-[11px] font-semibold rounded-pill inline-flex items-center justify-center gap-1 whitespace-nowrap bg-card/85 text-ink border border-edge/80 hover:bg-stone/50 transition-colors cursor-pointer"
          >
            <svg
              className="w-3.5 h-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="8" y1="13" x2="16" y2="13" />
              <line x1="8" y1="17" x2="13" y2="17" />
            </svg>
            <span>Cheat Sheet</span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={() =>
              onStartFlashcards(
                visibleBookmarks.length > 0 ? visibleBookmarks : bookmarks,
                effectiveTopic !== 'All' ? effectiveTopic : undefined,
              )
            }
            aria-label="Start flashcard review"
            className="h-8 px-2 text-[11px] font-semibold rounded-pill inline-flex items-center justify-center gap-1 whitespace-nowrap bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
          >
            <svg
              className="w-3.5 h-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="2" y="6" width="16" height="12" rx="2" />
              <path d="M6 2h14a2 2 0 0 1 2 2v12" />
            </svg>
            <span>Flashcards</span>
          </motion.button>
        </div>
      )}

      {/* Real-Time Search & Topic Filter Bar */}
      {bookmarks.length > 0 && (
        <div className="flex flex-col gap-xs">
          {/* Keyword Search Input */}
          <div className="h-10 px-3 rounded-pill rug-glass-card border border-edge/80 focus-within:border-orange focus-within:ring-2 focus-within:ring-orange/20 flex items-center gap-2 transition-all">
            <svg
              className="w-4 h-4 text-ink2 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search formulas, symbols, or units..."
              aria-label="Search bookmarked equations"
              className="no-focus-ring w-full min-w-0 bg-transparent text-caption text-ink placeholder:text-ink2/80 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery.length > 0 && (
              <motion.button
                whileTap={{ scale: 0.9 }}
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear bookmark search"
                className="w-5 h-5 rounded-pill bg-surface border border-hairline text-ink2 hover:text-ink inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <svg
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </motion.button>
            )}
          </div>

          {/* Topic Filter Chips */}
          <div
            role="tablist"
            aria-label="Filter bookmarked formulas by topic"
            className="flex items-center gap-xs overflow-x-auto no-scrollbar py-0.5"
          >
            {availableTopics.map((topic) => {
              const active = effectiveTopic === topic;
              const count = topicCounts[topic] ?? 0;
              return (
                <motion.button
                  key={topic}
                  role="tab"
                  aria-selected={active}
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={() => setTopicFilter(topic)}
                  className={`relative z-0 h-7 px-3 text-[11px] font-semibold rounded-pill inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-night-foreground'
                      : 'bg-card text-ink2 border border-hairline hover:border-edge'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="bookmark-topic-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 bg-night rounded-pill z-0"
                    />
                  )}
                  <span className="relative z-10">{topic}</span>
                  <span
                    className={`relative z-10 text-[10px] tabular-nums ${
                      active ? 'text-night-foreground/75' : 'text-ink2/75'
                    }`}
                  >
                    {count}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* Horizontal Quick-Reference Carousel or Empty / No-Match States */}
      {bookmarks.length === 0 ? (
        <div className="bg-card border border-dashed border-edge rounded-lg p-md flex items-center justify-between gap-sm">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="font-meta text-meta font-semibold text-ink">No saved formulas yet</span>
            <span className="font-caption text-caption text-ink2">
              Tap the bookmark icon in Reviewer, Chat, or PDF Reader to pin key equations here.
            </span>
          </div>
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={onBrowseFormulas}
            className="h-[34px] px-3 text-caption font-semibold rounded-pill inline-flex items-center justify-center whitespace-nowrap shrink-0 bg-night text-night-foreground cursor-pointer"
          >
            Browse
          </motion.button>
        </div>
      ) : visibleBookmarks.length === 0 ? (
        <div className="bg-card border border-dashed border-edge rounded-lg p-md flex items-center justify-between gap-sm">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="font-meta text-meta font-semibold text-ink">No matching equations</span>
            <span className="font-caption text-caption text-ink2 truncate">
              {searchQuery.trim()
                ? `No saved formulas match "${searchQuery.trim()}"${effectiveTopic !== 'All' ? ` in ${effectiveTopic}` : ''}.`
                : `No saved formulas in ${effectiveTopic}.`}
            </span>
          </div>
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={handleResetFilters}
            aria-label="Reset search and topic filters"
            className="h-[34px] px-3 text-caption font-semibold rounded-pill inline-flex items-center justify-center whitespace-nowrap shrink-0 bg-night text-night-foreground cursor-pointer"
          >
            Reset
          </motion.button>
        </div>
      ) : (
        <div className="flex items-stretch gap-sm overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-md pt-1 pb-2 -mx-md px-md">
          <AnimatePresence mode="popLayout" initial={true}>
            {visibleBookmarks.map((item, idx) => {
              const badgeBg =
                item.subjectColor === 'blue'
                  ? 'bg-blue-pale'
                  : item.subjectColor === 'purple'
                    ? 'bg-purple-pale'
                    : item.subjectColor === 'orange'
                      ? 'bg-orange-pale'
                      : 'bg-green-pale';
              const tipOpen = expandedTipId === item.id;
              const topicLabel = getBookmarkTopic(item);

              return (
                <motion.article
                  key={item.id}
                  layout
                  initial={{ opacity: 0, x: 14, scale: 0.98 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={getCardSlideInTransition(idx, 0.04)}
                  whileHover={{ y: -2, transition: CARD_HOVER_TRANSITION }}
                  className="group snap-start shrink-0 w-[264px] rug-glass-card border hover:border-edge rounded-lg p-md flex flex-col justify-between gap-sm hover:shadow-[0_8px_20px_rgba(10,10,10,0.08)] dark:hover:shadow-[0_10px_24px_rgba(0,0,0,0.34)] transition-[border-color,box-shadow] duration-200 ease-out"
                >
                  {/* Top Badges & Unbookmark */}
                  <div className="flex items-center justify-between gap-xs">
                    <div className="flex items-center gap-xs min-w-0">
                      <span
                        className={`h-5 px-2 text-[10px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 ${badgeBg} text-ink`}
                      >
                        {topicLabel}
                      </span>
                      <motion.button
                        whileTap={{ scale: 0.92 }}
                        type="button"
                        onClick={() => onInspectBookmarkSource(item)}
                        aria-label={`Verify ${item.title} on page ${item.pageNumber}`}
                        className="h-5 px-2 text-[10px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-yellow-pale/85 text-ink border border-yellow/60 hover:bg-yellow-pale cursor-pointer"
                      >
                        p. {item.pageNumber}
                      </motion.button>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.88 }}
                      type="button"
                      onClick={() => onRemoveBookmark(item)}
                      aria-label={`Remove bookmark for ${item.title}`}
                      className="w-7 h-7 rounded-pill bg-orange-pale/70 text-orange-dark hover:bg-orange-pale inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        viewBox="0 0 24 24"
                        fill="currentColor"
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

                  {/* Formula Title & Stacked Math */}
                  <div className="flex flex-col gap-xs">
                    <h3 className="font-meta text-meta font-semibold text-ink truncate">
                      {item.title}
                    </h3>
                    <div className="bg-surface rounded-base px-sm py-sm border border-hairline group-hover:border-edge/90 transition-colors duration-200 flex items-center justify-center min-h-[58px] overflow-x-auto no-scrollbar">
                      <StackedMath
                        lhs={item.lhs}
                        num={item.num}
                        den={item.den}
                        expression={item.expression}
                        stacked={stackedFractions}
                        className="flex-nowrap whitespace-nowrap !text-[15px]"
                      />
                    </div>
                  </div>

                  {/* Units / Plot & Quick Tip Footer */}
                  <div className="flex flex-col gap-xs">
                    <div className="flex items-center justify-between gap-xs">
                      <span className="font-caption text-[11px] text-ink2 truncate">
                        {item.units || item.pdfFileName}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.calcTip && (
                          <button
                            type="button"
                            onClick={() => setExpandedTipId(tipOpen ? null : item.id)}
                            className="font-caption text-[11px] font-semibold text-ink2 hover:text-ink underline underline-offset-2 shrink-0 cursor-pointer"
                          >
                            {tipOpen ? 'Hide tip' : 'Tip'}
                          </button>
                        )}
                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          type="button"
                          onClick={() => onOpenPlotter(item)}
                          aria-label={`Plot curve for ${item.title}`}
                          className="h-6 px-2 text-[10px] font-semibold rounded-pill inline-flex items-center gap-1 whitespace-nowrap bg-surface text-ink border border-edge hover:bg-orange-pale/60 transition-colors cursor-pointer"
                        >
                          <svg
                            className="w-3 h-3 shrink-0"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M3 3v18h18" />
                            <path d="M7 15c2-5 4-7 6-4s4 1 6-6" />
                          </svg>
                          <span>Plot</span>
                        </motion.button>
                      </div>
                    </div>
                    <AnimatePresence initial={false}>
                      {tipOpen && item.calcTip && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden font-caption text-[11px] text-ink2 bg-surface rounded-sm px-xs py-1 border border-hairline"
                        >
                          {item.calcTip}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
};
