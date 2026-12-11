import { BookmarkedEquation } from '../types';

export type PlotAccentTone = 'orange' | 'green' | 'blue' | 'purple';

export interface PlotVariableSpec {
  key: string;
  label: string;
  symbol: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  decimals?: number;
}

export interface PlotMetric {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface PlotStatusCallout {
  label: string;
  detail: string;
  tone: 'active' | 'warning' | 'neutral';
}

export interface PlotDataPoint {
  x: number;
  y: number;
  y2?: number;
}

export interface PlotReferenceMarker {
  x?: number;
  y?: number;
  label: string;
  tone?: PlotAccentTone;
}

export interface PlotOperatingPoint {
  x: number;
  y: number;
  label: string;
}

export interface EquationPlotModel {
  id: string;
  kind:
    | 'kinetic-friction'
    | 'inclined-acceleration'
    | 'work-energy'
    | 'area-between-curves'
    | 'integration-by-parts'
    | 'voltage-divider'
    | 'parallel-resistance'
    | 'first-law'
    | 'carnot-efficiency'
    | 'projectile'
    | 'parametric-fallback';
  chartTitle: string;
  subtitle: string;
  accent: PlotAccentTone;
  xAxisLabel: string;
  xUnit: string;
  yAxisLabel: string;
  yUnit: string;
  seriesLabel: string;
  secondarySeriesLabel?: string;
  fillArea?: boolean;
  variables: PlotVariableSpec[];
  getXRange: (vars: Record<string, number>) => [number, number];
  evaluate: (x: number, vars: Record<string, number>) => number;
  evaluateSecondary?: (x: number, vars: Record<string, number>) => number;
  getKeyMetrics: (vars: Record<string, number>) => PlotMetric[];
  getOperatingPoint?: (vars: Record<string, number>) => PlotOperatingPoint | null;
  getReferenceMarker?: (vars: Record<string, number>) => PlotReferenceMarker | null;
  getStatusCallout?: (vars: Record<string, number>) => PlotStatusCallout | null;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function roundTo(value: number, digits = 3): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, digits);
  return Math.round(value * factor) / factor;
}

export function formatPlotNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  const normalized = Math.abs(value) < 1e-9 ? 0 : value;
  return normalized.toFixed(decimals);
}

export function getDefaultVariableValues(model: EquationPlotModel): Record<string, number> {
  const defaults: Record<string, number> = {};
  for (const spec of model.variables) {
    defaults[spec.key] = spec.defaultValue;
  }
  return defaults;
}

export function clampVariableValue(spec: PlotVariableSpec, raw: number): number {
  if (!Number.isFinite(raw)) return spec.defaultValue;
  return Math.min(spec.max, Math.max(spec.min, raw));
}

export function sampleEquationCurve(
  model: EquationPlotModel,
  vars: Record<string, number>,
  pointCount = 48,
): PlotDataPoint[] {
  const safeCount = Math.max(8, Math.min(120, Math.floor(pointCount)));
  const [rawMin, rawMax] = model.getXRange(vars);
  const xMin = Number.isFinite(rawMin) ? rawMin : 0;
  const xMax = Number.isFinite(rawMax) && rawMax > xMin ? rawMax : xMin + 10;
  const step = (xMax - xMin) / (safeCount - 1);

  const points: PlotDataPoint[] = [];
  for (let i = 0; i < safeCount; i++) {
    const x = i === safeCount - 1 ? xMax : xMin + i * step;
    const rawY = model.evaluate(x, vars);
    const point: PlotDataPoint = {
      x: roundTo(x, 3),
      y: roundTo(rawY, 3),
    };
    if (model.evaluateSecondary) {
      point.y2 = roundTo(model.evaluateSecondary(x, vars), 3);
    }
    points.push(point);
  }
  return points;
}

function buildKineticFrictionModel(): EquationPlotModel {
  const G = 9.8;
  return {
    id: 'kinetic-friction',
    kind: 'kinetic-friction',
    chartTitle: 'Kinetic Friction vs. Incline Angle',
    subtitle: 'f_k decreases as cos θ drops on steeper planes',
    accent: 'green',
    xAxisLabel: 'Incline θ',
    xUnit: '°',
    yAxisLabel: 'Friction f_k',
    yUnit: 'N',
    seriesLabel: 'f_k(θ)',
    fillArea: true,
    variables: [
      {
        key: 'mu',
        label: 'Kinetic Friction',
        symbol: 'μ_k',
        unit: '',
        min: 0.05,
        max: 0.8,
        step: 0.01,
        defaultValue: 0.15,
        decimals: 2,
      },
      {
        key: 'mass',
        label: 'Block Mass',
        symbol: 'm',
        unit: 'kg',
        min: 1,
        max: 25,
        step: 0.5,
        defaultValue: 5.0,
        decimals: 1,
      },
      {
        key: 'theta',
        label: 'Inspect Angle',
        symbol: 'θ₀',
        unit: '°',
        min: 0,
        max: 85,
        step: 1,
        defaultValue: 30,
        decimals: 0,
      },
    ],
    getXRange: () => [0, 90],
    evaluate: (thetaDeg, vars) => {
      const mu = vars.mu ?? 0.15;
      const mass = vars.mass ?? 5.0;
      return Math.max(0, mu * mass * G * Math.cos(thetaDeg * DEG_TO_RAD));
    },
    getOperatingPoint: (vars) => {
      const theta = vars.theta ?? 30;
      const mu = vars.mu ?? 0.15;
      const mass = vars.mass ?? 5.0;
      const fk = Math.max(0, mu * mass * G * Math.cos(theta * DEG_TO_RAD));
      return { x: theta, y: roundTo(fk, 3), label: `θ = ${theta}°` };
    },
    getReferenceMarker: (vars) => {
      const theta = vars.theta ?? 30;
      return { x: theta, label: `θ₀=${theta}°`, tone: 'orange' };
    },
    getKeyMetrics: (vars) => {
      const mu = vars.mu ?? 0.15;
      const mass = vars.mass ?? 5.0;
      const theta = vars.theta ?? 30;
      const normal = mass * G * Math.cos(theta * DEG_TO_RAD);
      const fk = mu * normal;
      const maxFk = mu * mass * G;
      return [
        { label: `f_k at ${theta}°`, value: `${formatPlotNumber(fk, 2)} N`, highlight: true },
        { label: 'Normal N', value: `${formatPlotNumber(normal, 1)} N` },
        { label: 'Flat Max (0°)', value: `${formatPlotNumber(maxFk, 1)} N` },
      ];
    },
    getStatusCallout: (vars) => {
      const theta = vars.theta ?? 30;
      if (theta >= 75) {
        return {
          label: 'Near-Vertical Drop',
          detail: 'Normal force approaches zero so surface friction vanishes.',
          tone: 'warning',
        };
      }
      return {
        label: 'Cosine Decay',
        detail: `At ${theta}°, normal load keeps ${Math.round(Math.cos(theta * DEG_TO_RAD) * 100)}% of flat-plane friction.`,
        tone: 'active',
      };
    },
  };
}

function buildInclinedAccelerationModel(): EquationPlotModel {
  return {
    id: 'inclined-acceleration',
    kind: 'inclined-acceleration',
    chartTitle: 'Down-Slope Acceleration vs. Angle',
    subtitle: 'Motion begins only after θ exceeds critical slip angle arctan(μ_k)',
    accent: 'orange',
    xAxisLabel: 'Ramp θ',
    xUnit: '°',
    yAxisLabel: 'Accel. a',
    yUnit: 'm/s²',
    seriesLabel: 'a(θ)',
    fillArea: true,
    variables: [
      {
        key: 'mu',
        label: 'Kinetic Friction',
        symbol: 'μ_k',
        unit: '',
        min: 0.0,
        max: 0.8,
        step: 0.01,
        defaultValue: 0.15,
        decimals: 2,
      },
      {
        key: 'gravity',
        label: 'Gravity',
        symbol: 'g',
        unit: 'm/s²',
        min: 1.6,
        max: 15.0,
        step: 0.1,
        defaultValue: 9.8,
        decimals: 1,
      },
      {
        key: 'theta',
        label: 'Ramp Angle',
        symbol: 'θ₀',
        unit: '°',
        min: 0,
        max: 75,
        step: 1,
        defaultValue: 30,
        decimals: 0,
      },
    ],
    getXRange: () => [0, 75],
    evaluate: (thetaDeg, vars) => {
      const mu = vars.mu ?? 0.15;
      const g = vars.gravity ?? 9.8;
      const rad = thetaDeg * DEG_TO_RAD;
      return Math.max(0, g * (Math.sin(rad) - mu * Math.cos(rad)));
    },
    getOperatingPoint: (vars) => {
      const theta = vars.theta ?? 30;
      const mu = vars.mu ?? 0.15;
      const g = vars.gravity ?? 9.8;
      const rad = theta * DEG_TO_RAD;
      const acc = Math.max(0, g * (Math.sin(rad) - mu * Math.cos(rad)));
      return { x: theta, y: roundTo(acc, 3), label: `θ = ${theta}°` };
    },
    getReferenceMarker: (vars) => {
      const mu = vars.mu ?? 0.15;
      const critAngle = Math.atan(mu) * RAD_TO_DEG;
      return {
        x: roundTo(critAngle, 1),
        label: `θ_c ${formatPlotNumber(critAngle, 1)}°`,
        tone: 'purple',
      };
    },
    getKeyMetrics: (vars) => {
      const mu = vars.mu ?? 0.15;
      const g = vars.gravity ?? 9.8;
      const theta = vars.theta ?? 30;
      const rad = theta * DEG_TO_RAD;
      const acc = Math.max(0, g * (Math.sin(rad) - mu * Math.cos(rad)));
      const critAngle = Math.atan(mu) * RAD_TO_DEG;
      const peak = Math.max(0, g * (Math.sin(75 * DEG_TO_RAD) - mu * Math.cos(75 * DEG_TO_RAD)));
      return [
        { label: `a at ${theta}°`, value: `${formatPlotNumber(acc, 2)} m/s²`, highlight: true },
        { label: 'Slip θ_crit', value: `${formatPlotNumber(critAngle, 1)}°` },
        { label: 'At 75°', value: `${formatPlotNumber(peak, 2)} m/s²` },
      ];
    },
    getStatusCallout: (vars) => {
      const mu = vars.mu ?? 0.15;
      const theta = vars.theta ?? 30;
      const critAngle = Math.atan(mu) * RAD_TO_DEG;
      if (theta <= critAngle) {
        return {
          label: 'Static Hold (a = 0)',
          detail: `Ramp angle ${theta}° is below critical slip threshold ${formatPlotNumber(critAngle, 1)}°.`,
          tone: 'warning',
        };
      }
      return {
        label: 'Sliding Downslope',
        detail: `Exceeds critical angle ${formatPlotNumber(critAngle, 1)}° — mass m cancels out cleanly.`,
        tone: 'active',
      };
    },
  };
}

function buildWorkEnergyModel(): EquationPlotModel {
  return {
    id: 'work-energy',
    kind: 'work-energy',
    chartTitle: 'Net Work vs. Final Velocity',
    subtitle: 'Quadratic kinetic energy curve W_net = ½ m (v² − v₀²)',
    accent: 'green',
    xAxisLabel: 'Final Speed v',
    xUnit: 'm/s',
    yAxisLabel: 'Net Work W',
    yUnit: 'J',
    seriesLabel: 'W_net(v)',
    fillArea: true,
    variables: [
      {
        key: 'mass',
        label: 'Object Mass',
        symbol: 'm',
        unit: 'kg',
        min: 1,
        max: 20,
        step: 0.5,
        defaultValue: 4.0,
        decimals: 1,
      },
      {
        key: 'v0',
        label: 'Initial Speed',
        symbol: 'v₀',
        unit: 'm/s',
        min: 0,
        max: 14,
        step: 0.5,
        defaultValue: 0,
        decimals: 1,
      },
      {
        key: 'vProbe',
        label: 'Target Speed',
        symbol: 'v',
        unit: 'm/s',
        min: 0,
        max: 20,
        step: 0.5,
        defaultValue: 6.0,
        decimals: 1,
      },
    ],
    getXRange: () => [0, 20],
    evaluate: (v, vars) => {
      const m = vars.mass ?? 4.0;
      const v0 = vars.v0 ?? 0;
      return 0.5 * m * (v * v - v0 * v0);
    },
    getOperatingPoint: (vars) => {
      const m = vars.mass ?? 4.0;
      const v0 = vars.v0 ?? 0;
      const v = vars.vProbe ?? 6.0;
      return {
        x: v,
        y: roundTo(0.5 * m * (v * v - v0 * v0), 2),
        label: `v = ${formatPlotNumber(v, 1)} m/s`,
      };
    },
    getReferenceMarker: (vars) => {
      const v0 = vars.v0 ?? 0;
      return v0 > 0 ? { x: v0, label: `v₀=${formatPlotNumber(v0, 1)}`, tone: 'orange' } : null;
    },
    getKeyMetrics: (vars) => {
      const m = vars.mass ?? 4.0;
      const v0 = vars.v0 ?? 0;
      const v = vars.vProbe ?? 6.0;
      const keInit = 0.5 * m * v0 * v0;
      const keFinal = 0.5 * m * v * v;
      const work = keFinal - keInit;
      return [
        { label: 'Net Work', value: `${formatPlotNumber(work, 1)} J`, highlight: true },
        { label: 'Final KE', value: `${formatPlotNumber(keFinal, 1)} J` },
        { label: 'Initial KE', value: `${formatPlotNumber(keInit, 1)} J` },
      ];
    },
    getStatusCallout: (vars) => {
      const v0 = vars.v0 ?? 0;
      const v = vars.vProbe ?? 6.0;
      if (v < v0) {
        return {
          label: 'Negative Work (Braking)',
          detail: 'Final speed is below v₀, so net force removes kinetic energy.',
          tone: 'warning',
        };
      }
      if (v === v0) {
        return {
          label: 'Zero Net Work',
          detail: 'Velocity is unchanged; kinetic energy remains constant.',
          tone: 'neutral',
        };
      }
      return {
        label: 'Positive Work (Speeding Up)',
        detail: 'Doubling final speed quadruples the kinetic energy contribution.',
        tone: 'active',
      };
    },
  };
}

function buildAreaBetweenCurvesModel(): EquationPlotModel {
  const LOWER_BOUND = -1;
  return {
    id: 'area-between-curves',
    kind: 'area-between-curves',
    chartTitle: 'Bounded Curves f(x) & g(x)',
    subtitle: 'Compare upper line f(x) = mx + c against parabola g(x) = x²',
    accent: 'blue',
    xAxisLabel: 'x',
    xUnit: '',
    yAxisLabel: 'y',
    yUnit: '',
    seriesLabel: 'f(x) = mx + c',
    secondarySeriesLabel: 'g(x) = x²',
    fillArea: true,
    variables: [
      {
        key: 'slope',
        label: 'Line Slope',
        symbol: 'm',
        unit: '',
        min: 0,
        max: 4,
        step: 0.5,
        defaultValue: 2.0,
        decimals: 1,
      },
      {
        key: 'intercept',
        label: 'Y-Intercept',
        symbol: 'c',
        unit: '',
        min: 0,
        max: 6,
        step: 0.5,
        defaultValue: 3.0,
        decimals: 1,
      },
      {
        key: 'upperBound',
        label: 'Upper Limit',
        symbol: 'b',
        unit: '',
        min: 0,
        max: 4,
        step: 0.25,
        defaultValue: 3.0,
        decimals: 2,
      },
    ],
    getXRange: () => [-2, 4],
    evaluate: (x, vars) => {
      const m = vars.slope ?? 2.0;
      const c = vars.intercept ?? 3.0;
      return m * x + c;
    },
    evaluateSecondary: (x) => x * x,
    getReferenceMarker: (vars) => {
      const b = vars.upperBound ?? 3.0;
      return { x: b, label: `b=${formatPlotNumber(b, 2)}`, tone: 'orange' };
    },
    getOperatingPoint: (vars) => {
      const b = vars.upperBound ?? 3.0;
      const m = vars.slope ?? 2.0;
      const c = vars.intercept ?? 3.0;
      return { x: b, y: roundTo(m * b + c, 2), label: `b = ${formatPlotNumber(b, 2)}` };
    },
    getKeyMetrics: (vars) => {
      const m = vars.slope ?? 2.0;
      const c = vars.intercept ?? 3.0;
      const b = vars.upperBound ?? 3.0;
      const F = (x: number) => 0.5 * m * x * x + c * x - (x * x * x) / 3;
      const signedArea = F(b) - F(LOWER_BOUND);
      const diffAtB = m * b + c - b * b;
      return [
        { label: `∫₋₁^${formatPlotNumber(b, 1)}`, value: `${formatPlotNumber(signedArea, 2)} u²`, highlight: true },
        { label: 'Gap at b', value: `${formatPlotNumber(diffAtB, 2)}` },
        { label: 'Width Δx', value: `${formatPlotNumber(b - LOWER_BOUND, 2)}` },
      ];
    },
    getStatusCallout: (vars) => {
      const m = vars.slope ?? 2.0;
      const c = vars.intercept ?? 3.0;
      const b = vars.upperBound ?? 3.0;
      const diffAtB = m * b + c - b * b;
      if (diffAtB < -0.05) {
        return {
          label: 'Curves Crossed (g > f)',
          detail: 'Past the intersection point, split the integral to avoid sign cancellation.',
          tone: 'warning',
        };
      }
      return {
        label: 'Upper Bound Valid',
        detail: 'f(x) stays above or meets g(x) at the upper limit b.',
        tone: 'active',
      };
    },
  };
}

function buildIntegrationByPartsModel(): EquationPlotModel {
  return {
    id: 'integration-by-parts',
    kind: 'integration-by-parts',
    chartTitle: 'Integrand vs. Antiderivative',
    subtitle: 'Canonical ∫ x·e^(−kx) dx evaluated from 0 to x',
    accent: 'blue',
    xAxisLabel: 'x',
    xUnit: '',
    yAxisLabel: 'Value',
    yUnit: '',
    seriesLabel: 'f(x) = x·e^(−kx)',
    secondarySeriesLabel: '∫₀ˣ f(t) dt',
    fillArea: true,
    variables: [
      {
        key: 'k',
        label: 'Decay Rate',
        symbol: 'k',
        unit: '',
        min: 0.4,
        max: 2.0,
        step: 0.1,
        defaultValue: 1.0,
        decimals: 1,
      },
      {
        key: 'xProbe',
        label: 'Upper Limit',
        symbol: 'x₀',
        unit: '',
        min: 0.5,
        max: 6.0,
        step: 0.25,
        defaultValue: 2.0,
        decimals: 2,
      },
    ],
    getXRange: () => [0, 6],
    evaluate: (x, vars) => {
      const k = vars.k ?? 1.0;
      return x * Math.exp(-k * x);
    },
    evaluateSecondary: (x, vars) => {
      const k = vars.k ?? 1.0;
      return (1 - (1 + k * x) * Math.exp(-k * x)) / (k * k);
    },
    getOperatingPoint: (vars) => {
      const k = vars.k ?? 1.0;
      const x = vars.xProbe ?? 2.0;
      return { x, y: roundTo(x * Math.exp(-k * x), 3), label: `x₀=${formatPlotNumber(x, 2)}` };
    },
    getReferenceMarker: (vars) => {
      const x = vars.xProbe ?? 2.0;
      return { x, label: `x₀=${formatPlotNumber(x, 1)}`, tone: 'orange' };
    },
    getKeyMetrics: (vars) => {
      const k = vars.k ?? 1.0;
      const x = vars.xProbe ?? 2.0;
      const integral = (1 - (1 + k * x) * Math.exp(-k * x)) / (k * k);
      const asymptote = 1 / (k * k);
      const peakX = 1 / k;
      return [
        { label: `Area [0,${formatPlotNumber(x, 1)}]`, value: formatPlotNumber(integral, 3), highlight: true },
        { label: 'Limit (∞)', value: formatPlotNumber(asymptote, 3) },
        { label: 'Peak at x', value: formatPlotNumber(peakX, 2) },
      ];
    },
  };
}

function buildVoltageDividerModel(): EquationPlotModel {
  return {
    id: 'voltage-divider',
    kind: 'voltage-divider',
    chartTitle: 'Thevenin Voltage V_th vs. R₂',
    subtitle: 'Open-circuit voltage approaches V_s asymptotically as R₂ grows',
    accent: 'purple',
    xAxisLabel: 'Resistor R₂',
    xUnit: 'Ω',
    yAxisLabel: 'Voltage V_th',
    yUnit: 'V',
    seriesLabel: 'V_th(R₂)',
    fillArea: true,
    variables: [
      {
        key: 'vs',
        label: 'Source Voltage',
        symbol: 'V_s',
        unit: 'V',
        min: 3,
        max: 24,
        step: 1,
        defaultValue: 12,
        decimals: 0,
      },
      {
        key: 'r1',
        label: 'Series Resistor',
        symbol: 'R₁',
        unit: 'Ω',
        min: 1,
        max: 20,
        step: 0.5,
        defaultValue: 4.0,
        decimals: 1,
      },
      {
        key: 'r2',
        label: 'Selected Load',
        symbol: 'R₂',
        unit: 'Ω',
        min: 1,
        max: 30,
        step: 1,
        defaultValue: 12,
        decimals: 0,
      },
    ],
    getXRange: () => [1, 30],
    evaluate: (r2, vars) => {
      const vs = vars.vs ?? 12;
      const r1 = vars.r1 ?? 4.0;
      return (vs * r2) / (r1 + r2);
    },
    getOperatingPoint: (vars) => {
      const vs = vars.vs ?? 12;
      const r1 = vars.r1 ?? 4.0;
      const r2 = vars.r2 ?? 12;
      return { x: r2, y: roundTo((vs * r2) / (r1 + r2), 2), label: `R₂=${r2}Ω` };
    },
    getReferenceMarker: (vars) => {
      const r1 = vars.r1 ?? 4.0;
      return { x: r1, label: `R₂=R₁ (½V_s)`, tone: 'orange' };
    },
    getKeyMetrics: (vars) => {
      const vs = vars.vs ?? 12;
      const r1 = vars.r1 ?? 4.0;
      const r2 = vars.r2 ?? 12;
      const vth = (vs * r2) / (r1 + r2);
      const ratioPct = (r2 / (r1 + r2)) * 100;
      const current = vs / (r1 + r2);
      return [
        { label: 'V_th Output', value: `${formatPlotNumber(vth, 2)} V`, highlight: true },
        { label: 'Divider %', value: `${formatPlotNumber(ratioPct, 1)}%` },
        { label: 'Series I', value: `${formatPlotNumber(current, 2)} A` },
      ];
    },
  };
}

function buildParallelResistanceModel(): EquationPlotModel {
  return {
    id: 'parallel-resistance',
    kind: 'parallel-resistance',
    chartTitle: 'Parallel Equivalent R_th vs. R₂',
    subtitle: 'Equivalent resistance is always strictly smaller than min(R₁, R₂)',
    accent: 'purple',
    xAxisLabel: 'Branch R₂',
    xUnit: 'Ω',
    yAxisLabel: 'Equiv. R_th',
    yUnit: 'Ω',
    seriesLabel: 'R_th(R₂)',
    fillArea: true,
    variables: [
      {
        key: 'r1',
        label: 'Fixed Branch',
        symbol: 'R₁',
        unit: 'Ω',
        min: 1,
        max: 20,
        step: 0.5,
        defaultValue: 4.0,
        decimals: 1,
      },
      {
        key: 'r2',
        label: 'Inspect Branch',
        symbol: 'R₂',
        unit: 'Ω',
        min: 1,
        max: 30,
        step: 1,
        defaultValue: 12,
        decimals: 0,
      },
    ],
    getXRange: () => [1, 30],
    evaluate: (r2, vars) => {
      const r1 = vars.r1 ?? 4.0;
      return (r1 * r2) / (r1 + r2);
    },
    getOperatingPoint: (vars) => {
      const r1 = vars.r1 ?? 4.0;
      const r2 = vars.r2 ?? 12;
      return { x: r2, y: roundTo((r1 * r2) / (r1 + r2), 2), label: `R₂=${r2}Ω` };
    },
    getReferenceMarker: (vars) => {
      const r1 = vars.r1 ?? 4.0;
      return { y: r1, label: `Ceiling R₁=${formatPlotNumber(r1, 1)}Ω`, tone: 'orange' };
    },
    getKeyMetrics: (vars) => {
      const r1 = vars.r1 ?? 4.0;
      const r2 = vars.r2 ?? 12;
      const rth = (r1 * r2) / (r1 + r2);
      return [
        { label: 'R_th Equiv.', value: `${formatPlotNumber(rth, 2)} Ω`, highlight: true },
        { label: 'Asymptote', value: `${formatPlotNumber(r1, 1)} Ω` },
        { label: 'Sum R₁+R₂', value: `${formatPlotNumber(r1 + r2, 1)} Ω` },
      ];
    },
  };
}

function buildFirstLawModel(): EquationPlotModel {
  return {
    id: 'first-law',
    kind: 'first-law',
    chartTitle: 'Internal Energy Change ΔU vs. Heat Q',
    subtitle: 'Linear energy balance ΔU = Q − W across closed-system boundaries',
    accent: 'orange',
    xAxisLabel: 'Heat Added Q',
    xUnit: 'J',
    yAxisLabel: 'Change ΔU',
    yUnit: 'J',
    seriesLabel: 'ΔU(Q)',
    fillArea: true,
    variables: [
      {
        key: 'work',
        label: 'Work Done by Gas',
        symbol: 'W',
        unit: 'J',
        min: 0,
        max: 800,
        step: 25,
        defaultValue: 300,
        decimals: 0,
      },
      {
        key: 'heat',
        label: 'Inspect Heat',
        symbol: 'Q₀',
        unit: 'J',
        min: 0,
        max: 1000,
        step: 25,
        defaultValue: 550,
        decimals: 0,
      },
    ],
    getXRange: () => [0, 1000],
    evaluate: (q, vars) => q - (vars.work ?? 300),
    getOperatingPoint: (vars) => {
      const q = vars.heat ?? 550;
      const w = vars.work ?? 300;
      return { x: q, y: roundTo(q - w, 1), label: `Q=${q}J` };
    },
    getReferenceMarker: (vars) => {
      const w = vars.work ?? 300;
      return { x: w, label: `Isothermal (Q=W)`, tone: 'purple' };
    },
    getKeyMetrics: (vars) => {
      const q = vars.heat ?? 550;
      const w = vars.work ?? 300;
      const du = q - w;
      return [
        { label: 'Net ΔU', value: `${du >= 0 ? '+' : ''}${formatPlotNumber(du, 0)} J`, highlight: true },
        { label: 'Heat In Q', value: `${formatPlotNumber(q, 0)} J` },
        { label: 'Work Out W', value: `${formatPlotNumber(w, 0)} J` },
      ];
    },
    getStatusCallout: (vars) => {
      const du = (vars.heat ?? 550) - (vars.work ?? 300);
      if (du < 0) {
        return {
          label: 'Internal Energy Drops (ΔU < 0)',
          detail: 'Work extracted exceeds heat input, cooling the closed system.',
          tone: 'warning',
        };
      }
      if (du === 0) {
        return {
          label: 'Isothermal Balance (ΔU = 0)',
          detail: 'All added heat converts directly into boundary work.',
          tone: 'neutral',
        };
      }
      return {
        label: 'Internal Energy Rises (ΔU > 0)',
        detail: 'Surplus heat raises temperature and stored internal energy.',
        tone: 'active',
      };
    },
  };
}

function buildCarnotEfficiencyModel(): EquationPlotModel {
  return {
    id: 'carnot-efficiency',
    kind: 'carnot-efficiency',
    chartTitle: 'Carnot Efficiency η_max vs. T_H',
    subtitle: 'Maximum reversible thermal efficiency in Kelvin: (1 − T_C / T_H) × 100%',
    accent: 'orange',
    xAxisLabel: 'Hot Source T_H',
    xUnit: 'K',
    yAxisLabel: 'Eff. η',
    yUnit: '%',
    seriesLabel: 'η_max(T_H)',
    fillArea: true,
    variables: [
      {
        key: 'tc',
        label: 'Cold Reservoir',
        symbol: 'T_C',
        unit: 'K',
        min: 200,
        max: 450,
        step: 10,
        defaultValue: 300,
        decimals: 0,
      },
      {
        key: 'th',
        label: 'Hot Reservoir',
        symbol: 'T_H',
        unit: 'K',
        min: 350,
        max: 1200,
        step: 25,
        defaultValue: 600,
        decimals: 0,
      },
    ],
    getXRange: (vars) => [Math.max(350, (vars.tc ?? 300) + 20), 1200],
    evaluate: (th, vars) => {
      const tc = vars.tc ?? 300;
      if (th <= tc) return 0;
      return ((th - tc) / th) * 100;
    },
    getOperatingPoint: (vars) => {
      const tc = vars.tc ?? 300;
      const th = vars.th ?? 600;
      const eff = th <= tc ? 0 : ((th - tc) / th) * 100;
      return { x: th, y: roundTo(eff, 1), label: `T_H=${th}K` };
    },
    getReferenceMarker: (vars) => {
      const th = vars.th ?? 600;
      return { x: th, label: `T_H=${th}K`, tone: 'blue' };
    },
    getKeyMetrics: (vars) => {
      const tc = vars.tc ?? 300;
      const th = vars.th ?? 600;
      const eff = th <= tc ? 0 : ((th - tc) / th) * 100;
      const tempRatio = tc / Math.max(1, th);
      return [
        { label: 'Max η_Carnot', value: `${formatPlotNumber(eff, 1)}%`, highlight: true },
        { label: 'T_C / T_H', value: formatPlotNumber(tempRatio, 2) },
        { label: 'ΔT Span', value: `${Math.max(0, th - tc)} K` },
      ];
    },
    getStatusCallout: (vars) => {
      const tc = vars.tc ?? 300;
      const th = vars.th ?? 600;
      if (th <= tc) {
        return {
          label: 'Zero Thermal Gradient',
          detail: 'Hot reservoir T_H must exceed cold sink T_C to produce work.',
          tone: 'warning',
        };
      }
      return {
        label: 'Reversible Ceiling',
        detail: 'Always substitute absolute Kelvin temperatures (K = °C + 273.15).',
        tone: 'active',
      };
    },
  };
}

function buildProjectileModel(): EquationPlotModel {
  const G = 9.8;
  const computeRange = (v0: number, thetaDeg: number, h: number) => {
    const rad = thetaDeg * DEG_TO_RAD;
    const vx = v0 * Math.cos(rad);
    const vy = v0 * Math.sin(rad);
    const tFlight = (vy + Math.sqrt(vy * vy + 2 * G * h)) / G;
    return { vx, vy, tFlight, range: vx * tFlight };
  };

  return {
    id: 'projectile',
    kind: 'projectile',
    chartTitle: 'Projectile Trajectory y(x)',
    subtitle: 'Parabolic path from cliff height h neglecting air resistance',
    accent: 'green',
    xAxisLabel: 'Distance x',
    xUnit: 'm',
    yAxisLabel: 'Height y',
    yUnit: 'm',
    seriesLabel: 'y(x)',
    fillArea: true,
    variables: [
      {
        key: 'v0',
        label: 'Launch Speed',
        symbol: 'v₀',
        unit: 'm/s',
        min: 10,
        max: 40,
        step: 1,
        defaultValue: 24,
        decimals: 0,
      },
      {
        key: 'theta',
        label: 'Launch Angle',
        symbol: 'θ',
        unit: '°',
        min: 10,
        max: 75,
        step: 1,
        defaultValue: 35,
        decimals: 0,
      },
      {
        key: 'height',
        label: 'Cliff Height',
        symbol: 'h',
        unit: 'm',
        min: 0,
        max: 30,
        step: 1,
        defaultValue: 12,
        decimals: 0,
      },
    ],
    getXRange: (vars) => {
      const { range } = computeRange(vars.v0 ?? 24, vars.theta ?? 35, vars.height ?? 12);
      return [0, Math.max(10, roundTo(range, 1))];
    },
    evaluate: (x, vars) => {
      const v0 = vars.v0 ?? 24;
      const theta = vars.theta ?? 35;
      const h = vars.height ?? 12;
      const rad = theta * DEG_TO_RAD;
      const cos = Math.cos(rad);
      const y = h + x * Math.tan(rad) - (G * x * x) / (2 * v0 * v0 * cos * cos);
      return Math.max(0, y);
    },
    getKeyMetrics: (vars) => {
      const v0 = vars.v0 ?? 24;
      const theta = vars.theta ?? 35;
      const h = vars.height ?? 12;
      const { vy, tFlight, range } = computeRange(v0, theta, h);
      const peakHeight = h + (vy * vy) / (2 * G);
      return [
        { label: 'Range R', value: `${formatPlotNumber(range, 1)} m`, highlight: true },
        { label: 'Peak Height', value: `${formatPlotNumber(peakHeight, 1)} m` },
        { label: 'Flight Time', value: `${formatPlotNumber(tFlight, 2)} s` },
      ];
    },
  };
}

function buildGenericParametricModel(bookmark: BookmarkedEquation): EquationPlotModel {
  const accent: PlotAccentTone =
    bookmark.subjectColor === 'blue'
      ? 'blue'
      : bookmark.subjectColor === 'purple'
        ? 'purple'
        : bookmark.subjectColor === 'orange'
          ? 'orange'
          : 'green';

  return {
    id: `generic-${bookmark.id}`,
    kind: 'parametric-fallback',
    chartTitle: `${bookmark.title} — Parametric Curve`,
    subtitle: 'Explore quadratic & linear scaling y(x) = a·x² + b·x + c',
    accent,
    xAxisLabel: 'x',
    xUnit: '',
    yAxisLabel: bookmark.lhs || 'y',
    yUnit: '',
    seriesLabel: `${bookmark.lhs || 'y'}(x)`,
    fillArea: true,
    variables: [
      {
        key: 'a',
        label: 'Curvature',
        symbol: 'a',
        unit: '',
        min: -2,
        max: 2,
        step: 0.25,
        defaultValue: 0.5,
        decimals: 2,
      },
      {
        key: 'b',
        label: 'Linear Slope',
        symbol: 'b',
        unit: '',
        min: -5,
        max: 5,
        step: 0.5,
        defaultValue: 1.5,
        decimals: 1,
      },
      {
        key: 'c',
        label: 'Vertical Offset',
        symbol: 'c',
        unit: '',
        min: -10,
        max: 10,
        step: 1,
        defaultValue: 2,
        decimals: 0,
      },
    ],
    getXRange: () => [-5, 5],
    evaluate: (x, vars) => {
      const a = vars.a ?? 0.5;
      const b = vars.b ?? 1.5;
      const c = vars.c ?? 2;
      return a * x * x + b * x + c;
    },
    getKeyMetrics: (vars) => {
      const a = vars.a ?? 0.5;
      const b = vars.b ?? 1.5;
      const c = vars.c ?? 2;
      const yAt0 = c;
      const vertexX = Math.abs(a) > 1e-6 ? -b / (2 * a) : 0;
      const vertexY = a * vertexX * vertexX + b * vertexX + c;
      return [
        { label: 'At x = 0', value: formatPlotNumber(yAt0, 2), highlight: true },
        { label: Math.abs(a) > 1e-6 ? 'Vertex x' : 'Slope', value: formatPlotNumber(Math.abs(a) > 1e-6 ? vertexX : b, 2) },
        { label: Math.abs(a) > 1e-6 ? 'Vertex y' : 'At x = 5', value: formatPlotNumber(Math.abs(a) > 1e-6 ? vertexY : a * 25 + b * 5 + c, 2) },
      ];
    },
  };
}

export function resolveEquationPlotModel(bookmark: BookmarkedEquation): EquationPlotModel {
  const idLower = bookmark.id.toLowerCase();
  const titleLower = bookmark.title.toLowerCase();
  const exprText = [bookmark.lhs, bookmark.num, bookmark.den, bookmark.expression]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (idLower.includes('::f-1') || titleLower.includes('kinetic friction') || exprText.includes('μ_k mg cos')) {
    if (titleLower.includes('accel') || titleLower.includes('incline') || idLower.includes('ex-4-2') || idLower.includes('::f-2')) {
      return buildInclinedAccelerationModel();
    }
    return buildKineticFrictionModel();
  }

  if (
    idLower.includes('::f-2') ||
    idLower.includes('ex-4-2') ||
    titleLower.includes('inclined acceleration') ||
    titleLower.includes('rough incline') ||
    exprText.includes('mg sin θ')
  ) {
    return buildInclinedAccelerationModel();
  }

  if (
    idLower.includes('::f-3') ||
    titleLower.includes('work-energy') ||
    exprText.includes('v² − v₀²')
  ) {
    return buildWorkEnergyModel();
  }

  if (
    idLower.includes('::cf-1') ||
    idLower.includes('ex-3-8') ||
    idLower.includes('calc-ex-3-1') ||
    titleLower.includes('area between curves') ||
    titleLower.includes('integral area') ||
    titleLower.includes('parabola') ||
    exprText.includes('f(x) − g(x)')
  ) {
    return buildAreaBetweenCurvesModel();
  }

  if (
    idLower.includes('::cf-2') ||
    titleLower.includes('integration by parts') ||
    exprText.includes('uv − ∫ v du')
  ) {
    return buildIntegrationByPartsModel();
  }

  if (
    idLower.includes('::ef-1') ||
    titleLower.includes('voltage divider') ||
    titleLower.includes('thevenin equivalent') ||
    exprText.includes('v_s · r₂')
  ) {
    return buildVoltageDividerModel();
  }

  if (
    idLower.includes('::ef-2') ||
    titleLower.includes('parallel resistance') ||
    exprText.includes('r₁ · r₂')
  ) {
    return buildParallelResistanceModel();
  }

  if (
    idLower.includes('::f-th-1') ||
    titleLower.includes('first law') ||
    exprText.includes('q − w')
  ) {
    return buildFirstLawModel();
  }

  if (
    idLower.includes('::f-th-2') ||
    idLower.includes('ex-th-2-2') ||
    titleLower.includes('carnot') ||
    exprText.includes('t_h − t_c')
  ) {
    return buildCarnotEfficiencyModel();
  }

  if (
    idLower.includes('ex-4-5') ||
    titleLower.includes('projectile') ||
    titleLower.includes('trajectory')
  ) {
    return buildProjectileModel();
  }

  return buildGenericParametricModel(bookmark);
}
