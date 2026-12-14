import { createInput, flingVelocity } from '../../src/renderer/input.js';

function setup(targets = {}) {
  // targets: name → {x0,x1,y0,y1} in native strip coords
  const hitTest = (x, y) => {
    for (const [name, b] of Object.entries(targets)) if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return name;
    return null;
  };
  const calls = [];
  const rec = (name) => (...args) => { calls.push([name, ...args]); return true; };
  const commands = {
    feed: rec('feed'), pet: rec('pet'), grabBall: rec('grabBall'), moveBall: rec('moveBall'),
    releaseBall: rec('releaseBall'), setPointer: () => {},
  };
  const through = [];
  const bridge = { setClickThrough: (v) => through.push(v) };
  const input = createInput({ hitTest, commands, bridge });
  const of = (n) => calls.filter((c) => c[0] === n);
  return { input, calls, of, through };
}
const T = { dog: { x0: 90, x1: 110, y0: 0, y1: 20 }, ball: { x0: 200, x1: 206, y0: 0, y1: 6 }, bowl: { x0: 300, x1: 318, y0: 0, y1: 7 } };

test('hover over the dog turns click-through off; leaving turns it back on', () => {
  const { input, through } = setup(T);
  input.onPointerMove({ x: 50, y: 5, t: 0 });
  input.onPointerMove({ x: 100, y: 5, t: 16 });
  input.onPointerMove({ x: 101, y: 5, t: 32 });
  input.onPointerMove({ x: 150, y: 5, t: 48 });
  expect(through).toEqual([true, false, true]);
});

test('click-through stays off mid-drag even over empty space', () => {
  const { input, through } = setup(T);
  input.onPointerMove({ x: 203, y: 3, t: 0 });
  input.onPointerDown({ x: 203, y: 3, t: 10 });
  input.onPointerMove({ x: 500, y: 30, t: 30 });
  input.onPointerMove({ x: 700, y: 40, t: 50 });
  expect(through.at(-1)).toBe(false);
  input.onPointerUp({ x: 700, y: 40, t: 60 });
  expect(through.at(-1)).toBe(true);
});

test('a click on the bowl calls feed once', () => {
  const { input, of } = setup(T);
  input.onPointerMove({ x: 305, y: 3, t: 0 });
  input.onPointerDown({ x: 305, y: 3, t: 5 });
  input.onPointerUp({ x: 306, y: 3, t: 90 });
  expect(of('feed').length).toBe(1);
  expect(of('pet').length).toBe(0);
});

test('a click on the dog pets him', () => {
  const { input, of } = setup(T);
  input.onPointerDown({ x: 100, y: 10, t: 0 });
  input.onPointerUp({ x: 100, y: 10, t: 80 });
  expect(of('pet').length).toBe(1);
});

test('pressing on the bowl and releasing elsewhere does nothing', () => {
  const { input, of } = setup(T);
  input.onPointerDown({ x: 305, y: 3, t: 0 });
  input.onPointerUp({ x: 500, y: 3, t: 80 });
  expect(of('feed').length).toBe(0);
});

test('drag on the ball grabs, moves, and flings with the recent velocity', () => {
  const { input, of } = setup(T);
  input.onPointerDown({ x: 203, y: 3, t: 0 });
  expect(of('grabBall')).toEqual([['grabBall', 203, 3]]);
  // slow at first, then 600 px/s right and 300 px/s up over the last 100 ms
  input.onPointerMove({ x: 205, y: 3, t: 100 });
  for (let i = 1; i <= 10; i++) input.onPointerMove({ x: 205 + 6 * i, y: 3 + 3 * i, t: 100 + 10 * i });
  input.onPointerUp({ x: 265, y: 33, t: 200 });
  const [[, vx, vy]] = of('releaseBall');
  expect(vx).toBeGreaterThan(600 * 0.95); expect(vx).toBeLessThan(600 * 1.05);
  expect(vy).toBeGreaterThan(300 * 0.95); expect(vy).toBeLessThan(300 * 1.05);
  expect(of('moveBall').length).toBe(11);
});

test('a release after holding still drops the ball gently', () => {
  const { input, of } = setup(T);
  input.onPointerDown({ x: 203, y: 3, t: 0 });
  input.onPointerMove({ x: 250, y: 20, t: 50 });
  input.onPointerMove({ x: 250, y: 20, t: 400 });
  input.onPointerUp({ x: 250, y: 20, t: 600 });
  const [[, vx, vy]] = of('releaseBall');
  expect(Math.abs(vx)).toBeLessThan(1);
  expect(Math.abs(vy)).toBeLessThan(1);
});

test('a drag starting on empty space does nothing', () => {
  const { input, calls, through } = setup(T);
  input.onPointerDown({ x: 600, y: 10, t: 0 });
  input.onPointerMove({ x: 650, y: 10, t: 20 });
  input.onPointerUp({ x: 700, y: 10, t: 40 });
  expect(calls).toEqual([]);
  expect(through.every((v) => v === true)).toBe(true);
});

test('flingVelocity handles one sample and zero time', () => {
  expect(flingVelocity([{ x: 1, y: 1, t: 5 }], 5)).toEqual({ vx: 0, vy: 0 });
  expect(flingVelocity([{ x: 1, y: 1, t: 5 }, { x: 9, y: 1, t: 5 }], 5)).toEqual({ vx: 0, vy: 0 });
});

test('click-through comes back when the dog walks away from a still pointer', () => {
  let dogX = 100;
  const through = [];
  const input = createInput({
    hitTest: (x) => (Math.abs(x - dogX) < 10 ? 'dog' : null),
    commands: { feed() {}, pet() {}, grabBall() {}, moveBall() {}, releaseBall() {}, setPointer() {} },
    bridge: { setClickThrough: (v) => through.push(v) },
  });
  input.onPointerMove({ x: 100, y: 5, t: 0 });
  expect(through.at(-1)).toBe(false);
  dogX = 300; // he wanders off; the mouse doesn't move
  input.recheck();
  expect(through.at(-1)).toBe(true);
});

test('recheck leaves a drag alone', () => {
  const through = [];
  const input = createInput({
    hitTest: (x) => (x < 10 ? 'ball' : null),
    commands: { feed() {}, pet() {}, grabBall() { return true; }, moveBall() {}, releaseBall() {}, setPointer() {} },
    bridge: { setClickThrough: (v) => through.push(v) },
  });
  input.onPointerDown({ x: 5, y: 2, t: 0 });
  input.onPointerMove({ x: 500, y: 20, t: 10 });
  input.recheck();
  expect(through.at(-1)).toBe(false);
});
