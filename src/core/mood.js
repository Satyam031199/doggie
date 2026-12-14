import { MOOD, RATES, THRESHOLDS } from './constants.js';
import { clamp } from './needs.js';

export function happinessTarget(needs, recentPlaySec = 0) {
  const play = Math.min(MOOD.playBonusMax, Math.max(0, recentPlaySec) * MOOD.playBonusPerSec);
  return clamp(MOOD.targetBase + MOOD.targetPerFullness * needs.fullness + play);
}

// Moves happiness toward its target at no more than maxRate per second.
export function driftHappiness(needs, dtSec, recentPlaySec = 0, maxRate = RATES.happinessDriftPerSec) {
  const target = happinessTarget(needs, recentPlaySec);
  const step = maxRate * Math.max(0, dtSec);
  const diff = target - needs.happiness;
  const happiness = Math.abs(diff) <= step ? target : needs.happiness + Math.sign(diff) * step;
  return { ...needs, happiness: clamp(happiness) };
}

export function deriveMood(needs, isAsleep) {
  if (isAsleep) return 'asleep';
  if (needs.happiness < THRESHOLDS.verySad) return 'verySad';
  if (needs.happiness < THRESHOLDS.sad) return 'sad';
  if (needs.fullness < THRESHOLDS.hungry) return 'hungry';
  if (needs.energy < THRESHOLDS.sleepy) return 'sleepy';
  if (needs.happiness >= THRESHOLDS.happy) return 'happy';
  return 'content';
}
