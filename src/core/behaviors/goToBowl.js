import { DURATIONS, WEIGHTS } from '../constants.js';
import { bowlSpotX, isHungry, isVerySad, walkSpeed, walkToward, withB } from './helpers.js';

// Hungry: walks to his bowl, sits and looks at it, then looks up at you.
export default {
  id: 'goToBowl',
  weight(ctx) {
    if (ctx.focusMode || ctx.bowlFull || isVerySad(ctx) || !isHungry(ctx)) return 0;
    return ctx.mood === 'hungry' ? WEIGHTS.goToBowlHungry : WEIGHTS.goToBowlSadHungry;
  },
  start: (dog, ctx) =>
    withB(dog, {
      phase: 'walk',
      t: 0,
      stare: ctx.rng.range(...DURATIONS.bowlStare),
      look: ctx.rng.range(...DURATIONS.bowlLookUp),
    }),
  update(dog, dt, ctx) {
    const { phase } = dog.b;
    if (phase === 'walk') {
      const r = walkToward(dog, bowlSpotX(ctx.scene), walkSpeed(ctx.mood), dt, ctx.scene);
      const d = r.arrived ? withB({ ...r.dog, facing: 'right' }, { phase: 'stare', t: 0 }) : r.dog;
      return { dog: d, done: false };
    }
    const t = dog.b.t + dt;
    if (phase === 'stare') {
      return { dog: withB(dog, t >= dog.b.stare ? { phase: 'look', t: 0 } : { t }), done: false };
    }
    return { dog: withB(dog, { t }), done: t >= dog.b.look };
  },
  anim: (dog) => ({ walk: 'walk', stare: 'sit', look: 'lookUp' })[dog.b.phase],
  activity: (dog) => (dog.b.phase === 'walk' ? 'walk' : 'idle'),
};

