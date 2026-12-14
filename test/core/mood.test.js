import { deriveMood, happinessTarget, driftHappiness } from '../../src/core/mood.js';
import { createRng } from '../../src/core/rng.js';

const n = (fullness, happiness, energy = 80) => ({ fullness, energy, happiness });

test('deriveMood priorities', () => {
  expect(deriveMood(n(10, 10, 10), true)).toBe('asleep');
  expect(deriveMood(n(10, 10), false)).toBe('verySad');
  expect(deriveMood(n(30, 50), false)).toBe('hungry');
  expect(deriveMood(n(80, 30), false)).toBe('sad');
  expect(deriveMood(n(80, 50, 20), false)).toBe('sleepy');
  expect(deriveMood(n(80, 80), false)).toBe('happy');
  expect(deriveMood(n(80, 50), false)).toBe('content');
});

test('happiness drifts, never jumps', () => {
  const before = n(100, 10);
  const after = driftHappiness(before, 1, 0);
  expect(after.happiness).toBeGreaterThan(10);
  expect(Math.abs(after.happiness - 10)).toBeLessThanOrEqual(0.05 + 1e-9);
  const down = driftHappiness(n(0, 90), 1, 0);
  expect(90 - down.happiness).toBeLessThanOrEqual(0.05 + 1e-9);
});

test('drift does not overshoot the target', () => {
  const target = happinessTarget(n(100, 0), 0);
  const out = driftHappiness(n(100, target - 0.01), 10, 0);
  expect(out.happiness).toBeCloseTo(target, 6);
});

test('starving lowers target; recent play raises it', () => {
  expect(happinessTarget(n(10, 50), 0)).toBeLessThan(happinessTarget(n(90, 50), 0));
  expect(happinessTarget(n(50, 50), 120)).toBeGreaterThan(happinessTarget(n(50, 50), 0));
});

test('a well-fed dog trends happy, a starving one very sad', () => {
  expect(happinessTarget(n(100, 50), 0)).toBeGreaterThanOrEqual(70);
  expect(happinessTarget(n(0, 50), 0)).toBeLessThan(15);
});

test('rng is deterministic per seed', () => {
  const a = createRng(42), b = createRng(42), c = createRng(43);
  const sa = [a.next(), a.next(), a.next()];
  expect([b.next(), b.next(), b.next()]).toEqual(sa);
  expect(c.next()).not.toBe(sa[0]);
  for (let i = 0; i < 1000; i++) {
    const v = a.next();
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(1);
    const r = a.range(3, 5);
    expect(r).toBeGreaterThanOrEqual(3);
    expect(r).toBeLessThan(5);
  }
});

test('rng.pick follows weights and skips zero weights', () => {
  const r = createRng(1);
  const counts = { a: 0, b: 0, z: 0 };
  for (let i = 0; i < 4000; i++) counts[r.pick([['a', 3], ['b', 1], ['z', 0]])]++;
  expect(counts.z).toBe(0);
  expect(counts.a / counts.b).toBeGreaterThan(2.4);
  expect(counts.a / counts.b).toBeLessThan(3.6);
});
