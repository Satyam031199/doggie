import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const PRELOAD = join(here, '..', 'preload.cjs');

// One transparent, click-through overlay over the primary work area.
export function overlayWindowOptions(workArea, preload = PRELOAD) {
  return {
    x: workArea.x,
    y: workArea.y,
    width: workArea.width,
    height: workArea.height,
    transparent: true,
    backgroundColor: '#00000000',
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    hasShadow: false,
    show: false,
    title: 'Desktop Dog',
    webPreferences: {
      preload,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      spellcheck: false,
    },
  };
}

export function fitToWorkArea(win, workArea) {
  if (!win || win.isDestroyed()) return;
  win.setBounds({ x: workArea.x, y: workArea.y, width: workArea.width, height: workArea.height });
  win.setAlwaysOnTop(true);
}

// If the renderer dies or hangs, never leave the desktop unclickable.
export function releaseMouse(win) {
  if (!win || win.isDestroyed()) return;
  win.setIgnoreMouseEvents(true, { forward: true });
}
