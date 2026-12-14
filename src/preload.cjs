// The renderer's only door to the main process.
const { contextBridge, ipcRenderer } = require('electron');

const listen = (channel, fn) => ipcRenderer.on(channel, (_event, payload) => fn(payload));

contextBridge.exposeInMainWorld('petBridge', {
  setClickThrough: (on) => ipcRenderer.send('pet:clickThrough', !!on),
  loadState: () => ipcRenderer.invoke('pet:loadState'),
  saveState: (text) => ipcRenderer.send('pet:saveState', String(text)),
  onCommand: (fn) => listen('pet:command', fn),
  onAway: (fn) => listen('pet:away', fn),
  onWorkArea: (fn) => listen('pet:workArea', fn),
  setStartWithWindows: (on) => ipcRenderer.send('pet:setStartWithWindows', !!on),
});
