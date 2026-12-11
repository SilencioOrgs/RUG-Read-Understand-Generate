import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD_HOVER_TRANSITION, getCardSlideInTransition, getSlideInDelay, SMOOTH_EASE } from './motionPresets';

test('getSlideInDelay computes bounded staggered delays safely', () => {
  assert.equal(getSlideInDelay(0), 0);
  assert.equal(getSlideInDelay(2), 0.09);
  assert.equal(getSlideInDelay(-3), 0);
  assert.equal(getSlideInDelay(20), 0.27);
});

test('getCardSlideInTransition and hover transition stay within crisp motion budgets', () => {
  const t = getCardSlideInTransition(1);
  assert.equal(t.duration, 0.24);
  assert.equal(t.delay, 0.045);
  assert.deepEqual(t.ease, SMOOTH_EASE);
  assert.equal(CARD_HOVER_TRANSITION.duration, 0.18);
});
