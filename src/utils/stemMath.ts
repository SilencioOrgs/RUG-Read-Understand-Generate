import { SimulationType } from '../types';

export interface SimulationMetrics {
  label: string;
  value: string;
  numericValue: number;
  secondaryLabel: string;
  secondaryValue: string;
}

export function computeInclineMetrics(mass: number, angleDeg: number, friction: number): SimulationMetrics {
  const rad = (angleDeg * Math.PI) / 180;
  const g = 9.8;
  const normalForce = mass * g * Math.cos(rad);
  const fk = friction * normalForce;
  const rawAcc = g * (Math.sin(rad) - friction * Math.cos(rad));
  const acc = Math.max(0, rawAcc);

  return {
    label: 'Live Acceleration a',
    value: `${acc.toFixed(4)} m/s²`,
    numericValue: acc,
    secondaryLabel: 'Normal / Friction',
    secondaryValue: `N = ${normalForce.toFixed(1)} N · f_k = ${fk.toFixed(2)} N`,
  };
}

export function computeProjectileMetrics(velocity: number, angleDeg: number, cliffHeight = 12): SimulationMetrics {
  const rad = (angleDeg * Math.PI) / 180;
  const g = 9.8;
  const vx = velocity * Math.cos(rad);
  const vy = velocity * Math.sin(rad);
  const tFlight = (vy + Math.sqrt(vy * vy + 2 * g * cliffHeight)) / g;
  const range = vx * tFlight;

  return {
    label: 'Live Range R',
    value: `${range.toFixed(2)} m`,
    numericValue: range,
    secondaryLabel: 'Flight Time',
    secondaryValue: `t = ${tFlight.toFixed(2)} s · v_x = ${vx.toFixed(1)} m/s`,
  };
}

export function computeIntegralMetrics(upperBound: number, lowerBound = -1): SimulationMetrics {
  // Antiderivative of (2x + 3 - x^2) is x^2 + 3x - x^3/3
  const F = (x: number) => x * x + 3 * x - (x * x * x) / 3;
  const area = F(upperBound) - F(lowerBound);

  return {
    label: `Area [${lowerBound}, ${upperBound}]`,
    value: `${area.toFixed(3)} units²`,
    numericValue: area,
    secondaryLabel: 'Antiderivative',
    secondaryValue: `F(${upperBound}) − F(${lowerBound})`,
  };
}

export function computeCircuitMetrics(resistance1: number, resistance2 = 12, sourceVolts = 12): SimulationMetrics {
  const vth = (sourceVolts * resistance2) / (resistance1 + resistance2);
  const rth = (resistance1 * resistance2) / (resistance1 + resistance2);
  const pMax = (vth * vth) / (4 * rth);

  return {
    label: 'Thevenin V_th / R_th',
    value: `${vth.toFixed(2)} V · ${rth.toFixed(2)} Ω`,
    numericValue: vth,
    secondaryLabel: 'Max Load Power',
    secondaryValue: `P_max = ${pMax.toFixed(2)} W`,
  };
}

export function computeLiveSimulationMetrics(
  type: SimulationType,
  params: {
    mass: number;
    angle: number;
    friction: number;
    velocity: number;
    upperBound: number;
    resistance: number;
  },
): SimulationMetrics {
  switch (type) {
    case 'incline':
      return computeInclineMetrics(params.mass, params.angle, params.friction);
    case 'projectile':
      return computeProjectileMetrics(params.velocity, params.angle);
    case 'integral':
      return computeIntegralMetrics(params.upperBound);
    case 'circuit':
      return computeCircuitMetrics(params.resistance);
  }
}

export function calculateQuizAccuracy(correctCount: number, totalCount: number): number {
  if (totalCount <= 0) return 0;
  return Math.round((correctCount / totalCount) * 100);
}
