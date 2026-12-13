import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARD_HOVER_LIFT,
  CARD_HOVER_TRANSITION,
  CARD_TAP_PRESS,
  computeDampingRatio,
  getCardSlideInTransition,
  getSlideInDelay,
  SPRING_CARD_HOVER,
  SPRING_CARD_TAP,
  SPRING_DISCLOSURE,
  SPRING_LAYOUT,
  SPRING_PILL,
  SPRING_SCREEN,
  SPRING_SECTION,
} from './motionPresets';

test('getSlideInDelay computes bounded staggered delays safely', () => {
  assert.equal(getSlideInDelay(0), 0);
  assert.equal(getSlideInDelay(2), 0.09);
  assert.equal(getSlideInDelay(-3), 0);
  assert.equal(getSlideInDelay(20), 0.27);
});

test('all spring physics presets have crisp, controlled damping ratios without sloppy bounce', () => {
  const presets = [
    SPRING_CARD_HOVER,
    SPRING_CARD_TAP,
    SPRING_LAYOUT,
    SPRING_SECTION,
    SPRING_SCREEN,
    SPRING_DISCLOSURE,
    SPRING_PILL,
  ];

  for (const preset of presets) {
    assert.equal(preset.type, 'spring');
    assert.ok(preset.stiffness >= 300 && preset.stiffness <= 600);
    assert.ok(preset.damping >= 24 && preset.damping <= 44);
    assert.ok(preset.mass >= 0.5 && preset.mass <= 1.2);
    const zeta = computeDampingRatio(preset);
    assert.ok(
      zeta >= 0.7 && zeta <= 1.05,
      `Expected responsive damping ratio [0.7, 1.05], got ${zeta.toFixed(3)}`,
    );
  }
});

test('getCardSlideInTransition and card hover/tap presets use spring physics', () => {
  const t = getCardSlideInTransition(1) as Record<string, unknown>;
  assert.equal(t.type, 'spring');
  assert.equal(t.delay, 0.045);
  assert.deepEqual(t.layout, SPRING_LAYOUT);
  assert.equal((CARD_HOVER_TRANSITION as Record<string, unknown>).type, 'spring');
  assert.ok(typeof CARD_HOVER_LIFT.y === 'number' && CARD_HOVER_LIFT.y < 0);
  assert.ok(typeof CARD_HOVER_LIFT.scale === 'number' && CARD_HOVER_LIFT.scale > 1);
  assert.ok(typeof CARD_TAP_PRESS.scale === 'number' && CARD_TAP_PRESS.scale < 1);
});
