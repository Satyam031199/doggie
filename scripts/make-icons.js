// Tray and installer icons from the dog's idle/content frame 0.
import { mkdirSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { buildAll } from '../src/sprites/index.js';

const a = buildAll()['idle.content'];
const src = a.frames[0];
let x0 = a.w, y0 = a.h, x1 = 0, y1 = 0;
for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) if (src[(y * a.w + x) * 4 + 3]) {
  x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
}
const side = Math.max(x1 - x0 + 1, y1 - y0 + 1);
const ox = x0 - Math.floor((side - (x1 - x0 + 1)) / 2);
const oy = y0 - Math.floor((side - (y1 - y0 + 1)) / 2);

function icon(size, file) {
  const png = new PNG({ width: size, height: size });
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sx = ox + Math.floor((x * side) / size);
    const sy = oy + Math.floor((y * side) / size);
    const d = (y * size + x) * 4;
    if (sx < 0 || sy < 0 || sx >= a.w || sy >= a.h) continue;
    const s = (sy * a.w + sx) * 4;
    for (let k = 0; k < 4; k++) png.data[d + k] = src[s + k];
  }
  writeFileSync(file, PNG.sync.write(png));
  console.log(`wrote ${file}`);
}

mkdirSync('src/assets', { recursive: true });
mkdirSync('build', { recursive: true });
icon(16, 'src/assets/tray.png');
icon(32, 'src/assets/tray@2x.png');
icon(256, 'build/icon.png');
