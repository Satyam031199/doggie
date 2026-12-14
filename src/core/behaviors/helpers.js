import { SCENE, SPEED, THRESHOLDS } from '../constants.js';

export const minX = (scene) => scene.strip.left + SCENE.dogHalfWidth;
export const maxX = (scene) => Math.max(minX(scene), scene.strip.right - SCENE.dogHalfWidth);
export const clampX = (x, scene) => Math.min(maxX(scene), Math.max(minX(scene), Number.isFinite(x) ? x : minX(scene)));

export const bedX = (scene) => clampX(scene.bed.x, scene);
export const bowlSpotX = (scene) => clampX(scene.bowl.x - SCENE.bowlStandOff, scene);

export const walkSpeed = (mood) => SPEED.walk[mood] ?? SPEED.walk.content;

// Moves the dog toward targetX. Returns { dog, arrived }.
export function walkToward(dog, targetX, speed, dtSec, scene) {
  const target = clampX(targetX, scene);
  const dx = target - dog.x;
  const step = speed * Math.max(0, dtSec);
  if (Math.abs(dx) <= step) return { dog: { ...dog, x: target }, arrived: true };
  return { dog: { ...dog, x: dog.x + Math.sign(dx) * step, facing: dx > 0 ? 'right' : 'left' }, arrived: false };
}

export const isVerySad = (ctx) => ctx.mood === 'verySad';
export const isHungry = (ctx) => ctx.needs.fullness < THRESHOLDS.hungry;

// Sets b (behavior-private state) fields.
export const withB = (dog, patch) => ({ ...dog, b: { ...dog.b, ...patch } });

// A simple timed pose: start sets b.dur, update counts down.
export function timedPose({ id, weight, durations, anim, activity = 'idle' }) {
  return {
    id,
    weight,
    start: (dog, ctx) => withB(dog, { t: 0, dur: ctx.rng.range(...durations) }),
    update(dog, dt) {
      const t = dog.b.t + dt;
      return { dog: withB(dog, { t }), done: t >= dog.b.dur };
    },
    anim: () => anim,
    activity: () => activity,
  };
}
