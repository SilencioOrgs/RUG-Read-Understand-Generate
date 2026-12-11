import type { Transition } from 'motion/react';

export const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const CARD_HOVER_TRANSITION: Transition = {
  duration: 0.18,
  ease: SMOOTH_EASE,
};

export function getSlideInDelay(index: number, stepSeconds = 0.045, maxIndex = 6): number {
  const safeIndex = Math.max(0, Math.min(index, maxIndex));
  return Number((safeIndex * stepSeconds).toFixed(3));
}

export function getCardSlideInTransition(index: number, stepSeconds = 0.045): Transition {
  return {
    duration: 0.24,
    delay: getSlideInDelay(index, stepSeconds),
    ease: SMOOTH_EASE,
  };
}
