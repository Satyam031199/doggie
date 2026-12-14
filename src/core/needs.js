import { NEEDS, RATES } from './constants.js';

export const clamp = (v, lo = NEEDS.min, hi = NEEDS.max) => Math.min(hi, Math.max(lo, v));

export function createNeeds() {
  return { ...NEEDS.initial };
}

// activity: 'idle' | 'walk' | 'run' | 'sleep' | 'eat'
export function tickNeeds(needs, dtSec, activity) {
  const dt = Math.max(0, dtSec);
  const fullness = needs.fullness - RATES.fullnessPerSec * dt;
  let energy;
  if (activity === 'sleep') energy = needs.energy + RATES.energySleepPerSec * dt;
  else {
    const mult = activity === 'run' ? RATES.energyRunMultiplier : 1;
    energy = needs.energy - RATES.energyAwakePerSec * mult * dt;
  }
  return { fullness: clamp(fullness), energy: clamp(energy), happiness: clamp(needs.happiness) };
}
