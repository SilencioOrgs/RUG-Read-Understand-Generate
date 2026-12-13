import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStudyDocFromExtractedPages,
  classifySubjectFromText,
  detectEquationsFromPageText,
  inferUnitsFromEquation,
} from './localPdfParser';
import { bytesToRoundedMb } from './offlineDb';

test('classifySubjectFromText detects Physics, Calculus, and Circuits accurately', () => {
  assert.equal(
    classifySubjectFromText('Mechanics_Ch4.pdf', 'Newton force friction incline velocity acceleration m/s').subject,
    'Physics',
  );
  assert.equal(
    classifySubjectFromText('Calc2.pdf', 'Evaluate the definite integral and derivative dx Riemann sum').subject,
    'Calculus',
  );
  assert.equal(
    classifySubjectFromText('EE201.pdf', 'Find Thevenin voltage and resistor impedance using Kirchhoff KVL').subject,
    'Circuits',
  );
});

test('detectEquationsFromPageText extracts inline and stacked-fraction equations cleanly', () => {
  const pageText = [
    'Chapter 4 Dynamics',
    'a = (F_net - f_k) / m',
    'v = v_0 + a*t',
    'https://example.com/?a=b',
    'F_net = m * a',
  ].join('\n');

  const eqs = detectEquationsFromPageText(4, pageText);
  assert.equal(eqs.length, 3);
  assert.equal(eqs[0].lhs, 'a');
  assert.equal(eqs[0].num, 'F_net - f_k');
  assert.equal(eqs[0].den, 'm');
  assert.equal(eqs[0].units, 'm/s²');
  assert.equal(eqs[1].lhs, 'v');
  assert.equal(eqs[2].lhs, 'F_net');
});

test('inferUnitsFromEquation identifies standard SI units', () => {
  assert.equal(inferUnitsFromEquation('V_th', 'I * R_th'), 'V (Volts)');
  assert.equal(inferUnitsFromEquation('R_eq', 'R1 + R2'), 'Ω (Ohms)');
  assert.equal(inferUnitsFromEquation('F', 'm * g * sin(30)'), 'N (kg·m/s²)');
});

test('buildStudyDocFromExtractedPages creates grounded offline study document with zero mock filler', () => {
  const doc = buildStudyDocFromExtractedPages(
    'Statics_Exam.pdf',
    [
      {
        pageNumber: 1,
        text: 'Chapter 3 Equilibrium\nFig. 3.1 Truss Joint\nF_x = T * cos(30)\nExample 3.1 Calculate tension T for a 50 N load.',
      },
      {
        pageNumber: 2,
        text: '3.2 Friction Forces\nf_k = mu_k * N',
      },
    ],
    'pdf-test-1',
  );

  assert.equal(doc.id, 'pdf-test-1');
  assert.equal(doc.pageCount, 2);
  assert.equal(doc.diagramCount, 1);
  assert.equal(doc.pages.length, 2);
  assert.equal(doc.formulas.length, 2);
  assert.equal(doc.examples.length, 2);
  assert.equal(doc.quizQuestions.length, 0);
  assert.equal(doc.formulas[0].lhs, 'F_x');
});

test('bytesToRoundedMb converts bytes cleanly and guards invalid numbers', () => {
  assert.equal(bytesToRoundedMb(0), 0);
  assert.equal(bytesToRoundedMb(-100), 0);
  assert.equal(bytesToRoundedMb(2.5 * 1024 * 1024), 2.5);
});
