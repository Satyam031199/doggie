import { DURATIONS, WEIGHTS } from '../constants.js';
import { isVerySad, timedPose } from './helpers.js';

export default timedPose({
  id: 'sniff',
  weight: (ctx) => (ctx.focusMode || isVerySad(ctx) ? 0 : WEIGHTS.sniff),
  durations: DURATIONS.sniff,
  anim: 'sniff',
});
