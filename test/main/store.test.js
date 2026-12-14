import { mkdtemp, writeFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { saveState, loadState } from '../../src/main/store.js';

let dir;
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'dog-')); });

test('saveState then loadState round-trips', async () => {
  const f = join(dir, 'pet-state.json');
  await saveState(f, '{"a":1}');
  expect(await loadState(f)).toBe('{"a":1}');
  await saveState(f, '{"a":2}');
  expect(await loadState(f)).toBe('{"a":2}');
  expect(await readdir(dir)).toEqual(['pet-state.json']);
});

test('loadState on a missing path → null', async () => {
  expect(await loadState(join(dir, 'nope.json'))).toBeNull();
});

test('loadState on a directory → null', async () => {
  expect(await loadState(dir)).toBeNull();
});

test('an interrupted write (leftover .tmp) does not break the next load or save', async () => {
  const f = join(dir, 'pet-state.json');
  await saveState(f, '{"good":true}');
  await writeFile(f + '.tmp', '{"half');
  expect(await loadState(f)).toBe('{"good":true}');
  await saveState(f, '{"good":2}');
  expect(await loadState(f)).toBe('{"good":2}');
});

test('saveState creates the folder if needed', async () => {
  const f = join(dir, 'sub', 'pet-state.json');
  await saveState(f, 'x');
  expect(await loadState(f)).toBe('x');
});

test('overlapping saves never corrupt the file; the last call wins', async () => {
  const f = join(dir, 'pet-state.json');
  const texts = Array.from({ length: 60 }, (_, i) => JSON.stringify({ i, pad: 'x'.repeat((i * 37) % 500) }));
  await Promise.all(texts.map((t) => saveState(f, t)));
  const got = await loadState(f);
  expect(() => JSON.parse(got)).not.toThrow();
  expect(got).toBe(texts.at(-1));
});
