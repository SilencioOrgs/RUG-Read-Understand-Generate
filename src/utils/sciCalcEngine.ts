import { create, all } from 'mathjs';

const math = create(all, {});

export type AngleUnit = 'DEG' | 'RAD';

export interface CalcEvaluationResult {
  ok: boolean;
  decimalText: string;
  exactText: string | null;
  numericValue: number | null;
  label: string;
  error?: 'Syntax ERROR' | 'Math ERROR';
}

export interface CalcCoachStep {
  keyId: string;
  instruction: string;
  canonInstruction?: string;
}

export interface CalcCoachPreset {
  id: string;
  label: string;
  badge: string;
  latex: string;
  angleUnit: AngleUnit;
  mode: 'eval' | 'solve';
  hint: string;
  coachKeyIds: string[];
  steps: CalcCoachStep[];
  completionNote: string;
}

export const SCI_CALC_PRESETS: CalcCoachPreset[] = [
  {
    id: 'shift-solve',
    label: 'SHIFT + SOLVE',
    badge: 'Solve X',
    latex: '\\frac{12.5}{x+2}=3.4',
    angleUnit: 'DEG',
    mode: 'solve',
    hint: 'Solve 12.5 / (x + 2) = 3.4 numerically without algebra.',
    coachKeyIds: ['shift', 'calc', 'equals'],
    steps: [
      {
        keyId: 'shift',
        instruction: 'Tap SHIFT to arm the gold SOLVE function.',
        canonInstruction: 'Tap 2ndF to arm the gold SOLVE function.',
      },
      {
        keyId: 'calc',
        instruction: 'Tap CALC (SOLVE) to prepare the numerical X solver.',
      },
      {
        keyId: 'equals',
        instruction: 'Tap = to solve for X numerically.',
      },
    ],
    completionNote: 'Solved! X = 1.676470588 — no manual algebra needed.',
  },
  {
    id: 'integration',
    label: 'Definite ∫dx',
    badge: 'Area',
    latex: '\\int_{-1}^{3}\\left(2x+3-x^{2}\\right)dx',
    angleUnit: 'RAD',
    mode: 'eval',
    hint: 'Evaluate the definite integral and switch to an exact fraction.',
    coachKeyIds: ['equals', 'sd'],
    steps: [
      {
        keyId: 'equals',
        instruction: 'Tap = to compute the definite integral from −1 to 3.',
      },
      {
        keyId: 'sd',
        instruction: 'Tap S⇔D to convert 10.66666667 into exact fraction 32/3.',
      },
    ],
    completionNote: 'Exact area = 32/3 (10.66666667). Tap ∫dx anytime to build your own!',
  },
  {
    id: 'complex-polar',
    label: 'Pol(3, 4)',
    badge: 'Phasor',
    latex: '',
    angleUnit: 'DEG',
    mode: 'eval',
    hint: 'Build Pol(3, 4) from scratch to convert rectangular to polar.',
    coachKeyIds: ['shift', 'plus', 'n3', 'replay-right', 'n4', 'equals'],
    steps: [
      {
        keyId: 'shift',
        instruction: 'Tap SHIFT to unlock the gold Pol(x, y) function.',
        canonInstruction: 'Tap 2ndF to unlock the gold Pol(x, y) function.',
      },
      {
        keyId: 'plus',
        instruction: 'Tap + (Pol) to insert the Pol(□, □) template.',
      },
      {
        keyId: 'n3',
        instruction: 'Tap 3 to enter the x-component (3).',
      },
      {
        keyId: 'replay-right',
        instruction: 'Tap ▶ on the REPLAY pad to jump to the y-slot.',
      },
      {
        keyId: 'n4',
        instruction: 'Tap 4 to enter the y-component (4).',
      },
      {
        keyId: 'equals',
        instruction: 'Tap = to compute magnitude r and phase angle θ.',
      },
    ],
    completionNote: 'Converted! r = 5, θ = 53.1301° (DEG mode).',
  },
  {
    id: 'trig-deg',
    label: 'Trig (DEG)',
    badge: 'Incline',
    latex: '9.8\\left(\\sin\\left(30\\right)-0.15\\cos\\left(30\\right)\\right)',
    angleUnit: 'RAD',
    mode: 'eval',
    hint: 'Catch the RAD mode exam trap before evaluating trig.',
    coachKeyIds: ['mode-deg', 'equals'],
    steps: [
      {
        keyId: 'mode-deg',
        instruction: 'LCD is in RAD mode! Tap SETUP (RAD) to switch to DEG.',
        canonInstruction: 'LCD is in RAD mode! Tap SETUP (DRG) to switch to DEG.',
      },
      {
        keyId: 'equals',
        instruction: 'Now tap = to evaluate 9.8(sin 30° − 0.15 cos 30°).',
      },
    ],
    completionNote: 'Correct! a = 3.6269 m/s² in DEG mode (RAD would give −9.91!).',
  },
];

/**
 * Extracts a balanced `{...}` group starting at `startIndex` (which must point to `{`).
 */
function readBraceGroup(str: string, startIndex: number): { content: string; nextIndex: number } | null {
  if (str[startIndex] !== '{') return null;
  let depth = 0;
  let content = '';
  for (let i = startIndex; i < str.length; i++) {
    const ch = str[i];
    if (ch === '{') {
      depth++;
      if (depth > 1) content += ch;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return { content, nextIndex: i + 1 };
      }
      content += ch;
    } else {
      content += ch;
    }
  }
  return null;
}

/**
 * Replaces `\frac{A}{B}` (including nested fractions) with `((A)/(B))`.
 */
function replaceFractions(input: string): string {
  let out = input;
  let guard = 0;
  while (out.includes('\\frac') && guard < 40) {
    guard++;
    const idx = out.indexOf('\\frac');
    let cursor = idx + 5;
    while (cursor < out.length && out[cursor] === ' ') cursor++;
    const num = readBraceGroup(out, cursor);
    if (!num) break;
    cursor = num.nextIndex;
    while (cursor < out.length && out[cursor] === ' ') cursor++;
    const den = readBraceGroup(out, cursor);
    if (!den) break;
    out = `${out.slice(0, idx)}((${num.content})/(${den.content}))${out.slice(den.nextIndex)}`;
  }
  return out;
}

/**
 * Replaces `\sqrt[n]{A}` and `\sqrt{A}` (including nested roots).
 */
function replaceRoots(input: string): string {
  let out = input;
  let guard = 0;
  while (out.includes('\\sqrt') && guard < 40) {
    guard++;
    const idx = out.indexOf('\\sqrt');
    let cursor = idx + 5;
    while (cursor < out.length && out[cursor] === ' ') cursor++;
    let nthRoot: string | null = null;
    if (out[cursor] === '[') {
      const closeBracket = out.indexOf(']', cursor + 1);
      if (closeBracket === -1) break;
      nthRoot = out.slice(cursor + 1, closeBracket).trim();
      cursor = closeBracket + 1;
      while (cursor < out.length && out[cursor] === ' ') cursor++;
    }
    const radicand = readBraceGroup(out, cursor);
    if (!radicand) break;
    const replacement = nthRoot
      ? `nthRoot((${radicand.content}),(${nthRoot}))`
      : `sqrt(${radicand.content})`;
    out = `${out.slice(0, idx)}${replacement}${out.slice(radicand.nextIndex)}`;
  }
  return out;
}

/**
 * Replaces `\log_{base}(arg)` or `\log_{base}{arg}` with `(log(arg)/log(base))`.
 */
function replaceCustomLogs(input: string): string {
  let out = input;
  let guard = 0;
  while (out.includes('\\log_') && guard < 20) {
    guard++;
    const idx = out.indexOf('\\log_');
    let cursor = idx + 5;
    let base = '';
    if (out[cursor] === '{') {
      const g = readBraceGroup(out, cursor);
      if (!g) break;
      base = g.content;
      cursor = g.nextIndex;
    } else {
      base = out[cursor] ?? '10';
      cursor += 1;
    }
    while (cursor < out.length && out[cursor] === ' ') cursor++;
    let arg = '';
    if (out[cursor] === '{') {
      const g = readBraceGroup(out, cursor);
      if (!g) break;
      arg = g.content;
      cursor = g.nextIndex;
    } else if (out[cursor] === '(') {
      let depth = 0;
      const start = cursor;
      for (let i = start; i < out.length; i++) {
        if (out[i] === '(') depth++;
        else if (out[i] === ')') {
          depth--;
          if (depth === 0) {
            arg = out.slice(start + 1, i);
            cursor = i + 1;
            break;
          }
        }
      }
      if (!arg) break;
    } else {
      break;
    }
    out = `${out.slice(0, idx)}(ln(${arg})/ln(${base}))${out.slice(cursor)}`;
  }
  return out;
}

/**
 * Converts a MathLive LaTeX string into a clean mathjs-compatible expression.
 */
export function latexToMathExpr(rawLatex: string): string {
  let s = rawLatex.trim();
  if (!s) return '';

  // Remove MathLive placeholder tokens & layout wrappers
  s = s.replace(/\\placeholder\{[^}]*\}/g, '');
  s = s.replace(/\\left/g, '').replace(/\\right/g, '');
  s = s.replace(/\\,/g, '').replace(/\\;/g, '').replace(/\\!/g, '').replace(/\\:/g, '');
  s = s.replace(/\\operatorname\{([^}]+)\}/g, '$1');
  s = s.replace(/\\mathrm\{([^}]+)\}/g, '$1');
  s = s.replace(/\\text\{([^}]+)\}/g, '$1');

  // Normalize trig inverse notations before generic replacements
  s = s.replace(/\\sin\^\{-1\}/g, 'asin');
  s = s.replace(/\\cos\^\{-1\}/g, 'acos');
  s = s.replace(/\\tan\^\{-1\}/g, 'atan');
  s = s.replace(/\\arcsin/g, 'asin');
  s = s.replace(/\\arccos/g, 'acos');
  s = s.replace(/\\arctan/g, 'atan');

  // Convert nested structures
  s = replaceFractions(s);
  s = replaceRoots(s);
  s = replaceCustomLogs(s);

  // Functions & operators
  s = s.replace(/\\sin/g, 'sin');
  s = s.replace(/\\cos/g, 'cos');
  s = s.replace(/\\tan/g, 'tan');
  s = s.replace(/\\ln/g, 'ln');
  s = s.replace(/\\log/g, 'log10');
  s = s.replace(/\\exp/g, 'exp');
  s = s.replace(/\\abs/g, 'abs');
  s = s.replace(/\\pi/g, 'pi');
  s = s.replace(/\\times/g, '*');
  s = s.replace(/\\cdot/g, '*');
  s = s.replace(/\\div/g, '/');
  s = s.replace(/−/g, '-');
  s = s.replace(/×/g, '*');
  s = s.replace(/÷/g, '/');
  s = s.replace(/π/g, 'pi');

  // Replace LaTeX exponent braces `^{...}` -> `^(...)`
  let guard = 0;
  while (s.includes('^{') && guard < 40) {
    guard++;
    const idx = s.indexOf('^{');
    const g = readBraceGroup(s, idx + 1);
    if (!g) break;
    s = `${s.slice(0, idx)}^(${g.content})${s.slice(g.nextIndex)}`;
  }

  // Remaining curly braces used for grouping -> parentheses
  s = s.replace(/\{/g, '(').replace(/\}/g, ')');

  // Support Casio-style Ans & uppercase X variable
  s = s.replace(/\bX\b/g, 'x');

  return s.trim();
}

/**
 * Creates an evaluation scope respecting DEG or RAD angle mode.
 */
function buildMathScope(angleUnit: AngleUnit, ansValue: number, xValue?: number) {
  const toRad = (v: number) => (angleUnit === 'DEG' ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angleUnit === 'DEG' ? (v * 180) / Math.PI : v);

  const scope: Record<string, unknown> = {
    Ans: ansValue,
    ans: ansValue,
    pi: Math.PI,
    e: Math.E,
    sin: (v: number) => {
      const r = Math.sin(toRad(v));
      return Math.abs(r) < 1e-15 ? 0 : r;
    },
    cos: (v: number) => {
      const r = Math.cos(toRad(v));
      return Math.abs(r) < 1e-15 ? 0 : r;
    },
    tan: (v: number) => {
      if (angleUnit === 'DEG') {
        const mod = ((v % 180) + 180) % 180;
        if (Math.abs(mod - 90) < 1e-10) return Number.NaN;
      }
      const r = Math.tan(toRad(v));
      return Math.abs(r) < 1e-15 ? 0 : r;
    },
    asin: (v: number) => fromRad(Math.asin(v)),
    acos: (v: number) => fromRad(Math.acos(v)),
    atan: (v: number) => fromRad(Math.atan(v)),
    ln: (v: number) => Math.log(v),
    log10: (v: number) => Math.log10(v),
    log: (v: number) => Math.log10(v),
    sqrt: (v: number) => Math.sqrt(v),
    nthRoot: (v: number, n: number) => (v < 0 && n % 2 === 1 ? -Math.pow(-v, 1 / n) : Math.pow(v, 1 / n)),
  };

  if (typeof xValue === 'number') {
    scope.x = xValue;
  }

  return scope;
}

function evalRealExpression(expr: string, angleUnit: AngleUnit, ansValue: number, xValue?: number): number {
  const scope = buildMathScope(angleUnit, ansValue, xValue);
  const compiled = math.compile(expr);
  const result = compiled.evaluate(scope);
  if (typeof result === 'number') return result;
  if (result && typeof result === 'object' && 're' in result && 'im' in result) {
    const im = Number((result as { im: number }).im);
    const re = Number((result as { re: number }).re);
    if (Math.abs(im) < 1e-12) return re;
    return Number.NaN;
  }
  return Number(result);
}

/**
 * Formats a floating point number like a Casio fx-991ES PLUS LCD (up to 10 significant digits).
 */
export function formatCalcNumber(value: number): string {
  if (!Number.isFinite(value)) return 'Math ERROR';
  if (Math.abs(value) < 1e-13) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e10 || (abs > 0 && abs < 1e-6)) {
    return value.toExponential(6).replace(/\.?0+e/, 'e').replace('e+', '×10^');
  }
  const rounded = Number(value.toPrecision(10));
  return String(rounded);
}

/**
 * Attempts to convert a decimal into a clean reduced fraction `p/q` (for the S⇔D button)
 * using continued fractions with max denominator 1000.
 */
export function toExactFractionString(value: number, maxDenominator = 1000): string | null {
  if (!Number.isFinite(value)) return null;
  if (Math.abs(value - Math.round(value)) < 1e-10) {
    return null; // already an integer
  }

  const sign = value < 0 ? '-' : '';
  const absVal = Math.abs(value);

  let h1 = 1;
  let h2 = 0;
  let k1 = 0;
  let k2 = 1;
  let b = absVal;

  for (let iter = 0; iter < 20; iter++) {
    const a = Math.floor(b);
    const h = a * h1 + h2;
    const k = a * k1 + k2;
    if (k > maxDenominator) break;
    h2 = h1;
    h1 = h;
    k2 = k1;
    k1 = k;
    if (Math.abs(absVal - h1 / k1) < 1e-9) {
      return `${sign}${h1}/${k1}`;
    }
    const remainder = b - a;
    if (remainder < 1e-12) break;
    b = 1 / remainder;
  }

  return null;
}

/**
 * Parses and evaluates a definite integral `\int_{a}^{b}(expr)dx` via composite Simpson's rule.
 */
function tryEvaluateDefiniteIntegral(
  rawLatex: string,
  angleUnit: AngleUnit,
  ansValue: number,
): CalcEvaluationResult | null {
  const cleaned = rawLatex.trim();
  if (!cleaned.startsWith('\\int')) return null;

  const match = cleaned.match(/^\\int_\{([^}]+)\}\^\{([^}]+)\}(.+?)d[xX]$/);
  if (!match) {
    // Also support single-char limits like \int_0^1 ... dx
    const shortMatch = cleaned.match(/^\\int_([^\s^]+)\^([^\s\\({]+)(.+?)d[xX]$/);
    if (!shortMatch) {
      return {
        ok: false,
        decimalText: '',
        exactText: null,
        numericValue: null,
        label: 'INTEGRAL',
        error: 'Syntax ERROR',
      };
    }
    return computeIntegralResult(shortMatch[1], shortMatch[2], shortMatch[3], angleUnit, ansValue);
  }

  return computeIntegralResult(match[1], match[2], match[3], angleUnit, ansValue);
}

function computeIntegralResult(
  lowerLatex: string,
  upperLatex: string,
  integrandLatex: string,
  angleUnit: AngleUnit,
  ansValue: number,
): CalcEvaluationResult {
  try {
    const a = evalRealExpression(latexToMathExpr(lowerLatex), angleUnit, ansValue);
    const b = evalRealExpression(latexToMathExpr(upperLatex), angleUnit, ansValue);
    const integrandExpr = latexToMathExpr(integrandLatex);
    if (!Number.isFinite(a) || !Number.isFinite(b) || !integrandExpr) {
      return {
        ok: false,
        decimalText: '',
        exactText: null,
        numericValue: null,
        label: 'INTEGRAL',
        error: 'Syntax ERROR',
      };
    }

    const n = 400; // even intervals for Simpson's 1/3 rule
    const h = (b - a) / n;
    let sum = evalRealExpression(integrandExpr, angleUnit, ansValue, a) +
      evalRealExpression(integrandExpr, angleUnit, ansValue, b);

    for (let i = 1; i < n; i++) {
      const xi = a + i * h;
      const fx = evalRealExpression(integrandExpr, angleUnit, ansValue, xi);
      if (!Number.isFinite(fx)) {
        return {
          ok: false,
          decimalText: '',
          exactText: null,
          numericValue: null,
          label: 'INTEGRAL',
          error: 'Math ERROR',
        };
      }
      sum += (i % 2 === 0 ? 2 : 4) * fx;
    }

    const value = (h / 3) * sum;
    if (!Number.isFinite(value)) {
      return {
        ok: false,
        decimalText: '',
        exactText: null,
        numericValue: null,
        label: 'INTEGRAL',
        error: 'Math ERROR',
      };
    }

    return {
      ok: true,
      decimalText: formatCalcNumber(value),
      exactText: toExactFractionString(value),
      numericValue: value,
      label: 'DEFINITE ∫dx',
    };
  } catch {
    return {
      ok: false,
      decimalText: '',
      exactText: null,
      numericValue: null,
      label: 'INTEGRAL',
      error: 'Syntax ERROR',
    };
  }
}

/**
 * Parses and evaluates a numerical derivative `\frac{d}{dx}(expr)_{x=a}` via central difference.
 */
function tryEvaluateDerivative(
  rawLatex: string,
  angleUnit: AngleUnit,
  ansValue: number,
): CalcEvaluationResult | null {
  const cleaned = rawLatex.trim();
  const match = cleaned.match(/^\\frac\{d\}\{dx\}(.+?)_\{x=([^}]+)\}$/i);
  if (!match) return null;

  try {
    const expr = latexToMathExpr(match[1]);
    const x0 = evalRealExpression(latexToMathExpr(match[2]), angleUnit, ansValue);
    if (!expr || !Number.isFinite(x0)) {
      return {
        ok: false,
        decimalText: '',
        exactText: null,
        numericValue: null,
        label: 'd/dx',
        error: 'Syntax ERROR',
      };
    }

    const h = 1e-6;
    const fPlus = evalRealExpression(expr, angleUnit, ansValue, x0 + h);
    const fMinus = evalRealExpression(expr, angleUnit, ansValue, x0 - h);
    const deriv = (fPlus - fMinus) / (2 * h);
    if (!Number.isFinite(deriv)) {
      return {
        ok: false,
        decimalText: '',
        exactText: null,
        numericValue: null,
        label: 'd/dx',
        error: 'Math ERROR',
      };
    }

    // Snap clean derivative rounding drift (central diff O(h^2))
    const snapped = Number(deriv.toPrecision(8));
    return {
      ok: true,
      decimalText: formatCalcNumber(snapped),
      exactText: toExactFractionString(snapped),
      numericValue: snapped,
      label: 'DERIVATIVE d/dx',
    };
  } catch {
    return {
      ok: false,
      decimalText: '',
      exactText: null,
      numericValue: null,
      label: 'd/dx',
      error: 'Syntax ERROR',
    };
  }
}

/**
 * Handles Casio `Pol(x, y)` and `Rec(r, θ)` conversions.
 */
function tryEvaluatePolarOrRect(
  expr: string,
  angleUnit: AngleUnit,
  ansValue: number,
): CalcEvaluationResult | null {
  const polMatch = expr.match(/^Pol\(([^,]+),([^)]+)\)$/i);
  if (polMatch) {
    try {
      const x = evalRealExpression(polMatch[1], angleUnit, ansValue);
      const y = evalRealExpression(polMatch[2], angleUnit, ansValue);
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        return { ok: false, decimalText: '', exactText: null, numericValue: null, label: 'POLAR', error: 'Math ERROR' };
      }
      const r = Math.hypot(x, y);
      const thetaRad = Math.atan2(y, x);
      const theta = angleUnit === 'DEG' ? (thetaRad * 180) / Math.PI : thetaRad;
      const unitSuffix = angleUnit === 'DEG' ? '°' : ' rad';
      return {
        ok: true,
        decimalText: `r=${formatCalcNumber(r)}, θ=${formatCalcNumber(Number(theta.toFixed(4)))}${unitSuffix}`,
        exactText: null,
        numericValue: r,
        label: 'POLAR',
      };
    } catch {
      return { ok: false, decimalText: '', exactText: null, numericValue: null, label: 'POLAR', error: 'Syntax ERROR' };
    }
  }

  const recMatch = expr.match(/^Rec\(([^,]+),([^)]+)\)$/i);
  if (recMatch) {
    try {
      const r = evalRealExpression(recMatch[1], angleUnit, ansValue);
      const thetaVal = evalRealExpression(recMatch[2], angleUnit, ansValue);
      if (!Number.isFinite(r) || !Number.isFinite(thetaVal)) {
        return { ok: false, decimalText: '', exactText: null, numericValue: null, label: 'RECT', error: 'Math ERROR' };
      }
      const rad = angleUnit === 'DEG' ? (thetaVal * Math.PI) / 180 : thetaVal;
      const x = r * Math.cos(rad);
      const y = r * Math.sin(rad);
      return {
        ok: true,
        decimalText: `X=${formatCalcNumber(Number(x.toFixed(4)))}, Y=${formatCalcNumber(Number(y.toFixed(4)))}`,
        exactText: null,
        numericValue: x,
        label: 'RECTANGULAR',
      };
    } catch {
      return { ok: false, decimalText: '', exactText: null, numericValue: null, label: 'RECT', error: 'Syntax ERROR' };
    }
  }

  return null;
}

/**
 * Authentic Casio `SHIFT + SOLVE` numerical root-finder for equations containing `x` (and optional `=`).
 * Uses multi-seed safeguarded Newton-Raphson with secant fallback.
 */
export function solveEquationForX(
  rawLatex: string,
  angleUnit: AngleUnit = 'DEG',
  ansValue = 0,
  initialGuess = 1,
): CalcEvaluationResult {
  const expr = latexToMathExpr(rawLatex);
  if (!expr) {
    return { ok: false, decimalText: '', exactText: null, numericValue: null, label: 'SOLVE', error: 'Syntax ERROR' };
  }

  const parts = expr.split('=');
  if (parts.length > 2) {
    return { ok: false, decimalText: '', exactText: null, numericValue: null, label: 'SOLVE', error: 'Syntax ERROR' };
  }

  const residualExpr = parts.length === 2 ? `(${parts[0]}) - (${parts[1]})` : expr;

  const evalF = (x: number): number => {
    try {
      return evalRealExpression(residualExpr, angleUnit, ansValue, x);
    } catch {
      return Number.NaN;
    }
  };

  const seeds = [initialGuess, 0.5, 2, -1, 5, -5, 10, 0.01];

  for (const seed of seeds) {
    let x = seed;
    for (let iter = 0; iter < 60; iter++) {
      const fx = evalF(x);
      if (!Number.isFinite(fx)) break;
      if (Math.abs(fx) < 1e-10) {
        const cleanX = Math.abs(x) < 1e-12 ? 0 : x;
        return {
          ok: true,
          decimalText: `X = ${formatCalcNumber(cleanX)}`,
          exactText: toExactFractionString(cleanX) ? `X = ${toExactFractionString(cleanX)}` : null,
          numericValue: cleanX,
          label: 'SOLVE FOR X',
        };
      }
      const h = Math.max(1e-7, Math.abs(x) * 1e-6);
      const fp = (evalF(x + h) - evalF(x - h)) / (2 * h);
      if (!Number.isFinite(fp) || Math.abs(fp) < 1e-12) break;
      const step = fx / fp;
      // Clamp wild steps to avoid jumping over poles
      const clampedStep = Math.max(-25, Math.min(25, step));
      x -= clampedStep;
      if (!Number.isFinite(x) || Math.abs(x) > 1e9) break;
    }
  }

  return {
    ok: false,
    decimalText: '',
    exactText: null,
    numericValue: null,
    label: 'SOLVE',
    error: 'Math ERROR',
  };
}

/**
 * Evaluates a MathLive LaTeX expression from the calculator LCD.
 */
export function evaluateCalculatorLatex(
  rawLatex: string,
  angleUnit: AngleUnit = 'DEG',
  ansValue = 0,
): CalcEvaluationResult {
  const trimmed = rawLatex.trim();
  if (!trimmed) {
    return {
      ok: true,
      decimalText: '0',
      exactText: null,
      numericValue: 0,
      label: 'RESULT',
    };
  }

  // 1. Definite integral \int_{a}^{b}(...)dx
  const integralRes = tryEvaluateDefiniteIntegral(trimmed, angleUnit, ansValue);
  if (integralRes) return integralRes;

  // 2. Numerical derivative \frac{d}{dx}(...)_{x=a}
  const derivRes = tryEvaluateDerivative(trimmed, angleUnit, ansValue);
  if (derivRes) return derivRes;

  const expr = latexToMathExpr(trimmed);
  if (!expr) {
    return {
      ok: false,
      decimalText: '',
      exactText: null,
      numericValue: null,
      label: 'ERROR',
      error: 'Syntax ERROR',
    };
  }

  // 3. Polar / Rectangular shortcuts
  const polRecRes = tryEvaluatePolarOrRect(expr, angleUnit, ansValue);
  if (polRecRes) return polRecRes;

  // 4. Equation containing `=` -> route to SOLVE automatically on `=` press
  if (expr.includes('=')) {
    return solveEquationForX(trimmed, angleUnit, ansValue);
  }

  // 5. Standard scientific evaluation
  try {
    const val = evalRealExpression(expr, angleUnit, ansValue);
    if (!Number.isFinite(val)) {
      return {
        ok: false,
        decimalText: '',
        exactText: null,
        numericValue: null,
        label: 'ERROR',
        error: 'Math ERROR',
      };
    }
    return {
      ok: true,
      decimalText: formatCalcNumber(val),
      exactText: toExactFractionString(val),
      numericValue: val,
      label: 'RESULT',
    };
  } catch {
    return {
      ok: false,
      decimalText: '',
      exactText: null,
      numericValue: null,
      label: 'ERROR',
      error: 'Syntax ERROR',
    };
  }
}
