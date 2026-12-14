import { shouldHide, createFullscreenWatcher } from '../../src/main/fullscreen.js';

test('full-screen, D3D and presentation states hide him', () => {
  // SHQueryUserNotificationState: 2 BUSY, 3 D3D full screen, 4 presentation
  expect([1, 2, 3, 4, 5, 6, 7].map(shouldHide)).toEqual([false, true, true, true, false, false, false]);
  expect(shouldHide(null)).toBe(false);
});

test('the watcher reports changes only, and survives a failing query', () => {
  const seq = [5, 5, 2, 2, 5];
  const changes = [];
  const w = createFullscreenWatcher({ query: () => seq.shift(), onChange: (h) => changes.push(h) });
  for (let i = 0; i < 5; i++) w.poll();
  expect(changes).toEqual([true, false]);
  const bad = createFullscreenWatcher({ query: () => { throw new Error('no shell32'); }, onChange: (h) => changes.push(h) });
  expect(() => bad.poll()).not.toThrow();
  expect(changes).toEqual([true, false]);
});
