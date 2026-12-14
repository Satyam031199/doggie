import { animKey } from '../sprites/format.js';
import { simAnim, simMood } from '../core/sim.js';

const BED_LIFT = 3; // native px: lying on the cushion, not the floor
const ON_BED_ANIMS = new Set(['sleep', 'lie', 'yawn']);

// What to draw, in order, in device pixels relative to the window.
// Pure, so it can be tested without a canvas.
export function drawList(sim, scene, anims, timeMs) {
  const list = [];
  const s = scene.scale;
  const add = (key, xNative, yNative, { flip = false, layer = key, frame = null } = {}) => {
    const a = anims[key];
    if (!a) return;
    const f = frame ?? Math.floor((timeMs * a.fps) / 1000) % a.frames.length;
    const left = xNative - Math.floor(a.w / 2);
    list.push({
      key, layer, frame: f, flip,
      x: Math.round(scene.offsetXDev + left * s),
      y: Math.round(scene.floorDev - (yNative + a.h) * s),
      w: a.w * s,
      h: a.h * s,
    });
  };

  const { dog } = sim.state;
  add('bed', scene.bed.x, 0);
  add(sim.state.bowlFull ? 'bowlFull' : 'bowlEmpty', scene.bowl.x, 0, { layer: 'bowl' });

  const name = simAnim(sim);
  const key = animKey(anims, name, simMood(sim)) ?? 'idle.content';
  const onBed = dog.location === 'bed' && Math.abs(dog.x - scene.bed.x) < 2 && ON_BED_ANIMS.has(name);
  const dogY = onBed ? BED_LIFT : 0;
  add(key, Math.round(dog.x), dogY, { flip: dog.facing === 'left', layer: 'dog' });

  if (sim.ballHolder !== 'dog') add('ball', Math.round(sim.ball.x), Math.round(sim.ball.y), { layer: 'ball' });

  // effects
  const dir = dog.facing === 'left' ? -1 : 1;
  if (dog.asleep) {
    const phase = (timeMs / 1000) % 2; // a z rises every 2 s
    add('z', Math.round(dog.x + dir * 8 + phase * 2 * dir), Math.round(dogY + 14 + phase * 5), { frame: 0 });
  }
  for (const e of sim.effects) {
    const ed = e.facing === 'left' ? -1 : 1;
    if (e.name === 'heart') add('heart', Math.round(dog.x + ed * 9), Math.round(22 + e.age * 8), { frame: 0 });
    if (e.name === 'sigh') add('sigh', Math.round(dog.x + ed * 17), Math.round(10 + e.age * 4));
    if (e.name === 'crumbs') add('crumbs', Math.round(scene.bowl.x - ed * 2), 0);
  }
  return list;
}

// Per-frame canvases, built once from the RGBA frames.
export function createSpriteCache(anims, makeCanvas) {
  const cache = new Map();
  return (key, frame) => {
    const id = `${key}#${frame}`;
    if (!cache.has(id)) {
      const a = anims[key];
      const c = makeCanvas(a.w, a.h);
      const g = c.getContext('2d');
      g.putImageData(new ImageData(a.frames[frame], a.w, a.h), 0, 0);
      cache.set(id, c);
    }
    return cache.get(id);
  };
}

export function render(ctx, list, sprite) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const d of list) {
    const img = sprite(d.key, d.frame);
    if (d.flip) {
      ctx.save();
      ctx.translate(d.x + d.w, d.y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, d.w, d.h);
      ctx.restore();
    } else {
      ctx.drawImage(img, d.x, d.y, d.w, d.h);
    }
  }
}

// A cheap fingerprint so the canvas is only redrawn when something changed.
export const signature = (list) => list.map((d) => `${d.key}${d.frame}${d.x},${d.y}${d.flip ? 'f' : ''}`).join('|');
