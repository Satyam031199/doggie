import { CARE, MOOD, RATES, SCENE } from './constants.js';
import { createRng } from './rng.js';
import { createEmitter } from './events.js';
import { tickNeeds, clamp } from './needs.js';
import { deriveMood, driftHappiness } from './mood.js';
import { createBall, clampBall, stepBall, throwBall } from './ball.js';
import { createDefaultRegistry } from './behaviors/index.js';
import { currentActivity, currentAnim, requestWake, startBehavior, stepDog } from './behaviors/engine.js';
import { bedX, clampX } from './behaviors/helpers.js';
import { applyAway } from './away.js';

const EFFECT_TTL = { heart: 1.2, sigh: 1.5, crumbs: 3 };
const MAX_STEP = 1; // seconds; longer dt is split

// The sim is one mutable object owned by the renderer. stepSim and the
// commands change it in place and return it.
export function createSim(state, scene, seed = Date.now()) {
  const events = createEmitter();
  const sim = {
    state: { ...state, needs: { ...state.needs }, dog: { ...state.dog } },
    scene,
    registry: createDefaultRegistry(),
    rng: createRng(seed),
    events,
    ball: createBall(scene.bed.x + SCENE.ballRestOffset),
    ballHolder: null, // null | 'pointer' | 'dog'
    pointerX: null,
    recentPlaySec: 0,
    mealGlowSec: 0,
    petCooldownSec: 0,
    effects: [],
    time: 0,
  };
  sim.ball = clampBall(sim.ball, scene.strip);
  const dog = sim.state.dog;
  dog.x = dog.x === null || dog.x === undefined ? bedX(scene) : clampX(dog.x, scene);
  if (dog.location === 'bed') dog.x = bedX(scene);

  events.on('petted', () => addEffect(sim, 'heart'));
  events.on('sigh', () => addEffect(sim, 'sigh'));

  // Start already asleep after time away, or in focus mode.
  if (sim.state.focusMode) begin(sim, 'focusSleep');
  else if (dog.asleep) begin(sim, 'sleep');
  return sim;
}

function addEffect(sim, name) {
  sim.effects.push({ name, x: sim.state.dog.x, facing: sim.state.dog.facing, age: 0, ttl: EFFECT_TTL[name] });
}

function context(sim) {
  const { state } = sim;
  return {
    needs: state.needs,
    mood: deriveMood(state.needs, state.dog.asleep),
    scene: sim.scene,
    ball: sim.ball,
    ballHolder: sim.ballHolder,
    bowlFull: state.bowlFull,
    focusMode: state.focusMode,
    pointerX: sim.pointerX,
    rng: sim.rng,
    emit: sim.events.emit,
    act: (name, payload) => act(sim, name, payload),
  };
}

// Side effects behaviors ask for (they only return the dog themselves).
function act(sim, name, payload) {
  const { state } = sim;
  if (name === 'pickUpBall') {
    sim.ballHolder = 'dog';
    sim.ball = { ...sim.ball, x: state.dog.x, y: 0, vx: 0, vy: 0, held: true, atRest: false };
  }
  if (name === 'dropBall') {
    sim.ballHolder = null;
    sim.ball = clampBall({ x: payload?.x ?? state.dog.x, y: 0, vx: 0, vy: 0, held: false, atRest: true }, sim.scene.strip);
    state.needs = {
      ...state.needs,
      happiness: clamp(state.needs.happiness + CARE.fetchHappiness),
      energy: clamp(state.needs.energy - CARE.fetchEnergy),
    };
    sim.recentPlaySec += CARE.fetchPlaySec;
    sim.events.emit('fetched', { x: state.dog.x });
  }
  if (name === 'startEating') addEffect(sim, 'crumbs');
  if (name === 'finishMeal') {
    state.needs = { ...state.needs, fullness: 100 };
    state.bowlFull = false;
    sim.mealGlowSec = RATES.mealGlowSec;
    sim.events.emit('ate', { x: state.dog.x });
  }
}

function begin(sim, id) {
  if (id !== 'fetch' && sim.ballHolder === 'dog') dropHeldBall(sim);
  const beh = sim.registry.get(id);
  sim.state.dog = startBehavior(beh, sim.state.dog, context(sim));
}

function dropHeldBall(sim) {
  sim.ballHolder = null;
  sim.ball = clampBall({ x: sim.state.dog.x, y: 0, vx: 0, vy: 0, held: false, atRest: true }, sim.scene.strip);
}

export const simMood = (sim) => deriveMood(sim.state.needs, sim.state.dog.asleep);
export const simAnim = (sim) => currentAnim(sim.state.dog, sim.registry, simMood(sim));

function stepOnce(sim, dt) {
  const { state } = sim;
  const ctx = context(sim);
  state.dog = stepDog(state.dog, dt, sim.registry, ctx);

  const activity = currentActivity(state.dog, sim.registry);
  const rate = sim.mealGlowSec > 0 ? RATES.mealGlowDriftPerSec : RATES.happinessDriftPerSec;
  state.needs = driftHappiness(tickNeeds(state.needs, dt, activity), dt, sim.recentPlaySec, rate);
  sim.mealGlowSec = Math.max(0, sim.mealGlowSec - dt);
  sim.recentPlaySec *= Math.exp(-dt * RATES.recentPlayDecayPerSec);
  sim.petCooldownSec = Math.max(0, sim.petCooldownSec - dt);

  const mood = simMood(sim);
  if ((mood === 'sad' || mood === 'verySad') && sim.rng.next() < MOOD.sighChancePerSec * dt) {
    sim.events.emit('sigh', { x: state.dog.x });
  }

  if (sim.ballHolder === 'dog' && state.dog.behavior !== 'fetch') dropHeldBall(sim);
  if (sim.ballHolder === 'dog') sim.ball = { ...sim.ball, x: state.dog.x, y: 0, vx: 0, vy: 0 };
  else if (sim.ballHolder === null) sim.ball = stepBall(sim.ball, dt, sim.scene.strip);

  for (const e of sim.effects) e.age += dt;
  sim.effects = sim.effects.filter((e) => e.age < e.ttl);
  sim.time += dt;
}

export function stepSim(sim, dtSec) {
  let remaining = Number.isFinite(dtSec) ? Math.max(0, dtSec) : 0;
  while (remaining > 1e-9) {
    const dt = Math.min(MAX_STEP, remaining);
    stepOnce(sim, dt);
    remaining -= dt;
  }
  return sim;
}

const busyEating = (dog) => dog.behavior === 'eat' && dog.b?.phase === 'eat';

// A thrown ball: a willing dog fetches; a very sad one only looks at it.
function reactToThrow(sim) {
  const { state } = sim;
  const d = state.dog;
  if (d.asleep || state.focusMode || busyEating(d) || d.behavior === 'focusSleep') return;
  const mood = simMood(sim);
  if (mood === 'verySad') {
    state.dog = { ...d, facing: sim.ball.x < d.x ? 'left' : 'right' };
    return;
  }
  if (d.behavior === 'fetch' && d.b?.phase === 'chase') return;
  begin(sim, 'fetch');
}

export const commands = {
  feed(sim) {
    const { state } = sim;
    if (state.bowlFull || busyEating(state.dog)) return false;
    state.bowlFull = true;
    sim.events.emit('fed', {});
    // Awake and free: he notices right away. Asleep: it waits for him.
    const d = state.dog;
    const busy = d.asleep || state.focusMode || d.behavior === 'eat' || d.behavior === 'fetch';
    if (!busy && sim.registry.get('eat').weight(context(sim)) > 0) begin(sim, 'eat');
    return true;
  },

  pet(sim) {
    const { state } = sim;
    if (sim.petCooldownSec > 0 || state.dog.asleep) return false;
    sim.petCooldownSec = CARE.petCooldownSec;
    state.needs = { ...state.needs, happiness: clamp(state.needs.happiness + CARE.petHappiness) };
    sim.events.emit('petted', { x: state.dog.x });
    const b = state.dog.behavior;
    if (b !== 'eat' && b !== 'fetch' && b !== 'focusSleep') begin(sim, 'petReaction');
    return true;
  },

  setFocus(sim, on) {
    const { state } = sim;
    const was = state.focusMode;
    state.focusMode = !!on;
    if (on && !was && state.dog.behavior !== 'focusSleep') begin(sim, 'focusSleep');
    if (!on && was && state.dog.asleep) state.dog = requestWake(state.dog);
  },

  grabBall(sim, x, y) {
    if (sim.ballHolder === 'dog') return false;
    sim.ballHolder = 'pointer';
    sim.ball = clampBall({ ...sim.ball, x, y, vx: 0, vy: 0, held: true, atRest: false }, sim.scene.strip);
    return true;
  },

  moveBall(sim, x, y) {
    if (sim.ballHolder !== 'pointer') return false;
    sim.ball = clampBall({ ...sim.ball, x, y }, sim.scene.strip);
    return true;
  },

  releaseBall(sim, vx, vy) {
    if (sim.ballHolder !== 'pointer') return false;
    sim.ballHolder = null;
    sim.ball = throwBall({ ...sim.ball, held: false }, vx, vy);
    reactToThrow(sim);
    return true;
  },

  // Time away (PC asleep, locked > 30 min, app closed): applied gently.
  returnFromAway(sim, awayMs) {
    if (!(awayMs > 0)) return;
    sim.state = applyAway(sim.state, awayMs);
    sim.state.dog.x = bedX(sim.scene);
    if (sim.ballHolder !== null) {
      sim.ballHolder = null;
      sim.ball = createBall(sim.scene.bed.x + SCENE.ballRestOffset);
      sim.ball = clampBall(sim.ball, sim.scene.strip);
    }
    sim.effects = [];
    begin(sim, sim.state.focusMode ? 'focusSleep' : 'sleep');
  },

  setPointer(sim, x) {
    sim.pointerX = Number.isFinite(x) ? x : null;
  },
};
