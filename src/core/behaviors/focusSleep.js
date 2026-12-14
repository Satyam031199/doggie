import { DURATIONS, WEIGHTS } from '../constants.js';
import { bedX, walkSpeed, walkToward, withB } from './helpers.js';

// Focus mode ("Send to bed"): walks to bed and sleeps until focus is off.
export default {
  id: 'focusSleep',
  weight: (ctx) => (ctx.focusMode ? WEIGHTS.focus : 0),
  start(dog, ctx) {
    if (dog.asleep) return withB({ ...dog, x: bedX(ctx.scene), location: 'bed' }, { phase: 'asleep', t: 0 });
    return withB(dog, { phase: 'walk', t: 0 });
  },
  update(dog, dt, ctx) {
    const { phase } = dog.b;
    if (phase === 'walk') {
      if (!ctx.focusMode) return { dog, done: true };
      const r = walkToward(dog, bedX(ctx.scene), walkSpeed('content'), dt, ctx.scene);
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
      if (ctx.focusMode && !dog.wakeRequested) return { dog: withB(dog, { t }), done: false };
      ctx.emit('woke', { x: dog.x });
      return { dog: withB({ ...dog, asleep: false, wakeRequested: false }, { phase: 'stretch', t: 0 }), done: false };
    }
    return { dog: withB({ ...dog, location: 'free' }, { t }), done: t >= DURATIONS.wakeStretch };
  },
  anim: (dog) => ({ walk: 'walk', yawn: 'yawn', asleep: 'sleep', stretch: 'yawn' })[dog.b.phase],
  activity: (dog) => (dog.b.phase === 'asleep' ? 'sleep' : dog.b.phase === 'walk' ? 'walk' : 'idle'),
};
