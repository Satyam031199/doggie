import { DURATIONS, WEIGHTS } from '../constants.js';
import { bowlSpotX, isVerySad, walkSpeed, walkToward, withB } from './helpers.js';

// Lies down where he is. A very sad dog first goes to lie by his bowl.
export default {
  id: 'lieDown',
  weight: (ctx) => (ctx.focusMode ? 0 : isVerySad(ctx) ? WEIGHTS.lieDownVerySad : WEIGHTS.lieDown),
  start: (dog, ctx) =>
    withB(dog, {
      t: 0,
      dur: ctx.rng.range(...DURATIONS.lieDown),
      target: isVerySad(ctx) ? bowlSpotX(ctx.scene) : null,
    }),
  update(dog, dt, ctx) {
    if (dog.b.target !== null) {
      const r = walkToward(dog, dog.b.target, walkSpeed(ctx.mood), dt, ctx.scene);
      let d = r.dog;
      if (r.arrived) d = withB({ ...d, facing: 'right' }, { target: null });
      return { dog: d, done: false };
    }
    const t = dog.b.t + dt;
    return { dog: withB(dog, { t }), done: t >= dog.b.dur };
  },
  anim: (dog) => (dog.b.target !== null ? 'walk' : 'lie'),
  activity: (dog) => (dog.b.target !== null ? 'walk' : 'idle'),
};
