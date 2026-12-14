import { DURATIONS, WEIGHTS } from '../constants.js';
import { isVerySad, maxX, minX, walkSpeed, walkToward, withB } from './helpers.js';

export default {
  id: 'wander',
  weight: (ctx) => (ctx.focusMode ? 0 : isVerySad(ctx) ? WEIGHTS.wanderVerySad : WEIGHTS.wander),
  start: (dog, ctx) =>
    withB(dog, {
      target: ctx.rng.range(minX(ctx.scene), maxX(ctx.scene)),
      pause: ctx.rng.range(...DURATIONS.wanderPause),
      arrived: false,
    }),
  update(dog, dt, ctx) {
    if (dog.b.arrived) {
      const pause = dog.b.pause - dt;
      return { dog: withB(dog, { pause }), done: pause <= 0 };
    }
    const r = walkToward(dog, dog.b.target, walkSpeed(ctx.mood), dt, ctx.scene);
    return { dog: withB(r.dog, { arrived: r.arrived }), done: r.arrived && dog.b.pause <= 0 };
  },
  anim: (dog) => (dog.b.arrived ? 'idle' : 'walk'),
  activity: (dog) => (dog.b.arrived ? 'idle' : 'walk'),
};
