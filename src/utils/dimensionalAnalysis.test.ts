import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PDF_LIBRARY, THERMODYNAMICS_MOCK_PDF } from '../data/libraryData';
import { buildBookmarkFromFormula, createInitialBookmarks } from './bookmarks';
import {
  DIM_LENGTH,
  DIM_VELOCITY,
  validateAllBookmarks,
  validateBookmarkDimensions,
  validateEquationDimensions,
} from './dimensionalAnalysis';

test('all seeded textbook formulas across Dynamics, Integrals, Circuits, and Thermodynamics pass dimensional validation', () => {
  const allPdfs = [...INITIAL_PDF_LIBRARY, THERMODYNAMICS_MOCK_PDF];

  for (const pdf of allPdfs) {
    for (const formula of pdf.formulas) {
      const bm = buildBookmarkFromFormula(pdf, formula);
      const res = validateBookmarkDimensions(bm);
      assert.equal(
        res.status,
        'consistent',
        `Expected "${formula.name}" (${pdf.fileName}) to be dimensionally consistent, got issues: ${res.issues.join(' | ')}`,
      );
      assert.ok(res.steps.length >= 3);
      assert.ok(res.symbols.length >= 1);
    }
  }
});

test('Kinetic Friction and Inclined Acceleration produce exact SI dimensional formulas', () => {
  const initial = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const friction = initial.find((b) => b.title === 'Kinetic Friction');
  const incline = initial.find((b) => b.title === 'Inclined Acceleration');
  assert.ok(friction && incline);

  const fRes = validateBookmarkDimensions(friction);
  assert.equal(fRes.status, 'consistent');
  assert.equal(fRes.lhsFormula, '[M·L·T⁻²]');
  assert.equal(fRes.rhsFormula, '[M·L·T⁻²]');
  assert.equal(fRes.declaredUnitFormula, '[M·L·T⁻²]');

  const aRes = validateBookmarkDimensions(incline);
  assert.equal(aRes.status, 'consistent');
  assert.equal(aRes.lhsFormula, '[L·T⁻²]');
  assert.equal(aRes.rhsFormula, '[L·T⁻²]');
  assert.equal(aRes.lhsSiUnits, 'm/s²');
});

test('catches LHS vs RHS dimensional imbalance (e.g. W_net = m * v)', () => {
  const res = validateEquationDimensions({
    lhs: 'W_net',
    rhs: 'm * v',
    units: 'Joules (J = N·m)',
    domain: 'Physics',
  });
  assert.equal(res.status, 'mismatch');
  assert.equal(res.lhsFormula, '[M·L²·T⁻²]');
  assert.equal(res.rhsFormula, '[M·L·T⁻¹]');
  assert.ok(res.issues.some((msg) => msg.toLowerCase().includes('imbalance')));
});

test('catches additive homogeneity violations (e.g. a = g + v)', () => {
  const res = validateEquationDimensions({
    lhs: 'a',
    rhs: 'g + v',
    units: 'm/s²',
    domain: 'Physics',
  });
  assert.equal(res.status, 'mismatch');
  assert.ok(res.issues.some((msg) => msg.toLowerCase().includes('additive homogeneity')));
});

test('catches non-dimensionless arguments inside trig/log functions (e.g. cos(m))', () => {
  const res = validateEquationDimensions({
    lhs: 'f_k',
    rhs: 'μ_k * m * g * cos(m)',
    units: 'Newtons (N)',
    domain: 'Physics',
  });
  assert.equal(res.status, 'mismatch');
  assert.ok(res.issues.some((msg) => msg.toLowerCase().includes('transcendental')));
});

test('catches declared unit mismatch against balanced equation', () => {
  const res = validateEquationDimensions({
    lhs: 'f_k',
    rhs: 'μ_k * m * g * cos θ',
    units: 'Joules (J = N·m)',
    domain: 'Physics',
  });
  assert.equal(res.status, 'mismatch');
  assert.ok(res.issues.some((msg) => msg.toLowerCase().includes('declared units')));
});

test('interactive symbol overrides immediately detect unit inconsistencies', () => {
  const initial = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const friction = initial.find((b) => b.title === 'Kinetic Friction')!;

  const baseline = validateBookmarkDimensions(friction);
  assert.equal(baseline.status, 'consistent');

  // Override mass m -> Length [L] instead of Mass [M]
  const overridden = validateBookmarkDimensions(friction, { m: DIM_LENGTH });
  assert.equal(overridden.status, 'mismatch');
  assert.equal(overridden.rhsFormula, '[L²·T⁻²]');

  // Override gravity g -> Velocity [L·T⁻¹]
  const overriddenVel = validateBookmarkDimensions(friction, { g: DIM_VELOCITY });
  assert.equal(overriddenVel.status, 'mismatch');
  assert.equal(overriddenVel.rhsFormula, '[M·L·T⁻¹]');
});

test('validateAllBookmarks computes accurate aggregate audit counts', () => {
  const initial = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const audit = validateAllBookmarks(initial);
  assert.equal(audit.total, initial.length);
  assert.equal(audit.consistent, initial.length);
  assert.equal(audit.mismatched, 0);

  // Add a broken bookmarked formula and re-audit
  const broken = {
    ...initial[0],
    id: 'broken-test',
    title: 'Broken Momentum Formula',
    lhs: 'W_net',
    expression: 'm * v',
    num: undefined,
    den: undefined,
    units: 'Joules (J)',
  };
  const mixedAudit = validateAllBookmarks([...initial, broken]);
  assert.equal(mixedAudit.total, initial.length + 1);
  assert.equal(mixedAudit.consistent, initial.length);
  assert.equal(mixedAudit.mismatched, 1);
  assert.equal(mixedAudit.resultsById['broken-test'].status, 'mismatch');
});
