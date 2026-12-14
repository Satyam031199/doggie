import { overlayWindowOptions, fitToWorkArea } from '../../src/main/window.js';

const wa = { x: 0, y: 0, width: 1920, height: 1040 };

test('overlay window options', () => {
  const o = overlayWindowOptions(wa);
  expect(o).toMatchObject({
    transparent: true, frame: false, alwaysOnTop: true, skipTaskbar: true,
    focusable: false, resizable: false, hasShadow: false,
    x: 0, y: 0, width: 1920, height: 1040,
    show: false,
  });
  expect(o.webPreferences.preload).toMatch(/src[\\/]preload\.cjs$/);
  expect(o.webPreferences).toMatchObject({ contextIsolation: true, nodeIntegration: false, sandbox: true });
  expect(o.backgroundColor).toBe('#00000000');
});

test('bounds follow a work area with the taskbar on the left or top', () => {
  expect(overlayWindowOptions({ x: 60, y: 0, width: 1860, height: 1080 })).toMatchObject({ x: 60, width: 1860 });
  expect(overlayWindowOptions({ x: 0, y: 40, width: 1920, height: 1040 })).toMatchObject({ y: 40, height: 1040 });
});

test('fitToWorkArea moves the window and keeps it on top', () => {
  const calls = [];
  const win = { setBounds: (b) => calls.push(['bounds', b]), setAlwaysOnTop: (...a) => calls.push(['top', ...a]), isDestroyed: () => false };
  fitToWorkArea(win, { x: 5, y: 6, width: 700, height: 500 });
  expect(calls).toContainEqual(['bounds', { x: 5, y: 6, width: 700, height: 500 }]);
  expect(calls.some((c) => c[0] === 'top' && c[1] === true)).toBe(true);
});

test('releaseMouse makes the whole overlay click-through again', async () => {
  const { releaseMouse } = await import('../../src/main/window.js');
  const calls = [];
  releaseMouse({ isDestroyed: () => false, setIgnoreMouseEvents: (...a) => calls.push(a) });
  expect(calls).toEqual([[true, { forward: true }]]);
  expect(() => releaseMouse(null)).not.toThrow();
});
