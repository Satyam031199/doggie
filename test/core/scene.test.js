import { pixelScale, layoutScene, clampSceneToStrip, hitTest } from '../../src/core/scene.js';
import { createSim, stepSim, commands } from '../../src/core/sim.js';
import { createState } from '../../src/core/state.js';
import { SCENE } from '../../src/core/constants.js';

test('integer scale per display scaling', () => {
  expect([1, 1.25, 1.5, 2].map(pixelScale)).toEqual([3, 4, 5, 6]);
  expect(pixelScale(0)).toBe(1);
  expect(pixelScale(NaN)).toBe(3);
  expect(pixelScale(1.75)).toBe(5);
});

test('strip covers the full width, 48 native px tall, bed left and bowl right', () => {
  const s = layoutScene({ x: 0, y: 0, width: 1920, height: 1040 }, 1);
  expect(s.scale).toBe(3);
  expect(s.strip).toEqual({ left: 0, right: 640, top: 48 });
  expect(s.bed.x).toBe(24);
  expect(s.bowl.x).toBe(616);
  expect(s.floorDev).toBe(1040);
  expect(s.offsetXDev).toBe(0);
});

test('layout is centred on the work area when the width does not divide', () => {
  const s = layoutScene({ x: 0, y: 0, width: 1366, height: 728 }, 1.25);
  expect(s.scale).toBe(4);
  const dev = Math.round(1366 * 1.25);
  expect(s.strip.right).toBe(Math.floor(dev / 4));
  const spare = dev - s.strip.right * 4;
  expect(s.offsetXDev).toBe(Math.floor(spare / 2));
  expect(s.floorDev).toBe(Math.round(728 * 1.25));
});

test('a taskbar on the left or top still puts the strip at the bottom of the work area', () => {
  const left = layoutScene({ x: 60, y: 0, width: 1860, height: 1080 }, 1);
  expect(left.area).toEqual({ x: 60, y: 0, width: 1860, height: 1080 });
  expect(left.floorDev).toBe(1080);
  const top = layoutScene({ x: 0, y: 40, width: 1920, height: 1040 }, 1);
  expect(top.area.y).toBe(40);
  expect(top.floorDev).toBe(1040); // window-relative: bottom of the work area
});

test('a narrow 800 px work area still separates the bed and bowl', () => {
  const s = layoutScene({ x: 0, y: 0, width: 800, height: 600 }, 1);
  expect(s.bowl.x - s.bed.x).toBeGreaterThan(150);
  const tiny = layoutScene({ x: 0, y: 0, width: 200, height: 600 }, 2);
  expect(tiny.bowl.x).toBeGreaterThan(tiny.bed.x);
  expect(tiny.bowl.x).toBeLessThanOrEqual(tiny.strip.right);
});

test('bad work area input does not throw', () => {
  expect(() => layoutScene({ x: NaN, y: 0, width: -5, height: 0 }, 1)).not.toThrow();
  const s = layoutScene({ x: NaN, y: 0, width: -5, height: 0 }, 1);
  expect(s.strip.right).toBeGreaterThan(s.strip.left);
});

test('shrinking the width re-clamps the dog, the ball and walk targets', () => {
  const big = layoutScene({ x: 0, y: 0, width: 2560 * 3, height: 1400 }, 1);
  const sim = createSim(createState(0), big, 1);
  sim.state.dog.x = 2000;
  sim.state.dog.b = { ...sim.state.dog.b, target: 2400 };
  sim.ball = { ...sim.ball, x: 2500, y: 30, atRest: false, vx: 500, vy: 0 };
  const small = layoutScene({ x: 0, y: 0, width: 1280 * 3, height: 1400 }, 1);
  clampSceneToStrip(sim, small);
  expect(sim.scene).toBe(small);
  expect(sim.state.dog.x).toBeLessThanOrEqual(small.strip.right - SCENE.dogHalfWidth);
  expect(sim.state.dog.b.target).toBeLessThanOrEqual(small.strip.right - SCENE.dogHalfWidth);
  expect(sim.ball.x).toBeLessThanOrEqual(small.strip.right);
  for (let i = 0; i < 600; i++) {
    stepSim(sim, 1 / 60);
    expect(sim.state.dog.x).toBeLessThanOrEqual(small.strip.right - SCENE.dogHalfWidth);
  }
});

test('re-clamping while the owner holds the ball keeps it in reach', () => {
  const big = layoutScene({ x: 0, y: 0, width: 3000, height: 1000 }, 1);
  const sim = createSim(createState(0), big, 1);
  commands.grabBall(sim, 900, 40);
  clampSceneToStrip(sim, layoutScene({ x: 0, y: 0, width: 1500, height: 1000 }, 1));
  expect(sim.ball.x).toBeLessThanOrEqual(500);
  expect(sim.ballHolder).toBe('pointer');
});

test('hit-test misses empty space and prefers the ball over the dog', () => {
  const scene = layoutScene({ x: 0, y: 0, width: 3000, height: 1000 }, 1);
  const sim = createSim(createState(0), scene, 1);
  sim.state.dog.x = 500;
  sim.ball = { ...sim.ball, x: 500, y: 0 };
  expect(hitTest(sim, scene, 500, 2)).toBe('ball');
  expect(hitTest(sim, scene, 500, 15)).toBe('dog');
  expect(hitTest(sim, scene, 700, 5)).toBe(null);
  expect(hitTest(sim, scene, 500, 40)).toBe(null);
  expect(hitTest(sim, scene, scene.bowl.x, 3)).toBe('bowl');
  sim.state.dog.x = 300;
  expect(hitTest(sim, scene, scene.bed.x, 3)).toBe('bed');
});

test('a ball in the dog\'s mouth is not separately hittable', () => {
  const scene = layoutScene({ x: 0, y: 0, width: 3000, height: 1000 }, 1);
  const sim = createSim(createState(0), scene, 1);
  sim.state.dog.x = 500; sim.ballHolder = 'dog'; sim.ball = { ...sim.ball, x: 500, y: 0 };
  expect(hitTest(sim, scene, 500, 2)).toBe('dog');
});

test('the dog hit box mirrors when he faces left', () => {
  const scene = layoutScene({ x: 0, y: 0, width: 3000, height: 1000 }, 1);
  const sim = createSim(createState(0), scene, 1);
  sim.state.dog.x = 500;
  sim.ball = { ...sim.ball, x: 900 };
  sim.state.dog.facing = 'right';
  expect(hitTest(sim, scene, 484, 5)).toBe('dog');
  expect(hitTest(sim, scene, 515, 5)).toBe(null);
  sim.state.dog.facing = 'left';
  expect(hitTest(sim, scene, 515, 5)).toBe('dog');
  expect(hitTest(sim, scene, 484, 5)).toBe(null);
});
