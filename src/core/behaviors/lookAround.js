import { DURATIONS, WEIGHTS } from '../constants.js';
import { isVerySad, withB } from './helpers.js';

// Stands and turns to look one way, then the other.
export default {
  id: 'lookAround',
  weight: (ctx) => (ctx.focusMode || isVerySad(ctx) ? 0 : WEIGHTS.lookAround),
  start: (dog, ctx) => withB(dog, { t: 0, dur: ctx.rng.range(...DURATIONS.lookAround), turned: false }),
  update(dog, dt) {
    const t = dog.b.t + dt;
    let d = withB(dog, { t });
    if (!dog.b.turned && t >= dog.b.dur / 2) {
      d = withB({ ...d, facing: dog.facing === 'right' ? 'left' : 'right' }, { turned: true });
    }
    return { dog: d, done: t >= dog.b.dur };
  },
  anim: () => 'idle',
  activity: () => 'idle',
};
