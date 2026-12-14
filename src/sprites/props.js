// Bed, bowl and ball. Anchor: bottom-centre.
const BED = [
  '....rrrrrrrrrrrrrrrrrrrrrrrr....',
  '..rrRRRRRRRRRRRRRRRRRRRRRRRRrr..',
  '.rRRRRRRRRRRRRRRRRRRRRRRRRRRRRr.',
  'rRRRPPPPPPPPPPPPPPPPPPPPPPPPRRRr',
  'rRRPPPPPPPPPPPPPPPPPPPPPPPPPPRRr',
  'rRRRPPPPPPPPPPPPPPPPPPPPPPPPRRRr',
  'rRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRr',
  '.rrRRRRRRRRRRRRRRRRRRRRRRRRRRrr.',
  '...rrrrrrrrrrrrrrrrrrrrrrrrrr...',
];

const BOWL_EMPTY = [
  '..................',
  '..................',
  'UUUUUUUUUUUUUUUUUU',
  '.UuuuuuuuuuuuuuuU.',
  '..UUUUUUUUUUUUUU..',
  '..UUUUUUUUUUUUUU..',
  '...uuuuuuuuuuuu...',
];

const BOWL_FULL = [
  '....F.FF..F.FF....',
  '..FFFFFFFFFFFFFF..',
  'UUUUUUUUUUUUUUUUUU',
  '.UuuuuuuuuuuuuuuU.',
  '..UUUUUUUUUUUUUU..',
  '..UUUUUUUUUUUUUU..',
  '...uuuuuuuuuuuu...',
];

const BALL = [
  '.BBBB.',
  'BBBBBB',
  'BBBBBb',
  'BBBbbb',
  'bBbbbb',
  '.bbbb.',
];

const prop = (frame) => ({ frames: [frame], w: frame[0].length, h: frame.length, fps: 1, loop: false });

export function propDefs() {
  return { bed: prop(BED), bowlEmpty: prop(BOWL_EMPTY), bowlFull: prop(BOWL_FULL), ball: prop(BALL) };
}
