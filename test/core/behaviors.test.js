import { createRegistry, pickBehavior, stepDog, startBehavior, requestWake, currentAnim } from '../../src/core/behaviors/engine.js';
import { createEmitter } from '../../src/core/events.js';
import wander from '../../src/core/behaviors/wander.js';
import sit from '../../src/core/behaviors/sit.js';
import lieDown from '../../src/core/behaviors/lieDown.js';
import sniff from '../../src/core/behaviors/sniff.js';
import scratch from '../../src/core/behaviors/scratch.js';
import lookAround from '../../src/core/behaviors/lookAround.js';
import sleep from '../../src/core/behaviors/sleep.js';
import goToBowl from '../../src/core/behaviors/goToBowl.js';
import { createRng } from '../../src/core/rng.js';
import { deriveMood } from '../../src/core/mood.js';
import { tickNeeds } from '../../src/core/needs.js';
import { createBall } from '../../src/core/ball.js';
import { SPEED, SCENE } from '../../src/core/constants.js';

const ALL = [wander, sit, lieDown, sniff, scratch, lookAround, sleep, goToBowl];
const scene = { strip: { left: 0, right: 1000, top: 48 }, bed: { x: 24 }, bowl: { x: 976 }, scale: 3 };
const registry = () => { const r = createRegistry(); ALL.forEach((b) => r.register(b)); return r; };
const mkCtx = (needs, { seed = 1, mood, emit } = {}) => {
  const n = { fullness: 80, energy: 80, happiness: 50, ...needs };
  return { needs: n, mood: mood ?? deriveMood(n, false), scene, ball: createBall(50), bowlFull: false,
    focusMode: false, rng: createRng(seed), emit: emit ?? (() => {}) };
};
const dog0 = (x = 500) => ({ x, facing: 'right', location: 'free', asleep: false, behavior: null });
const share = (ctx, id, n = 1000) => {
  const r = registry(); let c = 0;
  for (let i = 0; i < n; i++) if (pickBehavior(r, ctx).id === id) c++;
  return c / n;
};
// Run one behavior to completion, recording anims and positions.
function runToEnd(beh, dog, ctx, dt = 0.1, maxSec = 3600) {
  let d = startBehavior(beh, dog, ctx);
  const anims = [], xs = [];
  for (let t = 0; t < maxSec; t += dt) {
    const r = beh.update(d, dt, ctx);
    d = r.dog; anims.push(beh.anim(d, ctx.mood)); xs.push(d.x);
    if (r.done) return { dog: d, anims, xs, t: t + dt };
  }
  throw new Error(`${beh.id} never finished`);
}

test('every behavior has the unit shape', () => {
  for (const b of ALL) {
    expect(typeof b.id).toBe('string');
    for (const fn of ['weight', 'start', 'update', 'anim', 'activity']) expect(typeof b[fn]).toBe('function');
  }
});

test('sleepy dog mostly heads to bed', () => {
  expect(share(mkCtx({ energy: 20 }), 'sleep')).toBeGreaterThan(0.7);
});

test('hungry dog visits bowl often', () => {
  expect(share(mkCtx({ fullness: 30 }), 'goToBowl')).toBeGreaterThan(0.4);
});

test('goToBowl ends sitting at the bowl looking toward the screen', () => {
  const ctx = mkCtx({ fullness: 30 });
  const { dog, anims } = runToEnd(goToBowl, dog0(100), ctx);
  expect(Math.abs(dog.x - scene.bowl.x)).toBeLessThanOrEqual(SCENE.bowlStandOff + 2);
  expect(anims).toContain('lookUp');
  expect(anims).toContain('sit');
  expect(anims.indexOf('sit')).toBeLessThan(anims.lastIndexOf('lookUp'));
});

test('very sad dog only lies by the bowl or wanders slowly', () => {
  const ctx = mkCtx({ fullness: 5, happiness: 10 });
  expect(ctx.mood).toBe('verySad');
  const r = registry();
  const ids = new Set();
  for (let i = 0; i < 1000; i++) ids.add(pickBehavior(r, ctx).id);
  expect([...ids].sort()).toEqual(['lieDown', 'wander']);
  expect(share(ctx, 'lieDown')).toBeGreaterThan(0.6);
  const lie = runToEnd(lieDown, dog0(300), ctx);
  expect(Math.abs(lie.dog.x - scene.bowl.x)).toBeLessThanOrEqual(SCENE.bowlStandOff + 2);
  expect(lie.anims).toContain('lie');
  const d = startBehavior(wander, dog0(500), ctx);
  const moved = Math.abs(wander.update(d, 0.1, ctx).dog.x - 500);
  expect(moved).toBeCloseTo(SPEED.walk.verySad * 0.1, 5);
});

test("every behavior's duration is randomized", () => {
  for (const b of ALL) {
    const a = startBehavior(b, dog0(), mkCtx({ energy: 20, fullness: 30 }, { seed: 1 }));
    const c = startBehavior(b, dog0(), mkCtx({ energy: 20, fullness: 30 }, { seed: 2 }));
    expect(JSON.stringify(a.b), b.id).not.toBe(JSON.stringify(c.b));
  }
});

function napLength(seed, { tick = true, wakeAt = null } = {}) {
  let ctx = mkCtx({ energy: 25 }, { seed });
  let d = startBehavior(sleep, dog0(scene.bed.x), ctx);
  let asleepSec = 0;
  for (let t = 0; t < 3 * 3600; t += 1) {
    if (wakeAt !== null && asleepSec >= wakeAt) d = requestWake(d);
    const r = sleep.update(d, 1, ctx);
    d = r.dog;
    if (d.asleep) asleepSec += 1;
    if (tick) ctx = { ...ctx, needs: tickNeeds(ctx.needs, 1, sleep.activity(d)) };
    if (r.done) return { asleepSec, dog: d };
  }
  throw new Error('nap never ended');
}

test('sleep ends when energy is full or after 25 min, never before 10 min unless woken', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const { asleepSec, dog } = napLength(seed);
    expect(asleepSec).toBeGreaterThanOrEqual(10 * 60);
    expect(asleepSec).toBeLessThanOrEqual(25 * 60 + 1);
    expect(dog.asleep).toBe(false);
  }
  // energy never fills → he still wakes at 25 min
  expect(napLength(3, { tick: false }).asleepSec).toBeLessThanOrEqual(25 * 60 + 1);
  expect(napLength(3, { tick: false }).asleepSec).toBeGreaterThanOrEqual(25 * 60 - 1);
  // woken early
  expect(napLength(3, { wakeAt: 60 }).asleepSec).toBeLessThanOrEqual(62);
});

test('sleep walks to bed, yawns, sleeps, and emits fellAsleep/woke', () => {
  const ev = createEmitter(); const seen = [];
  ev.on('fellAsleep', () => seen.push('fellAsleep')); ev.on('woke', () => seen.push('woke'));
  const ctx = mkCtx({ energy: 20 }, { emit: ev.emit });
  const { dog, anims } = runToEnd(sleep, dog0(600), ctx, 1);
  expect(anims).toContain('walk'); expect(anims).toContain('yawn'); expect(anims).toContain('sleep');
  expect(dog.x).toBe(scene.bed.x);
  expect(seen).toEqual(['fellAsleep', 'woke']);
});

test('walking speed follows mood', () => {
  for (const mood of ['happy', 'content', 'hungry', 'sad', 'verySad']) {
    const ctx = { ...mkCtx({}), mood };
    let d = startBehavior(wander, dog0(500), ctx);
    d = { ...d, b: { ...d.b, target: 900, pause: 0 } };
    const moved = wander.update(d, 0.5, ctx).dog.x - 500;
    expect(moved, mood).toBeCloseTo(SPEED.walk[mood] * 0.5, 5);
  }
});

test('the dog stays inside the strip through 10,000 random steps', () => {
  const r = registry(); const rng = createRng(99);
  let d = dog0(-300);
  const moods = ['happy', 'content', 'hungry', 'sad', 'verySad', 'sleepy'];
  for (let i = 0; i < 10000; i++) {
    const needs = { fullness: rng.range(0, 100), energy: rng.range(0, 100), happiness: rng.range(0, 100) };
    const ctx = { ...mkCtx(needs, { seed: i }), mood: rng.pick(moods.map((m) => [m, 1])) };
    d = stepDog(d, rng.range(0.01, 1), r, ctx);
    expect(d.x).toBeGreaterThanOrEqual(scene.strip.left + SCENE.dogHalfWidth);
    expect(d.x).toBeLessThanOrEqual(scene.strip.right - SCENE.dogHalfWidth);
    expect(typeof currentAnim(d, r, ctx.mood)).toBe('string');
  }
});

test('stepDog picks a new behavior when one finishes', () => {
  const r = registry(); const ctx = mkCtx({});
  let d = dog0();
  const seen = new Set();
  for (let i = 0; i < 2000; i++) { d = stepDog(d, 0.5, r, ctx); seen.add(d.behavior); }
  expect(seen.size).toBeGreaterThan(3);
});

test('emitter delivers named events', () => {
  const e = createEmitter(); const got = [];
  e.on('fed', (p) => got.push(p)); e.emit('fed', 1); e.emit('other', 2);
  expect(got).toEqual([1]);
});
