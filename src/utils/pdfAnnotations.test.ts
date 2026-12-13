import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AnnotationStroke,
  buildSmoothSvgPath,
  commitPageStrokes,
  countAnnotationsForPdf,
  createAnnotationPageKey,
  createPageHistory,
  distancePointToSegment,
  findHitStrokeId,
  normalizePointerPoint,
  redoPageHistory,
  sanitizeStoredAnnotations,
  simplifyStrokePoints,
  undoPageHistory,
} from './pdfAnnotations';

function makeStroke(overrides: Partial<AnnotationStroke> = {}): AnnotationStroke {
  return {
    id: overrides.id ?? 's-1',
    kind: overrides.kind ?? 'pen',
    color: overrides.color ?? '#e96e3a',
    width: overrides.width ?? 3.6,
    opacity: overrides.opacity ?? 1,
    points: overrides.points ?? [
      { x: 0.1, y: 0.2 },
      { x: 0.5, y: 0.2 },
    ],
    createdAt: overrides.createdAt ?? 1000,
  };
}

test('normalizePointerPoint maps and clamps coordinates into [0, 1]', () => {
  const rect = { left: 100, top: 200, width: 400, height: 500 };
  assert.deepEqual(normalizePointerPoint(300, 450, rect), { x: 0.5, y: 0.5 });
  assert.deepEqual(normalizePointerPoint(50, 900, rect), { x: 0, y: 1 });
  assert.deepEqual(normalizePointerPoint(600, 100, rect), { x: 1, y: 0 });
  assert.deepEqual(normalizePointerPoint(100, 200, { left: 0, top: 0, width: 0, height: 0 }), {
    x: 0,
    y: 0,
  });
});

test('simplifyStrokePoints removes near-duplicate points while preserving endpoints', () => {
  const raw = [
    { x: 0.1, y: 0.1 },
    { x: 0.1005, y: 0.1005 },
    { x: 0.101, y: 0.101 },
    { x: 0.25, y: 0.2 },
    { x: 0.2502, y: 0.2001 },
    { x: 0.4, y: 0.35 },
  ];
  const simplified = simplifyStrokePoints(raw, 0.01);
  assert.equal(simplified.length, 3);
  assert.deepEqual(simplified[0], raw[0]);
  assert.deepEqual(simplified[simplified.length - 1], raw[raw.length - 1]);
});

test('buildSmoothSvgPath handles single dots, straight segments, and quadratic curves', () => {
  const dotPath = buildSmoothSvgPath([{ x: 0.5, y: 0.5 }], 400, 600);
  assert.equal(dotPath, 'M 200 300 L 200.10 300');

  const linePath = buildSmoothSvgPath(
    [
      { x: 0.25, y: 0.25 },
      { x: 0.75, y: 0.5 },
    ],
    400,
    400,
  );
  assert.equal(linePath, 'M 100 100 L 300 200');

  const curvePath = buildSmoothSvgPath(
    [
      { x: 0, y: 0 },
      { x: 0.5, y: 0.5 },
      { x: 1, y: 0 },
    ],
    200,
    200,
  );
  assert.match(curvePath, /^M 0 0 Q 100 100 150 50 L 200 0$/);
});

test('distancePointToSegment and findHitStrokeId detect topmost touched stroke accurately', () => {
  assert.ok(
    Math.abs(distancePointToSegment({ x: 0.5, y: 0.3 }, { x: 0.1, y: 0.2 }, { x: 0.9, y: 0.2 }) - 0.1) <
      1e-6,
  );

  const lower = makeStroke({
    id: 'pen-1',
    kind: 'pen',
    points: [
      { x: 0.2, y: 0.4 },
      { x: 0.8, y: 0.4 },
    ],
  });
  const upper = makeStroke({
    id: 'hl-2',
    kind: 'highlighter',
    points: [
      { x: 0.2, y: 0.41 },
      { x: 0.8, y: 0.41 },
    ],
  });

  // Clicking near overlapping region returns the topmost stroke first
  assert.equal(findHitStrokeId([lower, upper], { x: 0.5, y: 0.405 }), 'hl-2');
  // Clicking far away returns null
  assert.equal(findHitStrokeId([lower, upper], { x: 0.5, y: 0.85 }), null);
});

test('page history supports commit, undo, redo, and clearing redo branch on new edits', () => {
  const s1 = makeStroke({ id: 's-1' });
  const s2 = makeStroke({ id: 's-2', kind: 'highlighter' });
  const s3 = makeStroke({ id: 's-3' });

  let history = createPageHistory([]);
  history = commitPageStrokes(history, [s1]);
  history = commitPageStrokes(history, [s1, s2]);
  assert.equal(history.present.length, 2);

  history = undoPageHistory(history);
  assert.equal(history.present.length, 1);
  assert.equal(history.future.length, 1);

  history = redoPageHistory(history);
  assert.equal(history.present.length, 2);
  assert.equal(history.future.length, 0);

  // Undo then commit a fresh stroke wipes the old redo branch
  history = undoPageHistory(history);
  history = commitPageStrokes(history, [s1, s3]);
  assert.deepEqual(
    history.present.map((s) => s.id),
    ['s-1', 's-3'],
  );
  assert.equal(history.future.length, 0);
});

test('annotation key helpers, counts, and storage sanitization guard malformed data', () => {
  const key1 = createAnnotationPageKey('engphys-ch04', 19);
  const key2 = createAnnotationPageKey('engphys-ch04', 27);
  const keyOther = createAnnotationPageKey('calc-ch06', 8);

  const sanitized = sanitizeStoredAnnotations({
    [key1]: [makeStroke({ id: 'a' }), { bad: true }],
    [key2]: [makeStroke({ id: 'b' }), makeStroke({ id: 'c' })],
    [keyOther]: [makeStroke({ id: 'd' })],
    emptyPage: [],
  });

  assert.equal(sanitized[key1]?.length, 1);
  assert.equal(sanitized[key2]?.length, 2);
  assert.equal(sanitized.emptyPage, undefined);
  assert.equal(countAnnotationsForPdf(sanitized, 'engphys-ch04'), 3);
  assert.equal(countAnnotationsForPdf(sanitized, 'calc-ch06'), 1);
});
