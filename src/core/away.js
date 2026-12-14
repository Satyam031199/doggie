import { AWAY, RATES, THRESHOLDS, TIMING } from './constants.js';
import { clamp } from './needs.js';

// Applies time the owner was away (PC off, asleep, or locked > 30 min).
// Gentle: fullness falls at a quarter rate and stops at "very hungry";
// happiness can't fall below "sad"; he wakes rested, in his bed.
export function applyAway(state, awayMs) {
  const sec = Math.max(0, Number.isFinite(awayMs) ? awayMs : 0) / 1000;
  const { fullness, happiness } = state.needs;
  const drop = RATES.fullnessPerSec * AWAY.fullnessRateFactor * sec;
  const fullFloor = Math.min(fullness, AWAY.fullnessFloor);
  const happyFloor = Math.min(happiness, THRESHOLDS.sad);
  return {
    ...state,
    needs: {
      fullness: clamp(Math.max(fullFloor, fullness - drop)),
      energy: 100,
      happiness: clamp(Math.max(happyFloor, happiness - drop)),
    },
    dog: { ...state.dog, location: 'bed', asleep: true, wakeInMs: AWAY.wakeInMs, behavior: null },
  };
}

const NONE = Object.freeze({ normalMs: 0, awayMs: 0 });
const normal = (ms) => ({ normalMs: ms, awayMs: 0 });
const away = (ms) => ({ normalMs: 0, awayMs: ms });

// Splits wall-clock time into normal time (the dog lives it) and away time.
export function createClock(now) {
  let last = now;
  let lockedAt = null;
  let suspendedAt = null;

  function tick(t) {
    if (lockedAt !== null || suspendedAt !== null) return { ...NONE };
    const dt = t - last;
    last = t; // a backwards jump re-anchors here, so time flows on afterwards
    if (!(dt > 0)) return { ...NONE };
    return dt > TIMING.maxNormalGapMs ? away(dt) : normal(dt);
  }

  return {
    tick,
    lock(t) {
      if (lockedAt !== null) return { ...NONE };
      const r = tick(t);
      lockedAt = t;
      return r;
    },
    unlock(t) {
      if (lockedAt === null) return { ...NONE };
      const span = Math.max(0, t - lockedAt);
      lockedAt = null;
      last = t;
      if (span === 0) return { ...NONE };
      return span > AWAY.lockThresholdMs ? away(span) : normal(span);
    },
    suspend(t) {
      if (suspendedAt !== null) return { ...NONE };
      const r = tick(t);
      suspendedAt = t;
      return r;
    },
    resume(t) {
      if (suspendedAt === null) return { ...NONE };
      const span = Math.max(0, t - suspendedAt);
      suspendedAt = null;
      last = t;
      // Time asleep while locked is already away; don't count it again at unlock.
      if (lockedAt !== null) lockedAt += span;
      return span === 0 ? { ...NONE } : away(span);
    },
  };
}
