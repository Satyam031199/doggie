import { RENDER, SCENE } from './constants.js';
import { clampBall } from './ball.js';
import { clampX } from './behaviors/helpers.js';

const finite = (v, d) => (Number.isFinite(v) ? v : d);

// Device pixels per native pixel: 3 at 100% scaling, same apparent size at any.
export function pixelScale(devicePixelRatio) {
  return Math.max(1, Math.round(RENDER.baseScale * finite(devicePixelRatio, 1)));
}

// workAreaDip: the primary display's work area in DIPs (Electron's
// screen.getPrimaryDisplay().workArea). The overlay window covers it exactly,
// so device-pixel positions here are relative to the window.
export function layoutScene(workAreaDip, dpr) {
  const ratio = finite(dpr, 1) > 0 ? finite(dpr, 1) : 1;
  const area = {
    x: finite(workAreaDip?.x, 0),
    y: finite(workAreaDip?.y, 0),
    width: Math.max(1, finite(workAreaDip?.width, 1)),
    height: Math.max(1, finite(workAreaDip?.height, 1)),
  };
  const scale = pixelScale(ratio);
  const widthDev = Math.round(area.width * ratio);
  const right = Math.max(1, Math.floor(widthDev / scale));
  const bedX = Math.min(SCENE.homeInset, right / 4);
  const bowlX = Math.max(right - SCENE.homeInset, (right * 3) / 4);
  return {
    area,
    dpr: ratio,
    scale,
    strip: { left: 0, right, top: SCENE.stripHeight },
    bed: { x: bedX },
    bowl: { x: bowlX },
    offsetXDev: Math.floor((widthDev - right * scale) / 2),
    floorDev: Math.round(area.height * ratio),
    widthDev,
  };
}

// Call after the work area changes: keeps everything inside the new strip.
export function clampSceneToStrip(sim, scene) {
  sim.scene = scene;
  const dog = { ...sim.state.dog, x: clampX(sim.state.dog.x, scene) };
  if (dog.b && Number.isFinite(dog.b.target)) dog.b = { ...dog.b, target: clampX(dog.b.target, scene) };
  if (dog.location === 'bed') dog.x = clampX(scene.bed.x, scene);
  sim.state.dog = dog;
  if (Number.isFinite(sim.pointerX)) sim.pointerX = Math.min(scene.strip.right, Math.max(scene.strip.left, sim.pointerX));
  sim.ball = sim.ballHolder === 'dog' ? { ...sim.ball, x: dog.x } : clampBall(sim.ball, scene.strip);
  return sim;
}

const inBox = (box, ax, ay, x, y) => x >= ax + box.x0 && x <= ax + box.x1 && y >= ay + box.y0 && y <= ay + box.y1;

// x, y: native strip coordinates (y up from the floor).
export function hitTest(sim, scene, x, y) {
  const B = RENDER.hitBoxes;
  if (sim.ballHolder !== 'dog' && inBox(B.ball, sim.ball.x, sim.ball.y, x, y)) return 'ball';
  // Sprites are drawn 32 px wide from x − 16; facing left mirrors them.
  const dogBox = sim.state.dog.facing === 'left' ? { ...B.dog, x0: -1 - B.dog.x1, x1: -1 - B.dog.x0 } : B.dog;
  if (inBox(dogBox, sim.state.dog.x, 0, x, y)) return 'dog';
  if (inBox(B.bowl, scene.bowl.x, 0, x, y)) return 'bowl';
  if (inBox(B.bed, scene.bed.x, 0, x, y)) return 'bed';
  return null;
}
