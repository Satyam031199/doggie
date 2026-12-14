import { PALETTE } from './palette.js';

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const RGB = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, v ? hexToRgb(v) : null]));

// A frame is an array of h strings of w palette characters.
export function parseFrame(rows, w, h) {
  if (rows.length !== h) throw new Error(`frame has ${rows.length} rows, expected ${h}`);
  const out = new Uint8ClampedArray(w * h * 4);
  rows.forEach((row, y) => {
    if (row.length !== w) throw new Error(`row ${y} has ${row.length} chars, expected ${w}`);
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (!(ch in RGB)) throw new Error(`unknown palette char ${JSON.stringify(ch)}`);
      const c = RGB[ch];
      if (!c) continue;
      const i = (y * w + x) * 4;
      out[i] = c[0]; out[i + 1] = c[1]; out[i + 2] = c[2]; out[i + 3] = 255;
    }
  });
  return out;
}

// defs: { name: { frames: string[][], w, h, fps, loop } }
export function buildAnimations(defs) {
  const out = {};
  for (const [name, d] of Object.entries(defs)) {
    out[name] = { frames: d.frames.map((f) => parseFrame(f, d.w, d.h)), w: d.w, h: d.h, fps: d.fps, loop: d.loop };
  }
  return out;
}

// Mood variants are stored as "walk.sad"; shared animations as "sit".
const MOOD_SET = { happy: 'happy', content: 'content', hungry: 'hungry', sad: 'sad', verySad: 'verySad', sleepy: 'content', asleep: 'content' };
export function animKey(anims, name, mood) {
  const m = MOOD_SET[mood] ?? 'content';
  if (anims[`${name}.${m}`]) return `${name}.${m}`;
  if (anims[name]) return name;
  if (anims[`${name}.content`]) return `${name}.content`;
  return null;
}
