// Every tuning number for Desktop Dog lives here.
// Units: needs are 0–100, rates are per second, distances are native pixels.

export const NEEDS = {
  min: 0,
  max: 100,
  initial: { fullness: 100, energy: 100, happiness: 60 },
};

export const THRESHOLDS = {
  hungry: 40, // fullness below this → hungry
  veryHungry: 15, // fullness below this → very hungry
  sleepy: 25, // energy below this → sleepy
  sad: 35, // happiness below this → sad
  verySad: 15, // happiness below this → very sad
  happy: 70, // happiness at or above this (and not hungry) → happy
  full: 90, // fullness above this → not interested in food
};

export const RATES = {
  // 100 → 40 in 3 h of awake PC time (and < 15 by about 4.6 h).
  fullnessPerSec: 60 / (3 * 3600),
  // A full dog reaches THRESHOLDS.sleepy (25) in about 67 min awake.
  energyAwakePerSec: 75 / (67 * 60),
  energyRunMultiplier: 3,
  // 25 → 100 in about 15 min asleep.
  energySleepPerSec: 75 / (15 * 60),
  // Happiness drifts toward its target at most this fast.
  happinessDriftPerSec: 0.05,
  // For a minute after eating he perks up faster (spec: "about a minute").
  mealGlowSec: 60,
  mealGlowDriftPerSec: 0.4,
  // Recent play decays so its lift fades over ~10 min.
  recentPlayDecayPerSec: 1 / 600,
};

export const MOOD = {
  // happinessTarget = piecewise-linear in fullness + play bonus.
  // [fullness, target]: hungry (fullness < 40) still reads content-ish (50),
  // sad sets in near fullness 25, very sad only when nearly empty.
  targetByFullness: [[0, 5], [15, 25], [40, 50], [100, 80]],
  playBonusMax: 20,
  playBonusPerSec: 0.1, // each second of recent play adds this much (capped)
  // Sad dogs sigh now and then.
  sighChancePerSec: 1 / 40,
};

export const AWAY = {
  fullnessRateFactor: 0.25,
  fullnessFloor: 10,
  lockThresholdMs: 30 * 60 * 1000,
  wakeInMs: 3000,
};

export const TIMING = {
  maxNormalGapMs: 60000,
  saveEveryMs: 60000,
  stepMs: 1000 / 60,
  maxStepsPerFrame: 30,
  sleepFps: 2,
};

// Behavior pick weights (relative). 0 = never.
export const WEIGHTS = {
  wander: 3, wanderVerySad: 1.5, sit: 2, lieDown: 1.5, lieDownVerySad: 6,
  sniff: 1.5, scratch: 1, lookAround: 1.5,
  sleepSleepy: 40, sleepTired: 2, tiredEnergy: 40,
  goToBowlHungry: 12, goToBowlSadHungry: 4,
  eatHungry: 1000, // a full bowl and room for it beats everything
  sniffFullBowl: 0.5, // a full dog now and then checks the food
  focus: 1e6,
};

export const SPEED = {
  walk: { happy: 60, content: 45, hungry: 40, sad: 25, verySad: 18, sleepy: 35 },
  run: 140,
};

// Behavior durations in seconds, [min, max] for rng.range.
export const DURATIONS = {
  sit: [4, 12],
  lieDown: [10, 30],
  sniff: [2, 5],
  scratch: [1.5, 3.5],
  lookAround: [2, 6],
  wanderPause: [0, 1.5],
  bowlStare: [3, 6],
  bowlLookUp: [1.5, 3],
  sleepMinMin: [10, 14], // minutes: earliest he may wake once rested
  sleepMaxMin: 25, // minutes: never sleeps longer than this
  yawn: 1.2,
  eat: 3,
  wiggle: 1.2,
  sniffBowl: 1.5,
  petReaction: 1.5,
  dropBall: 0.6,
  pickUp: 0.4,
  wakeStretch: 1.0,
};

export const CARE = {
  petHappiness: 5,
  petCooldownSec: 10,
  fetchHappiness: 4,
  fetchEnergy: 3,
  fetchPlaySec: 60,
  arriveDist: 2,
};

export const BALL = {
  radius: 3,
  maxSpeed: 2000,
  gravity: 1500,
  restitution: 0.55,
  rollFriction: 400, // px/s² while rolling on the floor
  restSpeed: 5,
  maxDt: 1 / 30,
};

export const SCENE = {
  stripHeight: 48,
  homeInset: 24, // bed from the left, bowl from the right
  ballRestOffset: 26, // ball rests this far right of the bed
  dogHalfWidth: 16, // the dog's x is kept this far inside the strip ends
  bowlStandOff: 14, // he stands this far left of the bowl to eat or stare
};

export const RENDER = {
  nativeSize: 32,
  baseScale: 3,
  animFps: 12,
  // Hit boxes relative to each sprite's anchor (bottom-centre), native px.
  // {x0, x1} horizontal span around the anchor; {y0, y1} above the floor.
  hitBoxes: {
    dog: { x0: -16, x1: 14, y0: 0, y1: 21 },
    ball: { x0: -4, x1: 4, y0: 0, y1: 7 },
    bowl: { x0: -9, x1: 9, y0: 0, y1: 7 },
    bed: { x0: -16, x1: 15, y0: 0, y1: 9 },
  },
};
