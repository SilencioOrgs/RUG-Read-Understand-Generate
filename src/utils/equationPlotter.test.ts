import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PDF_LIBRARY, THERMODYNAMICS_MOCK_PDF } from '../data/libraryData';
import { buildBookmarkFromExample, buildBookmarkFromFormula } from './bookmarks';
import {
  clampVariableValue,
  getDefaultVariableValues,
  resolveEquationPlotModel,
  sampleEquationCurve,
} from './equationPlotter';
import { BookmarkedEquation } from '../types';

test('Kinetic Friction curve matches textbook values and decays monotonically with angle', () => {
  const physicsPdf = INITIAL_PDF_LIBRARY[0];
  const fkBookmark = buildBookmarkFromFormula(physicsPdf, physicsPdf.formulas[0]);
  const model = resolveEquationPlotModel(fkBookmark);

  assert.equal(model.kind, 'kinetic-friction');
  const defaults = getDefaultVariableValues(model);
  assert.equal(defaults.mu, 0.15);
  assert.equal(defaults.mass, 5.0);

  // f_k(30°) = 0.15 * 5.0 * 9.8 * cos(30°) ≈ 6.3653 N
  const at30 = model.evaluate(30, defaults);
  assert.ok(Math.abs(at30 - 6.3653) < 0.01, `expected ~6.3653, got ${at30}`);
  assert.ok(Math.abs(model.evaluate(0, defaults) - 7.35) < 0.01);
  assert.ok(model.evaluate(90, defaults) < 0.001);

  // Monotonically non-increasing over [0, 90]
  const points = sampleEquationCurve(model, defaults, 37);
  assert.equal(points.length, 37);
  for (let i = 1; i < points.length; i++) {
    assert.ok(points[i].y <= points[i - 1].y + 1e-6);
  }

  // Increasing friction coefficient scales curve linearly
  const doubled = model.evaluate(30, { ...defaults, mu: 0.3 });
  assert.ok(Math.abs(doubled - at30 * 2) < 0.01);
});

test('Inclined Acceleration reports exact Ex. 4.2 value and detects static hold below critical slip angle', () => {
  const physicsPdf = INITIAL_PDF_LIBRARY[0];
  const accelBookmark = buildBookmarkFromFormula(physicsPdf, physicsPdf.formulas[1]);
  const model = resolveEquationPlotModel(accelBookmark);

  assert.equal(model.kind, 'inclined-acceleration');
  const defaults = getDefaultVariableValues(model);
  // a(30°) = 9.8 * (sin 30° - 0.15 cos 30°) ≈ 3.6355 m/s²
  const at30 = model.evaluate(30, defaults);
  assert.ok(Math.abs(at30 - 3.6355) < 0.01, `expected ~3.6355, got ${at30}`);

  // Below critical slip angle arctan(0.15) ≈ 8.53°, block stays in static hold (a = 0)
  assert.equal(model.evaluate(5, defaults), 0);
  const staticStatus = model.getStatusCallout?.({ ...defaults, theta: 5 });
  assert.equal(staticStatus?.tone, 'warning');
  const slidingStatus = model.getStatusCallout?.({ ...defaults, theta: 30 });
  assert.equal(slidingStatus?.tone, 'active');
});

test('Area Between Curves samples dual series and computes exact definite integral 32/3', () => {
  const calcPdf = INITIAL_PDF_LIBRARY[1];
  const areaBookmark = buildBookmarkFromFormula(calcPdf, calcPdf.formulas[0]);
  const model = resolveEquationPlotModel(areaBookmark);

  assert.equal(model.kind, 'area-between-curves');
  assert.ok(model.evaluateSecondary, 'dual series should define evaluateSecondary');

  const defaults = getDefaultVariableValues(model);
  const points = sampleEquationCurve(model, defaults, 25);
  assert.equal(points.length, 25);
  assert.ok(points.every((pt) => typeof pt.y2 === 'number' && Number.isFinite(pt.y2)));

  // Integral from -1 to 3 of (2x + 3 - x^2) dx = 32/3 = 10.67
  const metrics = model.getKeyMetrics(defaults);
  assert.equal(metrics[0].value, '10.67 u²');
});

test('Circuits and Thermodynamics formulas resolve with exact textbook operating points', () => {
  const eePdf = INITIAL_PDF_LIBRARY[2];
  const vthModel = resolveEquationPlotModel(buildBookmarkFromFormula(eePdf, eePdf.formulas[0]));
  assert.equal(vthModel.kind, 'voltage-divider');
  const vthDefaults = getDefaultVariableValues(vthModel);
  assert.ok(Math.abs(vthModel.evaluate(12, vthDefaults) - 9.0) < 0.001);

  const rthModel = resolveEquationPlotModel(buildBookmarkFromFormula(eePdf, eePdf.formulas[1]));
  assert.equal(rthModel.kind, 'parallel-resistance');
  const rthDefaults = getDefaultVariableValues(rthModel);
  assert.ok(Math.abs(rthModel.evaluate(12, rthDefaults) - 3.0) < 0.001);

  const carnotModel = resolveEquationPlotModel(
    buildBookmarkFromFormula(THERMODYNAMICS_MOCK_PDF, THERMODYNAMICS_MOCK_PDF.formulas[1]),
  );
  assert.equal(carnotModel.kind, 'carnot-efficiency');
  const carnotDefaults = getDefaultVariableValues(carnotModel);
  assert.ok(Math.abs(carnotModel.evaluate(600, carnotDefaults) - 50.0) < 0.001);
});

test('Projectile example and generic custom bookmark both sample finite curves safely', () => {
  const physicsPdf = INITIAL_PDF_LIBRARY[0];
  const projBookmark = buildBookmarkFromExample(physicsPdf, physicsPdf.examples[1]);
  const projModel = resolveEquationPlotModel(projBookmark);
  assert.equal(projModel.kind, 'projectile');
  const projDefaults = getDefaultVariableValues(projModel);
  const projMetrics = projModel.getKeyMetrics(projDefaults);
  assert.equal(projMetrics[0].value, '69.0 m');
  assert.equal(projMetrics[2].value, '3.51 s');

  const customBookmark: BookmarkedEquation = {
    id: 'custom::formula::unknown',
    pdfId: 'custom',
    pdfFileName: 'CustomNotes.pdf',
    subject: 'Physics',
    subjectColor: 'orange',
    topic: 'Custom',
    title: 'Custom Polynomial Relation',
    lhs: 'P',
    expression: 'a x² + b x + c',
    pageNumber: 3,
    savedAt: 1,
  };
  const fallbackModel = resolveEquationPlotModel(customBookmark);
  assert.equal(fallbackModel.kind, 'parametric-fallback');
  const fbDefaults = getDefaultVariableValues(fallbackModel);
  const clamped = clampVariableValue(fallbackModel.variables[0], 999);
  assert.equal(clamped, fallbackModel.variables[0].max);
  const pts = sampleEquationCurve(fallbackModel, fbDefaults, 20);
  assert.equal(pts.length, 20);
  assert.ok(pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
});
