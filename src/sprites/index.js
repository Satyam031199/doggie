import { buildAnimations } from './format.js';
import { dogDefs } from './dog.js';
import { propDefs } from './props.js';
import { effectDefs } from './effects.js';

export function allDefs() {
  return { ...dogDefs(), ...propDefs(), ...effectDefs() };
}

export const buildAll = () => buildAnimations(allDefs());
