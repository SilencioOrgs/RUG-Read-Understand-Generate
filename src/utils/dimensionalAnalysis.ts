import { BookmarkedEquation, PdfDocumentItem } from '../types';

export interface DimensionVector {
  M: number; // Mass (kg)
  L: number; // Length (m)
  T: number; // Time (s)
  I: number; // Electric current (A)
  K: number; // Thermodynamic temperature (K)
  N: number; // Amount of substance (mol)
}

export type DimensionalDomain = 'Physics' | 'Calculus' | 'Circuits' | 'Thermodynamics' | 'Engineering';

export type DimensionalStatus = 'consistent' | 'mismatch';

export interface SymbolUnitDefinition {
  symbol: string;
  name: string;
  unitLabel: string;
  dimension: DimensionVector;
}

export interface DetectedSymbolInfo extends SymbolUnitDefinition {
  dimFormula: string;
  isOverridden?: boolean;
}

export interface ValidationTraceStep {
  id: string;
  label: string;
  detail: string;
  passed: boolean;
}

export interface DimensionalValidationResult {
  status: DimensionalStatus;
  lhsRaw: string;
  rhsRaw: string;
  lhsDimension: DimensionVector | null;
  rhsDimension: DimensionVector | null;
  declaredUnitDimension: DimensionVector | null;
  lhsFormula: string;
  rhsFormula: string;
  declaredUnitFormula: string | null;
  lhsSiUnits: string;
  rhsSiUnits: string;
  declaredUnitLabel: string | null;
  isSymbolicIdentity: boolean;
  symbols: DetectedSymbolInfo[];
  steps: ValidationTraceStep[];
  issues: string[];
  summary: string;
}

export interface BookmarkAuditSummary {
  total: number;
  consistent: number;
  mismatched: number;
  resultsById: Record<string, DimensionalValidationResult>;
}

const EPS = 1e-6;

export function dim(
  M = 0,
  L = 0,
  T = 0,
  I = 0,
  K = 0,
  N = 0,
): DimensionVector {
  return { M, L, T, I, K, N };
}

export const DIM_DIMENSIONLESS = dim(0, 0, 0, 0, 0, 0);
export const DIM_MASS = dim(1, 0, 0, 0, 0, 0);
export const DIM_LENGTH = dim(0, 1, 0, 0, 0, 0);
export const DIM_AREA = dim(0, 2, 0, 0, 0, 0);
export const DIM_VOLUME = dim(0, 3, 0, 0, 0, 0);
export const DIM_TIME = dim(0, 0, 1, 0, 0, 0);
export const DIM_VELOCITY = dim(0, 1, -1, 0, 0, 0);
export const DIM_ACCELERATION = dim(0, 1, -2, 0, 0, 0);
export const DIM_FORCE = dim(1, 1, -2, 0, 0, 0);
export const DIM_ENERGY = dim(1, 2, -2, 0, 0, 0);
export const DIM_POWER = dim(1, 2, -3, 0, 0, 0);
export const DIM_PRESSURE = dim(1, -1, -2, 0, 0, 0);
export const DIM_MOMENTUM = dim(1, 1, -1, 0, 0, 0);
export const DIM_CURRENT = dim(0, 0, 0, 1, 0, 0);
export const DIM_CHARGE = dim(0, 0, 1, 1, 0, 0);
export const DIM_VOLTAGE = dim(1, 2, -3, -1, 0, 0);
export const DIM_RESISTANCE = dim(1, 2, -3, -2, 0, 0);
export const DIM_CAPACITANCE = dim(-1, -2, 4, 2, 0, 0);
export const DIM_INDUCTANCE = dim(1, 2, -2, -2, 0, 0);
export const DIM_TEMPERATURE = dim(0, 0, 0, 0, 1, 0);
export const DIM_AMOUNT = dim(0, 0, 0, 0, 0, 1);
export const DIM_GAS_CONSTANT = dim(1, 2, -2, 0, -1, -1);

export function multiplyDimensions(a: DimensionVector, b: DimensionVector): DimensionVector {
  return {
    M: a.M + b.M,
    L: a.L + b.L,
    T: a.T + b.T,
    I: a.I + b.I,
    K: a.K + b.K,
    N: a.N + b.N,
  };
}

export function divideDimensions(a: DimensionVector, b: DimensionVector): DimensionVector {
  return {
    M: a.M - b.M,
    L: a.L - b.L,
    T: a.T - b.T,
    I: a.I - b.I,
    K: a.K - b.K,
    N: a.N - b.N,
  };
}

export function powerDimension(a: DimensionVector, exponent: number): DimensionVector {
  return {
    M: a.M * exponent,
    L: a.L * exponent,
    T: a.T * exponent,
    I: a.I * exponent,
    K: a.K * exponent,
    N: a.N * exponent,
  };
}

export function areDimensionsEqual(a: DimensionVector, b: DimensionVector): boolean {
  return (
    Math.abs(a.M - b.M) < EPS &&
    Math.abs(a.L - b.L) < EPS &&
    Math.abs(a.T - b.T) < EPS &&
    Math.abs(a.I - b.I) < EPS &&
    Math.abs(a.K - b.K) < EPS &&
    Math.abs(a.N - b.N) < EPS
  );
}

export function isDimensionless(a: DimensionVector): boolean {
  return areDimensionsEqual(a, DIM_DIMENSIONLESS);
}

function toSuperscript(n: number): string {
  const rounded = Math.abs(n - Math.round(n)) < EPS ? Math.round(n) : Number(n.toFixed(2));
  const raw = String(rounded);
  const map: Record<string, string> = {
    '-': '⁻',
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
    '.': '·',
  };
  return raw
    .split('')
    .map((ch) => map[ch] ?? ch)
    .join('');
}

export function formatDimensionFormula(d: DimensionVector | null): string {
  if (!d) return '[unknown]';
  const entries: [string, number][] = [
    ['M', d.M],
    ['L', d.L],
    ['T', d.T],
    ['I', d.I],
    ['Θ', d.K],
    ['N', d.N],
  ];
  const parts: string[] = [];
  for (const [sym, exp] of entries) {
    if (Math.abs(exp) < EPS) continue;
    if (Math.abs(exp - 1) < EPS) {
      parts.push(sym);
    } else {
      parts.push(`${sym}${toSuperscript(exp)}`);
    }
  }
  return parts.length === 0 ? '[1]' : `[${parts.join('·')}]`;
}

const NAMED_SI_UNITS: { dim: DimensionVector; label: string }[] = [
  { dim: DIM_DIMENSIONLESS, label: 'dimensionless' },
  { dim: DIM_MASS, label: 'kg' },
  { dim: DIM_LENGTH, label: 'm' },
  { dim: DIM_AREA, label: 'm²' },
  { dim: DIM_VOLUME, label: 'm³' },
  { dim: DIM_TIME, label: 's' },
  { dim: DIM_VELOCITY, label: 'm/s' },
  { dim: DIM_ACCELERATION, label: 'm/s²' },
  { dim: DIM_FORCE, label: 'N (kg·m/s²)' },
  { dim: DIM_ENERGY, label: 'J (N·m)' },
  { dim: DIM_POWER, label: 'W (J/s)' },
  { dim: DIM_PRESSURE, label: 'Pa (N/m²)' },
  { dim: DIM_MOMENTUM, label: 'kg·m/s' },
  { dim: DIM_CURRENT, label: 'A' },
  { dim: DIM_CHARGE, label: 'C (A·s)' },
  { dim: DIM_VOLTAGE, label: 'V (J/C)' },
  { dim: DIM_RESISTANCE, label: 'Ω (V/A)' },
  { dim: DIM_CAPACITANCE, label: 'F (C/V)' },
  { dim: DIM_INDUCTANCE, label: 'H (Ω·s)' },
  { dim: DIM_TEMPERATURE, label: 'K' },
  { dim: DIM_AMOUNT, label: 'mol' },
  { dim: DIM_GAS_CONSTANT, label: 'J/(mol·K)' },
];

export function formatSiUnits(d: DimensionVector | null): string {
  if (!d) return 'Unknown units';
  for (const entry of NAMED_SI_UNITS) {
    if (areDimensionsEqual(entry.dim, d)) return entry.label;
  }
  const units: [string, number][] = [
    ['kg', d.M],
    ['m', d.L],
    ['s', d.T],
    ['A', d.I],
    ['K', d.K],
    ['mol', d.N],
  ];
  const pos: string[] = [];
  const neg: string[] = [];
  for (const [u, exp] of units) {
    if (exp > EPS) {
      pos.push(Math.abs(exp - 1) < EPS ? u : `${u}${toSuperscript(exp)}`);
    } else if (exp < -EPS) {
      const absExp = Math.abs(exp);
      neg.push(Math.abs(absExp - 1) < EPS ? u : `${u}${toSuperscript(absExp)}`);
    }
  }
  const numStr = pos.length > 0 ? pos.join('·') : '1';
  if (neg.length === 0) return numStr;
  const denStr = neg.length > 1 ? `(${neg.join('·')})` : neg[0];
  return `${numStr}/${denStr}`;
}

export interface UnitPresetChoice {
  id: string;
  label: string;
  dimension: DimensionVector;
}

export const OVERRIDE_UNIT_PRESETS: UnitPresetChoice[] = [
  { id: 'dimless', label: '1 (dimensionless)', dimension: DIM_DIMENSIONLESS },
  { id: 'kg', label: 'kg (Mass)', dimension: DIM_MASS },
  { id: 'm', label: 'm (Length)', dimension: DIM_LENGTH },
  { id: 'm2', label: 'm² (Area)', dimension: DIM_AREA },
  { id: 'm3', label: 'm³ (Volume)', dimension: DIM_VOLUME },
  { id: 's', label: 's (Time)', dimension: DIM_TIME },
  { id: 'm/s', label: 'm/s (Velocity)', dimension: DIM_VELOCITY },
  { id: 'm/s2', label: 'm/s² (Accel)', dimension: DIM_ACCELERATION },
  { id: 'N', label: 'N (Force)', dimension: DIM_FORCE },
  { id: 'J', label: 'J (Energy / Work)', dimension: DIM_ENERGY },
  { id: 'W', label: 'W (Power)', dimension: DIM_POWER },
  { id: 'Pa', label: 'Pa (Pressure)', dimension: DIM_PRESSURE },
  { id: 'V', label: 'V (Voltage)', dimension: DIM_VOLTAGE },
  { id: 'Ohm', label: 'Ω (Resistance)', dimension: DIM_RESISTANCE },
  { id: 'A', label: 'A (Current)', dimension: DIM_CURRENT },
  { id: 'K', label: 'K (Temp)', dimension: DIM_TEMPERATURE },
  { id: 'mol', label: 'mol (Amount)', dimension: DIM_AMOUNT },
  { id: 'R_gas', label: 'J/(mol·K) (Gas Const)', dimension: DIM_GAS_CONSTANT },
];

export function inferDomainFromBookmark(item: Pick<BookmarkedEquation, 'subject' | 'topic' | 'title' | 'pdfFileName'>): DimensionalDomain {
  const combined = `${item.subject} ${item.topic ?? ''} ${item.title} ${item.pdfFileName}`.toLowerCase();
  if (combined.includes('thermo') || combined.includes('carnot') || combined.includes('first law') || combined.includes('p-v') || combined.includes('isothermal')) {
    return 'Thermodynamics';
  }
  if (item.subject === 'Circuits' || combined.includes('thevenin') || combined.includes('ohm') || combined.includes('voltage') || combined.includes('resistor')) {
    return 'Circuits';
  }
  if (item.subject === 'Calculus' || combined.includes('integral') || combined.includes('area between')) {
    return 'Calculus';
  }
  if (item.subject === 'Engineering') return 'Engineering';
  return 'Physics';
}

function getSymbolDictionary(domain: DimensionalDomain): Record<string, SymbolUnitDefinition> {
  const base: Record<string, SymbolUnitDefinition> = {
    // Mechanics & Physics
    m: { symbol: 'm', name: 'Mass', unitLabel: 'kg', dimension: DIM_MASS },
    M: { symbol: 'M', name: 'Mass', unitLabel: 'kg', dimension: DIM_MASS },
    g: { symbol: 'g', name: 'Gravity', unitLabel: 'm/s²', dimension: DIM_ACCELERATION },
    a: { symbol: 'a', name: 'Acceleration', unitLabel: 'm/s²', dimension: DIM_ACCELERATION },
    F: { symbol: 'F', name: 'Force', unitLabel: 'N', dimension: DIM_FORCE },
    f_k: { symbol: 'f_k', name: 'Kinetic Friction', unitLabel: 'N', dimension: DIM_FORCE },
    f_s: { symbol: 'f_s', name: 'Static Friction', unitLabel: 'N', dimension: DIM_FORCE },
    N: { symbol: 'N', name: 'Normal Force', unitLabel: 'N', dimension: DIM_FORCE },
    W_net: { symbol: 'W_net', name: 'Net Work', unitLabel: 'J', dimension: DIM_ENERGY },
    W_b: { symbol: 'W_b', name: 'Boundary Work', unitLabel: 'J', dimension: DIM_ENERGY },
    W: { symbol: 'W', name: 'Work / Energy', unitLabel: 'J', dimension: DIM_ENERGY },
    K: { symbol: 'K', name: 'Kinetic Energy', unitLabel: 'J', dimension: DIM_ENERGY },
    E: { symbol: 'E', name: 'Energy', unitLabel: 'J', dimension: DIM_ENERGY },
    U: { symbol: 'U', name: 'Internal / Potential Energy', unitLabel: 'J', dimension: DIM_ENERGY },
    'ΔU': { symbol: 'ΔU', name: 'Internal Energy Change', unitLabel: 'J', dimension: DIM_ENERGY },
    'ΔK': { symbol: 'ΔK', name: 'Kinetic Energy Change', unitLabel: 'J', dimension: DIM_ENERGY },
    Q: { symbol: 'Q', name: 'Heat Transfer', unitLabel: 'J', dimension: DIM_ENERGY },
    Q_H: { symbol: 'Q_H', name: 'Hot Reservoir Heat', unitLabel: 'J', dimension: DIM_ENERGY },
    Q_C: { symbol: 'Q_C', name: 'Cold Reservoir Heat', unitLabel: 'J', dimension: DIM_ENERGY },
    v: { symbol: 'v', name: 'Velocity', unitLabel: 'm/s', dimension: DIM_VELOCITY },
    v0: { symbol: 'v₀', name: 'Initial Velocity', unitLabel: 'm/s', dimension: DIM_VELOCITY },
    'v₀': { symbol: 'v₀', name: 'Initial Velocity', unitLabel: 'm/s', dimension: DIM_VELOCITY },
    v_0: { symbol: 'v₀', name: 'Initial Velocity', unitLabel: 'm/s', dimension: DIM_VELOCITY },
    v_x: { symbol: 'v_x', name: 'Horizontal Velocity', unitLabel: 'm/s', dimension: DIM_VELOCITY },
    v_y: { symbol: 'v_y', name: 'Vertical Velocity', unitLabel: 'm/s', dimension: DIM_VELOCITY },
    v_0x: { symbol: 'v₀x', name: 'Initial Horizontal Velocity', unitLabel: 'm/s', dimension: DIM_VELOCITY },
    'v₀x': { symbol: 'v₀x', name: 'Initial Horizontal Velocity', unitLabel: 'm/s', dimension: DIM_VELOCITY },
    t: { symbol: 't', name: 'Time', unitLabel: 's', dimension: DIM_TIME },
    t_flight: { symbol: 't_flight', name: 'Flight Time', unitLabel: 's', dimension: DIM_TIME },
    h: { symbol: 'h', name: 'Height', unitLabel: 'm', dimension: DIM_LENGTH },
    d: { symbol: 'd', name: 'Distance', unitLabel: 'm', dimension: DIM_LENGTH },
    s: { symbol: 's', name: 'Displacement', unitLabel: 'm', dimension: DIM_LENGTH },
    x: { symbol: 'x', name: 'Position / Coordinate', unitLabel: 'm', dimension: DIM_LENGTH },
    y: { symbol: 'y', name: 'Height / Ordinate', unitLabel: 'm', dimension: DIM_LENGTH },
    dx: { symbol: 'dx', name: 'Differential Length', unitLabel: 'm', dimension: DIM_LENGTH },
    dt: { symbol: 'dt', name: 'Differential Time', unitLabel: 's', dimension: DIM_TIME },
    dV: { symbol: 'dV', name: 'Differential Volume', unitLabel: 'm³', dimension: DIM_VOLUME },
    A: { symbol: 'A', name: 'Area', unitLabel: 'm²', dimension: DIM_AREA },
    p: { symbol: 'p', name: 'Momentum', unitLabel: 'kg·m/s', dimension: DIM_MOMENTUM },
    P: { symbol: 'P', name: domain === 'Thermodynamics' ? 'Pressure' : 'Power', unitLabel: domain === 'Thermodynamics' ? 'Pa' : 'W', dimension: domain === 'Thermodynamics' ? DIM_PRESSURE : DIM_POWER },
    P_max: { symbol: 'P_max', name: 'Max Power', unitLabel: 'W', dimension: DIM_POWER },
    'μ_k': { symbol: 'μ_k', name: 'Kinetic Friction Coeff.', unitLabel: '1', dimension: DIM_DIMENSIONLESS },
    'μ_s': { symbol: 'μ_s', name: 'Static Friction Coeff.', unitLabel: '1', dimension: DIM_DIMENSIONLESS },
    'μ': { symbol: 'μ', name: 'Friction Coeff.', unitLabel: '1', dimension: DIM_DIMENSIONLESS },
    mu: { symbol: 'μ', name: 'Friction Coeff.', unitLabel: '1', dimension: DIM_DIMENSIONLESS },
    mu_k: { symbol: 'μ_k', name: 'Kinetic Friction Coeff.', unitLabel: '1', dimension: DIM_DIMENSIONLESS },
    'θ': { symbol: 'θ', name: 'Angle', unitLabel: 'rad (1)', dimension: DIM_DIMENSIONLESS },
    theta: { symbol: 'θ', name: 'Angle', unitLabel: 'rad (1)', dimension: DIM_DIMENSIONLESS },
    'π': { symbol: 'π', name: 'Pi Constant', unitLabel: '1', dimension: DIM_DIMENSIONLESS },
    pi: { symbol: 'π', name: 'Pi Constant', unitLabel: '1', dimension: DIM_DIMENSIONLESS },

    // Circuits
    V_th: { symbol: 'V_th', name: 'Thevenin Voltage', unitLabel: 'V', dimension: DIM_VOLTAGE },
    V_s: { symbol: 'V_s', name: 'Source Voltage', unitLabel: 'V', dimension: DIM_VOLTAGE },
    V: {
      symbol: 'V',
      name: domain === 'Thermodynamics' ? 'Volume' : 'Voltage',
      unitLabel: domain === 'Thermodynamics' ? 'm³' : 'V',
      dimension: domain === 'Thermodynamics' ? DIM_VOLUME : DIM_VOLTAGE,
    },
    'V₁': { symbol: 'V₁', name: domain === 'Circuits' ? 'Node Voltage 1' : 'Initial Volume', unitLabel: domain === 'Circuits' ? 'V' : 'm³', dimension: domain === 'Circuits' ? DIM_VOLTAGE : DIM_VOLUME },
    'V₂': { symbol: 'V₂', name: domain === 'Circuits' ? 'Node Voltage 2' : 'Final Volume', unitLabel: domain === 'Circuits' ? 'V' : 'm³', dimension: domain === 'Circuits' ? DIM_VOLTAGE : DIM_VOLUME },
    V_1: { symbol: 'V₁', name: domain === 'Circuits' ? 'Node Voltage 1' : 'Initial Volume', unitLabel: domain === 'Circuits' ? 'V' : 'm³', dimension: domain === 'Circuits' ? DIM_VOLTAGE : DIM_VOLUME },
    V_2: { symbol: 'V₂', name: domain === 'Circuits' ? 'Node Voltage 2' : 'Final Volume', unitLabel: domain === 'Circuits' ? 'V' : 'm³', dimension: domain === 'Circuits' ? DIM_VOLTAGE : DIM_VOLUME },
    I: { symbol: 'I', name: 'Electric Current', unitLabel: 'A', dimension: DIM_CURRENT },
    R_th: { symbol: 'R_th', name: 'Thevenin Resistance', unitLabel: 'Ω', dimension: DIM_RESISTANCE },
    R_L: { symbol: 'R_L', name: 'Load Resistance', unitLabel: 'Ω', dimension: DIM_RESISTANCE },
    'R₁': { symbol: 'R₁', name: 'Resistor 1', unitLabel: 'Ω', dimension: DIM_RESISTANCE },
    'R₂': { symbol: 'R₂', name: 'Resistor 2', unitLabel: 'Ω', dimension: DIM_RESISTANCE },
    R_1: { symbol: 'R₁', name: 'Resistor 1', unitLabel: 'Ω', dimension: DIM_RESISTANCE },
    R_2: { symbol: 'R₂', name: 'Resistor 2', unitLabel: 'Ω', dimension: DIM_RESISTANCE },
    R:
      domain === 'Thermodynamics'
        ? { symbol: 'R', name: 'Ideal Gas Constant', unitLabel: 'J/(mol·K)', dimension: DIM_GAS_CONSTANT }
        : domain === 'Circuits'
          ? { symbol: 'R', name: 'Resistance', unitLabel: 'Ω', dimension: DIM_RESISTANCE }
          : { symbol: 'R', name: 'Horizontal Range', unitLabel: 'm', dimension: DIM_LENGTH },

    // Thermodynamics
    n: { symbol: 'n', name: 'Moles of Gas', unitLabel: 'mol', dimension: DIM_AMOUNT },
    T: { symbol: 'T', name: 'Temperature', unitLabel: 'K', dimension: DIM_TEMPERATURE },
    T_H: { symbol: 'T_H', name: 'Hot Reservoir Temp.', unitLabel: 'K', dimension: DIM_TEMPERATURE },
    T_C: { symbol: 'T_C', name: 'Cold Reservoir Temp.', unitLabel: 'K', dimension: DIM_TEMPERATURE },
    'η': { symbol: 'η', name: 'Thermal Efficiency', unitLabel: '1 (%)', dimension: DIM_DIMENSIONLESS },
    'η_max': { symbol: 'η_max', name: 'Carnot Efficiency', unitLabel: '1 (%)', dimension: DIM_DIMENSIONLESS },
    'η_Carnot': { symbol: 'η_Carnot', name: 'Carnot Efficiency', unitLabel: '1 (%)', dimension: DIM_DIMENSIONLESS },

    // Calculus & Abstract functions
    'f(x)': { symbol: 'f(x)', name: 'Upper Curve Height', unitLabel: 'm', dimension: DIM_LENGTH },
    'g(x)': { symbol: 'g(x)', name: 'Lower Curve Height', unitLabel: 'm', dimension: DIM_LENGTH },
    u: { symbol: 'u', name: 'Factor u(x)', unitLabel: 'm', dimension: DIM_LENGTH },
    du: { symbol: 'du', name: 'Differential du', unitLabel: 'm', dimension: DIM_LENGTH },
    dv: { symbol: 'dv', name: 'Differential dv', unitLabel: 'm/s', dimension: DIM_VELOCITY },
  };

  if (domain === 'Calculus') {
    base.v = { symbol: 'v', name: 'Factor v(x)', unitLabel: 'm/s', dimension: DIM_VELOCITY };
  }

  return base;
}

/**
 * Parses a textbook unit label like "Newtons (N = kg·m/s²)", "m/s²", "Volts (V)",
 * "Joules (J = N·m)", "Ohms (Ω)", "Square units (units²)", "dimensionless (%)"
 * into an SI DimensionVector. Returns null if the unit label is generic/unspecified.
 */
export function parseDeclaredUnitString(unitStr?: string): { dimension: DimensionVector; label: string } | null {
  if (!unitStr || !unitStr.trim()) return null;
  const raw = unitStr.trim();
  const lower = raw.toLowerCase();

  if (lower.includes('variable units') || lower.includes('dimensionless / variable')) {
    return null;
  }
  if (lower.includes('dimensionless') || lower === '%' || lower === '1' || lower.includes('rad')) {
    return { dimension: DIM_DIMENSIONLESS, label: raw };
  }
  if (lower.includes('newton') || /\(n\b/.test(lower) || lower === 'n' || lower.includes('kg·m/s²') || lower.includes('kg*m/s^2')) {
    return { dimension: DIM_FORCE, label: raw };
  }
  if (lower.includes('joule') || lower.includes('j or kj') || /\(j\b/.test(lower) || lower === 'j' || lower === 'kj' || lower.includes('n·m')) {
    return { dimension: DIM_ENERGY, label: raw };
  }
  if (lower.includes('watt') || /\(w\b/.test(lower) || lower === 'w' || lower.includes('j/s')) {
    return { dimension: DIM_POWER, label: raw };
  }
  if (lower.includes('pascal') || lower.includes('pa') || lower.includes('n/m²')) {
    return { dimension: DIM_PRESSURE, label: raw };
  }
  if (lower.includes('volt') || /\(v\b/.test(lower) || lower === 'v') {
    return { dimension: DIM_VOLTAGE, label: raw };
  }
  if (lower.includes('ohm') || raw.includes('Ω')) {
    return { dimension: DIM_RESISTANCE, label: raw };
  }
  if (lower.includes('amp') || /\(a\b/.test(lower) || lower === 'a') {
    return { dimension: DIM_CURRENT, label: raw };
  }
  if (lower.includes('kelvin') || /\(k\b/.test(lower) || lower === 'k') {
    return { dimension: DIM_TEMPERATURE, label: raw };
  }
  if (lower.includes('kg·m/s') || lower.includes('momentum')) {
    return { dimension: DIM_MOMENTUM, label: raw };
  }
  if (lower.includes('m/s²') || lower.includes('m/s^2')) {
    return { dimension: DIM_ACCELERATION, label: raw };
  }
  if (lower.includes('m/s')) {
    return { dimension: DIM_VELOCITY, label: raw };
  }
  if (lower.includes('units²') || lower.includes('square units') || lower.includes('m²') || lower.includes('m^2')) {
    return { dimension: DIM_AREA, label: raw };
  }
  if (lower.includes('m³') || lower.includes('m^3') || lower.includes('liter')) {
    return { dimension: DIM_VOLUME, label: raw };
  }
  if (lower === 'm' || lower.includes('meters')) {
    return { dimension: DIM_LENGTH, label: raw };
  }
  if (lower === 's' || lower.includes('seconds')) {
    return { dimension: DIM_TIME, label: raw };
  }
  if (lower === 'kg' || lower.includes('kilogram')) {
    return { dimension: DIM_MASS, label: raw };
  }
  return null;
}

// =============================================================================
// Tokenizer & Recursive-Descent Dimensional Expression Evaluator
// =============================================================================

type TokenType = 'NUMBER' | 'IDENT' | 'FUNC' | 'OP' | 'LPAREN' | 'RPAREN' | 'INT';

interface Token {
  type: TokenType;
  value: string;
}

const FUNCTION_NAMES = new Set(['sin', 'cos', 'tan', 'ln', 'log', 'exp', 'sqrt']);

function preprocessExpression(expr: string): string {
  let s = expr.trim();
  // Normalize unicode operators & brackets
  s = s
    .replace(/\[/g, '(')
    .replace(/\]/g, ')')
    .replace(/−|–|—/g, '-')
    .replace(/×|·|\u22C5/g, '*')
    .replace(/÷/g, '/')
    .replace(/½/g, '(1/2)')
    .replace(/°/g, '')
    // Convert Unicode superscripts directly to ^n
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√\s*([A-Za-z0-9_]+)/g, 'sqrt($1)');

  // Strip definite integral limit subscripts/superscripts like ∫₋₁³ or ∫ₐᵇ or ∫₀²
  s = s.replace(/∫[₀₁₂₃₄₅₆₇₈₉ₐ-ₓ₋⁺⁰¹²³⁴⁵⁶⁷⁸⁹ᵃ-ᶻ]*/g, '∫ ');
  return s;
}

function tokenizeExpression(
  rawExpr: string,
  knownSymbols: Set<string>,
): Token[] {
  const s = preprocessExpression(rawExpr);
  const tokens: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (ch === '∫') {
      tokens.push({ type: 'INT', value: '∫' });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ')' });
      i++;
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'OP', value: ch });
      i++;
      continue;
    }

    // Number literal
    if (/[0-9.]/.test(ch)) {
      let num = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        num += s[i++];
      }
      tokens.push({ type: 'NUMBER', value: num });
      continue;
    }

    // Function names (sin, cos, tan, ln, log, exp, sqrt)
    let matchedFunc = false;
    for (const fn of FUNCTION_NAMES) {
      if (s.slice(i, i + fn.length).toLowerCase() === fn) {
        const nextChar = s[i + fn.length] ?? '';
        if (!/[A-Za-z_]/.test(nextChar)) {
          tokens.push({ type: 'FUNC', value: fn });
          i += fn.length;
          matchedFunc = true;
          break;
        }
      }
    }
    if (matchedFunc) continue;

    // Function-like symbols e.g. f(x), g(x)
    if ((s.slice(i, i + 4) === 'f(x)' || s.slice(i, i + 4) === 'g(x)') && knownSymbols.has(s.slice(i, i + 4))) {
      tokens.push({ type: 'IDENT', value: s.slice(i, i + 4) });
      i += 4;
      continue;
    }

    // Greedy longest-match known symbol (handles ΔU, f_k, μ_k, W_net, V_th, R₁, R₂, v₀, t_flight, dx, dV, etc.)
    const remaining = s.slice(i);
    let bestSymbol = '';
    for (const sym of knownSymbols) {
      if (remaining.startsWith(sym) && sym.length > bestSymbol.length) {
        // Avoid matching 'm' inside 'max' if not followed by boundary when a longer word exists
        const after = remaining[sym.length] ?? '';
        if (sym.length === 1 && after === '_') continue;
        bestSymbol = sym;
      }
    }
    if (bestSymbol) {
      tokens.push({ type: 'IDENT', value: bestSymbol });
      i += bestSymbol.length;
      continue;
    }

    // Fallback identifier chunk (e.g. unknown custom variable like k_spring or z)
    if (/[A-Za-zΔμθηπ]/.test(ch)) {
      let ident = ch;
      i++;
      while (i < s.length && /[A-Za-z0-9_₀₁₂₃₄₅₆₇₈₉]/.test(s[i])) {
        // Stop if a known multi-char function starts here (e.g. mgsin -> mg * sin)
        const rest = s.slice(i);
        let hitsFunc = false;
        for (const fn of FUNCTION_NAMES) {
          if (rest.toLowerCase().startsWith(fn) && !/[A-Za-z_]/.test(rest[fn.length] ?? '')) {
            hitsFunc = true;
            break;
          }
        }
        if (hitsFunc) break;
        ident += s[i++];
      }
      // If ident is a sequence of single-letter known symbols (like "mg" or "gh" or "uv" or "nRT")
      if (!knownSymbols.has(ident) && !ident.includes('_') && ident.length > 1) {
        let j = 0;
        let allSplit = true;
        const splitParts: string[] = [];
        while (j < ident.length) {
          let piece = '';
          const sub = ident.slice(j);
          for (const sym of knownSymbols) {
            if (sub.startsWith(sym) && sym.length > piece.length) {
              piece = sym;
            }
          }
          if (piece) {
            splitParts.push(piece);
            j += piece.length;
          } else {
            allSplit = false;
            break;
          }
        }
        if (allSplit && splitParts.length > 0) {
          for (const p of splitParts) {
            tokens.push({ type: 'IDENT', value: p });
          }
          continue;
        }
      }
      tokens.push({ type: 'IDENT', value: ident });
      continue;
    }

    // Skip unrecognized punctuation safely
    i++;
  }

  // Insert implicit multiplication tokens where adjacent tokens multiply:
  // e.g. NUMBER IDENT, IDENT IDENT, IDENT LPAREN, RPAREN LPAREN, RPAREN IDENT, IDENT FUNC, NUMBER FUNC, RPAREN FUNC
  const withImplicitMul: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const cur = tokens[idx];
    const prev = withImplicitMul[withImplicitMul.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'NUMBER' || prev.type === 'IDENT' || prev.type === 'RPAREN';
      const curStartsValue =
        cur.type === 'IDENT' || cur.type === 'LPAREN' || cur.type === 'FUNC' || cur.type === 'INT';
      if (prevEndsValue && curStartsValue) {
        withImplicitMul.push({ type: 'OP', value: '*' });
      }
    }
    withImplicitMul.push(cur);
  }

  return withImplicitMul;
}

interface EvalContext {
  dict: Record<string, SymbolUnitDefinition>;
  overrides: Record<string, DimensionVector>;
  detected: Map<string, DetectedSymbolInfo>;
  issues: string[];
  additiveChecks: { left: DimensionVector; right: DimensionVector; op: string; passed: boolean }[];
  transcendentalChecks: { fn: string; argDim: DimensionVector; passed: boolean }[];
}

class DimensionParser {
  private tokens: Token[];
  private pos = 0;
  private ctx: EvalContext;

  constructor(tokens: Token[], ctx: EvalContext) {
    this.tokens = tokens;
    this.ctx = ctx;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token | undefined {
    return this.tokens[this.pos++];
  }

  public parseExpression(): DimensionVector | null {
    if (this.tokens.length === 0) return null;
    return this.parseAddSub();
  }

  private parseAddSub(): DimensionVector | null {
    let left = this.parseMulDiv();
    while (this.peek()?.type === 'OP' && (this.peek()?.value === '+' || this.peek()?.value === '-')) {
      const op = this.consume()!.value;
      const right = this.parseMulDiv();
      if (left && right) {
        const equal = areDimensionsEqual(left, right);
        this.ctx.additiveChecks.push({ left, right, op, passed: equal });
        if (!equal) {
          this.ctx.issues.push(
            `Additive homogeneity violation: cannot ${op === '+' ? 'add' : 'subtract'} ${formatDimensionFormula(left)} (${formatSiUnits(left)}) and ${formatDimensionFormula(right)} (${formatSiUnits(right)}).`,
          );
        }
      } else if (!left) {
        left = right;
      }
    }
    return left;
  }

  private parseMulDiv(): DimensionVector | null {
    let left = this.parsePower();
    while (this.peek()?.type === 'OP' && (this.peek()?.value === '*' || this.peek()?.value === '/')) {
      const op = this.consume()!.value;
      const right = this.parsePower();
      if (left && right) {
        left = op === '*' ? multiplyDimensions(left, right) : divideDimensions(left, right);
      } else if (!left) {
        left = right;
      }
    }
    return left;
  }

  private parsePower(): DimensionVector | null {
    const base = this.parseUnary();
    if (this.peek()?.type === 'OP' && this.peek()?.value === '^') {
      this.consume();
      let sign = 1;
      if (this.peek()?.type === 'OP' && this.peek()?.value === '-') {
        sign = -1;
        this.consume();
      }
      const expTok = this.peek();
      if (expTok?.type === 'NUMBER') {
        this.consume();
        const exponent = sign * Number(expTok.value);
        if (base && Number.isFinite(exponent)) {
          return powerDimension(base, exponent);
        }
      } else {
        const expDim = this.parseUnary();
        if (expDim && !isDimensionless(expDim)) {
          this.ctx.issues.push(
            `Exponent must be dimensionless, found ${formatDimensionFormula(expDim)}.`,
          );
        }
      }
    }
    return base;
  }

  private parseUnary(): DimensionVector | null {
    const tok = this.peek();
    if (!tok) return null;

    if (tok.type === 'OP' && (tok.value === '+' || tok.value === '-')) {
      this.consume();
      return this.parseUnary();
    }

    if (tok.type === 'INT') {
      this.consume();
      // Integral operator evaluates the integrand (which already includes * dx / * dV / * dv)
      return this.parseMulDiv();
    }

    if (tok.type === 'FUNC') {
      const fn = this.consume()!.value;
      let argDim: DimensionVector | null = null;
      if (this.peek()?.type === 'LPAREN') {
        this.consume();
        argDim = this.parseAddSub();
        if (this.peek()?.type === 'RPAREN') this.consume();
      } else {
        // e.g. sin θ or cos 30°
        argDim = this.parseUnary();
      }

      if (fn === 'sqrt') {
        return argDim ? powerDimension(argDim, 0.5) : null;
      }

      // Trig / Log / Exp functions require dimensionless argument and return dimensionless output
      if (argDim) {
        const ok = isDimensionless(argDim);
        this.ctx.transcendentalChecks.push({ fn, argDim, passed: ok });
        if (!ok) {
          this.ctx.issues.push(
            `Transcendental function ${fn}(...) requires a dimensionless argument, but got ${formatDimensionFormula(argDim)} (${formatSiUnits(argDim)}).`,
          );
        }
      }
      return DIM_DIMENSIONLESS;
    }

    if (tok.type === 'LPAREN') {
      this.consume();
      const inner = this.parseAddSub();
      if (this.peek()?.type === 'RPAREN') this.consume();
      return inner;
    }

    if (tok.type === 'NUMBER') {
      this.consume();
      return DIM_DIMENSIONLESS;
    }

    if (tok.type === 'IDENT') {
      const sym = this.consume()!.value;
      const baseDef = this.ctx.dict[sym];
      const overrideDim = this.ctx.overrides[sym];
      const resolvedDim = overrideDim ?? baseDef?.dimension ?? DIM_DIMENSIONLESS;
      const resolvedDef: DetectedSymbolInfo = {
        symbol: baseDef?.symbol ?? sym,
        name: baseDef?.name ?? `Variable ${sym}`,
        unitLabel: overrideDim ? formatSiUnits(overrideDim) : baseDef?.unitLabel ?? '1 (assumed)',
        dimension: resolvedDim,
        dimFormula: formatDimensionFormula(resolvedDim),
        isOverridden: Boolean(overrideDim),
      };
      if (!this.ctx.detected.has(sym)) {
        this.ctx.detected.set(sym, resolvedDef);
      }
      return resolvedDim;
    }

    this.consume();
    return null;
  }
}

function buildEquationStrings(item: Pick<BookmarkedEquation, 'lhs' | 'num' | 'den' | 'expression'>): {
  lhsRaw: string;
  rhsRaw: string;
} {
  const lhsRaw = (item.lhs ?? '').trim();
  if (item.num && item.den) {
    const frac = `(${item.num}) / (${item.den})`;
    if (item.expression && item.expression.trim()) {
      return { lhsRaw, rhsRaw: `${frac} * (${item.expression.trim()})` };
    }
    return { lhsRaw, rhsRaw: frac };
  }
  const expr = (item.expression ?? '').trim();
  // If expression itself contains "=" (e.g. "∫ P dV = n R T ln(V₂ / V₁)"), take the final RHS
  if (expr.includes('=')) {
    const parts = expr.split('=').map((p) => p.trim()).filter(Boolean);
    if (!lhsRaw && parts.length >= 2) {
      return { lhsRaw: parts[0], rhsRaw: parts[parts.length - 1] };
    }
    return { lhsRaw, rhsRaw: parts[parts.length - 1] };
  }
  return { lhsRaw, rhsRaw: expr };
}

export interface ValidateEquationInput {
  lhs: string;
  rhs: string;
  units?: string;
  domain?: DimensionalDomain;
  symbolOverrides?: Record<string, DimensionVector>;
}

/**
 * Core pure dimensional analysis validator for any LHS = RHS equation.
 */
export function validateEquationDimensions(input: ValidateEquationInput): DimensionalValidationResult {
  const domain = input.domain ?? 'Physics';
  const dict = getSymbolDictionary(domain);
  const overrides = input.symbolOverrides ?? {};
  const knownSymbols = new Set<string>([...Object.keys(dict), ...Object.keys(overrides)]);

  const ctx: EvalContext = {
    dict,
    overrides,
    detected: new Map(),
    issues: [],
    additiveChecks: [],
    transcendentalChecks: [],
  };

  const lhsTokens = tokenizeExpression(input.lhs, knownSymbols);
  const rhsTokens = tokenizeExpression(input.rhs, knownSymbols);

  const lhsParser = new DimensionParser(lhsTokens, ctx);
  const lhsDim = lhsParser.parseExpression();

  const rhsParser = new DimensionParser(rhsTokens, ctx);
  const rhsDim = rhsParser.parseExpression();

  const declared = parseDeclaredUnitString(input.units);
  const steps: ValidationTraceStep[] = [];

  // Step 1: LHS analysis
  steps.push({
    id: 'lhs',
    label: `Parse LHS (${input.lhs || '—'})`,
    detail: lhsDim
      ? `${formatDimensionFormula(lhsDim)} → ${formatSiUnits(lhsDim)}`
      : 'Could not determine LHS dimensions.',
    passed: Boolean(lhsDim),
  });
  if (!lhsDim) {
    ctx.issues.push('Missing or unparseable left-hand side expression.');
  }

  // Step 2: Additive homogeneity checks
  if (ctx.additiveChecks.length > 0) {
    const allAdditiveOk = ctx.additiveChecks.every((c) => c.passed);
    const firstFail = ctx.additiveChecks.find((c) => !c.passed);
    steps.push({
      id: 'additive',
      label: 'Additive Term Homogeneity',
      detail: allAdditiveOk
        ? `All ${ctx.additiveChecks.length} summed/subtracted term pair${ctx.additiveChecks.length === 1 ? '' : 's'} share matching dimensions.`
        : `Mismatch across "${firstFail!.op}": ${formatDimensionFormula(firstFail!.left)} ≠ ${formatDimensionFormula(firstFail!.right)}.`,
      passed: allAdditiveOk,
    });
  }

  // Step 3: Transcendental argument checks
  if (ctx.transcendentalChecks.length > 0) {
    const allTransOk = ctx.transcendentalChecks.every((c) => c.passed);
    const firstFail = ctx.transcendentalChecks.find((c) => !c.passed);
    steps.push({
      id: 'transcendental',
      label: 'Trig / Log Argument Check',
      detail: allTransOk
        ? `Arguments inside ${ctx.transcendentalChecks.map((c) => `${c.fn}()`).join(', ')} are dimensionless [1].`
        : `${firstFail!.fn}(...) received ${formatDimensionFormula(firstFail!.argDim)} instead of dimensionless [1].`,
      passed: allTransOk,
    });
  }

  // Step 4: RHS reduction
  steps.push({
    id: 'rhs',
    label: `Reduce RHS (${input.rhs || '—'})`,
    detail: rhsDim
      ? `${formatDimensionFormula(rhsDim)} → ${formatSiUnits(rhsDim)}`
      : 'Could not determine RHS dimensions.',
    passed: Boolean(rhsDim),
  });
  if (!rhsDim) {
    ctx.issues.push('Missing or unparseable right-hand side expression.');
  }

  // Step 5: LHS vs RHS balance
  const lhsMatchesRhs = Boolean(lhsDim && rhsDim && areDimensionsEqual(lhsDim, rhsDim));
  if (lhsDim && rhsDim) {
    steps.push({
      id: 'balance',
      label: 'LHS = RHS Dimensional Balance',
      detail: lhsMatchesRhs
        ? `Balanced: ${formatDimensionFormula(lhsDim)} = ${formatDimensionFormula(rhsDim)} (${formatSiUnits(lhsDim)}).`
        : `Imbalance: LHS is ${formatDimensionFormula(lhsDim)} (${formatSiUnits(lhsDim)}), but RHS reduces to ${formatDimensionFormula(rhsDim)} (${formatSiUnits(rhsDim)}).`,
      passed: lhsMatchesRhs,
    });
    if (!lhsMatchesRhs) {
      ctx.issues.push(
        `Equation imbalance: LHS has dimensions ${formatDimensionFormula(lhsDim)} (${formatSiUnits(lhsDim)}) while RHS reduces to ${formatDimensionFormula(rhsDim)} (${formatSiUnits(rhsDim)}).`,
      );
    }
  }

  // Step 6: Declared unit cross-check (if physical SI units declared)
  if (declared && rhsDim && lhsDim) {
    const matchesDeclared =
      areDimensionsEqual(declared.dimension, lhsDim) &&
      areDimensionsEqual(declared.dimension, rhsDim);
    steps.push({
      id: 'declared',
      label: `Declared Units (${declared.label})`,
      detail: matchesDeclared
        ? `Matches expected SI dimension ${formatDimensionFormula(declared.dimension)}.`
        : `Declared "${declared.label}" expects ${formatDimensionFormula(declared.dimension)}, contradicting equation result ${formatDimensionFormula(rhsDim)}.`,
      passed: matchesDeclared,
    });
    if (!matchesDeclared) {
      ctx.issues.push(
        `Declared units "${declared.label}" (${formatDimensionFormula(declared.dimension)}) do not match the equation's derived units (${formatSiUnits(rhsDim)}).`,
      );
    }
  }

  const isSymbolicIdentity =
    domain === 'Calculus' && !declared && Boolean(lhsMatchesRhs);

  const hasAnyError = ctx.issues.length > 0 || !lhsMatchesRhs;
  const status: DimensionalStatus = hasAnyError ? 'mismatch' : 'consistent';

  const summary =
    status === 'consistent'
      ? isSymbolicIdentity
        ? `Symbolically balanced (${formatDimensionFormula(lhsDim)} on both sides).`
        : `Consistent SI units: both sides reduce to ${formatSiUnits(lhsDim)} ${formatDimensionFormula(lhsDim)}.`
      : ctx.issues[0] ?? 'Dimensional inconsistency detected.';

  return {
    status,
    lhsRaw: input.lhs,
    rhsRaw: input.rhs,
    lhsDimension: lhsDim,
    rhsDimension: rhsDim,
    declaredUnitDimension: declared?.dimension ?? null,
    lhsFormula: formatDimensionFormula(lhsDim),
    rhsFormula: formatDimensionFormula(rhsDim),
    declaredUnitFormula: declared ? formatDimensionFormula(declared.dimension) : null,
    lhsSiUnits: formatSiUnits(lhsDim),
    rhsSiUnits: formatSiUnits(rhsDim),
    declaredUnitLabel: declared?.label ?? null,
    isSymbolicIdentity,
    symbols: Array.from(ctx.detected.values()),
    steps,
    issues: ctx.issues,
    summary,
  };
}

/**
 * Validates a single BookmarkedEquation automatically.
 */
export function validateBookmarkDimensions(
  bookmark: BookmarkedEquation,
  symbolOverrides?: Record<string, DimensionVector>,
): DimensionalValidationResult {
  const { lhsRaw, rhsRaw } = buildEquationStrings(bookmark);
  const domain = inferDomainFromBookmark(bookmark);
  return validateEquationDimensions({
    lhs: lhsRaw,
    rhs: rhsRaw,
    units: bookmark.units,
    domain,
    symbolOverrides,
  });
}

/**
 * Batch-validates every bookmarked equation in the Study Hub.
 */
export function validateAllBookmarks(bookmarks: BookmarkedEquation[]): BookmarkAuditSummary {
  const resultsById: Record<string, DimensionalValidationResult> = {};
  let consistent = 0;
  let mismatched = 0;

  for (const bm of bookmarks) {
    const result = validateBookmarkDimensions(bm);
    resultsById[bm.id] = result;
    if (result.status === 'consistent') {
      consistent++;
    } else {
      mismatched++;
    }
  }

  return {
    total: bookmarks.length,
    consistent,
    mismatched,
    resultsById,
  };
}

export interface CustomCheckPreset {
  id: string;
  label: string;
  expectValid: boolean;
  lhs: string;
  rhs: string;
  units: string;
  domain: DimensionalDomain;
}

export const CUSTOM_CHECK_PRESETS: CustomCheckPreset[] = [
  {
    id: 'newton-2nd',
    label: 'Valid: F = m·a',
    expectValid: true,
    lhs: 'F',
    rhs: 'm * a',
    units: 'Newtons (N = kg·m/s²)',
    domain: 'Physics',
  },
  {
    id: 'wrong-work',
    label: 'Error: W = m·v',
    expectValid: false,
    lhs: 'W_net',
    rhs: 'm * v',
    units: 'Joules (J = N·m)',
    domain: 'Physics',
  },
  {
    id: 'wrong-add',
    label: 'Error: a = g + v',
    expectValid: false,
    lhs: 'a',
    rhs: 'g + v',
    units: 'm/s²',
    domain: 'Physics',
  },
  {
    id: 'wrong-trig',
    label: 'Error: cos(m)',
    expectValid: false,
    lhs: 'f_k',
    rhs: 'μ_k * m * g * cos(m)',
    units: 'Newtons (N)',
    domain: 'Physics',
  },
  {
    id: 'power-ohms',
    label: 'Valid: P = V²/R',
    expectValid: true,
    lhs: 'P_max',
    rhs: 'V_th^2 / (4 * R_th)',
    units: 'Watts (W)',
    domain: 'Circuits',
  },
];

export function mapSubjectToDomain(subject: PdfDocumentItem['subject']): DimensionalDomain {
  if (subject === 'Circuits') return 'Circuits';
  if (subject === 'Calculus') return 'Calculus';
  if (subject === 'Engineering') return 'Engineering';
  return 'Physics';
}
