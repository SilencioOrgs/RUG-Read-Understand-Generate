import { SimulationType, StudyMode, WorkedExample } from '../types';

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

export interface MockTutorContext {
  studyMode: StudyMode;
  pdfFileName: string;
  example: WorkedExample;
  attachedDiagram: string;
  params: {
    mass: number;
    angle: number;
    friction: number;
    velocity: number;
    upperBound: number;
    resistance: number;
  };
}

export function generateMockTutorReply(userPrompt: string, ctx: MockTutorContext): string {
  const q = userPrompt.toLowerCase();
  const metrics = computeLiveSimulationMetrics(ctx.example.simulationType, ctx.params);

  if (ctx.studyMode === 'words') {
    if (q.includes('cancel') || q.includes('mass')) {
      return `Great intuition check! In ${ctx.example.title}, both the downhill pull and the resisting friction scale directly with the object's mass. Because every force term contains mass m, dividing by m leaves acceleration completely independent of how heavy the block is.`;
    }
    if (q.includes('step') || q.includes('diagram') || q.includes('fig')) {
      return `Looking at ${ctx.attachedDiagram} from ${ctx.pdfFileName}: we break the problem into perpendicular and parallel directions so each physical effect stays isolated. Right now your live simulation reads ${metrics.value} (${metrics.secondaryValue}).`;
    }
    return `Conceptually for ${ctx.example.title}: focus on the physical cause-and-effect before touching numbers. With your current simulation settings, the system yields ${metrics.value}. Ask me about any specific step or switch to Including Math mode to inspect stacked equations.`;
  }

  if ((q.includes('mass') || q.includes('cancel')) && ctx.example.simulationType === 'incline') {
    return `In Step 1 of ${ctx.example.title}:\n\na = (mg sin θ − μ_k mg cos θ) / m\n\nFactor m out of the numerator:\na = m · g(sin θ − μ_k cos θ) / m\n\nThe mass m cancels cleanly! That is why changing mass from 5 kg to 8 kg keeps acceleration at ${metrics.value} for θ = ${ctx.params.angle}° and μ_k = ${ctx.params.friction.toFixed(2)}.`;
  }

  if (q.includes('flight') || q.includes('time') || q.includes('range')) {
    return `For ${ctx.example.title}:\n\nSplit initial velocity into v_x = v₀ cos θ and v_y = v₀ sin θ.\nSolve the vertical motion equation y(t) = h₀ + v_y·t − ½gt² = 0 to get flight time, then multiply R = v_x · t.\n\nWith your live sliders right now: ${metrics.value} (${metrics.secondaryValue}).`;
  }

  if (q.includes('bound') || q.includes('area') || q.includes('integral')) {
    return `For ${ctx.example.title} (${ctx.attachedDiagram}):\n\nIntegrate the governing expression across the limits [a, b] and evaluate F(b) − F(a).\nWith your current slider at upper bound x = ${ctx.params.upperBound}, the definite integral evaluates to ${metrics.value} (${metrics.secondaryValue}).`;
  }

  if (q.includes('r_th') || q.includes('thevenin') || q.includes('resistor')) {
    return `Finding R_th for ${ctx.example.title}:\n\n1. Zero out independent voltage sources (replace with a short circuit).\n2. Look back into terminals a–b: R₁ (${ctx.params.resistance} Ω) is in parallel with R₂ (12 Ω).\n3. Live result: ${metrics.value} (${metrics.secondaryValue}).`;
  }

  if (q.includes('calc') || q.includes('casio') || q.includes('key') || q.includes('deg')) {
    return `Quick Casio fx-991ES check for ${ctx.example.title}:\n1. Confirm DEG mode (SHIFT → MODE → 3).\n2. Enter: ${ctx.example.calcExpression}\n3. Press = to verify ${ctx.example.calcOutput}.\n\nTip: Tap "Sci-Calc Guide" above for the full animated button sequence!`;
  }

  if (q.includes('step 2') || q.includes('step 1') || q.includes('step')) {
    const stepTwo = ctx.example.steps[1];
    const line = stepTwo?.expression || (stepTwo?.num ? `${stepTwo.num} / ${stepTwo.den}` : ctx.example.calcExpression);
    return `Breaking down Step 2 from ${ctx.attachedDiagram}:\n\n${stepTwo?.lhs || 'Result'} = ${line}\n\n${stepTwo?.conceptNote || 'Substitute the given values carefully and keep units consistent.'}\nWith your live sliders right now, that evaluates to ${metrics.value} (${metrics.secondaryValue}).`;
  }

  if (q.includes('diagram') || q.includes('fig') || q.includes('force') || q.includes('vector')) {
    return `From ${ctx.attachedDiagram} (${ctx.pdfFileName}):\n• Blue vector: Normal / primary perpendicular component\n• Orange vector: Driving component along motion\n• Coral vector: Opposing resistance\n\nCurrent live telemetry: ${metrics.value} (${metrics.secondaryValue}). Try dragging the 3D sliders above to watch the vectors scale in real time!`;
  }

  return `Using your live parameters on ${ctx.example.title}:\n• Current result: ${metrics.value}\n• Breakdown: ${metrics.secondaryValue}\n\nGoverning setup: ${ctx.example.calcExpression}.\nCheck that all angles are in DEG mode and units match SI before substituting into your exam sheet.`;
}
