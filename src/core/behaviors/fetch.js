import { DURATIONS, SPEED } from '../constants.js';
import { clampX, walkSpeed, walkToward, withB } from './helpers.js';

// Started by the sim when the owner throws the ball and he's willing.
// Phases: chase → pickUp → return → drop.
const halfHearted = (mood) => mood === 'sad';
const speedFor = (mood) => (halfHearted(mood) ? walkSpeed('sad') : SPEED.run);
const PICKUP_REACH = 3;
const MOUTH = 12; // the ball lands this far ahead of him on the drop

function returnTarget(ctx) {
  const { left, right } = ctx.scene.strip;
  const p = ctx.pointerX;
  return Number.isFinite(p) && p >= left && p <= right ? p : (left + right) / 2;
}

export default {
  id: 'fetch',
  weight: () => 0, // only ever started by a throw
  start: (dog, ctx) => withB(dog, { phase: 'chase', t: 0, walking: halfHearted(ctx.mood) }),
  update(dog, dt, ctx) {
    const { phase } = dog.b;
    const speed = speedFor(ctx.mood);
    if (phase === 'chase') {
      if (ctx.ballHolder === 'pointer') return { dog, done: false }; // owner grabbed it again: wait
      const r = walkToward(dog, ctx.ball.x, speed, dt, ctx.scene);
      const reached = Math.abs(r.dog.x - clampX(ctx.ball.x, ctx.scene)) <= PICKUP_REACH && ctx.ball.y < 8;
      if (!reached) return { dog: r.dog, done: false };
      return { dog: withB(r.dog, { phase: 'pickUp', t: 0 }), done: false };
    }
    if (phase === 'return') {
      const r = walkToward(dog, returnTarget(ctx), speed, dt, ctx.scene);
      if (!r.arrived) return { dog: r.dog, done: false };
      ctx.act('dropBall', { x: r.dog.x + (r.dog.facing === 'right' ? MOUTH : -MOUTH) });
      return { dog: withB(r.dog, { phase: 'drop', t: 0 }), done: false };
    }
    const t = dog.b.t + dt;
    if (phase === 'pickUp') {
      if (t < DURATIONS.pickUp) return { dog: withB(dog, { t }), done: false };
      const gone = ctx.ballHolder !== null || ctx.ball.y >= 8 ||
        Math.abs(dog.x - clampX(ctx.ball.x, ctx.scene)) > PICKUP_REACH + 4;
      if (gone) {
        return { dog: withB(dog, { phase: 'chase', t: 0 }), done: false }; // snatched away: chase again
      }
      ctx.act('pickUpBall');
      return { dog: withB(dog, { phase: 'return', t: 0 }), done: false };
    }
    return { dog: withB(dog, { t }), done: t >= DURATIONS.dropBall };
  },
  anim(dog, mood) {
    const { phase } = dog.b;
    if (phase === 'chase') return halfHearted(mood) ? 'walk' : 'run';
    if (phase === 'return') return 'carry';
    if (phase === 'pickUp') return 'sniff';
    return halfHearted(mood) ? 'sit' : 'wiggle';
  },
  activity: (dog) => (dog.b.phase === 'chase' || dog.b.phase === 'return' ? (dog.b.walking ? 'walk' : 'run') : 'idle'),
};
