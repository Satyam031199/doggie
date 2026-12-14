# Desktop Dog — manual test record (Task 13)

Run on the owner's Windows PC. Tick each item when it passes; note anything odd.

Machine: ______  Windows version: ______  Display scaling: ______  Date: ______

## Dev run (`npm ci && npm test`, then `npm start`)

- [ ] `npm test`: all tests pass
- [ ] He appears and walks along the bottom, just above the taskbar
- [ ] Clicks on empty screen reach the apps beneath (click a desktop icon, a window behind the strip)
- [ ] Typing in another app is never interrupted while he moves, or after clicking him
- [ ] Fetch: drag the ball and fling it; he chases, brings it back toward the pointer, drops it
- [ ] Clicking the bowl fills it; he walks over and eats, then wiggles
- [ ] Hovering and clicking him: he looks up, a heart appears
- [ ] Tray › Feed him fills the bowl
- [ ] Tray › Send to bed: he walks to his bed and sleeps; label changes to Wake up; Wake up wakes him
- [ ] Tray › Start with Windows toggles (checked state sticks)
- [ ] Tray › Quit closes him
- [ ] Taskbar moved to the top: the scene re-lays out along the bottom of the work area
- [ ] Taskbar moved to the left side: same
- [ ] 125% scaling: same apparent size, crisp pixels
- [ ] 150% scaling: same apparent size, crisp pixels
- [ ] A full-screen video (browser, F11 or the video's full-screen button) hides him; leaving full screen brings him back
- [ ] Leave the pointer still over him until he walks away, then click the app below: the click lands
- [ ] Throw the ball, and while he's carrying it use Tray › Send to bed: the ball is dropped and can be thrown again after Wake up
- [ ] Let the monitor turn off for 5 min without locking: note whether he's back in bed afterwards
- [ ] Task Manager: CPU while he's awake and walking is low
- [ ] Lock for 31 min, then unlock: he's in bed, wakes, a little hungrier
- [ ] Quit, then restart: same needs as before quitting
- [ ] Task Manager: CPU near 0% while he sleeps

## Installed run (`npm run dist`, install `dist/Desktop Dog Setup 1.0.0.exe`)

- [ ] Installs without an admin prompt
- [ ] He appears after install
- [ ] Start with Windows on, reboot: he appears after sign-in

## Notes
