import { clampX } from './helpers.js';

export function createRegistry() {
  const list = [];
  const byId = new Map();
  return {
    register(behavior) {
      if (byId.has(behavior.id)) throw new Error(`duplicate behavior ${behavior.id}`);
      list.push(behavior);
      byId.set(behavior.id, behavior);
    },
    all: () => [...list],
    get: (id) => byId.get(id),
  };
}

export function pickBehavior(registry, ctx) {
  const entries = registry.all().map((b) => [b, b.weight(ctx)]);
  return ctx.rng.pick(entries) ?? registry.all()[0];
}

export function startBehavior(behavior, dog, ctx) {
  const d = { ...dog, x: clampX(dog.x, ctx.scene), behavior: behavior.id, b: {}, wakeRequested: false };
  return behavior.start(d, ctx);
}

export const requestWake = (dog) => ({ ...dog, wakeRequested: true });

// Runs the current behavior; when it finishes, starts the next one.
export function stepDog(dog, dtSec, registry, ctx) {
  let d = dog;
  let current = d.behavior ? registry.get(d.behavior) : null;
  if (!current) {
    current = pickBehavior(registry, ctx);
    d = startBehavior(current, d, ctx);
  }
  const { dog: next, done } = current.update(d, dtSec, ctx);
  d = { ...next, x: clampX(next.x, ctx.scene) };
  if (done) {
    const following = pickBehavior(registry, ctx);
    d = startBehavior(following, { ...d, asleep: false }, ctx);
  }
  return d;
}

export function currentAnim(dog, registry, mood) {
  const b = dog.behavior && registry.get(dog.behavior);
  return b ? b.anim(dog, mood) : 'idle';
}

export function currentActivity(dog, registry) {
  const b = dog.behavior && registry.get(dog.behavior);
  return b ? b.activity(dog) : 'idle';
}
