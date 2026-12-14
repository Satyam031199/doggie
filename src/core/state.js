import { NEEDS } from './constants.js';
import { clamp, createNeeds } from './needs.js';

export function createState(now = Date.now()) {
  return {
    version: 1,
    needs: createNeeds(),
    dog: { x: null, facing: 'right', location: 'free', asleep: false, behavior: null },
    bowlFull: false,
    focusMode: false,
    startWithWindows: false,
    lastSeen: now,
  };
}

// Only what should survive a restart. Position and behavior are rebuilt.
export function serialize(state) {
  return JSON.stringify({
    version: 1,
    needs: { ...state.needs },
    bowlFull: !!state.bowlFull,
    focusMode: !!state.focusMode,
    startWithWindows: !!state.startWithWindows,
    lastSeen: state.lastSeen,
  });
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v) : fallback);

// Never throws. A damaged save gives a fresh dog with no away time.
export function deserialize(text, now = Date.now()) {
  const fresh = () => ({ state: createState(now), awayMs: 0 });
  let data;
  try {
    if (typeof text !== 'string') return fresh();
    data = JSON.parse(text);
  } catch {
    return fresh();
  }
  if (!isObj(data)) return fresh();

  const state = createState(now);
  const n = isObj(data.needs) ? data.needs : {};
  for (const k of Object.keys(NEEDS.initial)) state.needs[k] = num(n[k], NEEDS.initial[k]);
  state.bowlFull = data.bowlFull === true;
  state.focusMode = data.focusMode === true;
  state.startWithWindows = data.startWithWindows === true;

  let awayMs = 0;
  if (typeof data.lastSeen === 'number' && Number.isFinite(data.lastSeen)) {
    awayMs = Math.max(0, now - data.lastSeen);
    if (!Number.isFinite(awayMs)) awayMs = 0;
    state.lastSeen = data.lastSeen;
  }
  return { state, awayMs };
}
