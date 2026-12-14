// The app's only control panel.
export function trayMenuTemplate({ focusMode, startWithWindows }, handlers) {
  return [
    { label: 'Feed him', click: () => handlers.feed() },
    focusMode
      ? { label: 'Wake up', click: () => handlers.focusOff() }
      : { label: 'Send to bed', click: () => handlers.focusOn() },
    {
      label: 'Start with Windows',
      type: 'checkbox',
      checked: !!startWithWindows,
      click: (item) => handlers.setStartWithWindows(!!item?.checked),
    },
    { type: 'separator' },
    { label: 'Quit', click: () => handlers.quit() },
  ];
}
