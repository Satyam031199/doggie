import { app, BrowserWindow, Menu, Tray, ipcMain, nativeImage, net, powerMonitor, protocol, screen } from 'electron';
import { dirname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { overlayWindowOptions, fitToWorkArea, releaseMouse } from './window.js';
import { createFullscreenWatcher, windowsNotificationStateQuery } from './fullscreen.js';
import { trayMenuTemplate } from './tray.js';
import { wirePower } from './power.js';
import { loadState, saveState } from './store.js';
import { deserialize } from '../core/state.js';

const SRC = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const ENTRY = 'app://dog/renderer/index.html';
const QUIT_SAVE_WAIT_MS = 1000;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  // Serve src/ over app:// so the renderer's ES modules load with a real origin.
  protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
  app.setAppUserModelId('com.desktopdog.app');
  app.whenReady().then(start);
}

let win = null;
let tray = null;
const flags = { focusMode: false, startWithWindows: false };
const statePath = () => join(app.getPath('userData'), 'pet-state.json');
const send = (channel, payload) => { if (win && !win.isDestroyed()) win.webContents.send(channel, payload); };
const fromOurPage = (event) => win && event.sender === win.webContents;

// Saves resolve whoever is waiting for "the next save" (used on quit).
let saveWaiters = [];
function waitForSave(ms) {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    saveWaiters.push(() => { clearTimeout(t); resolve(); });
  });
}

function serveApp() {
  protocol.handle('app', (request) => {
    const { pathname } = new URL(request.url);
    const file = normalize(join(SRC, decodeURIComponent(pathname)));
    if (!file.startsWith(SRC + sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
}

function createWindow() {
  const workArea = screen.getPrimaryDisplay().workArea;
  win = new BrowserWindow(overlayWindowOptions(workArea));
  win.setIgnoreMouseEvents(true, { forward: true });
  win.setAlwaysOnTop(true);
  win.once('ready-to-show', () => win.showInactive());
  // A crashed or hung renderer must never leave the desktop unclickable.
  let reloads = [];
  win.webContents.on('render-process-gone', () => {
    releaseMouse(win);
    const now = Date.now();
    reloads = reloads.filter((t) => now - t < 60_000);
    if (reloads.length >= 5) return; // stop retrying a renderer that keeps dying
    reloads.push(now);
    setTimeout(() => win && !win.isDestroyed() && win.loadURL(ENTRY), 1000 * reloads.length);
  });
  win.on('unresponsive', () => releaseMouse(win));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadURL(ENTRY);
}

function trayIcon() {
  const img = nativeImage.createFromPath(join(SRC, 'assets', 'tray.png'));
  return img.isEmpty() ? nativeImage.createEmpty() : img;
}

function rebuildTray() {
  tray.setContextMenu(Menu.buildFromTemplate(trayMenuTemplate(flags, {
    feed: () => send('pet:command', 'feed'),
    focusOn: () => { flags.focusMode = true; send('pet:command', 'focusOn'); rebuildTray(); },
    focusOff: () => { flags.focusMode = false; send('pet:command', 'focusOff'); rebuildTray(); },
    setStartWithWindows: (on) => setStartWithWindows(on),
    quit: () => app.quit(),
  })));
}

function setStartWithWindows(on) {
  flags.startWithWindows = !!on;
  if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: flags.startWithWindows });
  send('pet:command', flags.startWithWindows ? 'startWithWindowsOn' : 'startWithWindowsOff');
  rebuildTray();
}

function relayout() {
  const workArea = screen.getPrimaryDisplay().workArea;
  fitToWorkArea(win, workArea);
  send('pet:workArea', workArea);
}

async function start() {
  serveApp();

  // The tray needs focus mode before the renderer is up: read it from the save.
  flags.focusMode = deserialize(await loadState(statePath())).state.focusMode;
  flags.startWithWindows = app.isPackaged ? app.getLoginItemSettings().openAtLogin : false;

  ipcMain.on('pet:clickThrough', (e, on) => {
    if (!fromOurPage(e)) return;
    if (on) win.setIgnoreMouseEvents(true, { forward: true });
    else win.setIgnoreMouseEvents(false);
  });
  ipcMain.handle('pet:loadState', (e) => (fromOurPage(e) ? loadState(statePath()) : null));
  ipcMain.on('pet:saveState', async (e, text) => {
    if (!fromOurPage(e) || typeof text !== 'string' || text.length > 100_000) return;
    try { await saveState(statePath(), text); } catch (err) { console.error('save failed', err); }
    const waiters = saveWaiters; saveWaiters = []; waiters.forEach((w) => w());
  });
  ipcMain.on('pet:setStartWithWindows', (e, on) => { if (fromOurPage(e) && !!on !== flags.startWithWindows) setStartWithWindows(on); });

  createWindow();

  tray = new Tray(trayIcon());
  tray.setToolTip('Desktop Dog');
  rebuildTray();

  wirePower(powerMonitor, (kind) => send('pet:away', kind));
  for (const ev of ['display-metrics-changed', 'display-added', 'display-removed']) screen.on(ev, relayout);

  const query = await windowsNotificationStateQuery();
  if (query) {
    const watcher = createFullscreenWatcher({
      query,
      onChange: (hidden) => {
        if (!win || win.isDestroyed()) return;
        if (hidden) win.hide();
        else win.showInactive();
      },
    });
    setInterval(() => watcher.poll(), 1500);
  }

  app.on('second-instance', () => { if (win && !win.isDestroyed()) win.showInactive(); });
}

let quitting = false;
app.on('before-quit', (event) => {
  if (quitting || !win || win.isDestroyed()) return;
  event.preventDefault();
  quitting = true;
  const saved = waitForSave(QUIT_SAVE_WAIT_MS);
  send('pet:command', 'save');
  saved.then(() => app.quit());
});

app.on('window-all-closed', () => app.quit());
