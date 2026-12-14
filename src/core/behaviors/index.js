import { createRegistry } from './engine.js';
import wander from './wander.js';
import sit from './sit.js';
import lieDown from './lieDown.js';
import sniff from './sniff.js';
import scratch from './scratch.js';
import lookAround from './lookAround.js';
import sleep from './sleep.js';
import goToBowl from './goToBowl.js';
import eat from './eat.js';
import petReaction from './petReaction.js';
import focusSleep from './focusSleep.js';
import fetch from './fetch.js';

// Teaching him a new trick: add a behavior file and one line here.
export function createDefaultRegistry() {
  const r = createRegistry();
  r.register(wander);
  r.register(sit);
  r.register(lieDown);
  r.register(sniff);
  r.register(scratch);
  r.register(lookAround);
  r.register(sleep);
  r.register(goToBowl);
  r.register(eat);
  r.register(petReaction);
  r.register(focusSleep);
  r.register(fetch);
  return r;
}
