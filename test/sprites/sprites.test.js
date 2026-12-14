import { PALETTE } from '../../src/sprites/palette.js';
import { buildAnimations, animKey } from '../../src/sprites/format.js';
import { allDefs } from '../../src/sprites/index.js';
import { dogDefs } from '../../src/sprites/dog.js';
import { propDefs } from '../../src/sprites/props.js';
import { effectDefs } from '../../src/sprites/effects.js';
import { createDefaultRegistry } from '../../src/core/behaviors/index.js';
import { RENDER } from '../../src/core/constants.js';

const defs = allDefs();
const anims = buildAnimations(defs);
const MOODS = ['happy', 'content', 'hungry', 'sad', 'verySad', 'sleepy', 'asleep'];

test('palette pins the spec colours', () => {
  expect(PALETTE['.']).toBeNull();
  expect(PALETTE).toMatchObject({ G: '#EF9F27', D: '#BA7517', C: '#FAC775', K: '#2C2C2C', T: '#E24B4A' });
});

test('every frame has its declared dimensions and uses only palette chars', () => {
  for (const [name, d] of Object.entries(defs)) {
    expect(d.frames.length, name).toBeGreaterThan(0);
    for (const f of d.frames) {
      expect(f.length, name).toBe(d.h);
      for (const row of f) {
        expect(row.length, name).toBe(d.w);
        for (const ch of row) expect(PALETTE, `${name} uses ${ch}`).toHaveProperty(ch);
      }
    }
    expect(anims[name].frames[0]).toBeInstanceOf(Uint8ClampedArray);
    expect(anims[name].frames[0].length).toBe(d.w * d.h * 4);
  }
});

test('dog frames are 32×32', () => {
  for (const [name, d] of Object.entries(dogDefs())) expect([d.w, d.h], name).toEqual([32, 32]);
});

test('required animations exist', () => {
  for (const mood of ['happy', 'content', 'hungry', 'sad', 'verySad']) {
    expect(defs[`idle.${mood}`]).toBeDefined();
    expect(defs[`walk.${mood}`].frames.length).toBeGreaterThanOrEqual(4);
  }
  for (const n of ['run', 'sit', 'lookUp', 'lie', 'sleep', 'eat', 'carry', 'sniff', 'scratch', 'yawn', 'wiggle']) expect(defs[n], n).toBeDefined();
  expect(Object.keys(propDefs()).sort()).toEqual(['ball', 'bed', 'bowlEmpty', 'bowlFull']);
  expect(Object.keys(effectDefs()).sort()).toEqual(['crumbs', 'heart', 'sigh', 'z']);
});

// Every animation name any behavior can ask for, in any phase and mood.
function allAnimNames() {
  const phases = ['walk', 'eat', 'wiggle', 'sniff', 'stare', 'look', 'yawn', 'asleep', 'stretch', 'chase', 'pickUp', 'return', 'drop'];
  const names = new Set();
  for (const beh of createDefaultRegistry().all()) {
    for (const mood of MOODS) {
      for (const phase of phases) for (const arrived of [true, false]) for (const target of [null, 5]) {
        const n = beh.anim({ x: 0, facing: 'right', b: { phase, arrived, target, walking: false } }, mood);
        if (n !== undefined) names.add(JSON.stringify([n, mood]));
      }
    }
  }
  return [...names].map((s) => JSON.parse(s));
}

test('every anim() name any behavior can return, for every mood, exists', () => {
  const pairs = allAnimNames();
  expect(pairs.length).toBeGreaterThan(20);
  for (const [name, mood] of pairs) expect(animKey(anims, name, mood), `${name}/${mood}`).not.toBeNull();
});

test('the dog uses at most 8 non-transparent colours', () => {
  const used = new Set();
  for (const d of Object.values(dogDefs())) for (const f of d.frames) for (const row of f) for (const ch of row) if (ch !== '.') used.add(ch);
  expect(used.size).toBeLessThanOrEqual(8);
});

const firstOpaqueRow = (frame, x0, x1) => frame.findIndex((row) => [...row.slice(x0, x1)].some((ch) => ch !== '.'));

test("sad frames' head is lower than happy frames' (posture carries emotion)", () => {
  const head = (n) => firstOpaqueRow(defs[n].frames[0], 18, 32);
  expect(head('idle.sad')).toBeGreaterThan(head('idle.happy') + 4);
  expect(head('idle.verySad')).toBeGreaterThanOrEqual(head('idle.sad'));
  expect(head('idle.content')).toBeGreaterThan(head('idle.happy') - 1);
  expect(head('walk.sad')).toBeGreaterThan(head('walk.happy') + 4);
});

test('happy has a raised tail, sad a low one', () => {
  const tail = (n) => firstOpaqueRow(defs[n].frames[0], 0, 7);
  expect(tail('idle.happy')).toBeLessThan(tail('idle.sad') - 4);
});

test('every opaque pixel lies inside its hit box', () => {
  const check = (name, box) => {
    for (const f of defs[name].frames) {
      const { w, h } = defs[name];
      f.forEach((row, r) => [...row].forEach((ch, c) => {
        if (ch === '.') return;
        const x = c - Math.floor(w / 2);
        const y = h - 1 - r;
        expect(x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1, `${name} (${c},${r})`).toBe(true);
      }));
    }
  };
  for (const n of Object.keys(dogDefs())) check(n, RENDER.hitBoxes.dog);
  check('ball', RENDER.hitBoxes.ball);
  check('bowlEmpty', RENDER.hitBoxes.bowl);
  check('bowlFull', RENDER.hitBoxes.bowl);
  check('bed', RENDER.hitBoxes.bed);
});
