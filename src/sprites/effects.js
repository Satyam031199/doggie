// Little pixel effects that carry the rest of his feelings.
const Z = [
  ['ZZZZ', '..Z.', '.Z..', 'ZZZZ'],
  ['.....', 'ZZZZ.', '..Z..', '.Z...', 'ZZZZ.'].map((r) => r.slice(0, 4)).slice(0, 4),
];

const HEART = [
  '.HH.HH.',
  'HHHHHHH',
  'HHHHHHH',
  '.HHHHH.',
  '..HHH..',
  '...H...',
];

const SIGH = [
  ['..SS...', '.SSSS..', 'SSSSSS.', '.SSSS..', '.......'],
  ['..SSS..', '.SSSSS.', 'SSSSSSS', '.SSSSS.', '..S.S..'],
];

const CRUMBS = [
  ['F.....F.', '..F.F...', '.F...F.F'],
  ['.F..F...', 'F.....F.', '..F.F..F'],
];

const fx = (frames, fps, loop = true) => ({ frames, w: frames[0][0].length, h: frames[0].length, fps, loop });

export function effectDefs() {
  return {
    z: fx([Z[0]], 1, false),
    heart: fx([HEART], 1, false),
    sigh: fx(SIGH, 3),
    crumbs: fx(CRUMBS, 6),
  };
}
