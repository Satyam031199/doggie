import { createState, serialize, deserialize } from '../../src/core/state.js';

const valid = (s) => {
  for (const k of ['fullness', 'energy', 'happiness']) {
    expect(Number.isFinite(s.needs[k])).toBe(true);
    expect(s.needs[k]).toBeGreaterThanOrEqual(0);
    expect(s.needs[k]).toBeLessThanOrEqual(100);
  }
};

test('createState is a fresh, content, well-fed dog', () => {
  const s = createState(1234);
  expect(s).toMatchObject({
    version: 1,
    needs: { fullness: 100, energy: 100, happiness: 60 },
    dog: { facing: 'right', location: 'free', asleep: false, behavior: null },
    bowlFull: false, focusMode: false, startWithWindows: false, lastSeen: 1234,
  });
});

test('round-trip preserves persistent fields only', () => {
  const s = createState(1000);
  s.needs = { fullness: 33.5, energy: 12, happiness: 77 };
  s.bowlFull = true; s.focusMode = true; s.startWithWindows = true;
  s.dog.x = 999;
  const text = serialize(s);
  expect(JSON.parse(text).dog).toBeUndefined();
  const { state, awayMs } = deserialize(text, 1500);
  expect(state.needs).toEqual(s.needs);
  expect(state.bowlFull).toBe(true);
  expect(state.focusMode).toBe(true);
  expect(state.startWithWindows).toBe(true);
  expect(state.lastSeen).toBe(1000);
  expect(awayMs).toBe(500);
});

test.each([
  [''], ['{"needs":'], ['null'], ['[]'], ['42'], ['"str"'], [undefined], [null],
  ['{"needs":{"fullness":"lots"}}'],
  ['{"needs":{"fullness":1e9,"energy":NaN}}'],
  ['{"needs":{"fullness":-50,"energy":1e400,"happiness":null},"bowlFull":"yes","lastSeen":"x"}'],
  ['{"needs":null,"lastSeen":-1e308}'],
])('damaged save %j loads without throwing', (text) => {
  let r;
  expect(() => { r = deserialize(text, 5000); }).not.toThrow();
  valid(r.state);
  expect(r.awayMs).toBeGreaterThanOrEqual(0);
  expect(Number.isFinite(r.awayMs)).toBe(true);
  expect(typeof r.state.bowlFull).toBe('boolean');
});

test('bad input gives a fresh dog and no away time', () => {
  const { state, awayMs } = deserialize('{"needs":', 5000);
  expect(state.needs).toEqual({ fullness: 100, energy: 100, happiness: 60 });
  expect(awayMs).toBe(0);
  expect(state.lastSeen).toBe(5000);
});

test('out-of-range numbers are clamped, wrong types default', () => {
  const { state } = deserialize('{"needs":{"fullness":1e9,"energy":-3,"happiness":"x"}}', 0);
  expect(state.needs).toEqual({ fullness: 100, energy: 0, happiness: 60 });
});

test('future lastSeen → awayMs 0', () => {
  const s = createState(10_000);
  expect(deserialize(serialize(s), 5_000).awayMs).toBe(0);
});
