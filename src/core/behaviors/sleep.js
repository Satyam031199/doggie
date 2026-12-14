import { DURATIONS, THRESHOLDS, WEIGHTS } from '../constants.js';
import { bedX, walkSpeed, walkToward, withB } from './helpers.js';

// Tired: walks to bed, yawns, sleeps. Wakes when rested (never before his
// minimum nap), after 25 min at most, or when woken.
// Phases: walk → yawn → asleep → stretch.
export default {
  id: 'sleep',
  weight(ctx) {
    if (ctx.focusMode) return 0;
    if (ctx.needs.energy < THRESHOLDS.sleepy) return WEIGHTS.sleepSleepy;
    if (ctx.needs.energy < WEIGHTS.tiredEnergy) return WEIGHTS.sleepTired;
    return 0;
  },
  start(dog, ctx) {
    const minSec = ctx.rng.range(...DURATIONS.sleepMinMin) * 60;
    // Returning from away: already asleep in bed, wakes after wakeInMs.
    if (dog.asleep && Number.isFinite(dog.wakeInMs)) {
      const s = dog.wakeInMs / 1000;
      return withB({ ...dog, x: bedX(ctx.scene), location: 'bed', wakeInMs: undefined },
        { phase: 'asleep', t: 0, minSec: s, maxSec: s });
    }
    return withB(dog, { phase: 'walk', t: 0, minSec, maxSec: DURATIONS.sleepMaxMin * 60 });
  },
  update(dog, dt, ctx) {
    const { phase } = dog.b;
    if (phase === 'walk') {
      const r = walkToward(dog, bedX(ctx.scene), walkSpeed('sleepy'), dt, ctx.scene);
      const d = r.arrived ? withB({ ...r.dog, location: 'bed' }, { phase: 'yawn', t: 0 }) : r.dog;
      return { dog: d, done: false };
    }
    const t = dog.b.t + dt;
    if (phase === 'yawn') {
      if (t < DURATIONS.yawn) return { dog: withB(dog, { t }), done: false };
      ctx.emit('fellAsleep', { x: dog.x });
      return { dog: withB({ ...dog, asleep: true }, { phase: 'asleep', t: 0 }), done: false };
    }
    if (phase === 'asleep') {
      const rested = ctx.needs.energy >= 100 && t >= dog.b.minSec;
      if (dog.wakeRequested || rested || t >= dog.b.maxSec) {
        ctx.emit('woke', { x: dog.x });
        return { dog: withB({ ...dog, asleep: false, wakeRequested: false }, { phase: 'stretch', t: 0 }), done: false };
      }
      return { dog: withB(dog, { t }), done: false };
    }
    // stretch
    return { dog: withB({ ...dog, location: t >= DURATIONS.wakeStretch ? 'free' : dog.location }, { t }), done: t >= DURATIONS.wakeStretch };
  },
  anim: (dog) => ({ walk: 'walk', yawn: 'yawn', asleep: 'sleep', stretch: 'yawn' })[dog.b.phase],
  activity: (dog) => (dog.b.phase === 'asleep' ? 'sleep' : dog.b.phase === 'walk' ? 'walk' : 'idle'),
};
