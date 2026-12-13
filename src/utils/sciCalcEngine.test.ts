import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateCalculatorLatex,
  latexToMathExpr,
  solveEquationForX,
  toExactFractionString,
} from './sciCalcEngine';

test('latexToMathExpr translates stacked fractions, roots, trig, and powers cleanly', () => {
  assert.equal(latexToMathExpr('\\frac{12.5}{x+2}'), '((12.5)/(x+2))');
  assert.equal(latexToMathExpr('\\sqrt{16}+\\sqrt[3]{27}'), 'sqrt(16)+nthRoot((27),(3))');
  assert.equal(latexToMathExpr('\\sin\\left(30\\right)\\times 2'), 'sin(30)* 2');
});

test('evaluateCalculatorLatex respects DEG and RAD angle modes accurately', () => {
  const sin30Deg = evaluateCalculatorLatex('\\sin\\left(30\\right)', 'DEG');
  assert.equal(sin30Deg.ok, true);
  assert.equal(sin30Deg.decimalText, '0.5');
  assert.equal(sin30Deg.exactText, '1/2');

  const sinPi6Rad = evaluateCalculatorLatex('\\sin\\left(\\frac{\\pi}{6}\\right)', 'RAD');
  assert.equal(sinPi6Rad.ok, true);
  assert.equal(sinPi6Rad.decimalText, '0.5');

  const asinHalfDeg = evaluateCalculatorLatex('\\sin^{-1}\\left(0.5\\right)', 'DEG');
  assert.equal(asinHalfDeg.ok, true);
  assert.equal(asinHalfDeg.decimalText, '30');

  const inclineAccel = evaluateCalculatorLatex('9.8\\left(\\sin\\left(30\\right)-0.15\\cos\\left(30\\right)\\right)', 'DEG');
  assert.equal(inclineAccel.ok, true);
  assert.ok(Math.abs((inclineAccel.numericValue ?? 0) - 3.6269426) < 1e-4);
});

test('solveEquationForX executes real SHIFT+SOLVE on rational and polynomial equations', () => {
  const rational = solveEquationForX('\\frac{12.5}{x+2}=3.4', 'DEG');
  assert.equal(rational.ok, true);
  assert.ok(Math.abs((rational.numericValue ?? 0) - 1.6764705882) < 1e-5);
  assert.match(rational.decimalText, /^X = 1\.67647/);

  const linear = evaluateCalculatorLatex('3x-15=0', 'DEG');
  assert.equal(linear.ok, true);
  assert.equal(linear.numericValue, 5);
  assert.equal(linear.decimalText, 'X = 5');
});

test('evaluateCalculatorLatex evaluates definite integrals and numerical derivatives', () => {
  const integral = evaluateCalculatorLatex('\\int_{-1}^{3}\\left(2x+3-x^{2}\\right)dx', 'RAD');
  assert.equal(integral.ok, true);
  assert.ok(Math.abs((integral.numericValue ?? 0) - 32 / 3) < 1e-6);
  assert.equal(integral.exactText, '32/3');

  const deriv = evaluateCalculatorLatex('\\frac{d}{dx}\\left(x^{3}\\right)_{x=2}', 'RAD');
  assert.equal(deriv.ok, true);
  assert.equal(deriv.decimalText, '12');
});

test('evaluateCalculatorLatex handles Pol/Rec conversions, Ans memory, and error states', () => {
  const pol = evaluateCalculatorLatex('\\operatorname{Pol}\\left(3,4\\right)', 'DEG');
  assert.equal(pol.ok, true);
  assert.equal(pol.numericValue, 5);
  assert.match(pol.decimalText, /r=5/);
  assert.match(pol.decimalText, /53\.1301°/);

  const rec = evaluateCalculatorLatex('\\operatorname{Rec}\\left(5,53.13010235\\right)', 'DEG');
  assert.equal(rec.ok, true);
  assert.match(rec.decimalText, /X=3/);
  assert.match(rec.decimalText, /Y=4/);

  const withAns = evaluateCalculatorLatex('\\text{Ans}\\times 2+1', 'DEG', 10);
  assert.equal(withAns.ok, true);
  assert.equal(withAns.decimalText, '21');

  const divZero = evaluateCalculatorLatex('\\frac{5}{0}', 'DEG');
  assert.equal(divZero.ok, false);
  assert.equal(divZero.error, 'Math ERROR');

  const badSyntax = evaluateCalculatorLatex('5+*+', 'DEG');
  assert.equal(badSyntax.ok, false);
  assert.equal(badSyntax.error, 'Syntax ERROR');
});

test('toExactFractionString converts repeating decimals cleanly and skips integers', () => {
  assert.equal(toExactFractionString(10.6666666667), '32/3');
  assert.equal(toExactFractionString(-0.75), '-3/4');
  assert.equal(toExactFractionString(5), null);
});
