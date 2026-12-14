// The golden retriever, side view, facing right, 32×32 native pixels.
// Frames are text pixel maps (see palette.js). They are composed from the
// hand-drawn part maps below, placed by posture, because emotion is carried
// by posture first: leg length, head height, ears and tail.
// Anchor: bottom-centre (column 16, row 31 is the floor).

const W = 32;
const H = 32;
const FLOOR = 31;

// ---------------------------------------------------------------- parts ----

const HEAD = {
  // alert, big soft ear hanging at the back
  content: [
    '...GGGGG...',
    '..GGGGGGGG.',
    '.GGGGGKGGG.',
    'DDGGGGGGCCC',
    'DDDGGGGCCCK',
    'DDDDGGGCCC.',
    'DDDD.GCCC..',
    '.DDD.......',
    '..D........',
  ],
  happy: [
    '...GGGGG...',
    '..GGGGGGGG.',
    '.GGGGGKGGG.',
    'DDGGGGGGCCC',
    'DDDGGGGCCCK',
    'DDDDGGGCCC.',
    'DDDD.GCTT..',
    '.DDD...TT..',
    '..D........',
  ],
  // ears pinned flat and back, eyes a flat line
  sad: [
    '...GGGGG...',
    '..GGGGGGGG.',
    '.GGGGKKGGG.',
    '.GGGGGGGCCC',
    'DDDDGGGCCCK',
    'DDDDDGGCCC.',
    '.DDDD.CCC..',
    '...........',
    '...........',
  ],
  // eyes closed, ears relaxed
  sleep: [
    '...GGGGG...',
    '..GGGGGGGG.',
    '.GGGGKKGGG.',
    'DDGGGGGGCCC',
    'DDDGGGGCCCK',
    'DDDDGGGCCC.',
    'DDDD.GCCC..',
    '.DDD.......',
    '..D........',
  ],
  // mouth wide open, head tipped up
  yawn: [
    '...GGGGG...',
    '..GGGGGGGCC',
    '.GGGGKKGCCK',
    'DDGGGGGG...',
    'DDDGGGTT...',
    'DDDDGGTTCC.',
    'DDDD.GCCC..',
    '.DDD.......',
    '..D........',
  ],
  // carrying the ball
  carry: [
    '...GGGGG...',
    '..GGGGGGGG.',
    '.GGGGGKGGG.',
    'DDGGGGGGCCC',
    'DDDGGGGCCCK',
    'DDDDGGGCBB.',
    'DDDD.GCBBBb',
    '.DDD...Bbb.',
    '..D........',
  ],
  // nose to the ground (sniffing, eating)
  down: [
    '.GGGG.....',
    'GGGGGG....',
    'DGGGGGG...',
    'DDGGGGGG..',
    'DDDGGKGG..',
    'DDDGGGGGC.',
    'DDDDGGGCC.',
    '.DDD.GCCC.',
    '..D..CCCC.',
    '......CCK.',
  ],
  // turned to look at you
  front: [
    '...GGGGG...',
    '..GGGGGGG..',
    'DDGKGGGKGDD',
    'DDGGGGGGGDD',
    'DDGGCCCGGDD',
    'DDGCCKCCGDD',
    'DDDCCCCCDDD',
    'DDD.CTC.DDD',
    '.D...T...D.',
  ],
};

const TORSO = [
  '.GGGGGGGGGGGG.',
  'GGGGGGGGGGGGGG',
  'GGGGGGGGGGGGGC',
  'DGGGGGGGGGGGCC',
  'DDGGGGGGGGGCCC',
  '.DDCCGGGGCCCC.',
];

// Sitting body: haunch on the floor at the back, chest up at the front.
const SIT_BODY = [
  '.......GGGG...',
  '......GGGGGG..',
  '.....GGGGGGCC.',
  '....GGGGGGGCC.',
  '...GGGGGGGGCCC',
  '..GGGGGGGGGCCC',
  '.GGGGGGGGGGCC.',
  'GGGGGGGGGGGCC.',
  'GGGGGGGGGGDCC.',
  'GGGGGGGGGDDCC.',
  'DGGGGGGGDD.GG.',
  'DDGGGGGDD..GG.',
  '.CCCCCCC...GG.',
  '.CCCC......CCC',
];

// Tails: [map, attachX, attachY] — the map pixel that meets the body's rump.
const TAIL = {
  up1: [[
    'GG.......',
    'GGG......',
    '.GGC.....',
    '.GGGC....',
    '..GGGC...',
    '...GGGC..',
    '....GGGGG',
  ], 8, 6],
  up2: [[
    '..GG.....',
    '..GGC....',
    '..GGGC...',
    '...GGC...',
    '...GGGC..',
    '....GGGC.',
    '.....GGGG',
  ], 8, 6],
  mid1: [[
    'GG.......',
    'GGGG.....',
    'CGGGGG...',
    '.CCGGGGGG',
    '...CCCGGG',
  ], 8, 3],
  mid2: [[
    '.........',
    'GGG......',
    'GGGGG....',
    'CCGGGGGGG',
    '..CCCCGGG',
  ], 8, 3],
  low: [[
    '.......GG',
    '......GGG',
    '.....GGC.',
    '....GGC..',
    '....GGC..',
    '....GC...',
    '....C....',
  ], 8, 0],
  down: [[
    '......GGG',
    '......GGC',
    '.....GGC.',
    '.....GGC.',
    '.....GC..',
    '.....GC..',
    '.....C...',
  ], 8, 0],
  floor1: [[
    '.GGGGGG',
    'GGGGGGG',
    'CCCCCC.',
  ], 6, 1],
  floor2: [[
    'GG.....',
    'GGGGGGG',
    '.CCCCCG',
  ], 6, 1],
};

// Postures by mood: leg length, head rise above the torso top, head, tails.
const POSTURE = {
  happy: { legs: 7, rise: 6, head: 'happy', tails: ['up1', 'up2'], bounce: 1 },
  content: { legs: 6, rise: 5, head: 'content', tails: ['mid1', 'mid2'], bounce: 0 },
  hungry: { legs: 6, rise: 4, head: 'content', tails: ['mid1', 'mid1'], bounce: 0 },
  sad: { legs: 5, rise: 1, head: 'sad', tails: ['low', 'low'], bounce: 0 },
  verySad: { legs: 4, rise: 0, head: 'sad', tails: ['down', 'down'], bounce: 0 },
};

// ------------------------------------------------------------- drawing ----

const blank = () => Array.from({ length: H }, () => Array(W).fill('.'));
const rows = (c) => c.map((r) => r.join(''));

function stamp(c, part, x, y) {
  part.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const ch = row[dx];
      const px = x + dx;
      const py = y + dy;
      if (ch !== '.' && px >= 0 && px < W && py >= 0 && py < H) c[py][px] = ch;
    }
  });
}

function put(c, x, y, ch) {
  if (x >= 0 && x < W && y >= 0 && y < H) c[Math.round(y)][Math.round(x)] = ch;
}

// A 2-px leg from the hip to the foot, with a paw pointing forward.
function leg(c, hipX, hipY, footX, footY, color) {
  const n = Math.max(1, footY - hipY);
  for (let i = 0; i <= n; i++) {
    const y = hipY + i;
    const x = Math.round(hipX + ((footX - hipX) * i) / n);
    put(c, x, y, color);
    put(c, x + 1, y, color);
  }
  put(c, footX + 2, footY, color === 'D' ? 'D' : 'C');
}

// Neck and the cream ruff at his chest, from the head down into the torso.
function neck(c, x, fromY, toY) {
  for (let y = fromY; y <= toY; y++) {
    put(c, x, y, 'G'); put(c, x + 1, y, 'G'); put(c, x + 2, y, 'G'); put(c, x + 3, y, 'C');
  }
}

function tail(c, name, rumpX, rumpY) {
  const [map, ax, ay] = TAIL[name];
  stamp(c, map, rumpX - ax, rumpY - ay);
}

// Standing or walking dog. legs: { rf, rn, ff, fn } foot x offsets and lifts.
function standing({ posture, tailName, step = [0, 0, 0, 0], lift = [0, 0, 0, 0], bob = 0, dx = 0, head }) {
  const c = blank();
  const top = FLOOR - posture.legs - 5 - bob; // torso top row
  const hip = top + 5;
  const x0 = 7 + dx; // torso left
  // far legs first (behind), then tail and torso, then near legs and head
  leg(c, x0 + 3, hip, x0 + 3 + step[0], FLOOR - lift[0], 'D');
  leg(c, x0 + 10, hip, x0 + 10 + step[2], FLOOR - lift[2], 'D');
  tail(c, tailName, x0, top + 1);
  stamp(c, TORSO, x0, top);
  leg(c, x0 + 1, hip, x0 + 1 + step[1], FLOOR - lift[1], 'G');
  leg(c, x0 + 11, hip, x0 + 11 + step[3], FLOOR - lift[3], 'G');
  neck(c, x0 + 11, top - posture.rise + 4, top + 2);
  const h = HEAD[head ?? posture.head];
  stamp(c, h, x0 + 11, top - posture.rise);
  return rows(c);
}

function frames(n, fn) {
  return Array.from({ length: n }, (_, i) => fn(i));
}

// ----------------------------------------------------------- animations ----

function moodAnims(mood) {
  const p = POSTURE[mood];
  const idle = frames(4, (i) => standing({ posture: p, tailName: p.tails[i < 2 ? 0 : 1], bob: mood === 'happy' && i % 2 ? 0 : 0 }));
  // walk cycle: legs swing in diagonal pairs; the moving pair lifts.
  const S = [
    { step: [1, -1, -1, 1], lift: [0, 0, 0, 0] },
    { step: [0, 0, 0, 0], lift: [1, 0, 0, 1] },
    { step: [-1, 1, 1, -1], lift: [0, 0, 0, 0] },
    { step: [0, 0, 0, 0], lift: [0, 1, 1, 0] },
  ];
  const walk = frames(4, (i) =>
    standing({ posture: p, tailName: p.tails[i % 2], ...S[i], bob: p.bounce && i % 2 ? 1 : 0 }));
  return {
    [`idle.${mood}`]: { frames: idle, fps: mood === 'happy' ? 6 : 2, loop: true },
    [`walk.${mood}`]: { frames: walk, fps: mood === 'sad' || mood === 'verySad' ? 5 : 8, loop: true },
  };
}

const CONTENT = POSTURE.content;

function run() {
  // gallop: legs stretched out, then gathered under
  const G = [
    { step: [-3, -4, 3, 4], lift: [0, 1, 1, 0], bob: 1 },
    { step: [-1, -2, 1, 2], lift: [1, 2, 2, 1], bob: 2 },
    { step: [2, 1, -2, -1], lift: [1, 0, 0, 1], bob: 1 },
    { step: [0, -1, 0, 1], lift: [0, 0, 0, 0], bob: 0 },
  ];
  return G.map((g, i) => standing({ posture: POSTURE.happy, head: 'content', tailName: i % 2 ? 'mid1' : 'mid2', ...g }));
}

function carry() {
  const G = [
    { step: [-3, -4, 3, 4], lift: [0, 1, 1, 0], bob: 1 },
    { step: [-1, -2, 1, 2], lift: [1, 2, 2, 1], bob: 2 },
    { step: [2, 1, -2, -1], lift: [1, 0, 0, 1], bob: 1 },
    { step: [0, -1, 0, 1], lift: [0, 0, 0, 0], bob: 0 },
  ];
  return G.map((g, i) => standing({ posture: POSTURE.happy, head: 'carry', tailName: i % 2 ? 'up1' : 'up2', ...g }));
}

function sitting(head, tailName, { scratch = null, headDy = 0 } = {}) {
  const c = blank();
  const bx = 8;
  const by = FLOOR - SIT_BODY.length + 1;
  tail(c, tailName, bx + 1, FLOOR - 1);
  stamp(c, SIT_BODY, bx, by);
  // front legs: straight down from the chest
  leg(c, bx + 9, by + 8, bx + 9, FLOOR, 'D');
  leg(c, bx + 11, by + 8, bx + 11, FLOOR, 'G');
  if (scratch !== null) {
    // rear leg raised toward the ear
    const tipY = by + 2 + scratch;
    for (let i = 0; i < 6; i++) { put(c, bx + 4 + i, by + 9 - i + scratch / 2, 'G'); put(c, bx + 5 + i, by + 9 - i + scratch / 2, 'D'); }
    put(c, bx + 11, tipY, 'C');
  }
  const h = HEAD[head];
  stamp(c, h, bx + 7, by - 6 + headDy);
  return rows(c);
}

function lying(head, { headDy = 0, breathe = 0, tailName = 'floor1', onFloorHead = true } = {}) {
  const c = blank();
  const top = FLOOR - 5 + breathe;
  const x0 = 6;
  tail(c, tailName, x0 + 1, FLOOR - 1);
  stamp(c, TORSO, x0, top);
  // front paws stretched forward on the floor
  for (let x = x0 + 11; x <= x0 + 20; x++) { put(c, x, FLOOR, x > x0 + 18 ? 'C' : 'G'); put(c, x, FLOOR - 1, x > x0 + 18 ? 'C' : 'D'); }
  // tucked rear leg
  stamp(c, ['.GGGG.', 'GGGGCC'], x0 + 1, FLOOR - 1);
  const h = HEAD[head];
  const hy = onFloorHead ? FLOOR - h.length + headDy : top - 4 + headDy;
  stamp(c, h, x0 + 12, hy);
  return rows(c);
}

function headDown(tailNames, bobs, { step = [0, 0, 0, 0] } = {}) {
  return bobs.map((bob, i) => {
    const c = blank();
    const p = CONTENT;
    const top = FLOOR - p.legs - 5;
    const hip = top + 5;
    const x0 = 6;
    leg(c, x0 + 3, hip, x0 + 3 + step[0], FLOOR, 'D');
    leg(c, x0 + 10, hip, x0 + 10, FLOOR, 'D');
    tail(c, tailNames[i % tailNames.length], x0, top + 1);
    stamp(c, TORSO, x0, top);
    leg(c, x0 + 1, hip, x0 + 1, FLOOR, 'G');
    leg(c, x0 + 11, hip, x0 + 11, FLOOR, 'G');
    const hy = FLOOR - HEAD.down.length + bob;
    for (let y = top; y <= hy + 3; y++) { put(c, x0 + 12, y, 'G'); put(c, x0 + 13, y, 'G'); put(c, x0 + 14, y, 'G'); }
    stamp(c, HEAD.down, x0 + 13, hy);
    return rows(c);
  });
}

export function dogDefs() {
  const defs = {};
  for (const mood of Object.keys(POSTURE)) Object.assign(defs, moodAnims(mood));
  Object.assign(defs, {
    run: { frames: run(), fps: 12, loop: true },
    carry: { frames: carry(), fps: 12, loop: true },
    sit: { frames: [sitting('content', 'floor1'), sitting('content', 'floor1'), sitting('content', 'floor2'), sitting('content', 'floor1')], fps: 2, loop: true },
    lookUp: { frames: [sitting('front', 'floor1'), sitting('front', 'floor2')], fps: 6, loop: true },
    lie: { frames: [lying('sad'), lying('sad', { breathe: 0 }), lying('sad', { breathe: 1 }), lying('sad', { breathe: 1 })], fps: 2, loop: true },
    sleep: { frames: [lying('sleep', { headDy: 1 }), lying('sleep', { headDy: 1, breathe: 1 })], fps: 1, loop: true },
    eat: { frames: headDown(['mid1', 'mid2'], [0, 1, 0, 1]), fps: 6, loop: true },
    sniff: { frames: headDown(['mid1'], [0, 0, 1, 0]), fps: 4, loop: true },
    scratch: { frames: [sitting('sleep', 'floor1', { scratch: 0 }), sitting('sleep', 'floor1', { scratch: 2 })], fps: 8, loop: true },
    yawn: { frames: [sitting('content', 'floor1'), sitting('yawn', 'floor1', { headDy: -1 }), sitting('yawn', 'floor1', { headDy: -1 }), sitting('content', 'floor1')], fps: 4, loop: true },
    wiggle: {
      frames: frames(4, (i) => standing({ posture: POSTURE.happy, tailName: i % 2 ? 'up1' : 'up2', dx: [0, 1, 0, -1][i] })),
      fps: 10,
      loop: true,
    },
  });
  for (const d of Object.values(defs)) { d.w = W; d.h = H; }
  return defs;
}

export const DOG_MOODS = Object.keys(POSTURE);
