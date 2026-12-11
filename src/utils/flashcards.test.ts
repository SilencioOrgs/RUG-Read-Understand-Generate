import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PDF_LIBRARY } from '../data/libraryData';
import { createInitialBookmarks } from './bookmarks';
import {
  buildFlashcardDefinition,
  calculateMasteryPercent,
  createFlashcardSession,
  createRetryMissedSession,
  rateFlashcard,
  shuffleBookmarks,
} from './flashcards';

test('createFlashcardSession initializes deck and handles empty deck cleanly', () => {
  const bookmarks = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const session = createFlashcardSession(bookmarks);

  assert.equal(session.deck.length, 3);
  assert.equal(session.currentIndex, 0);
  assert.equal(session.isFlipped, false);
  assert.equal(session.direction, 'recall-equation');
  assert.equal(session.isComplete, false);

  const empty = createFlashcardSession([]);
  assert.equal(empty.isComplete, true);
});

test('rateFlashcard tracks mastered vs review-again cards and completes on final card', () => {
  const bookmarks = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  let session = createFlashcardSession(bookmarks);

  session = rateFlashcard(session, 'got-it');
  assert.equal(session.currentIndex, 1);
  assert.equal(session.masteredIds.length, 1);
  assert.equal(session.isComplete, false);

  session = rateFlashcard(session, 'again');
  assert.equal(session.currentIndex, 2);
  assert.equal(session.reviewAgainIds.length, 1);
  assert.equal(session.isComplete, false);

  session = rateFlashcard(session, 'got-it');
  assert.equal(session.isComplete, true);
  assert.equal(session.masteredIds.length, 2);
  assert.equal(session.reviewAgainIds.length, 1);
  assert.equal(calculateMasteryPercent(session.masteredIds.length, session.deck.length), 67);
});

test('createRetryMissedSession builds a focused deck of only missed cards', () => {
  const bookmarks = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  let session = createFlashcardSession(bookmarks, 'recall-definition');

  session = rateFlashcard(session, 'got-it');
  session = rateFlashcard(session, 'again');
  session = rateFlashcard(session, 'got-it');

  const retry = createRetryMissedSession(session);
  assert.equal(retry.deck.length, 1);
  assert.equal(retry.deck[0].title, 'Inclined Acceleration');
  assert.equal(retry.direction, 'recall-definition');
  assert.equal(retry.isComplete, false);
});

test('shuffleBookmarks preserves every item deterministically', () => {
  const bookmarks = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const shuffled = shuffleBookmarks(bookmarks, () => 0);

  assert.equal(shuffled.length, bookmarks.length);
  assert.deepEqual(
    shuffled.map((b) => b.id).sort(),
    bookmarks.map((b) => b.id).sort(),
  );
  assert.notEqual(shuffled[0].id, bookmarks[0].id);
});

test('buildFlashcardDefinition returns readable definition with units and textbook context', () => {
  const bookmarks = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const def = buildFlashcardDefinition(bookmarks[0]);
  assert.match(def, /Rough plane inclined at angle/i);
  assert.match(def, /Newtons/);

  const fallbackDef = buildFlashcardDefinition({
    ...bookmarks[0],
    sourceQuote: undefined,
    units: undefined,
  });
  assert.match(fallbackDef, /Dynamics/);
  assert.match(fallbackDef, /p\. 19/);
});
