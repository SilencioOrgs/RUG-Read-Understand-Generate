import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PDF_LIBRARY } from '../data/libraryData';
import { createInitialBookmarks } from './bookmarks';
import {
  buildCheatSheetSummaryText,
  formatBookmarkPlainEquation,
  getCheatSheetStats,
  getLoadedTextbookFilters,
  groupBookmarksForCheatSheet,
} from './cheatSheet';

test('formatBookmarkPlainEquation renders both inline and fraction formulas cleanly', () => {
  const bookmarks = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const kineticFriction = bookmarks.find((b) => b.title === 'Kinetic Friction');
  const inclineAccel = bookmarks.find((b) => b.title === 'Inclined Acceleration');

  assert.ok(kineticFriction);
  assert.ok(inclineAccel);

  assert.equal(formatBookmarkPlainEquation(kineticFriction), 'f_k = μ_k mg cos θ');
  assert.equal(formatBookmarkPlainEquation(inclineAccel), 'a = (mg sin θ − f_k) / (m)');
});

test('groupBookmarksForCheatSheet groups by textbook in library order and excludes unloaded PDFs', () => {
  const bookmarks = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const unloadedBookmark = {
    ...bookmarks[0],
    id: 'unloaded::formula::x1',
    pdfId: 'removed-textbook',
    pdfFileName: 'Removed_Book.pdf',
    title: 'Removed Law',
  };

  const groups = groupBookmarksForCheatSheet(
    [...bookmarks, unloadedBookmark],
    INITIAL_PDF_LIBRARY,
    'textbook',
    'all',
  );

  assert.equal(groups.length, 2);
  assert.equal(groups[0].title, 'EngPhys_Ch04_Dynamics.pdf');
  assert.equal(groups[0].count, 2);
  assert.equal(groups[1].title, 'Calc2_Ch03_Integrals.pdf');
  assert.equal(groups[1].count, 1);
  // Ensure unloaded textbook bookmark was excluded
  assert.equal(
    groups.some((g) => g.id === 'removed-textbook'),
    false,
  );
});

test('groupBookmarksForCheatSheet supports subject grouping and single-textbook filter', () => {
  const bookmarks = createInitialBookmarks(INITIAL_PDF_LIBRARY);

  const bySubject = groupBookmarksForCheatSheet(bookmarks, INITIAL_PDF_LIBRARY, 'subject', 'all');
  assert.equal(bySubject.length, 2);
  assert.equal(bySubject[0].title, 'Physics');
  assert.equal(bySubject[0].count, 2);
  assert.equal(bySubject[1].title, 'Calculus');
  assert.equal(bySubject[1].count, 1);

  const filtered = groupBookmarksForCheatSheet(
    bookmarks,
    INITIAL_PDF_LIBRARY,
    'textbook',
    'calc2-ch03',
  );
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'calc2-ch03');
  assert.equal(filtered[0].items.length, 1);
});

test('getLoadedTextbookFilters and getCheatSheetStats report accurate counts', () => {
  const bookmarks = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const filters = getLoadedTextbookFilters(bookmarks, INITIAL_PDF_LIBRARY);

  assert.equal(filters.length, 2);
  assert.equal(filters[0].id, 'engphys-ch04');
  assert.equal(filters[0].count, 2);
  assert.equal(filters[1].id, 'calc2-ch03');
  assert.equal(filters[1].count, 1);

  const groups = groupBookmarksForCheatSheet(bookmarks, INITIAL_PDF_LIBRARY, 'textbook', 'all');
  const stats = getCheatSheetStats(groups);
  assert.deepEqual(stats, {
    totalEquations: 3,
    textbookCount: 2,
    subjectCount: 2,
  });
});

test('buildCheatSheetSummaryText generates structured Markdown summary with optional sections', () => {
  const bookmarks = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const groups = groupBookmarksForCheatSheet(bookmarks, INITIAL_PDF_LIBRARY, 'textbook', 'all');

  const fullText = buildCheatSheetSummaryText(groups, {
    includeUnits: true,
    includeTips: true,
    generatedDate: '2026-12-11',
  });

  assert.match(fullText, /# RUG — Engineering STEM Formula Cheat Sheet/);
  assert.match(fullText, /3 equations across 2 textbooks/);
  assert.match(fullText, /## EngPhys_Ch04_Dynamics\.pdf/);
  assert.match(fullText, /\*\*Kinetic Friction\*\* \(p\. 19\): `f_k = μ_k mg cos θ`/);
  assert.match(fullText, /Units: Newtons/);
  assert.match(fullText, /Sci-Calc Tip:/);

  const compactText = buildCheatSheetSummaryText(groups, {
    includeUnits: false,
    includeTips: false,
  });
  assert.equal(compactText.includes('Sci-Calc Tip:'), false);
  assert.equal(compactText.includes('Units:'), false);
});
