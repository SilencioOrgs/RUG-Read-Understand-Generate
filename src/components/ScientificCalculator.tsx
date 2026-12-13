import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { MathfieldElement } from 'mathlive';
import 'mathlive/fonts.css';
import { CalculatorModel } from '../types';
import {
  AngleUnit,
  CalcCoachPreset,
  CalcEvaluationResult,
  SCI_CALC_PRESETS,
  evaluateCalculatorLatex,
  solveEquationForX,
} from '../utils/sciCalcEngine';

// Prevent MathLive from requesting external sound files
MathfieldElement.soundsDirectory = null;

interface ScientificCalculatorProps {
  calculatorModel: CalculatorModel;
  onChangeCalculatorModel: (model: CalculatorModel) => void;
  activePreset?: CalcCoachPreset | null;
  onClearPreset?: () => void;
}

interface CalcKeySpec {
  id: string;
  label: string;
  shiftLabel?: string;
  alphaLabel?: string;
  ariaLabel: string;
  variant?: 'fn' | 'num' | 'op' | 'accent' | 'equals';
  onPress: (ctx: KeyActionContext) => void;
}

interface KeyActionContext {
  shift: boolean;
  alpha: boolean;
  insert: (latex: string) => void;
  evaluate: () => void;
  armSolve: () => void;
  toggleSD: () => void;
  backspace: () => void;
  clearAll: () => void;
}

export const ScientificCalculator: React.FC<ScientificCalculatorProps> = ({
  calculatorModel,
  onChangeCalculatorModel,
  activePreset,
  onClearPreset,
}) => {
  const isCanon = calculatorModel === 'Canon F-789SGA';
  const mathfieldHostRef = useRef<HTMLDivElement | null>(null);
  const mathfieldRef = useRef<MathfieldElement | null>(null);
  const coachBannerRef = useRef<HTMLDivElement | null>(null);

  const [latex, setLatex] = useState<string>(activePreset?.latex ?? '');
  const [angleUnit, setAngleUnit] = useState<AngleUnit>(activePreset?.angleUnit ?? 'DEG');
  const [shiftArmed, setShiftArmed] = useState<boolean>(false);
  const [alphaArmed, setAlphaArmed] = useState<boolean>(false);
  const [solveArmed, setSolveArmed] = useState<boolean>(false);
  const [ansValue, setAnsValue] = useState<number>(0);
  const [preferExact, setPreferExact] = useState<boolean>(false);
  const [result, setResult] = useState<CalcEvaluationResult>(() =>
    activePreset
      ? {
          ok: true,
          decimalText: 'Tap highlighted key',
          exactText: null,
          numericValue: null,
          label: activePreset.badge.toUpperCase(),
        }
      : {
          ok: true,
          decimalText: '0',
          exactText: null,
          numericValue: 0,
          label: 'READY',
        },
  );

  // Guided keystroke coaching state
  const [coachPreset, setCoachPreset] = useState<CalcCoachPreset | null>(activePreset ?? null);
  const [coachStepIdx, setCoachStepIdx] = useState<number>(0);
  const [coachCompleted, setCoachCompleted] = useState<boolean>(false);
  const [lastPressedKey, setLastPressedKey] = useState<string | null>(null);

  const loadPresetIntoCalculator = useCallback((preset: CalcCoachPreset) => {
    setCoachPreset(preset);
    setCoachStepIdx(0);
    setCoachCompleted(false);
    setAngleUnit(preset.angleUnit);
    setShiftArmed(false);
    setAlphaArmed(false);
    setSolveArmed(false);
    setPreferExact(false);
    setLatex(preset.latex);
    if (mathfieldRef.current) {
      mathfieldRef.current.value = preset.latex;
    }
    setResult({
      ok: true,
      decimalText: 'Tap highlighted key',
      exactText: null,
      numericValue: null,
      label: preset.badge.toUpperCase(),
    });
  }, []);

  // Sync external preset selection
  useEffect(() => {
    if (!activePreset) return;
    loadPresetIntoCalculator(activePreset);
  }, [activePreset, loadPresetIntoCalculator]);

  // Ensure the completion banner is visible alongside the LCD result on compact viewports
  useEffect(() => {
    if (!coachCompleted) return;
    coachBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [coachCompleted]);

  const runEvaluate = useCallback(
    (sourceLatex?: string, overrideAngle?: AngleUnit) => {
      const targetLatex = sourceLatex ?? mathfieldRef.current?.value ?? latex;
      const evalRes = evaluateCalculatorLatex(targetLatex, overrideAngle ?? angleUnit, ansValue);
      setResult(evalRes);
      setPreferExact(false);
      setSolveArmed(false);
      if (evalRes.ok && evalRes.numericValue !== null) {
        setAnsValue(evalRes.numericValue);
      }
    },
    [angleUnit, ansValue, latex],
  );

  const runSolve = useCallback(
    (sourceLatex?: string) => {
      const targetLatex = sourceLatex ?? mathfieldRef.current?.value ?? latex;
      const solveRes = solveEquationForX(targetLatex, angleUnit, ansValue);
      setResult(solveRes);
      setPreferExact(false);
      setSolveArmed(false);
      if (solveRes.ok && solveRes.numericValue !== null) {
        setAnsValue(solveRes.numericValue);
      }
    },
    [angleUnit, ansValue, latex],
  );

  const armSolve = useCallback(() => {
    const targetLatex = (mathfieldRef.current?.value ?? latex).trim();
    if (!targetLatex) {
      setSolveArmed(false);
      setResult({
        ok: false,
        decimalText: '',
        exactText: null,
        numericValue: null,
        label: 'SOLVE',
        error: 'Syntax ERROR',
      });
      return;
    }
    setSolveArmed(true);
    setPreferExact(false);
    setResult({
      ok: true,
      decimalText: 'Solve for X? Press =',
      exactText: null,
      numericValue: null,
      label: 'SOLVE X',
    });
  }, [latex]);

  // Keep latest callbacks accessible inside MathLive DOM listeners
  const runEvaluateRef = useRef(runEvaluate);
  runEvaluateRef.current = runEvaluate;

  // Mount MathLive <math-field> custom element once cleanly
  useEffect(() => {
    const host = mathfieldHostRef.current;
    if (!host) return;

    const mf = new MathfieldElement();
    mf.className = 'rug-calc-mathfield';
    mf.setAttribute('aria-label', 'Scientific calculator natural math display');

    // Attach to DOM first so MathfieldElement.connectedCallback initializes its internal mathfield
    host.innerHTML = '';
    host.appendChild(mf);

    mf.mathVirtualKeyboardPolicy = 'manual';
    mf.menuItems = [];
    mf.smartFence = true;
    mf.smartSuperscript = true;
    mf.value = latex;

    const handleInput = () => {
      setLatex(mf.value);
    };

    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        runEvaluateRef.current(mf.value);
      }
    };

    mf.addEventListener('input', handleInput);
    mf.addEventListener('keydown', handleKeyDown);
    mathfieldRef.current = mf;

    return () => {
      mf.removeEventListener('input', handleInput);
      mf.removeEventListener('keydown', handleKeyDown);
      if (host.contains(mf)) host.removeChild(mf);
      mathfieldRef.current = null;
    };
    // Mount once; value updates are synced imperatively
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const insertLatex = useCallback((snippet: string) => {
    setSolveArmed(false);
    const mf = mathfieldRef.current;
    if (!mf) {
      setLatex((prev) => prev + snippet);
      return;
    }
    mf.focus();
    mf.insert(snippet, { insertionMode: 'replaceSelection', selectionMode: 'placeholder' });
    setLatex(mf.value);
  }, []);

  const handleBackspace = useCallback(() => {
    setSolveArmed(false);
    const mf = mathfieldRef.current;
    if (!mf) {
      setLatex((prev) => prev.slice(0, -1));
      return;
    }
    mf.focus();
    mf.executeCommand('deleteBackward');
    setLatex(mf.value);
  }, []);

  const handleClearAll = useCallback(() => {
    if (mathfieldRef.current) {
      mathfieldRef.current.value = '';
    }
    setLatex('');
    setShiftArmed(false);
    setAlphaArmed(false);
    setSolveArmed(false);
    setPreferExact(false);
    setCoachPreset(null);
    setCoachStepIdx(0);
    setCoachCompleted(false);
    onClearPreset?.();
    setResult({
      ok: true,
      decimalText: '0',
      exactText: null,
      numericValue: 0,
      label: 'READY',
    });
  }, [onClearPreset]);

  const advanceCoachIfMatched = (keyId: string) => {
    if (!coachPreset || coachCompleted) return;
    const expectedKeyId = coachPreset.steps[coachStepIdx]?.keyId;
    if (expectedKeyId === keyId) {
      if (coachStepIdx < coachPreset.steps.length - 1) {
        setCoachStepIdx((prev) => prev + 1);
      } else {
        setCoachCompleted(true);
      }
    } else if (
      coachStepIdx > 0 &&
      coachPreset.steps[coachStepIdx - 1]?.keyId === 'shift' &&
      keyId !== 'shift'
    ) {
      // If a stray key cleared SHIFT before the shifted step was pressed, rewind back to SHIFT
      setCoachStepIdx(coachStepIdx - 1);
    }
  };

  const handleReplayMove = (command: 'moveToPreviousChar' | 'moveToNextChar' | 'moveUp' | 'moveDown') => {
    const mf = mathfieldRef.current;
    if (mf) {
      mf.focus();
      if (command === 'moveToNextChar' && mf.value.includes('\\placeholder')) {
        const beforePos = mf.position;
        mf.executeCommand('moveToNextPlaceholder');
        if (mf.position === beforePos) {
          mf.executeCommand('moveToNextChar');
        }
      } else {
        mf.executeCommand(command);
      }
    }
    if (command === 'moveToNextChar') {
      advanceCoachIfMatched('replay-right');
    }
  };

  const handleToggleAngleUnit = () => {
    setAngleUnit((u) => (u === 'DEG' ? 'RAD' : 'DEG'));
    advanceCoachIfMatched('mode-deg');
  };

  const triggerKeyPress = (spec: CalcKeySpec) => {
    setLastPressedKey(spec.id);
    window.setTimeout(() => setLastPressedKey((cur) => (cur === spec.id ? null : cur)), 160);

    const ctx: KeyActionContext = {
      shift: shiftArmed,
      alpha: alphaArmed,
      insert: insertLatex,
      evaluate: () => {
        if (solveArmed) {
          runSolve();
        } else {
          runEvaluate();
        }
      },
      armSolve,
      toggleSD: () => {
        if (result.ok && result.exactText) {
          setPreferExact((prev) => !prev);
        }
      },
      backspace: handleBackspace,
      clearAll: handleClearAll,
    };

    spec.onPress(ctx);
    setShiftArmed(false);
    setAlphaArmed(false);
    advanceCoachIfMatched(spec.id);
  };

  const handleLoadPreset = (preset: CalcCoachPreset) => {
    loadPresetIntoCalculator(preset);
  };

  const expectedCoachKeyId =
    coachPreset && !coachCompleted ? (coachPreset.steps[coachStepIdx]?.keyId ?? null) : null;
  const activeCoachStep =
    coachPreset && !coachCompleted ? (coachPreset.steps[coachStepIdx] ?? null) : null;

  // Row 1: Scientific Function Keys (6 columns)
  const fnRow1: CalcKeySpec[] = [
    {
      id: 'calc',
      label: 'CALC',
      shiftLabel: 'SOLVE',
      alphaLabel: '=',
      ariaLabel: 'CALC, SHIFT for SOLVE, ALPHA for equals sign',
      variant: 'fn',
      onPress: ({ shift, alpha, insert, armSolve: arm, evaluate }) => {
        if (shift) {
          arm();
        } else if (alpha) {
          insert('=');
        } else {
          evaluate();
        }
      },
    },
    {
      id: 'integral',
      label: '∫dx',
      shiftLabel: 'd/dx',
      ariaLabel: 'Definite integral, SHIFT for derivative',
      variant: 'fn',
      onPress: ({ shift, insert }) => {
        if (shift) {
          insert('\\frac{d}{dx}\\left(#@\\right)_{x=#?}');
        } else {
          insert('\\int_{#?}^{#?}\\left(#?\\right)dx');
        }
      },
    },
    {
      id: 'inv',
      label: 'x⁻¹',
      shiftLabel: 'x!',
      ariaLabel: 'Reciprocal, SHIFT for factorial',
      variant: 'fn',
      onPress: ({ shift, insert }) => insert(shift ? '!' : '^{-1}'),
    },
    {
      id: 'logbase',
      label: 'log□',
      shiftLabel: '10ˣ',
      ariaLabel: 'Log base n, SHIFT for 10 to the x',
      variant: 'fn',
      onPress: ({ shift, insert }) => insert(shift ? '10^{#@}' : '\\log_{#?}\\left(#?\\right)'),
    },
    {
      id: 'frac',
      label: 'a/b',
      shiftLabel: 'd/c',
      ariaLabel: 'Stacked fraction template',
      variant: 'fn',
      onPress: ({ insert }) => insert('\\frac{#@}{#?}'),
    },
    {
      id: 'sqrt',
      label: '√□',
      shiftLabel: '³√',
      ariaLabel: 'Square root, SHIFT for cube root',
      variant: 'fn',
      onPress: ({ shift, insert }) => insert(shift ? '\\sqrt[3]{#@}' : '\\sqrt{#@}'),
    },
  ];

  // Row 2: Powers, Logs & S<=>D (6 columns)
  const fnRow2: CalcKeySpec[] = [
    {
      id: 'sq',
      label: 'x²',
      shiftLabel: 'x³',
      ariaLabel: 'Square, SHIFT for cube',
      variant: 'fn',
      onPress: ({ shift, insert }) => insert(shift ? '^{3}' : '^{2}'),
    },
    {
      id: 'pow',
      label: 'x^□',
      shiftLabel: 'ⁿ√',
      ariaLabel: 'Power exponent, SHIFT for nth root',
      variant: 'fn',
      onPress: ({ shift, insert }) => insert(shift ? '\\sqrt[#?]{#?}' : '^{#?}'),
    },
    {
      id: 'log',
      label: 'log',
      shiftLabel: '10ˣ',
      ariaLabel: 'Base-10 logarithm',
      variant: 'fn',
      onPress: ({ shift, insert }) => insert(shift ? '10^{#?}' : '\\log\\left(#@\\right)'),
    },
    {
      id: 'ln',
      label: 'ln',
      shiftLabel: 'eˣ',
      alphaLabel: 'e',
      ariaLabel: 'Natural log, SHIFT for e to the x, ALPHA for Euler e',
      variant: 'fn',
      onPress: ({ shift, alpha, insert }) => {
        if (shift) insert('e^{#?}');
        else if (alpha) insert('e');
        else insert('\\ln\\left(#@\\right)');
      },
    },
    {
      id: 'neg',
      label: '(−)',
      shiftLabel: 'Abs',
      ariaLabel: 'Negative sign, SHIFT for absolute value',
      variant: 'fn',
      onPress: ({ shift, insert }) => insert(shift ? '\\left|#@\\right|' : '-'),
    },
    {
      id: 'sd',
      label: 'S⇔D',
      shiftLabel: 'a b/c',
      ariaLabel: 'Toggle exact fraction and decimal display',
      variant: 'fn',
      onPress: ({ toggleSD }) => toggleSD(),
    },
  ];

  // Row 3: Trig, Parentheses & X variable (6 columns)
  const fnRow3: CalcKeySpec[] = [
    {
      id: 'sin',
      label: 'sin',
      shiftLabel: 'sin⁻¹',
      ariaLabel: 'Sine, SHIFT for inverse sine',
      variant: 'fn',
      onPress: ({ shift, insert }) =>
        insert(shift ? '\\sin^{-1}\\left(#@\\right)' : '\\sin\\left(#@\\right)'),
    },
    {
      id: 'cos',
      label: 'cos',
      shiftLabel: 'cos⁻¹',
      ariaLabel: 'Cosine, SHIFT for inverse cosine',
      variant: 'fn',
      onPress: ({ shift, insert }) =>
        insert(shift ? '\\cos^{-1}\\left(#@\\right)' : '\\cos\\left(#@\\right)'),
    },
    {
      id: 'tan',
      label: 'tan',
      shiftLabel: 'tan⁻¹',
      ariaLabel: 'Tangent, SHIFT for inverse tangent',
      variant: 'fn',
      onPress: ({ shift, insert }) =>
        insert(shift ? '\\tan^{-1}\\left(#@\\right)' : '\\tan\\left(#@\\right)'),
    },
    {
      id: 'lparen',
      label: '(',
      shiftLabel: '%',
      ariaLabel: 'Open parenthesis',
      variant: 'fn',
      onPress: ({ insert }) => insert('\\left(#@\\right)'),
    },
    {
      id: 'rparen',
      label: ')',
      shiftLabel: ',',
      alphaLabel: 'X',
      ariaLabel: 'Close parenthesis, SHIFT for comma, ALPHA for variable X',
      variant: 'fn',
      onPress: ({ shift, alpha, insert }) => {
        if (shift) insert(',');
        else if (alpha) insert('x');
        else insert(')');
      },
    },
    {
      id: 'varx',
      label: 'X',
      shiftLabel: ',',
      alphaLabel: '=',
      ariaLabel: 'Variable X, SHIFT for comma, ALPHA for equals sign',
      variant: 'fn',
      onPress: ({ shift, alpha, insert }) => {
        if (shift) insert(',');
        else if (alpha) insert('=');
        else insert('x');
      },
    },
  ];

  // Main 5x4 Numpad + Operators
  const mainPadRows: CalcKeySpec[][] = [
    [
      { id: 'n7', label: '7', ariaLabel: '7', variant: 'num', onPress: ({ insert }) => insert('7') },
      { id: 'n8', label: '8', ariaLabel: '8', variant: 'num', onPress: ({ insert }) => insert('8') },
      { id: 'n9', label: '9', ariaLabel: '9', variant: 'num', onPress: ({ insert }) => insert('9') },
      {
        id: 'del',
        label: 'DEL',
        shiftLabel: 'INS',
        ariaLabel: 'Delete last symbol',
        variant: 'accent',
        onPress: ({ backspace }) => backspace(),
      },
      {
        id: 'ac',
        label: 'AC',
        shiftLabel: 'OFF',
        ariaLabel: 'All clear',
        variant: 'accent',
        onPress: ({ clearAll }) => clearAll(),
      },
    ],
    [
      { id: 'n4', label: '4', ariaLabel: '4', variant: 'num', onPress: ({ insert }) => insert('4') },
      { id: 'n5', label: '5', ariaLabel: '5', variant: 'num', onPress: ({ insert }) => insert('5') },
      { id: 'n6', label: '6', ariaLabel: '6', variant: 'num', onPress: ({ insert }) => insert('6') },
      { id: 'mul', label: '×', ariaLabel: 'Multiply', variant: 'op', onPress: ({ insert }) => insert('\\times') },
      { id: 'div', label: '÷', ariaLabel: 'Divide', variant: 'op', onPress: ({ insert }) => insert('\\div') },
    ],
    [
      { id: 'n1', label: '1', ariaLabel: '1', variant: 'num', onPress: ({ insert }) => insert('1') },
      { id: 'n2', label: '2', ariaLabel: '2', variant: 'num', onPress: ({ insert }) => insert('2') },
      { id: 'n3', label: '3', ariaLabel: '3', variant: 'num', onPress: ({ insert }) => insert('3') },
      {
        id: 'plus',
        label: '+',
        shiftLabel: 'Pol',
        ariaLabel: 'Plus, SHIFT for Polar conversion',
        variant: 'op',
        onPress: ({ shift, insert }) => insert(shift ? '\\operatorname{Pol}\\left(#?,#?\\right)' : '+'),
      },
      {
        id: 'minus',
        label: '−',
        shiftLabel: 'Rec',
        ariaLabel: 'Minus, SHIFT for Rectangular conversion',
        variant: 'op',
        onPress: ({ shift, insert }) => insert(shift ? '\\operatorname{Rec}\\left(#?,#?\\right)' : '-'),
      },
    ],
    [
      { id: 'n0', label: '0', ariaLabel: '0', variant: 'num', onPress: ({ insert }) => insert('0') },
      { id: 'dot', label: '.', ariaLabel: 'Decimal point', variant: 'num', onPress: ({ insert }) => insert('.') },
      {
        id: 'exp10',
        label: '×10ˣ',
        shiftLabel: 'π',
        alphaLabel: 'e',
        ariaLabel: 'Times 10 to the x, SHIFT for pi, ALPHA for e',
        variant: 'num',
        onPress: ({ shift, alpha, insert }) => {
          if (shift) insert('\\pi');
          else if (alpha) insert('e');
          else insert('\\times 10^{#?}');
        },
      },
      {
        id: 'ans',
        label: 'Ans',
        ariaLabel: 'Previous answer',
        variant: 'num',
        onPress: ({ insert }) => insert('\\text{Ans}'),
      },
      {
        id: 'equals',
        label: '=',
        shiftLabel: '≈',
        ariaLabel: 'Evaluate expression',
        variant: 'equals',
        onPress: ({ evaluate }) => evaluate(),
      },
    ],
  ];

  const renderKeyButton = (spec: CalcKeySpec, compact = false) => {
    const isCoached = expectedCoachKeyId === spec.id;
    const isPressed = lastPressedKey === spec.id;

    let faceClass = '';
    if (spec.variant === 'fn') {
      faceClass = isCanon
        ? 'bg-[#2a303a] text-[#eef2f6] border-[#3d4654] hover:bg-[#333a46]'
        : 'bg-[#242529] text-[#f4f3ef] border-[#393b42] hover:bg-[#2d2e33]';
    } else if (spec.variant === 'accent') {
      faceClass = isCanon
        ? 'bg-[#2962a8] text-white border-[#3f7ac4] hover:bg-[#3171bf] font-bold'
        : 'bg-[#d96734] text-white border-[#ed8352] hover:bg-[#e37340] font-bold';
    } else if (spec.variant === 'equals') {
      faceClass = isCanon
        ? 'bg-[#eef2f6] text-[#111924] border-white hover:bg-white font-bold'
        : 'bg-[#e96e3a] text-[#111110] border-[#f4956b] hover:bg-[#f07d4b] font-bold';
    } else if (spec.variant === 'op') {
      faceClass = isCanon
        ? 'bg-[#353d49] text-white border-[#4c5666] hover:bg-[#404957] font-semibold'
        : 'bg-[#323338] text-[#f4f3ef] border-[#484a52] hover:bg-[#3c3d43] font-semibold';
    } else {
      faceClass = isCanon
        ? 'bg-[#414a58] text-white border-[#586375] hover:bg-[#4b5565] font-semibold'
        : 'bg-[#3b3c42] text-white border-[#52545c] hover:bg-[#46484f] font-semibold';
    }

    return (
      <div key={spec.id} className="flex flex-col gap-0.5 min-w-0">
        {/* SHIFT (gold) & ALPHA (coral) printed chassis legends */}
        <div className="h-3 px-0.5 flex items-center justify-between text-[9px] leading-none font-mono tracking-tight select-none">
          <span
            className={`truncate transition-all ${
              spec.shiftLabel
                ? shiftArmed
                  ? 'text-[#ffca3a] font-bold scale-105'
                  : 'text-[#d9a441]/85'
                : 'opacity-0'
            }`}
          >
            {spec.shiftLabel || '·'}
          </span>
          <span
            className={`truncate transition-all ${
              spec.alphaLabel
                ? alphaArmed
                  ? 'text-[#ff758f] font-bold scale-105'
                  : 'text-[#e07a7a]/85'
                : 'opacity-0'
            }`}
          >
            {spec.alphaLabel || ''}
          </span>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92, y: 1 }}
          onClick={() => triggerKeyPress(spec)}
          aria-label={spec.ariaLabel}
          data-calc-key={spec.id}
          className={`relative w-full ${
            compact ? 'h-8 text-[11px]' : 'h-10 text-[13px]'
          } rounded-[8px] border shadow-[0_2px_0_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] font-mono flex items-center justify-center transition-colors cursor-pointer select-none ${faceClass} ${
            isCoached ? 'ring-2 ring-[#ff9f43] ring-offset-1 ring-offset-[#1a1b1e] animate-tap-ring z-10' : ''
          } ${isPressed ? 'brightness-115' : ''}`}
        >
          <span className="truncate px-0.5">{spec.label}</span>
          {isCoached && (
            <span className="absolute -top-2 -right-1.5 w-4 h-4 rounded-pill bg-[#ff9f43] text-[#111110] text-[9px] font-bold flex items-center justify-center shadow-xs">
              {coachStepIdx + 1}
            </span>
          )}
        </motion.button>
      </div>
    );
  };

  const displayedResultText = !result.ok
    ? result.error || 'Syntax ERROR'
    : preferExact && result.exactText
      ? result.exactText
      : result.decimalText;

  return (
    <div className="flex flex-col gap-sm">
      {/* Quick-Load Engineering Presets Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        {SCI_CALC_PRESETS.map((preset) => {
          const isActive = coachPreset?.id === preset.id;
          return (
            <motion.button
              key={preset.id}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => handleLoadPreset(preset)}
              className={`h-7 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center gap-1 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-orange-pale text-ink border-orange/60'
                  : 'rug-glass-card-subtle border-edge/70 text-ink2 hover:text-ink'
              }`}
            >
              <span>{preset.label}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Coaching Banner when a preset/trick is active */}
      {coachPreset && (
        <div
          ref={coachBannerRef}
          data-testid="calc-coach-banner"
          className={`rounded-lg px-sm py-2 flex items-center justify-between gap-sm border transition-colors ${
            coachCompleted
              ? 'backdrop-blur-md bg-green-pale/65 dark:bg-green/20 border-green/60 shadow-xs'
              : 'rug-glass-card border-orange/45'
          }`}
        >
          <div className="flex flex-col min-w-0">
            <span
              className={`font-caption text-[11px] font-semibold truncate ${
                coachCompleted ? 'text-[#1f7a3e] dark:text-[#6ee79c]' : 'text-orange-dark'
              }`}
            >
              {coachCompleted
                ? `✓ Tutorial Complete · ${coachPreset.label}`
                : `Coach · Step ${coachStepIdx + 1}/${coachPreset.steps.length}`}
            </span>
            <span className="font-caption text-[11px] text-ink2 leading-snug">
              {coachCompleted
                ? coachPreset.completionNote
                : isCanon && activeCoachStep?.canonInstruction
                  ? activeCoachStep.canonInstruction
                  : activeCoachStep?.instruction ?? coachPreset.hint}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleLoadPreset(coachPreset)}
              className="h-6 px-2 text-[10px] font-semibold rounded-pill bg-surface border border-edge text-ink hover:bg-card shrink-0 cursor-pointer"
            >
              Replay
            </button>
            <button
              type="button"
              onClick={() => {
                setCoachPreset(null);
                setCoachCompleted(false);
                setCoachStepIdx(0);
                onClearPreset?.();
              }}
              className="h-6 px-2 text-[10px] font-semibold rounded-pill bg-surface border border-edge text-ink2 hover:text-ink shrink-0 cursor-pointer"
            >
              {coachCompleted ? 'Done' : 'Dismiss'}
            </button>
          </div>
        </div>
      )}

      {/* Authentic Hardware Chassis (Casio fx-991ES PLUS / Canon F-789SGA) */}
      <section
        aria-label={`${isCanon ? 'Canon F-789SGA' : 'Casio fx-991ES PLUS'} Scientific Calculator`}
        data-testid="scientific-calculator-faceplate"
        className={`rounded-[22px] p-3.5 border shadow-[0_14px_32px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-3 transition-colors ${
          isCanon
            ? 'bg-gradient-to-b from-[#232933] via-[#1c212a] to-[#171b22] border-[#384152]'
            : 'bg-gradient-to-b from-[#222327] via-[#1a1b1e] to-[#151618] border-[#34363c]'
        }`}
      >
        {/* Brand Plate + Solar Cell Strip + Quick Faceplate Switch */}
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex flex-col">
            <div className="flex items-baseline gap-1.5">
              <span className="font-wordmark text-[12px] tracking-wider text-white/95 uppercase">
                {isCanon ? 'Canon' : 'CASIO'}
              </span>
              <span className="font-mono text-[10px] font-semibold text-[#9fb3c8] italic">
                {isCanon ? 'F-789SGA' : 'fx-991ES PLUS'}
              </span>
            </div>
            <span className="font-mono text-[9px] tracking-widest text-white/45 uppercase">
              {isCanon ? 'NATURAL DISPLAY · TWO WAY POWER' : 'NATURAL-V.P.A.M. · TWO WAY POWER'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Realistic Solar Cell Strip */}
            <div
              className="h-5 w-14 rounded-[4px] bg-[#2a1f1c] border border-white/15 grid grid-cols-4 divide-x divide-white/15 overflow-hidden shadow-inner"
              aria-hidden="true"
            >
              <div className="bg-gradient-to-b from-[#3f2c26] to-[#241815]" />
              <div className="bg-gradient-to-b from-[#3f2c26] to-[#241815]" />
              <div className="bg-gradient-to-b from-[#3f2c26] to-[#241815]" />
              <div className="bg-gradient-to-b from-[#3f2c26] to-[#241815]" />
            </div>

            <button
              type="button"
              onClick={() =>
                onChangeCalculatorModel(isCanon ? 'Casio fx-991ES PLUS' : 'Canon F-789SGA')
              }
              aria-label="Switch calculator hardware faceplate"
              className="h-5 px-2 rounded-pill bg-white/10 hover:bg-white/18 text-[9px] font-mono font-semibold text-white/85 transition-colors cursor-pointer"
            >
              {isCanon ? 'Casio' : 'Canon'}
            </button>
          </div>
        </div>

        {/* Recessed Natural-V.P.A.M. LCD Screen Bezel */}
        <div className="rounded-[12px] p-1.5 bg-[#0e1012] border border-white/10 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)]">
          <div
            className={`rounded-[8px] px-2.5 py-2 flex flex-col gap-1 shadow-[inset_0_2px_8px_rgba(0,0,0,0.18)] transition-colors ${
              isCanon
                ? 'bg-gradient-to-b from-[#d8e3ea] to-[#cbd8e0] text-[#111d29]'
                : 'bg-gradient-to-b from-[#d3ddc5] to-[#c4d1b4] text-[#162619]'
            }`}
          >
            {/* LCD Status Annunciators */}
            <div className="flex items-center justify-between gap-1 pb-1 border-b border-current/15 font-mono text-[9px] font-bold tracking-wider select-none">
              <div className="flex items-center gap-1.5">
                <span
                  className={`px-1 rounded-[2px] ${
                    shiftArmed ? 'bg-current text-[#d3ddc5]' : 'opacity-25'
                  }`}
                >
                  S
                </span>
                <span
                  className={`px-1 rounded-[2px] ${
                    alphaArmed ? 'bg-current text-[#d3ddc5]' : 'opacity-25'
                  }`}
                >
                  A
                </span>
                <button
                  type="button"
                  onClick={handleToggleAngleUnit}
                  aria-label="Toggle DEG and RAD angle mode"
                  className="px-1.5 rounded-[2px] bg-current/15 hover:bg-current/25 transition-colors cursor-pointer"
                >
                  {angleUnit}
                </button>
                <span className="opacity-70">Math</span>
              </div>
              <div className="flex items-center gap-1.5">
                {result.ok && result.exactText && (
                  <button
                    type="button"
                    onClick={() => setPreferExact((p) => !p)}
                    className="px-1 rounded-[2px] bg-current/15 hover:bg-current/25 cursor-pointer"
                  >
                    {preferExact ? 'FRAC' : 'DEC'}
                  </button>
                )}
                <span className="opacity-65">{result.label}</span>
              </div>
            </div>

            {/* Real MathLive Interactive Natural-V.P.A.M. Input */}
            <div
              ref={mathfieldHostRef}
              className="w-full min-h-[46px] flex items-center overflow-x-auto no-scrollbar"
            />

            {/* Bottom LCD Computed Result Line */}
            <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-current/10">
              <span className="font-mono text-[9px] uppercase tracking-wider opacity-60 shrink-0">
                {ansValue !== 0 ? `Ans=${Number(ansValue.toPrecision(5))}` : 'Ans=0'}
              </span>
              <span
                data-testid="calc-lcd-output"
                className={`font-mono font-bold tabular-nums text-right truncate ${
                  !result.ok
                    ? 'text-[14px] text-[#8b1e1e]'
                    : result.numericValue === null
                      ? 'text-[13px] opacity-80'
                      : 'text-[17px]'
                }`}
              >
                {displayedResultText}
              </span>
            </div>
          </div>
        </div>

        {/* Top Hardware Control Deck: SHIFT, ALPHA, REPLAY D-Pad, MODE/DRG */}
        <div className="grid grid-cols-[1fr_1fr_1.38fr_1fr_1fr] items-center gap-1.5 pt-0.5">
          {/* SHIFT */}
          <div className="flex flex-col items-center gap-0.5">
            <span className="font-mono text-[9px] font-bold text-[#ffca3a] tracking-tight">SHIFT</span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              aria-pressed={shiftArmed}
              aria-label="SHIFT modifier key"
              data-calc-key="shift"
              onClick={() => {
                setShiftArmed((prev) => !prev);
                setAlphaArmed(false);
                advanceCoachIfMatched('shift');
              }}
              className={`relative w-full h-7 rounded-pill border text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                shiftArmed
                  ? 'bg-[#ffca3a] text-[#141413] border-[#ffe082]'
                  : 'bg-[#2c2e33] text-[#ffca3a] border-[#454850] hover:bg-[#35383e]'
              } ${
                expectedCoachKeyId === 'shift'
                  ? 'ring-2 ring-[#ff9f43] ring-offset-1 ring-offset-[#1a1b1e] animate-tap-ring'
                  : ''
              }`}
            >
              {isCanon ? '2ndF' : 'SHIFT'}
              {expectedCoachKeyId === 'shift' && (
                <span className="absolute -top-2 -right-1 w-4 h-4 rounded-pill bg-[#ff9f43] text-[#111110] text-[9px] font-bold flex items-center justify-center">
                  {coachStepIdx + 1}
                </span>
              )}
            </motion.button>
          </div>

          {/* ALPHA */}
          <div className="flex flex-col items-center gap-0.5">
            <span className="font-mono text-[9px] font-bold text-[#ff758f] tracking-tight">ALPHA</span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              aria-pressed={alphaArmed}
              aria-label="ALPHA modifier key"
              data-calc-key="alpha"
              onClick={() => {
                setAlphaArmed((prev) => !prev);
                setShiftArmed(false);
                advanceCoachIfMatched('alpha');
              }}
              className={`relative w-full h-7 rounded-pill border text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                alphaArmed
                  ? 'bg-[#ff758f] text-[#141413] border-[#ff9eb0]'
                  : 'bg-[#2c2e33] text-[#ff758f] border-[#454850] hover:bg-[#35383e]'
              } ${
                expectedCoachKeyId === 'alpha'
                  ? 'ring-2 ring-[#ff9f43] ring-offset-1 ring-offset-[#1a1b1e] animate-tap-ring'
                  : ''
              }`}
            >
              ALPHA
            </motion.button>
          </div>

          {/* Tactile 4-Way REPLAY Rocker */}
          <div
            className={`relative mx-auto w-full max-w-[74px] h-[44px] rounded-[22px] bg-gradient-to-b from-[#34373e] to-[#23252a] border border-white/15 shadow-[0_2px_0_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.12)] grid grid-cols-3 grid-rows-3 place-items-center text-white/80 ${
              expectedCoachKeyId === 'replay-right'
                ? 'ring-2 ring-[#ff9f43] ring-offset-1 ring-offset-[#1a1b1e] animate-tap-ring z-10'
                : ''
            }`}
            aria-label="Cursor navigation replay pad"
          >
            <div />
            <button
              type="button"
              aria-label="Move cursor up"
              onClick={() => handleReplayMove('moveUp')}
              className="w-full h-full flex items-center justify-center text-[8px] hover:text-white cursor-pointer"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              aria-label="Move cursor left"
              onClick={() => handleReplayMove('moveToPreviousChar')}
              className="w-full h-full flex items-center justify-center text-[9px] hover:text-white cursor-pointer"
            >
              ◀
            </button>
            <span className="text-[7px] font-mono tracking-tighter text-white/40 select-none">
              REPLAY
            </span>
            <button
              type="button"
              aria-label="Move cursor right"
              data-calc-key="replay-right"
              onClick={() => handleReplayMove('moveToNextChar')}
              className={`w-full h-full flex items-center justify-center text-[9px] hover:text-white cursor-pointer rounded-r-[18px] transition-colors ${
                expectedCoachKeyId === 'replay-right'
                  ? 'bg-[#ff9f43]/30 text-[#ffca3a] font-bold'
                  : ''
              }`}
            >
              ▶
            </button>
            <div />
            <button
              type="button"
              aria-label="Move cursor down"
              onClick={() => handleReplayMove('moveDown')}
              className="w-full h-full flex items-center justify-center text-[8px] hover:text-white cursor-pointer"
            >
              ▼
            </button>
            <div />
            {expectedCoachKeyId === 'replay-right' && (
              <span className="pointer-events-none absolute -top-2 -right-1 w-4 h-4 rounded-pill bg-[#ff9f43] text-[#111110] text-[9px] font-bold flex items-center justify-center shadow-xs">
                {coachStepIdx + 1}
              </span>
            )}
          </div>

          {/* MODE / DRG */}
          <div className="flex flex-col items-center gap-0.5">
            <span className="font-mono text-[9px] text-[#d9a441]/85 tracking-tight">SETUP</span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              aria-label="Switch DEG or RAD angle unit"
              data-calc-key="mode-deg"
              onClick={handleToggleAngleUnit}
              className={`relative w-full h-7 rounded-pill bg-[#2c2e33] hover:bg-[#35383e] border border-[#454850] text-[10px] font-mono font-semibold text-white/90 transition-colors cursor-pointer ${
                expectedCoachKeyId === 'mode-deg'
                  ? 'ring-2 ring-[#ff9f43] ring-offset-1 ring-offset-[#1a1b1e] animate-tap-ring z-10'
                  : ''
              }`}
            >
              {isCanon ? 'DRG' : angleUnit}
              {expectedCoachKeyId === 'mode-deg' && (
                <span className="absolute -top-2 -right-1 w-4 h-4 rounded-pill bg-[#ff9f43] text-[#111110] text-[9px] font-bold flex items-center justify-center">
                  {coachStepIdx + 1}
                </span>
              )}
            </motion.button>
          </div>

          {/* ON / CLR */}
          <div className="flex flex-col items-center gap-0.5">
            <span className="font-mono text-[9px] text-white/45 tracking-tight">RESET</span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              aria-label="Reset calculator"
              onClick={handleClearAll}
              className="w-full h-7 rounded-pill bg-[#2c2e33] hover:bg-[#35383e] border border-[#454850] text-[10px] font-mono font-semibold text-white/90 transition-colors cursor-pointer"
            >
              ON
            </motion.button>
          </div>
        </div>

        {/* Scientific Function Pad (3 rows × 6 columns) */}
        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-6 gap-1.5">{fnRow1.map((k) => renderKeyButton(k, true))}</div>
          <div className="grid grid-cols-6 gap-1.5">{fnRow2.map((k) => renderKeyButton(k, true))}</div>
          <div className="grid grid-cols-6 gap-1.5">{fnRow3.map((k) => renderKeyButton(k, true))}</div>
        </div>

        {/* Subtle Hardware Divider Line */}
        <div className="h-px bg-white/10" aria-hidden="true" />

        {/* Main Numeric & Operator Pad (4 rows × 5 columns) */}
        <div className="flex flex-col gap-1.5">
          {mainPadRows.map((row, rowIdx) => (
            <div key={rowIdx} className="grid grid-cols-5 gap-1.5">
              {row.map((k) => renderKeyButton(k, false))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
