import { createBall, throwBall, stepBall } from '../../src/core/ball.js';
import { BALL } from '../../src/core/constants.js';

const strip = { left: 0, right: 800, top: 48 };
const inside = (b, s = strip) =>
  b.x >= s.left + BALL.radius && b.x <= s.right - BALL.radius && b.y >= 0 && b.y <= s.top - 2 * BALL.radius;

test('createBall rests on the floor', () => {
  expect(createBall(50)).toEqual({ x: 50, y: 0, vx: 0, vy: 0, held: false, atRest: true });
});

test('throwBall clamps speed to 2000 px/s and wakes the ball', () => {
  const b = throwBall(createBall(50), 1e6, 1e6);
  expect(Math.hypot(b.vx, b.vy)).toBeCloseTo(2000, 6);
  expect(b.atRest).toBe(false);
  expect(b.held).toBe(false);
  const n = throwBall(createBall(50), NaN, Infinity);
  expect(Number.isFinite(n.vx) && Number.isFinite(n.vy)).toBe(true);
});

const vs = [-1e6, -800, 0, 800, 1e6];
const starts = [[400, 0], [400, 30], [-500, 20], [5000, 0], [400, 900], [-50, -50], [790, 47]];
for (const s of [strip, { left: 0, right: 2560, top: 48 }]) {
  test(`extreme throws settle inside strip within 10 s (width ${s.right})`, () => {
    for (const vx of vs) for (const vy of vs) for (const [x, y] of starts) {
      let b = throwBall({ ...createBall(0), x, y }, vx, vy);
      let t = 0;
      const dt = 1 / 60;
      for (; t < 10 && !b.atRest; t += dt) {
        b = stepBall(b, dt, s);
        expect(inside(b, s), JSON.stringify({ vx, vy, x, y, t, b })).toBe(true);
      }
      expect(b.atRest, JSON.stringify({ vx, vy, x, y })).toBe(true);
    }
  });
}

test('a huge dt (laptop lid) still leaves the ball inside and settling', () => {
  let b = throwBall(createBall(400), 1500, 900);
  b = stepBall(b, 30, strip);
  expect(inside(b)).toBe(true);
  expect(b.atRest).toBe(true);
});

test('a gentle toss travels and stops', () => {
  let b = throwBall(createBall(100), 200, 150);
  for (let i = 0; i < 600 && !b.atRest; i++) b = stepBall(b, 1 / 60, strip);
  expect(b.atRest).toBe(true);
  expect(b.x).toBeGreaterThan(130);
  expect(b.x).toBeLessThan(400);
  expect(b.y).toBe(0);
});

test('held ball ignores physics', () => {
  const b = { ...createBall(100), y: 30, vx: 300, vy: 0, held: true, atRest: false };
  const out = stepBall(b, 1, strip);
  expect(out.x).toBe(100);
  expect(out.y).toBe(30);
});

test('a ball at rest stays put', () => {
  const b = createBall(100);
  expect(stepBall(b, 1 / 60, strip)).toEqual(b);
});
