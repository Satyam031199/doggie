import { DURATIONS, WEIGHTS } from '../constants.js';
import { isVerySad, timedPose } from './helpers.js';

export default timedPose({
  id: 'scratch',
  weight: (ctx) => (ctx.focusMode || isVerySad(ctx) ? 0 : WEIGHTS.scratch),
  durations: DURATIONS.scratch,
  anim: 'scratch',
});
