import { DURATIONS, THRESHOLDS, WEIGHTS } from '../constants.js';
import { bowlSpotX, walkSpeed, walkToward, withB } from './helpers.js';

// Food in the bowl: trots over and eats, then a happy wiggle.
// A full dog only sniffs it and wanders off; the food stays.
// Phases: walk → eat → wiggle | walk → sniff.
export default {
  id: 'eat',
  weight(ctx) {
    if (ctx.focusMode || !ctx.bowlFull) return 0;
    return ctx.needs.fullness <= THRESHOLDS.full ? WEIGHTS.eatHungry : WEIGHTS.sniffFullBowl;
  },
  start: (dog) => withB(dog, { phase: 'walk', t: 0 }),
  update(dog, dt, ctx) {
    const { phase } = dog.b;
    if (phase === 'walk') {
      const speed = Math.max(walkSpeed(ctx.mood), walkSpeed('content'));
      const r = walkToward(dog, bowlSpotX(ctx.scene), speed, dt, ctx.scene);
      if (!r.arrived) return { dog: r.dog, done: false };
      if (!ctx.bowlFull) return { dog: r.dog, done: true };
      const next = ctx.needs.fullness > THRESHOLDS.full ? 'sniff' : 'eat';
      if (next === 'eat') ctx.act('startEating');
      return { dog: withB({ ...r.dog, facing: 'right' }, { phase: next, t: 0 }), done: false };
    }
    const t = dog.b.t + dt;
    if (phase === 'eat') {
      if (t < DURATIONS.eat) return { dog: withB(dog, { t }), done: false };
      ctx.act('finishMeal');
      return { dog: withB(dog, { phase: 'wiggle', t: 0 }), done: false };
    }
    const dur = phase === 'wiggle' ? DURATIONS.wiggle : DURATIONS.sniffBowl;
    return { dog: withB(dog, { t }), done: t >= dur };
  },
  anim: (dog) => ({ walk: 'walk', eat: 'eat', wiggle: 'wiggle', sniff: 'sniff' })[dog.b.phase],
  activity: (dog) => ({ walk: 'walk', eat: 'eat' })[dog.b.phase] ?? 'idle',
};
