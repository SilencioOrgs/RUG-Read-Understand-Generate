import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookmarkedEquation } from '../types';
import { getBookmarkTopic } from '../utils/bookmarks';
import {
  buildFlashcardDefinition,
  calculateMasteryPercent,
  createFlashcardSession,
  createRetryMissedSession,
  FlashcardDirection,
  FlashcardSessionState,
  rateFlashcard,
  shuffleBookmarks,
} from '../utils/flashcards';
import { StackedMath } from './StackedMath';

interface BookmarkFlashcardModalProps {
  isOpen: boolean;
  bookmarks: BookmarkedEquation[];
  deckLabel?: string;
  stackedFractions: boolean;
  onInspectSource: (bookmark: BookmarkedEquation) => void;
  onClose: () => void;
}

export const BookmarkFlashcardModal: React.FC<BookmarkFlashcardModalProps> = ({
  isOpen,
  bookmarks,
  deckLabel,
  stackedFractions,
  onInspectSource,
  onClose,
}) => {
  const [session, setSession] = useState<FlashcardSessionState>(() =>
    createFlashcardSession(bookmarks),
  );

  useEffect(() => {
    if (isOpen) {
      setSession(createFlashcardSession(bookmarks));
    }
  }, [isOpen, bookmarks]);

  const currentCard = session.deck[session.currentIndex] ?? null;
  const totalCards = session.deck.length;
  const answeredCount = session.masteredIds.length + session.reviewAgainIds.length;
  const progressPercent =
    totalCards > 0
      ? Math.min(100, Math.round(((session.isComplete ? totalCards : session.currentIndex) / totalCards) * 100))
      : 0;
  const masteryPercent = calculateMasteryPercent(session.masteredIds.length, totalCards);

  const handleToggleFlip = () => {
    if (session.isComplete || !currentCard) return;
    setSession((prev) => ({ ...prev, isFlipped: !prev.isFlipped }));
  };

  const handleRate = (rating: 'got-it' | 'again') => {
    setSession((prev) => rateFlashcard(prev, rating));
  };

  const handleChangeDirection = (direction: FlashcardDirection) => {
    setSession((prev) => ({
      ...prev,
      direction,
      isFlipped: false,
    }));
  };

  const handleShuffle = () => {
    setSession((prev) =>
      createFlashcardSession(shuffleBookmarks(bookmarks), prev.direction),
    );
  };

  const handleRestartFull = () => {
    setSession((prev) => createFlashcardSession(bookmarks, prev.direction));
  };

  const handleRetryMissed = () => {
    setSession((prev) => createRetryMissedSession(prev));
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ' && !session.isComplete) {
        e.preventDefault();
        setSession((prev) => ({ ...prev, isFlipped: !prev.isFlipped }));
      } else if (session.isFlipped && !session.isComplete) {
        if (e.key === 'ArrowLeft' || e.key === '1') {
          setSession((prev) => rateFlashcard(prev, 'again'));
        } else if (e.key === 'ArrowRight' || e.key === '2') {
          setSession((prev) => rateFlashcard(prev, 'got-it'));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, session.isComplete, session.isFlipped, onClose]);

  const badgeBg =
    currentCard?.subjectColor === 'blue'
      ? 'bg-blue-pale'
      : currentCard?.subjectColor === 'purple'
        ? 'bg-purple-pale'
        : currentCard?.subjectColor === 'orange'
          ? 'bg-orange-pale'
          : 'bg-green-pale';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="flashcard-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Flashcard review mode"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 360, damping: 34 }}
          className="absolute inset-0 z-50 bg-surface flex flex-col overflow-hidden"
        >
          {/* Subtle Warm Corner Glows */}
          <div
            className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-pill bg-orange-pale blur-3xl opacity-45"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute bottom-16 -left-12 w-48 h-48 rounded-pill bg-green-pale blur-3xl opacity-40"
            aria-hidden="true"
          />

          {/* Top Bar */}
          <header className="relative z-20 shrink-0 min-h-[60px] px-md py-3 bg-card/85 backdrop-blur-xl border-b border-hairline flex items-center justify-between gap-sm">
            <div className="flex items-center gap-sm min-w-0">
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={onClose}
                aria-label="Close flashcard review"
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
                  Flashcard Review
                </h1>
                <span className="font-caption text-[11px] text-ink2 truncate tabular-nums">
                  {session.isComplete
                    ? `Completed · ${totalCards} ${totalCards === 1 ? 'card' : 'cards'}`
                    : `${deckLabel ? `${deckLabel} · ` : ''}Card ${session.currentIndex + 1} of ${totalCards}`}
                </span>
              </div>
            </div>

            {totalCards > 1 && (
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={handleShuffle}
                aria-label="Shuffle flashcards"
                className="h-8 px-3 rounded-pill bg-surface border border-edge text-caption font-semibold text-ink inline-flex items-center gap-1.5 hover:bg-stone transition-colors shrink-0 cursor-pointer"
              >
                <svg
                  className="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="16 3 21 3 21 8" />
                  <line x1="4" y1="20" x2="21" y2="3" />
                  <polyline points="21 16 21 21 16 21" />
                  <line x1="15" y1="15" x2="21" y2="21" />
                  <line x1="4" y1="4" x2="9" y2="9" />
                </svg>
                <span>Shuffle</span>
              </motion.button>
            )}
          </header>

          {/* Progress Bar */}
          <div className="relative z-10 h-1.5 w-full bg-stone shrink-0 overflow-hidden">
            <motion.div
              className="h-full bg-orange"
              initial={false}
              animate={{ width: `${progressPercent}%` }}
              transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            />
          </div>

          {/* Main Content */}
          <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-md pt-md pb-6 flex flex-col gap-md">
            {/* Study Direction Switcher */}
            {!session.isComplete && totalCards > 0 && (
              <div
                role="tablist"
                aria-label="Flashcard study direction"
                className="bg-card border border-hairline rounded-pill p-1 grid grid-cols-2 gap-1 shrink-0"
              >
                {(
                  [
                    { id: 'recall-equation', label: 'Recall Equation' },
                    { id: 'recall-definition', label: 'Recall Concept' },
                  ] as const
                ).map((mode) => {
                  const active = session.direction === mode.id;
                  return (
                    <button
                      key={mode.id}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => handleChangeDirection(mode.id)}
                      className={`relative z-0 h-8 rounded-pill text-caption font-semibold transition-colors cursor-pointer ${
                        active ? 'text-night-foreground' : 'text-ink2 hover:text-ink'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="flashcard-direction-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 bg-night rounded-pill z-0"
                        />
                      )}
                      <span className="relative z-10">{mode.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Active Flashcard OR Session Summary */}
            {session.isComplete ? (
              <motion.section
                key="flashcard-summary"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 340, damping: 28 }}
                className="my-auto bg-card border border-hairline rounded-xl p-lg flex flex-col items-center text-center gap-md shadow-sm"
              >
                <div className="w-16 h-16 rounded-pill bg-green-pale/80 text-ink flex items-center justify-center font-title text-card-title tabular-nums">
                  {masteryPercent}%
                </div>
                <div className="flex flex-col gap-xs">
                  <h2 className="font-title text-card-title text-ink">
                    {masteryPercent === 100
                      ? 'Deck Mastered!'
                      : `${masteryPercent}% Mastered`}
                  </h2>
                  <p className="font-body text-meta text-ink2">
                    {session.reviewAgainIds.length > 0
                      ? `You nailed ${session.masteredIds.length} of ${totalCards} equations. Drill the missed ones to lock them in.`
                      : `Every bookmarked formula in this deck is locked in for exam day.`}
                  </p>
                </div>

                {/* Mastery Pill Breakdown */}
                <div className="flex items-center justify-center gap-sm flex-wrap">
                  <span className="h-7 px-3 rounded-pill bg-green-pale text-ink text-caption font-semibold inline-flex items-center gap-1.5 tabular-nums">
                    <span>{session.masteredIds.length}</span>
                    <span>Got It</span>
                  </span>
                  <span className="h-7 px-3 rounded-pill bg-red-pale/80 text-ink text-caption font-semibold inline-flex items-center gap-1.5 tabular-nums">
                    <span>{session.reviewAgainIds.length}</span>
                    <span>Need Practice</span>
                  </span>
                </div>

                {/* Summary Actions */}
                <div className="w-full flex flex-col gap-xs pt-xs">
                  {session.reviewAgainIds.length > 0 && (
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={handleRetryMissed}
                      className="h-11 w-full rounded-pill bg-night text-night-foreground text-meta font-semibold cursor-pointer"
                    >
                      Practice Missed ({session.reviewAgainIds.length})
                    </motion.button>
                  )}
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={handleRestartFull}
                    className={`h-11 w-full rounded-pill text-meta font-semibold cursor-pointer ${
                      session.reviewAgainIds.length === 0
                        ? 'bg-night text-night-foreground'
                        : 'bg-surface border border-edge text-ink hover:bg-stone'
                    }`}
                  >
                    Restart Full Deck
                  </motion.button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-10 w-full rounded-pill text-caption font-semibold text-ink2 hover:text-ink cursor-pointer"
                  >
                    Back to Study Hub
                  </button>
                </div>
              </motion.section>
            ) : currentCard ? (
              <div className="flex-1 flex flex-col justify-center gap-sm">
                {/* Live Session Score Strip */}
                <div className="flex items-center justify-between text-[11px] font-semibold text-ink2 px-1">
                  <span className="tabular-nums">
                    Reviewed {answeredCount}/{totalCards}
                  </span>
                  <div className="flex items-center gap-sm tabular-nums">
                    <span className="text-green">{session.masteredIds.length} Got It</span>
                    <span className="text-orange-dark">{session.reviewAgainIds.length} Practice</span>
                  </div>
                </div>

                {/* Interactive Flip Card */}
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`${currentCard.id}-${session.isFlipped ? 'back' : 'front'}-${session.direction}`}
                    initial={{ opacity: 0, rotateY: session.isFlipped ? -14 : 14, scale: 0.97 }}
                    animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                    exit={{ opacity: 0, rotateY: session.isFlipped ? 14 : -14, scale: 0.97 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="bg-card border border-edge rounded-xl p-lg min-h-[320px] flex flex-col justify-between gap-md shadow-sm"
                  >
                    {/* Card Top Metadata */}
                    <div className="flex items-center justify-between gap-xs">
                      <div className="flex items-center gap-xs">
                        <span
                          className={`h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap ${badgeBg} text-ink`}
                        >
                          {getBookmarkTopic(currentCard)}
                        </span>
                        <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap bg-surface border border-hairline text-ink2">
                          {session.isFlipped ? 'Answer' : 'Prompt'}
                        </span>
                      </div>

                      {session.isFlipped && (
                        <motion.button
                          whileTap={{ scale: 0.92 }}
                          type="button"
                          onClick={() => onInspectSource(currentCard)}
                          aria-label={`Verify ${currentCard.title} on page ${currentCard.pageNumber}`}
                          className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap bg-yellow-pale/90 text-ink border border-yellow/60 hover:bg-yellow-pale cursor-pointer"
                        >
                          Verify · p. {currentCard.pageNumber}
                        </motion.button>
                      )}
                    </div>

                    {/* Card Center Content */}
                    <button
                      type="button"
                      onClick={handleToggleFlip}
                      aria-label={session.isFlipped ? 'Show prompt side' : 'Reveal flashcard answer'}
                      className="flex-1 w-full text-left flex flex-col items-center justify-center gap-md py-sm cursor-pointer focus:outline-none"
                    >
                      {!session.isFlipped ? (
                        session.direction === 'recall-equation' ? (
                          <div className="w-full flex flex-col items-center text-center gap-sm">
                            <span className="font-caption text-[11px] uppercase tracking-wider text-ink2">
                              Write or recall the equation for
                            </span>
                            <h2 className="font-title text-[24px] leading-tight text-ink">
                              {currentCard.title}
                            </h2>
                            {currentCard.units && (
                              <span className="h-7 px-3 rounded-pill bg-surface border border-hairline text-caption text-ink2 inline-flex items-center">
                                Units: {currentCard.units}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="w-full flex flex-col items-center text-center gap-md">
                            <span className="font-caption text-[11px] uppercase tracking-wider text-ink2">
                              Identify this equation &amp; its definition
                            </span>
                            <div className="w-full bg-surface rounded-lg px-md py-lg border border-hairline flex items-center justify-center overflow-x-auto no-scrollbar">
                              <StackedMath
                                lhs={currentCard.lhs}
                                num={currentCard.num}
                                den={currentCard.den}
                                expression={currentCard.expression}
                                stacked={stackedFractions}
                                className="flex-nowrap whitespace-nowrap !text-[18px]"
                              />
                            </div>
                          </div>
                        )
                      ) : (
                        <div className="w-full flex flex-col items-center text-center gap-md">
                          {session.direction === 'recall-definition' && (
                            <h2 className="font-title text-card-title text-ink">
                              {currentCard.title}
                            </h2>
                          )}
                          <div className="w-full bg-surface rounded-lg px-md py-md border border-hairline flex items-center justify-center overflow-x-auto no-scrollbar">
                            <StackedMath
                              lhs={currentCard.lhs}
                              num={currentCard.num}
                              den={currentCard.den}
                              expression={currentCard.expression}
                              stacked={stackedFractions}
                              className="flex-nowrap whitespace-nowrap !text-[18px]"
                            />
                          </div>
                          <p className="font-body text-meta text-ink2 leading-relaxed">
                            {buildFlashcardDefinition(currentCard)}
                          </p>
                          {currentCard.calcTip && (
                            <div className="w-full text-left bg-purple-pale/45 border border-purple/30 rounded-md px-sm py-xs">
                              <span className="font-caption text-[11px] font-semibold text-ink block">
                                Sci-Calc Tip
                              </span>
                              <span className="font-caption text-[11px] text-ink2">
                                {currentCard.calcTip}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </button>

                    {/* Card Bottom Hint */}
                    <div className="flex items-center justify-center pt-xs border-t border-hairline">
                      <span className="font-caption text-[11px] text-ink2">
                        {session.isFlipped
                          ? 'Rate how well you recalled this formula below'
                          : 'Tap the card or press Reveal Answer'}
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            ) : null}
          </main>

          {/* Bottom Action Dock */}
          {!session.isComplete && currentCard && (
            <footer className="relative z-20 shrink-0 px-md py-md bg-card/90 backdrop-blur-xl border-t border-hairline">
              {!session.isFlipped ? (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={handleToggleFlip}
                  className="h-12 w-full rounded-pill bg-night text-night-foreground text-meta font-semibold shadow-sm cursor-pointer"
                >
                  Reveal Answer
                </motion.button>
              ) : (
                <div className="grid grid-cols-2 gap-sm">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => handleRate('again')}
                    aria-label="Mark as need practice"
                    className="h-12 rounded-pill bg-red-pale/80 border border-red/40 text-ink text-meta font-semibold hover:bg-red-pale transition-colors cursor-pointer"
                  >
                    Need Practice
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => handleRate('got-it')}
                    aria-label="Mark as got it"
                    className="h-12 rounded-pill bg-green-pale border border-green/40 text-ink text-meta font-semibold hover:bg-green-pale/85 transition-colors cursor-pointer"
                  >
                    Got It
                  </motion.button>
                </div>
              )}
            </footer>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
