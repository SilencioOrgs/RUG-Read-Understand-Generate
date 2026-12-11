import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PDF_LIBRARY } from '../data/libraryData';
import { resolveSourcePagePreview, splitTextByHighlight } from './sourceCitation';

test('resolveSourcePagePreview matches exact textbook page by pageNumber', () => {
  const physicsPdf = INITIAL_PDF_LIBRARY[0];
  const resolved = resolveSourcePagePreview(physicsPdf, {
    pageNumber: 27,
    claimLabel: 'Example 4.5: Projectile Launch Over Cliff',
  });

  assert.ok(resolved);
  assert.equal(resolved.matchedExactPage, true);
  assert.equal(resolved.page.pageNumber, 27);
  assert.equal(resolved.pageIndex, 1);
  assert.match(resolved.page.sectionLabel, /4\.5/);
});

test('resolveSourcePagePreview falls back to nearest available page when exact page is absent', () => {
  const physicsPdf = INITIAL_PDF_LIBRARY[0];
  const resolved = resolveSourcePagePreview(physicsPdf, {
    pageNumber: 20,
    claimLabel: 'Inclined Plane Note',
  });

  assert.ok(resolved);
  assert.equal(resolved.matchedExactPage, false);
  assert.equal(resolved.page.pageNumber, 19);
});

test('splitTextByHighlight splits matching substring case-insensitively', () => {
  const segments = splitTextByHighlight(
    'When a block of mass m slides down a rough plane inclined at angle θ.',
    'rough plane inclined',
  );

  assert.equal(segments.length, 3);
  assert.deepEqual(segments[1], { text: 'rough plane inclined', highlighted: true });
  assert.equal(segments[0].highlighted, false);
  assert.equal(segments[2].highlighted, false);
});

test('splitTextByHighlight returns single unhighlighted segment when needle is not present', () => {
  const segments = splitTextByHighlight('Newton second law', 'unrelated phrase');
  assert.deepEqual(segments, [{ text: 'Newton second law', highlighted: false }]);
});
