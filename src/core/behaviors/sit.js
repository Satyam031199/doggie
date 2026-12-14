import { DURATIONS, WEIGHTS } from '../constants.js';
import { isVerySad, timedPose } from './helpers.js';

export default timedPose({
  id: 'sit',
  weight: (ctx) => (ctx.focusMode || isVerySad(ctx) ? 0 : WEIGHTS.sit),
  durations: DURATIONS.sit,
  anim: 'sit',
});
