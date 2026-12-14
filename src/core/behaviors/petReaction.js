import { DURATIONS } from '../constants.js';
import { withB } from './helpers.js';

// Petted: looks up at you and wags. Only ever started by the pet command.
export default {
  id: 'petReaction',
  weight: () => 0,
  start: (dog) => withB(dog, { t: 0, dur: DURATIONS.petReaction }),
  update(dog, dt) {
    const t = dog.b.t + dt;
    return { dog: withB(dog, { t }), done: t >= dog.b.dur };
  },
  anim: () => 'lookUp',
  activity: () => 'idle',
};
