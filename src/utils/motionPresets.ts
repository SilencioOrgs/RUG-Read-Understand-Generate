import type { TargetAndTransition, Transition } from 'motion/react';

export const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export interface SpringPhysicsConfig {
  type: 'spring';
  stiffness: number;
  damping: number;
  mass: number;
}

/** Crisp tactile lift when hovering glass cards */
export const SPRING_CARD_HOVER: SpringPhysicsConfig = {
  type: 'spring',
  stiffness: 420,
  damping: 28,
  mass: 0.75,
};

/** Instant tactile compression on tap/click */
export const SPRING_CARD_TAP: SpringPhysicsConfig = {
  type: 'spring',
  stiffness: 520,
  damping: 32,
  mass: 0.7,
};

/** Smooth layout reflow when filtering, expanding, or sorting cards */
export const SPRING_LAYOUT: SpringPhysicsConfig = {
  type: 'spring',
  stiffness: 380,
  damping: 32,
  mass: 0.85,
};

/** Section-level spring entrance for Reviewer & Study Hub containers */
export const SPRING_SECTION: SpringPhysicsConfig = {
  type: 'spring',
  stiffness: 350,
  damping: 30,
  mass: 0.85,
};

/** Screen-to-screen navigation spring */
export const SPRING_SCREEN: SpringPhysicsConfig = {
  type: 'spring',
  stiffness: 370,
  damping: 34,
  mass: 0.85,
};

/** Inline accordion / disclosure spring (Sci-Calc tips & expanded panels) */
export const SPRING_DISCLOSURE: SpringPhysicsConfig = {
  type: 'spring',
  stiffness: 400,
  damping: 34,
  mass: 0.8,
};

/** Active pill indicator spring */
export const SPRING_PILL: SpringPhysicsConfig = {
  type: 'spring',
  stiffness: 480,
  damping: 32,
  mass: 0.75,
};

export const CARD_HOVER_TRANSITION: Transition = SPRING_CARD_HOVER;

export const CARD_HOVER_LIFT: TargetAndTransition = {
  y: -3.5,
  scale: 1.014,
  transition: SPRING_CARD_HOVER,
};

export const CARD_HOVER_GENTLE: TargetAndTransition = {
  y: -2.5,
  scale: 1.008,
  transition: SPRING_CARD_HOVER,
};

export const CARD_TAP_PRESS: TargetAndTransition = {
  scale: 0.986,
  y: -0.5,
  transition: SPRING_CARD_TAP,
};

export const BUTTON_HOVER_LIFT: TargetAndTransition = {
  y: -1.5,
  transition: SPRING_CARD_HOVER,
};

export const BUTTON_TAP_PRESS: TargetAndTransition = {
  scale: 0.955,
  transition: SPRING_CARD_TAP,
};

export function computeDampingRatio(config: SpringPhysicsConfig): number {
  return config.damping / (2 * Math.sqrt(config.stiffness * config.mass));
}

export function getSlideInDelay(index: number, stepSeconds = 0.045, maxIndex = 6): number {
  const safeIndex = Math.max(0, Math.min(index, maxIndex));
  return Number((safeIndex * stepSeconds).toFixed(3));
}

export function getCardSlideInTransition(index: number, stepSeconds = 0.045): Transition {
  return {
    ...SPRING_SECTION,
    delay: getSlideInDelay(index, stepSeconds),
    layout: SPRING_LAYOUT,
  };
}
