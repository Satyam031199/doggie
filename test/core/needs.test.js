import { createNeeds, tickNeeds } from '../../src/core/needs.js';
import { THRESHOLDS } from '../../src/core/constants.js';

function run(needs, seconds, activity, step = 60) {
  let n = needs;
  for (let t = 0; t < seconds; t += step) n = tickNeeds(n, Math.min(step, seconds - t), activity);
  return n;
}

test('createNeeds starts full, rested, a bit happy', () => {
  expect(createNeeds()).toEqual({ fullness: 100, energy: 100, happiness: 60 });
});

test('fullness drops below 40 after 3h idle and below 15 by 5h', () => {
  const h = 3600;
  expect(run(createNeeds(), 2.9 * h, 'idle').fullness).toBeGreaterThanOrEqual(40);
  expect(run(createNeeds(), 3.05 * h, 'idle').fullness).toBeLessThan(40);
  expect(run(createNeeds(), 5 * h, 'idle').fullness).toBeLessThan(15);
});

test('energy reaches sleepy between 45 and 90 min awake idle', () => {
  let n = createNeeds();
  let min = 0;
  while (n.energy >= THRESHOLDS.sleepy && min < 200) { n = tickNeeds(n, 60, 'idle'); min++; }
  expect(min).toBeGreaterThanOrEqual(45);
  expect(min).toBeLessThanOrEqual(90);
});

test('running drains energy faster than walking', () => {
  const walk = run(createNeeds(), 600, 'walk', 1).energy;
  const runE = run(createNeeds(), 600, 'run', 1).energy;
  expect(runE).toBeLessThan(walk);
});

test('sleep restores energy to 100 within 25 min from 25', () => {
  const n = run({ fullness: 80, energy: 25, happiness: 50 }, 25 * 60, 'sleep');
  expect(n.energy).toBe(100);
});

test('values clamp to 0..100', () => {
  const a = tickNeeds({ fullness: 50, energy: 50, happiness: 50 }, 1e9, 'run');
  expect(a.fullness).toBe(0);
  expect(a.energy).toBe(0);
  const b = tickNeeds({ fullness: -20, energy: 150, happiness: -5 }, 1, 'sleep');
  expect(b.fullness).toBe(0);
  expect(b.energy).toBe(100);
  expect(b.happiness).toBe(0);
});

test('tickNeeds is pure', () => {
  const n = { fullness: 70, energy: 70, happiness: 70 };
  const copy = { ...n };
  const out = tickNeeds(n, 100, 'walk');
  expect(n).toEqual(copy);
  expect(out).not.toBe(n);
});
