import { MOOD, RATES, THRESHOLDS } from './constants.js';
import { clamp } from './needs.js';

function piecewise(points, x) {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x0, y0] = points[i - 1];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return points[points.length - 1][1];
}

export function happinessTarget(needs, recentPlaySec = 0) {
  const play = Math.min(MOOD.playBonusMax, Math.max(0, recentPlaySec) * MOOD.playBonusPerSec);
  return clamp(piecewise(MOOD.targetByFullness, needs.fullness) + play);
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
