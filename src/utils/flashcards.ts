import { BookmarkedEquation } from '../types';
import { getBookmarkTopic } from './bookmarks';

export type FlashcardDirection = 'recall-equation' | 'recall-definition';
export type FlashcardRating = 'got-it' | 'again';

export interface FlashcardSessionState {
  deck: BookmarkedEquation[];
  currentIndex: number;
  isFlipped: boolean;
  direction: FlashcardDirection;
  masteredIds: string[];
  reviewAgainIds: string[];
  isComplete: boolean;
}

export function createFlashcardSession(
  bookmarks: BookmarkedEquation[],
  direction: FlashcardDirection = 'recall-equation',
): FlashcardSessionState {
  const deck = [...bookmarks];
  return {
    deck,
    currentIndex: 0,
    isFlipped: false,
    direction,
    masteredIds: [],
    reviewAgainIds: [],
    isComplete: deck.length === 0,
  };
}

export function rateFlashcard(
  state: FlashcardSessionState,
  rating: FlashcardRating,
): FlashcardSessionState {
  if (state.isComplete || state.deck.length === 0) return state;
  const current = state.deck[state.currentIndex];
  if (!current) return state;

  const masteredSet = new Set(state.masteredIds);
  const againSet = new Set(state.reviewAgainIds);

  if (rating === 'got-it') {
    masteredSet.add(current.id);
    againSet.delete(current.id);
  } else {
    againSet.add(current.id);
    masteredSet.delete(current.id);
  }

  const nextIndex = state.currentIndex + 1;
  const isComplete = nextIndex >= state.deck.length;

  return {
    ...state,
    currentIndex: isComplete ? state.currentIndex : nextIndex,
    isFlipped: false,
    masteredIds: Array.from(masteredSet),
    reviewAgainIds: Array.from(againSet),
    isComplete,
  };
}

export function createRetryMissedSession(
  state: FlashcardSessionState,
): FlashcardSessionState {
  const missedSet = new Set(state.reviewAgainIds);
  const missedDeck = state.deck.filter((item) => missedSet.has(item.id));
  return createFlashcardSession(missedDeck, state.direction);
}

export function shuffleBookmarks(
  bookmarks: BookmarkedEquation[],
  rng: () => number = Math.random,
): BookmarkedEquation[] {
  const copy = [...bookmarks];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function calculateMasteryPercent(masteredCount: number, totalCount: number): number {
  if (totalCount <= 0) return 0;
  return Math.round((masteredCount / totalCount) * 100);
}

export function buildFlashcardDefinition(bookmark: BookmarkedEquation): string {
  const topic = getBookmarkTopic(bookmark);
  const parts: string[] = [];
  if (bookmark.sourceQuote) {
    const cleaned = bookmark.sourceQuote.trim();
    const capitalized = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    parts.push(capitalized.endsWith('.') ? capitalized : `${capitalized}.`);
  }
  if (bookmark.units) {
    parts.push(`Measured in ${bookmark.units}.`);
  }
  if (parts.length === 0) {
    parts.push(`Key ${topic} relation from ${bookmark.pdfFileName} (p. ${bookmark.pageNumber}).`);
  }
  return parts.join(' ');
}
