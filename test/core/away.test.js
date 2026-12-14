import { applyAway, createClock } from '../../src/core/away.js';
import { tickNeeds } from '../../src/core/needs.js';

const H = 3600 * 1000, MIN = 60 * 1000;
const mkState = (needs) => ({
  needs: { fullness: 100, energy: 40, happiness: 60, ...needs },
  dog: { x: 100, facing: 'right', location: 'free', asleep: false, behavior: null },
});

test('weekend away leaves hungry, mopey, not heartbroken', () => {
  const s = applyAway(mkState({}), 60 * H);
  expect(s.needs.fullness).toBe(10);
  expect(s.needs.happiness).toBeGreaterThanOrEqual(35);
  expect(s.needs.energy).toBe(100);
  expect(s.dog.asleep).toBe(true);
  expect(s.dog.location).toBe('bed');
  expect(s.dog.wakeInMs).toBe(3000);
});

test('short away is gentle: 1 h away loses a quarter of 1 h awake', () => {
  const start = mkState({ fullness: 80 });
  const away = 80 - applyAway(start, H).needs.fullness;
  const awake = 80 - tickNeeds(start.needs, 3600, 'idle').fullness;
  expect(away).toBeCloseTo(awake / 4, 6);
});

test('away never raises a stat it lowers', () => {
  const s = applyAway(mkState({ fullness: 5, happiness: 20 }), 60 * H);
  expect(s.needs.fullness).toBe(5);
  expect(s.needs.happiness).toBe(20);
});

test('applyAway is pure and zero away changes no needs except energy', () => {
  const st = mkState({ fullness: 50 });
  const copy = JSON.parse(JSON.stringify(st));
  const out = applyAway(st, 0);
  expect(st).toEqual(copy);
  expect(out.needs.fullness).toBe(50);
});

test('clock ignores backwards time', () => {
  const c = createClock(10 * MIN);
  expect(c.tick(5 * MIN)).toEqual({ normalMs: 0, awayMs: 0 });
  expect(c.tick(5 * MIN)).toEqual({ normalMs: 0, awayMs: 0 });
  // after the jump back, time flows normally from the new reading
  expect(c.tick(5 * MIN + 16)).toEqual({ normalMs: 16, awayMs: 0 });
});

test('clock counts small steps as normal time', () => {
  const c = createClock(0);
  expect(c.tick(1000)).toEqual({ normalMs: 1000, awayMs: 0 });
  expect(c.tick(61000)).toEqual({ normalMs: 60000, awayMs: 0 });
});

test('clock turns a 2-minute gap into away time', () => {
  const c = createClock(0);
  expect(c.tick(2 * MIN)).toEqual({ normalMs: 0, awayMs: 2 * MIN });
});

test('lock 20 min → normal, lock 45 min → away 45 min', () => {
  const c = createClock(0);
  c.lock(0);
  expect(c.unlock(20 * MIN)).toEqual({ normalMs: 20 * MIN, awayMs: 0 });
  c.lock(20 * MIN);
  expect(c.unlock(65 * MIN)).toEqual({ normalMs: 0, awayMs: 45 * MIN });
  expect(c.tick(65 * MIN + 16)).toEqual({ normalMs: 16, awayMs: 0 });
});

test('suspend/resume → away', () => {
  const c = createClock(0);
  c.suspend(1000);
  expect(c.resume(1000 + 5 * MIN)).toEqual({ normalMs: 0, awayMs: 5 * MIN });
  expect(c.tick(1016 + 5 * MIN)).toEqual({ normalMs: 16, awayMs: 0 });
});

test('ticks while locked return nothing', () => {
  const c = createClock(0);
  c.lock(0);
  expect(c.tick(1000)).toEqual({ normalMs: 0, awayMs: 0 });
  expect(c.tick(10 * MIN)).toEqual({ normalMs: 0, awayMs: 0 });
});

test('lock, sleep, wake, unlock does not double count', () => {
  const c = createClock(0);
  c.lock(0);
  c.suspend(10 * MIN);
  expect(c.resume(10 * H)).toEqual({ normalMs: 0, awayMs: 10 * H - 10 * MIN });
  // remaining locked time: 0–10 min + 10 min after resume = 20 min → normal
  expect(c.unlock(10 * H + 10 * MIN)).toEqual({ normalMs: 20 * MIN, awayMs: 0 });
});

test('duplicate unlock or resume returns nothing', () => {
  const c = createClock(0);
  expect(c.unlock(1000)).toEqual({ normalMs: 0, awayMs: 0 });
  expect(c.resume(1000)).toEqual({ normalMs: 0, awayMs: 0 });
});
