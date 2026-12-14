import { createSim, stepSim, commands, simAnim } from '../../src/core/sim.js';
import { createState } from '../../src/core/state.js';
import { SPEED, CARE } from '../../src/core/constants.js';

const scene = { strip: { left: 0, right: 1000, top: 48 }, bed: { x: 24 }, bowl: { x: 976 }, scale: 3 };
const DT = 1 / 60;
function mk(needs, seed = 5) {
  const st = createState(0);
  st.needs = { ...st.needs, ...needs };
  const sim = createSim(st, scene, seed);
  const events = [];
  sim.events.on('fetched', () => events.push('fetched'));
  stepSim(sim, DT);
  return { sim, events };
}
function fling(sim, vx = 600, vy = 200) {
  expect(commands.grabBall(sim, sim.ball.x, 5)).toBe(true);
  commands.moveBall(sim, sim.ball.x, 20);
  expect(commands.releaseBall(sim, vx, vy)).toBe(true);
}

test('happy dog runs, picks up, returns to pointer, drops', () => {
  const { sim, events } = mk({ fullness: 95, happiness: 90 });
  commands.setPointer(sim, 300);
  fling(sim, 900, 300);
  expect(sim.state.dog.behavior).toBe('fetch');
  const phases = [];
  let maxStep = 0, before = null, after = null, carried = false;
  for (let t = 0; t < 30 && !events.length; t += DT) {
    const x0 = sim.state.dog.x;
    const prev = { ...sim.state.needs };
    stepSim(sim, DT);
    if (sim.state.dog.b?.phase === 'chase') maxStep = Math.max(maxStep, Math.abs(sim.state.dog.x - x0));
    const p = sim.state.dog.b?.phase; if (phases.at(-1) !== p) phases.push(p);
    if (sim.ballHolder === 'dog') { carried = true; expect(simAnim(sim)).toMatch(/carry|sit|idle|wiggle/); }
    if (events.length) { before = prev; after = { ...sim.state.needs }; }
  }
  expect(events).toEqual(['fetched']);
  expect(carried).toBe(true);
  expect(phases.slice(0, 4)).toEqual(['chase', 'pickUp', 'return', 'drop']);
  expect(maxStep).toBeCloseTo(SPEED.run * DT, 5);
  expect(Math.abs(sim.state.dog.x - 300)).toBeLessThanOrEqual(2);
  expect(after.happiness - before.happiness).toBeCloseTo(CARE.fetchHappiness, 1);
  expect(before.energy - after.energy).toBeCloseTo(CARE.fetchEnergy, 1);
  expect(sim.ballHolder).toBe(null);
  expect(Math.abs(sim.ball.x - sim.state.dog.x)).toBeLessThan(20);
});

test('pointer outside the strip → returns to the middle', () => {
  const { sim, events } = mk({ fullness: 95, happiness: 90 });
  commands.setPointer(sim, null);
  fling(sim, 900, 300);
  for (let t = 0; t < 30 && !events.length; t += DT) stepSim(sim, DT);
  expect(Math.abs(sim.state.dog.x - 500)).toBeLessThanOrEqual(2);
  commands.setPointer(sim, 5000);
  fling(sim, -900, 300);
  for (let t = 0; t < 30 && events.length < 2; t += DT) stepSim(sim, DT);
  expect(Math.abs(sim.state.dog.x - 500)).toBeLessThanOrEqual(2);
});

test('sad dog walks to fetch', () => {
  const { sim, events } = mk({ fullness: 95, happiness: 25 });
  fling(sim, 900, 100);
  let maxStep = 0;
  for (let t = 0; t < 60 && !events.length; t += DT) {
    const x0 = sim.state.dog.x; stepSim(sim, DT);
    sim.state.needs.happiness = 25;
    if (sim.state.dog.b?.phase === 'chase') maxStep = Math.max(maxStep, Math.abs(sim.state.dog.x - x0));
  }
  expect(maxStep).toBeCloseTo(SPEED.walk.sad * DT, 5);
  expect(events).toEqual(['fetched']);
});

test("very sad dog looks at the ball and doesn't move", () => {
  const { sim, events } = mk({ fullness: 5, happiness: 5 });
  for (let t = 0; t < 60; t += 0.1) stepSim(sim, 0.1); // gets to lying by his bowl
  const x = sim.state.dog.x;
  fling(sim, 400, 100);
  expect(sim.state.dog.behavior).not.toBe('fetch');
  expect(sim.state.dog.facing).toBe(sim.ball.x < x ? 'left' : 'right');
  for (let t = 0; t < 3; t += DT) { stepSim(sim, DT); sim.state.needs.happiness = 5; }
  expect(sim.state.dog.behavior).not.toBe('fetch');
  expect(events).toEqual([]);
});

test('asleep or focus mode: ball ignored', () => {
  const a = mk({ energy: 10 });
  for (let t = 0; t < 120; t += 0.1) stepSim(a.sim, 0.1);
  expect(a.sim.state.dog.asleep).toBe(true);
  fling(a.sim);
  for (let t = 0; t < 10; t += DT) stepSim(a.sim, DT);
  expect(a.sim.state.dog.behavior).toBe('sleep');
  expect(a.events).toEqual([]);

  const b = mk({});
  commands.setFocus(b.sim, true);
  fling(b.sim);
  for (let t = 0; t < 10; t += DT) stepSim(b.sim, DT);
  expect(b.sim.state.dog.behavior).toBe('focusSleep');
  expect(b.events).toEqual([]);
});

test("ball thrown while he's carrying it is impossible", () => {
  const { sim } = mk({ fullness: 95, happiness: 90 });
  fling(sim, 300, 50);
  for (let t = 0; t < 20 && sim.ballHolder !== 'dog'; t += DT) stepSim(sim, DT);
  expect(sim.ballHolder).toBe('dog');
  expect(sim.ball.held).toBe(true);
  expect(commands.grabBall(sim, sim.ball.x, 0)).toBe(false);
  expect(commands.releaseBall(sim, 500, 500)).toBe(false);
});

test('ten fetches in a row bring the nap sooner', () => {
  const { sim, events } = mk({ fullness: 100, happiness: 90 });
  commands.setPointer(sim, 500);
  for (let i = 0; i < 10; i++) {
    fling(sim, i % 2 ? 900 : -900, 300);
    for (let t = 0; t < 30 && events.length <= i; t += DT) stepSim(sim, DT);
  }
  expect(events.length).toBe(10);
  const idle = mk({ fullness: 100, happiness: 90 });
  for (let t = 0; t < 600; t += 0.1) stepSim(idle.sim, 0.1);
  expect(sim.state.needs.energy).toBeLessThan(idle.sim.state.needs.energy);
});

test('fetch is registered and never picked on its own', () => {
  const { sim } = mk({});
  expect(sim.registry.get('fetch')).toBeDefined();
  for (let t = 0; t < 600; t += 0.5) { stepSim(sim, 0.5); expect(sim.state.dog.behavior).not.toBe('fetch'); }
});
