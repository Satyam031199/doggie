import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Atomic save: write a temp file, then rename it over the original, so a
// crash mid-write leaves the last good save in place.
const chains = new Map(); // file → promise of the save in progress

// Saves to one file run one at a time, in call order, so two overlapping
// saves can never interleave on the temp file.
export function saveState(filePath, text) {
  const prev = chains.get(filePath) ?? Promise.resolve();
  const next = prev.catch(() => {}).then(() => writeAtomic(filePath, text));
  chains.set(filePath, next);
  next.finally(() => { if (chains.get(filePath) === next) chains.delete(filePath); }).catch(() => {});
  return next;
}

async function writeAtomic(filePath, text) {
  const tmp = `${filePath}.tmp`;
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(tmp, text, 'utf8');
  // Windows can briefly lock the target (antivirus, indexer); retry a little.
  for (let attempt = 0; ; attempt++) {
    try {
      await rename(tmp, filePath);
      return;
    } catch (err) {
      if (attempt >= 4 || !['EPERM', 'EBUSY', 'EACCES'].includes(err.code)) throw err;
      await sleep(50 * (attempt + 1));
    }
  }
}

export async function loadState(filePath) {
  try {
    return await readFile(filePath, 'utf8');
  } catch {
    return null;
  }
}
