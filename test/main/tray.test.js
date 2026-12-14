import { trayMenuTemplate } from '../../src/main/tray.js';

const handlers = { feed: vi.fn(), focusOn: vi.fn(), focusOff: vi.fn(), setStartWithWindows: vi.fn(), quit: vi.fn() };
const labels = (t) => t.map((i) => (i.type === 'separator' ? '---' : i.label));

test('tray labels match exactly', () => {
  expect(labels(trayMenuTemplate({ focusMode: false, startWithWindows: false }, handlers)))
    .toEqual(['Feed him', 'Send to bed', 'Start with Windows', '---', 'Quit']);
});

test('Send to bed flips to Wake up in focus mode, and each calls the right handler', () => {
  const off = trayMenuTemplate({ focusMode: false, startWithWindows: false }, handlers);
  off[1].click(); expect(handlers.focusOn).toHaveBeenCalledTimes(1);
  const on = trayMenuTemplate({ focusMode: true, startWithWindows: false }, handlers);
  expect(on[1].label).toBe('Wake up');
  on[1].click(); expect(handlers.focusOff).toHaveBeenCalledTimes(1);
  on[0].click(); expect(handlers.feed).toHaveBeenCalledTimes(1);
  on[4].click(); expect(handlers.quit).toHaveBeenCalledTimes(1);
});

test('the checkbox reflects startWithWindows and toggles it', () => {
  const a = trayMenuTemplate({ focusMode: false, startWithWindows: false }, handlers)[2];
  expect(a).toMatchObject({ type: 'checkbox', checked: false });
  a.click({ checked: true });
  expect(handlers.setStartWithWindows).toHaveBeenCalledWith(true);
  expect(trayMenuTemplate({ focusMode: false, startWithWindows: true }, handlers)[2].checked).toBe(true);
});
