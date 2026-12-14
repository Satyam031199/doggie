import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Atomic save: write a temp file, then rename it over the original, so a
// crash mid-write leaves the last good save in place.
export async function saveState(filePath, text) {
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
