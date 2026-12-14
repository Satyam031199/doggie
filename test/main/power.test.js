import { EventEmitter } from 'node:events';
import { wirePower } from '../../src/main/power.js';

test('power and lock events become away messages', () => {
  const pm = new EventEmitter();
  const sent = [];
  wirePower(pm, (k) => sent.push(k));
  for (const e of ['lock-screen', 'unlock-screen', 'suspend', 'resume']) pm.emit(e);
  expect(sent).toEqual(['lock', 'unlock', 'suspend', 'resume']);
});
