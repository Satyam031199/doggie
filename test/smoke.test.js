import { THRESHOLDS, AWAY, RENDER } from '../src/core/constants.js';
test('constants pin spec values', () => {
  expect(THRESHOLDS.hungry).toBe(40);
  expect(THRESHOLDS.veryHungry).toBe(15);
  expect(AWAY.fullnessRateFactor).toBe(0.25);
  expect(AWAY.fullnessFloor).toBe(10);
  expect(AWAY.lockThresholdMs).toBe(30 * 60 * 1000);
  expect(RENDER.nativeSize).toBe(32);
  expect(RENDER.baseScale).toBe(3);
  expect(RENDER.animFps).toBe(12);
});
