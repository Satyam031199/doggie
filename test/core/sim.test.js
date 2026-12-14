import { createSim, stepSim, commands, simMood, simAnim } from '../../src/core/sim.js';
import { createDefaultRegistry } from '../../src/core/behaviors/index.js';
import { createState } from '../../src/core/state.js';
import { applyAway } from '../../src/core/away.js';
import { SCENE } from '../../src/core/constants.js';

const scene = { strip: { left: 0, right: 1000, top: 48 }, bed: { x: 24 }, bowl: { x: 976 }, scale: 3 };
function mk(needs = {}, extra = {}) {
  const st = createState(0);
  st.needs = { ...st.needs, ...needs };
  Object.assign(st, extra);
  const sim = createSim(st, scene, 7);
  const events = [];
  for (const n of ['fed', 'ate', 'petted', 'sigh', 'fetched', 'fellAsleep', 'woke']) sim.events.on(n, () => events.push(n));
  return { sim, events };
}
const run = (sim, sec, dt = 1 / 30, each) => { for (let t = 0; t < sec; t += dt) { stepSim(sim, dt); each?.(sim, t); } };
const count = (arr, n) => arr.filter((e) => e === n).length;

test('createSim puts him at his bed with the ball resting nearby', () => {
  const { sim } = mk();
  expect(sim.state.dog.x).toBe(24);
  expect(sim.ball.atRest).toBe(true);
  expect(sim.ball.x).toBe(24 + SCENE.ballRestOffset);
});

test('feeding an awake hungry dog', () => {
  const { sim, events } = mk({ fullness: 30, happiness: 40 });
  sim.state.dog.x = 500;
  expect(commands.feed(sim)).toBe(true);
  expect(sim.state.bowlFull).toBe(true);
  let eatSec = 0, ateAt = null, happyAtAte = null;
  run(sim, 60, 1 / 30, (s, t) => {
    if (s.state.dog.behavior === 'eat' && s.state.dog.b.phase === 'eat') eatSec += 1 / 30;
    if (ateAt === null && events.includes('ate')) { ateAt = t; happyAtAte = s.state.needs.happiness; }
  });
  expect(ateAt).not.toBeNull();
  expect(eatSec).toBeGreaterThan(2.5);
  expect(eatSec).toBeLessThan(3.5);
  expect(sim.state.bowlFull).toBe(false);
  expect(count(events, 'ate')).toBe(1);
  // fullness went to 100 at the meal (it has only ticked down a little since)
  expect(sim.state.needs.fullness).toBeGreaterThan(99);
  // happiness rises over the next ~60 s, not instantly
  expect(happyAtAte).toBeLessThan(45);
  run(sim, 60);
  expect(sim.state.needs.happiness).toBeGreaterThan(happyAtAte + 15);
});

test('happiness after a meal climbs gradually', () => {
  const { sim, events } = mk({ fullness: 30, happiness: 30 });
  sim.state.dog.x = 900;
  commands.feed(sim);
  let prev = null, maxJump = 0;
  run(sim, 90, 1 / 30, (s) => {
    if (events.includes('ate')) {
      if (prev !== null) maxJump = Math.max(maxJump, s.state.needs.happiness - prev);
      prev = s.state.needs.happiness;
    }
  });
  expect(maxJump).toBeLessThan(0.5);
});

test('ten rapid feed clicks fill the bowl once', () => {
  const { sim, events } = mk({ fullness: 30 });
  for (let i = 0; i < 10; i++) commands.feed(sim);
  expect(count(events, 'fed')).toBe(1);
  run(sim, 60);
  expect(sim.state.needs.fullness).toBeLessThanOrEqual(100);
  expect(count(events, 'ate')).toBe(1);
});

test('feed while eating is ignored', () => {
  const { sim, events } = mk({ fullness: 30 });
  sim.state.dog.x = 900;
  commands.feed(sim);
  let tried = false;
  run(sim, 30, 1 / 30, (s) => {
    if (!tried && s.state.dog.behavior === 'eat' && s.state.dog.b.phase === 'eat') {
      tried = true;
      expect(commands.feed(s)).toBe(false);
    }
  });
  expect(tried).toBe(true);
  expect(count(events, 'fed')).toBe(1);
  expect(count(events, 'ate')).toBe(1);
  expect(sim.state.bowlFull).toBe(false);
});

test('feed while asleep: bowl stays full until he wakes, then he eats', () => {
  const st = applyAway({ ...createState(0), needs: { fullness: 30, energy: 100, happiness: 50 } }, 0);
  st.dog.wakeInMs = 600000; // a 10-minute nap from here
  const sim = createSim(st, scene, 3);
  const events = [];
  sim.events.on('ate', () => events.push('ate'));
  sim.events.on('woke', () => events.push('woke'));
  stepSim(sim, 1 / 30);
  expect(sim.state.dog.asleep).toBe(true);
  commands.feed(sim);
  run(sim, 300, 1 / 10);
  expect(sim.state.dog.asleep).toBe(true);
  expect(sim.state.bowlFull).toBe(true);
  expect(events).toEqual([]);
  run(sim, 400, 1 / 10);
  expect(events[0]).toBe('woke');
  expect(events).toContain('ate');
  expect(sim.state.bowlFull).toBe(false);
});

test('a full dog sniffs a full bowl and leaves, food stays', () => {
  const { sim, events } = mk({ fullness: 95 });
  sim.state.dog.x = 900;
  commands.feed(sim);
  const anims = new Set();
  run(sim, 30, 1 / 30, (s) => { if (s.state.dog.behavior === 'eat') anims.add(simAnim(s)); });
  expect(anims.has('sniff')).toBe(true);
  expect(anims.has('eat')).toBe(false);
  expect(sim.state.bowlFull).toBe(true);
  expect(count(events, 'ate')).toBe(0);
  expect(sim.state.needs.fullness).toBeGreaterThan(90);
});

test('pet: lookUp + heart + happiness +5, cooldown 10 s', () => {
  const { sim, events } = mk({ happiness: 50 });
  stepSim(sim, 1 / 30);
  const h = sim.state.needs.happiness;
  expect(commands.pet(sim)).toBe(true);
  expect(sim.state.needs.happiness).toBeCloseTo(h + 5, 5);
  stepSim(sim, 1 / 30);
  expect(simAnim(sim)).toBe('lookUp');
  expect(sim.effects.some((e) => e.name === 'heart')).toBe(true);
  run(sim, 5);
  expect(commands.pet(sim)).toBe(false);
  run(sim, 5.1);
  expect(commands.pet(sim)).toBe(true);
  expect(count(events, 'petted')).toBe(2);
});

test('petting a sleeping dog does not wake him', () => {
  const { sim } = mk({ energy: 10 });
  run(sim, 120, 1 / 10);
  expect(sim.state.dog.asleep).toBe(true);
  expect(commands.pet(sim)).toBe(false);
  expect(sim.state.dog.asleep).toBe(true);
});

test('focus mode: walks to bed and sleeps until setFocus(false); ball ignored; needs keep ticking', () => {
  const { sim, events } = mk({ fullness: 80 });
  sim.state.dog.x = 700;
  commands.setFocus(sim, true);
  run(sim, 60, 1 / 10);
  expect(sim.state.dog.asleep).toBe(true);
  expect(sim.state.dog.x).toBe(24);
  const f0 = sim.state.needs.fullness;
  commands.grabBall(sim, sim.ball.x, 2);
  commands.releaseBall(sim, 600, 300);
  run(sim, 2 * 3600, 1);
  expect(sim.state.dog.asleep).toBe(true);
  expect(sim.state.dog.behavior).toBe('focusSleep');
  expect(sim.state.needs.fullness).toBeLessThan(f0 - 30);
  commands.setFocus(sim, false);
  run(sim, 10, 1 / 10);
  expect(sim.state.dog.asleep).toBe(false);
  expect(events).toContain('woke');
});

test('sad dogs sigh now and then; content dogs do not', () => {
  const sad = mk({ fullness: 80, happiness: 25 });
  sad.sim.state.needs.happiness = 25;
  run(sad.sim, 300, 1 / 10, (s) => { s.state.needs.happiness = 25; });
  expect(count(sad.events, 'sigh')).toBeGreaterThan(1);
  const ok = mk({ fullness: 80, happiness: 60 });
  run(ok.sim, 300, 1 / 10);
  expect(count(ok.events, 'sigh')).toBe(0);
});

test('no behavior or state represents sick, gone, or dead', () => {
  const ids = createDefaultRegistry().all().map((b) => b.id).sort();
  expect(ids).toMatchInlineSnapshot(`
    [
      "eat",
      "fetch",
      "focusSleep",
      "goToBowl",
      "lieDown",
      "lookAround",
      "petReaction",
      "scratch",
      "sit",
      "sleep",
      "sniff",
      "wander",
    ]
  `);
  const text = JSON.stringify(createState(0)) + ids.join();
  expect(text).not.toMatch(/sick|ill|dead|die|gone|run.?away|lost/i);
});

test('a starving dog left alone for a day stays put and only gets sad', () => {
  const { sim } = mk({ fullness: 20, happiness: 30 });
  run(sim, 24 * 3600, 1);
  expect(sim.state.needs.fullness).toBe(0);
  expect(['sad', 'verySad', 'asleep', 'sleepy', 'hungry']).toContain(simMood(sim));
  expect(sim.state.dog.x).toBeGreaterThanOrEqual(16);
  expect(sim.state.dog.x).toBeLessThanOrEqual(984);
});

test('returnFromAway: hungrier, rested, asleep in bed, wakes in a few seconds', () => {
  const { sim, events } = mk({ fullness: 80, energy: 30, happiness: 60 });
  sim.state.dog.x = 600;
  commands.grabBall(sim, 300, 20);
  commands.returnFromAway(sim, 60 * 3600 * 1000);
  expect(sim.state.needs.fullness).toBe(10);
  expect(sim.state.needs.energy).toBe(100);
  expect(sim.state.dog.asleep).toBe(true);
  expect(sim.state.dog.x).toBe(24);
  expect(sim.ballHolder).toBe(null);
  run(sim, 5, 1 / 30);
  expect(sim.state.dog.asleep).toBe(false);
  expect(events).toContain('woke');
});

test('returnFromAway in focus mode keeps him asleep in bed', () => {
  const { sim } = mk({});
  commands.setFocus(sim, true);
  commands.returnFromAway(sim, 3600 * 1000);
  run(sim, 30, 1 / 10);
  expect(sim.state.dog.asleep).toBe(true);
  expect(sim.state.dog.behavior).toBe('focusSleep');
});

test('an unfed dog goes hungry first, then sad, then very sad', () => {
  const st = createState(0);
  const sim = createSim(st, scene, 11);
  const firstSeen = {};
  for (let t = 0; t < 8 * 3600; t += 1) {
    stepSim(sim, 1);
    const m = simMood(sim);
    if (!(m in firstSeen)) firstSeen[m] = t;
  }
  expect(firstSeen.hungry).toBeDefined();
  expect(firstSeen.hungry).toBeLessThan(firstSeen.sad);
  expect(firstSeen.sad).toBeLessThan(firstSeen.verySad);
  expect(firstSeen.sad - firstSeen.hungry).toBeGreaterThan(30 * 60);
});

test('"Send to bed" while carrying the ball drops it where he is', () => {
  const st = createState(0);
  st.needs = { fullness: 95, energy: 100, happiness: 90 };
  const sim = createSim(st, scene, 5);
  stepSim(sim, 1 / 60);
  commands.grabBall(sim, sim.ball.x, 5);
  commands.releaseBall(sim, 600, 100);
  for (let t = 0; t < 20 && sim.ballHolder !== 'dog'; t += 1 / 60) stepSim(sim, 1 / 60);
  expect(sim.ballHolder).toBe('dog');
  commands.setFocus(sim, true);
  expect(sim.ballHolder).toBe(null);
  expect(sim.ball.held).toBe(false);
  run(sim, 120, 1 / 10);
  commands.setFocus(sim, false);
  run(sim, 30, 1 / 10);
  expect(commands.grabBall(sim, sim.ball.x, 2)).toBe(true);
});
