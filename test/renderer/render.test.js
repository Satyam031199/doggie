import { drawList } from '../../src/renderer/render.js';
import { buildAll } from '../../src/sprites/index.js';
import { layoutScene } from '../../src/core/scene.js';
import { createSim, stepSim, commands } from '../../src/core/sim.js';
import { createState } from '../../src/core/state.js';

const anims = buildAll();
const mk = (dpr = 1.25) => {
  const scene = layoutScene({ x: 0, y: 0, width: 1366, height: 728 }, dpr);
  const sim = createSim(createState(0), scene, 1);
  stepSim(sim, 1 / 60);
  return { scene, sim };
};
const find = (list, k) => list.find((d) => d.key === k || d.key.startsWith(k + '.'));

test('draws bed, bowl, ball and dog at integer device pixels, scaled', () => {
  const { scene, sim } = mk();
  const list = drawList(sim, scene, anims, 0);
  for (const k of ['bed', 'bowlEmpty', 'ball']) expect(find(list, k), k).toBeDefined();
  const dog = list.find((d) => d.layer === 'dog');
  expect(dog).toBeDefined();
  for (const d of list) {
    expect(Number.isInteger(d.x) && Number.isInteger(d.y)).toBe(true);
    expect(d.w).toBe(anims[d.key].w * scene.scale);
  }
  // dog feet on the floor of the work area
  expect(dog.y + dog.h).toBe(scene.floorDev - (sim.state.dog.location === 'bed' ? 0 : 0));
});

test('dog is flipped when facing left; bowl shows food when full', () => {
  const { scene, sim } = mk();
  sim.state.dog.facing = 'left';
  expect(drawList(sim, scene, anims, 0).find((d) => d.layer === 'dog').flip).toBe(true);
  commands.feed(sim);
  expect(find(drawList(sim, scene, anims, 0), 'bowlFull')).toBeDefined();
});

test('the ball is not drawn while in his mouth', () => {
  const { scene, sim } = mk();
  sim.ballHolder = 'dog';
  expect(find(drawList(sim, scene, anims, 0), 'ball')).toBeUndefined();
});

test('z bubbles while asleep, lifted onto the bed', () => {
  const { scene, sim } = mk();
  commands.setFocus(sim, true);
  for (let i = 0; i < 600; i++) stepSim(sim, 0.1);
  const list = drawList(sim, scene, anims, 1000);
  expect(find(list, 'z')).toBeDefined();
  const dog = list.find((d) => d.layer === 'dog');
  expect(dog.y + dog.h).toBeLessThan(scene.floorDev);
});

test('animation frames advance at the animation fps', () => {
  const { scene, sim } = mk();
  const frameAt = (t) => drawList(sim, scene, anims, t).find((d) => d.layer === 'dog');
  const a = frameAt(0);
  const fps = anims[a.key].fps;
  expect(frameAt(1000 / fps + 1).frame).toBe((a.frame + 1) % anims[a.key].frames.length);
});
