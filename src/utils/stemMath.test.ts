import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateQuizAccuracy,
  computeCircuitMetrics,
  computeInclineMetrics,
  computeIntegralMetrics,
  computeProjectileMetrics,
  generateMockTutorReply,
} from './stemMath';
import { INITIAL_PDF_LIBRARY } from '../data/libraryData';

test('computeInclineMetrics matches textbook Example 4.2 (30 deg, mu=0.15)', () => {
  const res = computeInclineMetrics(5.0, 30, 0.15);
  assert.ok(Math.abs(res.numericValue - 3.627) < 0.02, `Expected ~3.627, got ${res.numericValue}`);
  assert.match(res.value, /m\/s²$/);
  assert.match(res.secondaryValue, /N = 42\.4 N/);
});

test('computeInclineMetrics clamps acceleration at 0 when friction exceeds gravity component', () => {
  const res = computeInclineMetrics(5.0, 10, 0.5);
  assert.equal(res.numericValue, 0);
  assert.equal(res.value, '0.0000 m/s²');
});

test('computeProjectileMetrics calculates realistic cliff launch range', () => {
  const res = computeProjectileMetrics(24, 35, 12);
  assert.ok(res.numericValue > 68 && res.numericValue < 72, `Unexpected range ${res.numericValue}`);
  assert.match(res.value, /m$/);
});

test('computeIntegralMetrics evaluates exact area 32/3 over [-1, 3]', () => {
  const res = computeIntegralMetrics(3, -1);
  assert.ok(Math.abs(res.numericValue - 32 / 3) < 1e-6);
  assert.equal(res.value, '10.667 units²');
});

test('computeCircuitMetrics evaluates Thevenin V_th = 9.00 V and R_th = 3.00 Ohm', () => {
  const res = computeCircuitMetrics(4, 12, 12);
  assert.equal(res.numericValue, 9);
  assert.equal(res.value, '9.00 V · 3.00 Ω');
});

test('calculateQuizAccuracy computes rounded percentage safely including 0 total', () => {
  assert.equal(calculateQuizAccuracy(4, 5), 80);
  assert.equal(calculateQuizAccuracy(0, 0), 0);
  assert.equal(calculateQuizAccuracy(5, 5), 100);
});

test('generateMockTutorReply adapts to studyMode and live slider parameters', () => {
  const pdf = INITIAL_PDF_LIBRARY[0];
  const ex = pdf.examples[0];

  const mathReply = generateMockTutorReply('Why does mass cancel?', {
    studyMode: 'math',
    pdfFileName: pdf.fileName,
    example: ex,
    attachedDiagram: 'Fig. 4.2 (p. 19)',
    params: ex.defaultParams,
  });
  assert.match(mathReply, /cancels cleanly/i);
  assert.match(mathReply, /30°/);

  const wordsReply = generateMockTutorReply('Why does mass cancel?', {
    studyMode: 'words',
    pdfFileName: pdf.fileName,
    example: ex,
    attachedDiagram: 'Fig. 4.2 (p. 19)',
    params: ex.defaultParams,
  });
  assert.match(wordsReply, /Great intuition check/i);
});
