// Renders every animation as a row of frames at 4× into sheet.png for review.
import { writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { buildAnimations } from '../src/sprites/format.js';
import { allDefs } from '../src/sprites/index.js';

const SCALE = 4;
const PAD = 4;
const CELL = 32 * SCALE + PAD;
const LABEL = 0; // labels go to the console (pngjs has no text)

const anims = buildAnimations(allDefs());
const names = Object.keys(anims);
const cols = Math.max(...names.map((n) => anims[n].frames.length));
const png = new PNG({ width: LABEL + cols * CELL + PAD, height: names.length * CELL + PAD });

// light checker so transparent pixels are visible
for (let y = 0; y < png.height; y++) {
  for (let x = 0; x < png.width; x++) {
    const i = (y * png.width + x) * 4;
    const v = ((x >> 3) + (y >> 3)) % 2 ? 238 : 226;
    png.data[i] = v; png.data[i + 1] = v; png.data[i + 2] = v; png.data[i + 3] = 255;
  }
}

names.forEach((name, row) => {
  const a = anims[name];
  a.frames.forEach((f, col) => {
    const ox = LABEL + PAD + col * CELL + Math.floor((32 - a.w) / 2) * SCALE;
    const oy = PAD + row * CELL + (32 - a.h) * SCALE;
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
      const s = (y * a.w + x) * 4;
      if (f[s + 3] === 0) continue;
      for (let dy = 0; dy < SCALE; dy++) for (let dx = 0; dx < SCALE; dx++) {
        const d = ((oy + y * SCALE + dy) * png.width + ox + x * SCALE + dx) * 4;
        png.data[d] = f[s]; png.data[d + 1] = f[s + 1]; png.data[d + 2] = f[s + 2]; png.data[d + 3] = 255;
      }
    }
  });
  console.log(`row ${String(row + 1).padStart(2)}: ${name} (${a.frames.length} frames, ${a.fps} fps)`);
});

const out = process.argv[2] ?? 'sheet.png';
writeFileSync(out, PNG.sync.write(png));
console.log(`wrote ${out} (${png.width}×${png.height})`);
