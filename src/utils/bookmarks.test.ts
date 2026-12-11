import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PDF_LIBRARY } from '../data/libraryData';
import {
  buildBookmarkFromExample,
  buildBookmarkFromFormula,
  createInitialBookmarks,
  filterBookmarks,
  filterBookmarksBySubject,
  getBookmarkTopic,
  getBookmarkTopics,
  isEquationBookmarked,
  toggleEquationBookmark,
} from './bookmarks';

test('createInitialBookmarks seeds Dynamics and Integrals formulas from initial library', () => {
  const initial = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  assert.equal(initial.length, 3);
  assert.equal(initial[0].title, 'Kinetic Friction');
  assert.equal(initial[0].topic, 'Dynamics');
  assert.equal(initial[1].title, 'Inclined Acceleration');
  assert.equal(initial[2].title, 'Area Between Curves');
  assert.equal(initial[2].topic, 'Integrals');
  assert.equal(initial[0].pageNumber, 19);
});

test('toggleEquationBookmark adds new bookmark at top and removes existing bookmark cleanly', () => {
  const physicsPdf = INITIAL_PDF_LIBRARY[0];
  const circuitsPdf = INITIAL_PDF_LIBRARY[2];
  const initial = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const circuitFormula = buildBookmarkFromFormula(circuitsPdf, circuitsPdf.formulas[0], 999);

  const afterAdd = toggleEquationBookmark(initial, circuitFormula);
  assert.equal(afterAdd.added, true);
  assert.equal(afterAdd.nextBookmarks.length, 4);
  assert.equal(afterAdd.nextBookmarks[0].id, circuitFormula.id);
  assert.equal(isEquationBookmarked(afterAdd.nextBookmarks, circuitFormula.id), true);

  const afterRemove = toggleEquationBookmark(afterAdd.nextBookmarks, circuitFormula);
  assert.equal(afterRemove.added, false);
  assert.equal(afterRemove.nextBookmarks.length, 3);
  assert.equal(isEquationBookmarked(afterRemove.nextBookmarks, circuitFormula.id), false);

  const exampleBm = buildBookmarkFromExample(physicsPdf, physicsPdf.examples[0]);
  assert.equal(exampleBm.pageNumber, 19);
  assert.equal(exampleBm.lhs, 'a');
  assert.equal(exampleBm.topic, 'Dynamics');
  assert.equal(exampleBm.expression, undefined);
});

test('filterBookmarksBySubject returns all or subject-matched equations', () => {
  const physicsPdf = INITIAL_PDF_LIBRARY[0];
  const calcPdf = INITIAL_PDF_LIBRARY[1];
  const list = [
    buildBookmarkFromFormula(physicsPdf, physicsPdf.formulas[0]),
    buildBookmarkFromFormula(calcPdf, calcPdf.formulas[0]),
  ];

  assert.equal(filterBookmarksBySubject(list, 'All').length, 2);
  assert.equal(filterBookmarksBySubject(list, 'Physics').length, 1);
  assert.equal(filterBookmarksBySubject(list, 'Calculus').length, 1);
  assert.equal(filterBookmarksBySubject(list, 'Circuits').length, 0);
});

test('getBookmarkTopics extracts unique topics with subject fallback', () => {
  const initial = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const legacyItem = { ...initial[0], id: 'legacy-1', topic: undefined };
  assert.equal(getBookmarkTopic(legacyItem), 'Physics');
  assert.deepEqual(getBookmarkTopics(initial), ['All', 'Dynamics', 'Integrals']);
});

test('filterBookmarks matches real-time keywords across title, math symbols, units, page, and topic', () => {
  const initial = createInitialBookmarks(INITIAL_PDF_LIBRARY);

  // Keyword match by title
  assert.deepEqual(
    filterBookmarks(initial, { query: 'friction' }).map((b) => b.title),
    ['Kinetic Friction'],
  );

  // Multi-token match across math symbols and units
  assert.deepEqual(
    filterBookmarks(initial, { query: 'cos newtons' }).map((b) => b.title),
    ['Kinetic Friction'],
  );

  // Match by page number
  assert.deepEqual(
    filterBookmarks(initial, { query: 'p. 11' }).map((b) => b.title),
    ['Area Between Curves'],
  );

  // Topic filter alone
  assert.deepEqual(
    filterBookmarks(initial, { topic: 'Integrals' }).map((b) => b.title),
    ['Area Between Curves'],
  );

  // Combined topic + keyword filter
  assert.deepEqual(
    filterBookmarks(initial, { topic: 'Dynamics', query: 'mg sin' }).map((b) => b.title),
    ['Inclined Acceleration'],
  );

  // No-match case
  assert.equal(filterBookmarks(initial, { topic: 'Integrals', query: 'friction' }).length, 0);
});
