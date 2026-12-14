# Desktop Pet Dog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Windows desktop app with a pixel-art golden retriever who roams
the bottom of the screen, naps, plays fetch, gets hungry, and gets visibly
sad when unfed.

**Architecture:** An Electron main process owns one transparent, frameless,
always-on-top, click-through overlay window that covers the primary
monitor's work area, plus the tray menu, power and lock events, and the
save file. The renderer runs a fixed-step simulation of pure, unit-tested
core modules (needs, mood, away rules, ball physics, behaviors), and draws
sprites defined as text pixel maps onto a canvas. All game logic lives in
`src/core/` with no Electron or DOM imports, so it runs under Vitest in
Node.

**Tech Stack:** Electron (current stable), plain JavaScript ES modules
(`"type": "module"`), Vitest, electron-builder (NSIS, per-user), pngjs
(dev only, for the sprite contact sheet).

**Spec:** `docs/superpowers/specs/2026-12-14-desktop-pet-dog-design.md`

## Global Constraints

- Windows 10 and 11, 64-bit. Per-user installer, no admin rights.
- Overlay window: transparent, frameless, always on top, `skipTaskbar`,
  `focusable: false`, click-through except over dog, ball, bowl, and bed.
  It may be hidden under full-screen apps.
- Primary monitor only. The scene is a strip along the bottom of `workArea`.
- Animation at 12 fps. Movement may interpolate at display rate. Near-zero
  work while the dog is asleep and nothing moves.
- Integer pixel scale, no smoothing: native sprite size 32 px, scale 3× at
  100% display scaling, and the same apparent size at any scaling.
- Needs are 0–100: `fullness`, `energy`, `happiness`.
- Hungry: fullness < 40. Very hungry: fullness < 15.
- Fullness goes from 100 to below 40 in about 3 h of awake PC time, and
  below 15 in about 5 h.
- Awake dog wants a nap every 45–90 min. Naps last 10–25 min.
- Away = app not running, PC asleep or hibernating, or screen locked for
  more than 30 min. Away decay is ¼ of the normal fullness rate, with a
  fullness floor at "very hungry" (pinned: 10). Energy is full on return.
  Happiness can't go below the `sad` threshold. He returns in his bed and
  wakes.
- Never sick, never runs away, never dies. No state represents these.
- State is saved to `app.getPath('userData')/pet-state.json` every 60 s and
  on quit. A corrupt or missing save gives a fresh, content, well-fed dog.
  It never crashes.
- No sounds in v1. `src/core/events.js` emits named events so sound can be
  attached later.
- All art is original, drawn in this repo as pixel maps.
- Tray menu: Feed him · Send to bed / Wake up · Start with Windows
  (checkbox, off by default) · Quit. No main window, no taskbar button.

## Review Focus

1. **Clock jumps.** dt ≤ 0 (system clock moved back) is ignored. A gap
   over 60 s between ticks counts as away time, not a giant normal tick.
   (Task 3)
2. **Damaged save file.** Truncated JSON, wrong types, NaN, or
   out-of-range numbers load as clamped or default values without
   throwing. (Task 4)
3. **Extreme throws.** A ball flung at any velocity, or released above or
   outside the strip, ends up at rest inside the strip within 10 s.
   (Task 5)
4. **Work area changes while things move.** If the taskbar moves or the
   resolution changes, the dog, ball, bed, and bowl are re-clamped inside
   the new strip. (Task 9)
5. **Repeated or badly timed feeding.** Ten rapid feed clicks, feeding
   while he's eating, or feeding while he's asleep: food appears once,
   fullness never exceeds 100, and a sleeping dog eats only after waking.
   (Task 7)

---

## File Structure

```
package.json                 scripts: test, start, dist, sheet
electron-builder.yml         NSIS per-user config
src/main/main.js             app lifecycle, overlay window, IPC, save timer
src/main/window.js           overlayWindowOptions(workArea), fitToWorkArea()
src/main/tray.js             trayMenuTemplate(state, handlers)
src/main/power.js            wires powerMonitor → renderer 'away' messages
src/main/store.js            saveState/loadState (atomic file write)
src/preload.cjs              contextBridge: petBridge API
src/renderer/index.html      full-window canvas
src/renderer/app.js          bootstraps sim + render loop + input
src/renderer/render.js       draw scene to canvas
src/renderer/input.js        pointer → hit-test, drag/fling, click
src/core/constants.js        all tuning numbers
src/core/rng.js              createRng(seed)
src/core/needs.js            createNeeds, tickNeeds
src/core/mood.js             deriveMood, happinessTarget, driftHappiness
src/core/away.js             applyAway, createClock
src/core/state.js            createState, serialize, deserialize
src/core/ball.js             createBall, throwBall, stepBall
src/core/scene.js            layoutScene, clampSceneToStrip, hitTest, pixelScale
src/core/events.js           createEmitter
src/core/behaviors/engine.js registerBehavior, pickBehavior, stepDog
src/core/behaviors/*.js      one file per behavior
src/core/sim.js              createSim, stepSim, sim commands
src/sprites/palette.js       PALETTE
src/sprites/format.js        parseFrame, buildAnimations
src/sprites/dog.js           dog animation pixel maps (per mood)
src/sprites/props.js         bed, bowl (empty/full), ball
src/sprites/effects.js       z, heart, sigh, crumbs
scripts/contact-sheet.js     renders every sprite to sheet.png for review
test/**/*.test.js            mirrors src/core and src/sprites
```

---

### Task 1: Project scaffold and test runner

**Files:**
- Create: `package.json`, `.gitignore`, `test/smoke.test.js`, `src/core/constants.js`

**Interfaces:**
- Produces: `npm test` (vitest run), and `src/core/constants.js`
  exporting `NEEDS`, `THRESHOLDS`, `RATES`, `AWAY`, `TIMING`, `RENDER`
  objects. Every later tuning number lives here.

- [ ] **Step 1:** `npm init -y`. Set `"type": "module"`, `"main": "src/main/main.js"`, scripts `test: vitest run`, `start: electron .`, `dist: electron-builder --win`, `sheet: node scripts/contact-sheet.js`. Dev-install `vitest electron electron-builder pngjs`. Add `.gitignore` with `node_modules/ dist/ sheet.png`.
- [ ] **Step 2: Write the failing test** `test/smoke.test.js`:
```js
import { THRESHOLDS, AWAY, RENDER } from '../src/core/constants.js';
test('constants pin spec values', () => {
  expect(THRESHOLDS.hungry).toBe(40);
  expect(THRESHOLDS.veryHungry).toBe(15);
  expect(AWAY.fullnessRateFactor).toBe(0.25);
  expect(AWAY.fullnessFloor).toBe(10);
  expect(AWAY.lockThresholdMs).toBe(30 * 60 * 1000);
  expect(RENDER.nativeSize).toBe(32);
  expect(RENDER.baseScale).toBe(3);
  expect(RENDER.animFps).toBe(12);
});
```
- [ ] **Step 3:** Run `npm test`. Expected: FAIL (module not found).
- [ ] **Step 4:** Create `constants.js`. `RATES.fullnessPerSec = 60 / (3 * 3600)` (100→40 in 3 h, which also gives <15 by about 4.6 h ✓). `RATES.energyAwakePerSec` is chosen so a full dog reaches the sleepy threshold (`THRESHOLDS.sleepy = 25`) in about 67 min, `RATES.energyRunMultiplier = 3`, and `RATES.energySleepPerSec` refills from 25 to 100 in about 15 min. `TIMING.maxNormalGapMs = 60000`, `TIMING.saveEveryMs = 60000`, `TIMING.stepMs = 1000/60`. `THRESHOLDS.sad = 35`, `THRESHOLDS.verySad = 15`, `THRESHOLDS.happy = 70`.
- [ ] **Step 5:** Run `npm test`. Expected: PASS.
- [ ] **Step 6:** Commit `chore: scaffold project and constants`.

### Task 2: Needs and mood

**Files:**
- Create: `src/core/needs.js`, `src/core/mood.js`, `src/core/rng.js`
- Test: `test/core/needs.test.js`, `test/core/mood.test.js`

**Interfaces:**
- Produces:
  - `createNeeds() → {fullness:100, energy:100, happiness:60}`
  - `tickNeeds(needs, dtSec, activity) → needs`, where `activity` is one
    of `'idle'|'walk'|'run'|'sleep'|'eat'`. Pure, returns a new object,
    clamps to 0–100.
  - `happinessTarget(needs, recentPlaySec) → number`
  - `driftHappiness(needs, dtSec, recentPlaySec) → needs`. Moves happiness
    toward the target at most 0.05/s.
  - `deriveMood(needs, isAsleep) → 'happy'|'content'|'hungry'|'sad'|'verySad'|'sleepy'|'asleep'`
  - `createRng(seed) → { next(): number in [0,1), range(a,b), pick(weightedEntries) }`
    (mulberry32)

- [ ] **Step 1: Write failing tests:**
  - `fullness drops below 40 after 3h idle and below 15 by 5h`: tick 60 s steps. Assert ≥ 40 at 2.9 h, < 40 by 3.05 h, < 15 at 5 h.
  - `energy reaches sleepy between 45 and 90 min awake idle`.
  - `sleep restores energy to 100 within 25 min from 25`.
  - `values clamp to 0..100` (huge dt, negative start).
  - `tickNeeds is pure` (input object unchanged).
  - `deriveMood priorities`: asleep → `'asleep'`. Fullness 10, happiness 10 → `'verySad'`. Fullness 30, happiness 50 → `'hungry'`. Happiness 30, fullness 80 → `'sad'`. Energy 20 → `'sleepy'`. Happiness 80, fullness 80 → `'happy'`. Otherwise `'content'`.
  - `happiness drifts, never jumps`: one 1 s drift changes it by ≤ 0.05.
  - `starving lowers target`: target with fullness 10 < target with fullness 90; recentPlay raises it.
  - `rng is deterministic per seed`.
- [ ] **Step 2:** Run `npx vitest run test/core`. Expected: FAIL.
- [ ] **Step 3:** Implement the signatures above. Mood priority order: asleep, verySad (happiness < `verySad`), sad (happiness < `sad`), hungry (fullness < `hungry`), sleepy (energy < `sleepy`), happy, content.
- [ ] **Step 4:** Run tests. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): needs, mood, rng`.

### Task 3: Away rules and the clock

**Files:**
- Create: `src/core/away.js`
- Test: `test/core/away.test.js`

**Interfaces:**
- Consumes: `tickNeeds`, constants.
- Produces:
  - `applyAway(state, awayMs) → state`. Fullness drops by
    `RATES.fullnessPerSec * AWAY.fullnessRateFactor * awayMs/1000`, never
    below `min(current, AWAY.fullnessFloor)`. Energy is set to 100.
    Happiness drops by the same proportion as normal hunger would cause,
    never below `min(current, THRESHOLDS.sad)`. Sets
    `state.dog.location = 'bed'` and `state.dog.asleep = true` with
    `wakeInMs = 3000`.
  - `createClock(now) → { tick(now) → {normalMs, awayMs}, lock(now), unlock(now) → {normalMs, awayMs}, suspend(now), resume(now) → {normalMs, awayMs} }`.
    Rules: dt ≤ 0 → `{0,0}`. dt > `TIMING.maxNormalGapMs` → all `awayMs`.
    Lock spans ≤ 30 min count as `normalMs`, longer spans count as
    `awayMs` (the whole span). Suspend to resume is always `awayMs`. While
    locked, `tick` returns `{0,0}`.

- [ ] **Step 1: Write failing tests:**
  - `weekend away leaves hungry, mopey, not heartbroken`: 60 h → fullness === 10, happiness ≥ 35, energy 100, asleep in bed.
  - `short away is gentle`: 1 h away loses ¼ of what 1 h awake loses.
  - `away never raises a stat it lowers` (fullness 5 stays 5).
  - `clock ignores backwards time`.
  - `clock turns a 2-minute gap into away time`.
  - `lock 20 min → normal, lock 45 min → away 45 min`.
  - `suspend/resume → away`.
  - `ticks while locked return nothing`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): away rules and clock`.

### Task 4: State and save file

**Files:**
- Create: `src/core/state.js`, `src/main/store.js`
- Test: `test/core/state.test.js`, `test/main/store.test.js`

**Interfaces:**
- Produces:
  - `createState() → { version:1, needs, dog:{x, facing:'right', location:'free', asleep:false, behavior:null}, bowlFull:false, focusMode:false, startWithWindows:false, lastSeen:number }`
  - `serialize(state) → string`, which saves only the persistent fields
    (needs, bowlFull, focusMode, startWithWindows, lastSeen).
  - `deserialize(text, now) → { state, awayMs }`. Never throws. Bad or
    missing input gives `createState()` with `awayMs: 0`. Numbers are
    clamped. Non-finite values fall back to defaults. `awayMs = max(0, now - lastSeen)`.
  - `saveState(filePath, text) → Promise<void>`: write `file.tmp`, then
    rename over the original.
  - `loadState(filePath) → Promise<string|null>`: null if missing or
    unreadable.

- [ ] **Step 1: Write failing tests:** round-trip preserves persistent fields. `deserialize('')`, `('{"needs":')`, `('null')`, `('{"needs":{"fullness":"lots"}}')`, and `('{"needs":{"fullness":1e9,"energy":NaN}}')` each give valid needs within 0–100 with no throw. Future `lastSeen` → `awayMs` 0. `saveState` then `loadState` round-trips in a temp dir. `loadState` on a missing path → null. An interrupted write (leftover `.tmp`) doesn't break the next load.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: state serialization and atomic save`.

### Task 5: Ball physics

**Files:**
- Create: `src/core/ball.js`
- Test: `test/core/ball.test.js`

**Interfaces:**
- Produces (units are native pixels and seconds, strip coordinates with
  y = 0 at the floor and increasing upward):
  - `createBall(x) → {x, y:0, vx:0, vy:0, held:false, atRest:true}`
  - `throwBall(ball, vx, vy) → ball` (clamps speed to 2000 px/s)
  - `stepBall(ball, dtSec, strip:{left,right,top}) → ball`: gravity
    1500 px/s², restitution 0.55 on the floor and walls, rolling friction
    on the floor, `atRest` when |v| < 5 on the floor.
- [ ] **Step 1: Write failing tests:** `extreme throws settle inside strip within 10 s` (property loop over vx, vy ∈ {−1e6, −800, 0, 800, 1e6} and start positions inside and outside the strip; assert inside bounds every step and `atRest` by 10 s). `a gentle toss travels and stops`. `held ball ignores physics`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Clamp the position into the strip before integrating.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): ball physics`.

### Task 6: Behavior engine and autonomous behaviors

**Files:**
- Create: `src/core/events.js`, `src/core/behaviors/engine.js`, and `wander.js sit.js lieDown.js sniff.js scratch.js lookAround.js sleep.js goToBowl.js` in `src/core/behaviors/`
- Test: `test/core/behaviors.test.js`

**Interfaces:**
- Consumes: `deriveMood`, `createRng`.
- Produces:
  - Behavior unit shape. Each file default-exports:
    `{ id: string, weight(ctx) → number /* 0 = ineligible */, start(dog, ctx) → dog, update(dog, dtSec, ctx) → {dog, done:boolean}, anim(dog, mood) → animName, activity(dog) → needs activity }`
  - `ctx = { needs, mood, scene, ball, bowlFull, focusMode, rng, emit }`
  - `createRegistry() → { register(behavior), all() }`
  - `pickBehavior(registry, ctx) → behavior` (weighted by `rng.pick`)
  - `stepDog(dog, dtSec, registry, ctx) → dog`. Runs the current
    behavior. When it's done, picks the next one.
  - `createEmitter() → { on(name, fn), emit(name, payload) }`
  - Walk speed by mood: happy 60, content 45, hungry 40, sad 25, verySad
    18 px/s. Run speed: 140 px/s. These go in constants.
- [ ] **Step 1: Write failing tests** (seeded rng, 1,000 picks each):
  - `sleepy dog mostly heads to bed` (sleep share > 70%).
  - `hungry dog visits bowl often` (goToBowl > 40%). goToBowl ends with
    the dog sitting at the bowl, looking toward the screen (`anim ===
    'lookUp'` at some point).
  - `very sad dog only lies by the bowl or wanders slowly`.
  - `every behavior's duration is randomized` (two seeds give different
    durations).
  - `sleep ends when energy is full or after 25 min, never before 10 min`
    unless woken.
  - `walking speed follows mood`.
  - `the dog stays inside the strip` through 10,000 random steps.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Durations come from `rng.range` per behavior (in constants).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): behavior engine and autonomous behaviors`.

### Task 7: Care interactions — feeding, eating, petting, focus mode

**Files:**
- Create: `src/core/behaviors/eat.js`, `src/core/behaviors/petReaction.js`, `src/core/behaviors/focusSleep.js`, `src/core/behaviors/index.js`, `src/core/sim.js`
- Test: `test/core/sim.test.js`

**Interfaces:**
- Consumes: everything in Tasks 2–6.
- Produces:
  - `createDefaultRegistry() → registry` in `behaviors/index.js`, which
    registers every behavior file. Each new behavior adds one line here.
  - `createSim(state, scene, seed) → sim` (uses `createDefaultRegistry()`)
  - `stepSim(sim, dtSec) → sim`. Ticks needs (using the behavior's
    activity), drifts happiness, steps the dog, steps the ball.
  - `commands`: `feed(sim)`, `pet(sim)`, `setFocus(sim, on)`,
    `grabBall(sim, x, y)`, `moveBall(sim, x, y)`, `releaseBall(sim, vx, vy)`
  - Emits events: `'fed'`, `'ate'`, `'petted'`, `'sigh'`, `'fetched'`,
    `'fellAsleep'`, `'woke'`.
- [ ] **Step 1: Write failing tests:**
  - `feeding an awake hungry dog`: bowl fills, he walks to it, `eat` runs
    about 3 s, fullness → 100, bowl empty, `'ate'` emitted. Happiness
    rises over the next ~60 s, not instantly.
  - `ten rapid feed clicks fill the bowl once` (fullness ≤ 100, one `'fed'`).
  - `feed while eating is ignored`.
  - `feed while asleep: bowl stays full until he wakes, then he eats`.
  - `a full dog sniffs a full bowl and leaves, food stays` (fullness > 90).
  - `pet: lookUp + heart + happiness +5, cooldown 10 s`.
  - `focus mode: walks to bed and sleeps until setFocus(false). The ball
    is ignored and needs keep ticking`.
  - `no behavior or state represents sick, gone, or dead` (registry ids
    snapshot).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): feeding, petting, focus mode, sim`.

### Task 8: Fetch

**Files:**
- Create: `src/core/behaviors/fetch.js`
- Modify: `src/core/behaviors/index.js` (register fetch), `src/core/sim.js` (fetch preempts the current behavior when the
  ball is released, if eligible)
- Test: `test/core/fetch.test.js`

**Interfaces:**
- Consumes: `stepBall`, the engine, `sim.commands.releaseBall`.
- Produces: the fetch behavior, with phases `chase → pickUp → return → drop`.
  The return target is `ctx.pointerX` if it's inside the strip, otherwise
  the strip's center. `sim` gains `setPointer(sim, x|null)`.
- [ ] **Step 1: Write failing tests:**
  - `happy dog runs (140 px/s), picks up, returns to pointer, drops`.
    Happiness +4, energy −3, `'fetched'`.
  - `sad dog walks to fetch` (speed = sad walk speed).
  - `very sad dog looks at the ball and doesn't move`.
  - `asleep or focus mode: ball ignored`.
  - `ball thrown while he's carrying it is impossible` (the ball is held by
    the dog, and grabBall returns false).
  - `ten fetches in a row bring the nap sooner` (energy is lower than
    after ten idle minutes).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): fetch`.

### Task 9: Scene layout, scaling, hit-testing

**Files:**
- Create: `src/core/scene.js`
- Test: `test/core/scene.test.js`

**Interfaces:**
- Produces:
  - `pixelScale(devicePixelRatio) → integer` = `max(1, round(RENDER.baseScale * dpr))`
    device pixels per native pixel.
  - `layoutScene(workAreaDip:{x,y,width,height}, dpr) → { strip:{left, right, top}, bed:{x}, bowl:{x}, scale }`.
    The strip covers the full width and is 48 native px tall. The bed is
    24 native px from the left, the bowl 24 from the right, in native
    coordinates.
  - `clampSceneToStrip(sim, scene) → sim`. Re-clamps the dog x, ball x/y,
    and any walk targets.
  - `hitTest(sim, scene, xNative, yNative) → 'dog'|'ball'|'bowl'|'bed'|null`.
    Uses each sprite's opaque-pixel bounding box. Ball first, then dog,
    then bowl, then bed.
- [ ] **Step 1: Write failing tests:** scale 3/4/5/6 for dpr 1/1.25/1.5/2 (1.25 → 4). Layout is centered on `workArea`, and a taskbar on the left or top (offset x/y) still puts the strip at the bottom of the work area. A narrow 800 px work area still separates the bed and bowl. Shrinking the width from 2560 to 1280 with the dog at x = 2000 re-clamps him inside. Hit-test misses in empty space and hits the ball before the dog when they overlap.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): scene layout, scaling, hit-test`.

### Task 10: Pixel art

**Files:**
- Create: `src/sprites/palette.js`, `src/sprites/format.js`, `src/sprites/dog.js`, `src/sprites/props.js`, `src/sprites/effects.js`, `scripts/contact-sheet.js`
- Test: `test/sprites/sprites.test.js`

**Interfaces:**
- Produces:
  - `PALETTE`: char → hex. `.` is transparent, `G` #EF9F27 gold, `D`
    #BA7517 dark gold, `C` #FAC775 cream, `K` #2C2C2C eye/nose, `T`
    #E24B4A tongue, plus prop colors (8 or fewer dog colors).
  - Frame format: an array of 32 strings of 32 chars each (props and
    effects may be smaller, as declared).
  - `buildAnimations(defs) → { [name]: { frames: Uint8ClampedArray[] (RGBA), w, h, fps, loop } }`
  - Required dog animations for every mood in
    `happy content hungry sad verySad`: `idle`, `walk` (4+ frames).
    Shared: `run`, `sit`, `lookUp`, `lie`, `sleep` (z via effect), `eat`,
    `carry` (run with ball), `sniff`, `scratch`, `yawn`, `wiggle`.
    Props: `bed`, `bowlEmpty`, `bowlFull`, `ball`. Effects: `z`, `heart`,
    `sigh`, `crumbs`.
- [ ] **Step 1: Write failing tests:** every frame has its declared dimensions and uses only palette chars. Every `anim()` name any behavior can return, for every mood, exists in the built set (enumerate `createDefaultRegistry().all()`). The dog uses ≤ 8 non-transparent colors. The sad frames' head-top row is lower than the happy frames' (posture carries emotion: compare the first opaque row of the head region).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Draw the frames per the spec's Art direction: side view, chunky, posture-first emotion. Happy: tall stance, head up, raised wagging tail, tongue out. Sad: lowered body, head level with the body, flat ears, low still tail, line eyes.
- [ ] **Step 4:** Run tests. Expected: PASS.
- [ ] **Step 5:** Implement `scripts/contact-sheet.js` (pngjs; every animation as a row at 4× scale with labels written to the console). Run `npm run sheet`, open `sheet.png`, and check that he reads as a golden retriever and that happy versus sad is obvious at a glance. Fix any frames that don't read.
- [ ] **Step 6:** Commit `feat(sprites): golden retriever pixel art`.

### Task 11: Renderer and input

**Files:**
- Create: `src/renderer/index.html`, `src/renderer/app.js`, `src/renderer/render.js`, `src/renderer/input.js`
- Test: `test/renderer/input.test.js`

**Interfaces:**
- Consumes: `createSim/stepSim/commands`, `layoutScene/hitTest/clampSceneToStrip/pixelScale`,
  `buildAnimations`, `createClock`, `applyAway`, `serialize/deserialize`,
  and `window.petBridge` (Task 12).
- Produces:
  - `createInput({ hitTest, commands, bridge }) → { onPointerMove(e), onPointerDown(e), onPointerUp(e) }`.
    Over a hit → `bridge.setClickThrough(false)`. Over empty space while
    not dragging → `true`. Click on bowl → `feed`. Click on dog → `pet`.
    Drag on ball → grab/move. Release → `releaseBall` with the velocity
    averaged over the last 100 ms of pointer samples.
  - `render(ctx, sim, scene, anims, timeMs)`: `imageSmoothingEnabled = false`.
    Draws the bed, bowl, ball, dog (flipped by facing), and effects at
    integer device-pixel positions, from the strip bottom.
  - Loop: `requestAnimationFrame`, fixed 60 Hz sim steps, animation frame
    = `floor(timeMs * 12/1000)`. When the dog is asleep and the ball is at
    rest, switch to `setTimeout` at 2 fps.
- [ ] **Step 1: Write failing tests** (input with fake bridge and commands): hover over the dog turns click-through off. Leaving turns it back on, but not mid-drag. A click on the bowl calls `feed` once. Fling velocity from synthetic samples is correct to ±5%. A drag starting on empty space does nothing.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the input, render, and loop.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(renderer): canvas render loop and pointer input`.

### Task 12: Main process — overlay window, tray, power, saving

**Files:**
- Create: `src/main/main.js`, `src/main/window.js`, `src/main/tray.js`, `src/main/power.js`, `src/preload.cjs`
- Test: `test/main/window.test.js`, `test/main/tray.test.js`

**Interfaces:**
- Consumes: `saveState/loadState` (Task 4).
- Produces:
  - `overlayWindowOptions(workArea) → BrowserWindowConstructorOptions` with
    `transparent:true, frame:false, alwaysOnTop:true, skipTaskbar:true, focusable:false, resizable:false, hasShadow:false`,
    bounds = workArea, and preload `src/preload.cjs`.
    After creation: `setIgnoreMouseEvents(true, {forward:true})`.
  - `trayMenuTemplate({focusMode, startWithWindows}, handlers) → MenuItemConstructorOptions[]`.
    Labels exactly: `Feed him`, `Send to bed` or `Wake up` (by focusMode),
    `Start with Windows` (checkbox), separator, `Quit`.
  - Preload `petBridge`: `setClickThrough(bool)`, `loadState() → Promise<string|null>`,
    `saveState(text)`, `onCommand(fn)` (tray commands `'feed' | 'focusOn' | 'focusOff'`),
    `onAway(fn)` (`'lock'|'unlock'|'suspend'|'resume'`), `onWorkArea(fn)`,
    `setStartWithWindows(bool)`.
  - Main wires `powerMonitor` `lock-screen/unlock-screen/suspend/resume` →
    `onAway`, and `screen` `display-metrics-changed/display-added/display-removed` →
    reposition the window to the new primary workArea + `onWorkArea`.
    `app.setLoginItemSettings({openAtLogin})` for Start with Windows.
    Saves on the renderer's 60 s timer and on `before-quit` (asks the
    renderer for state, waits up to 1 s). Single-instance lock.
- [ ] **Step 1: Write failing tests:** window options match the list above. The tray template labels match exactly, flip with focusMode, and the checkbox reflects `startWithWindows`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. A tray icon PNG is generated from the dog's `idle/content` frame 0 at 16 and 32 px.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(main): overlay window, tray, power events, saving`.

### Task 13: Package and verify on Windows

**Files:**
- Create: `electron-builder.yml`
- Create: `docs/manual-test.md` (the checklist below, ticked when run)

**Interfaces:**
- Consumes: everything.
- Produces: `dist/Desktop Dog Setup <version>.exe`.

- [ ] **Step 1:** `electron-builder.yml`: `appId: com.desktopdog.app`, `productName: Desktop Dog`, `win.target: nsis`, `nsis.oneClick: true`, `nsis.perMachine: false`, icon from the tray art at 256 px.
- [ ] **Step 2:** On the owner's Windows PC: `npm ci && npm test`. Expected: all tests pass.
- [ ] **Step 3:** `npm start` and run `docs/manual-test.md`:
  he walks above the taskbar; clicks on empty screen reach the apps
  beneath; typing elsewhere is never interrupted; fetch works by
  drag-fling; clicking the bowl feeds him; hovering and clicking pets
  him; the tray items all work; moving the taskbar to the top and side
  re-lays the scene; 125% and 150% scaling keep him the same size and
  crisp; a full-screen video hides him; locking for 31 min then
  unlocking shows a gently hungrier dog; quit then restart keeps his
  state; CPU in Task Manager is near 0% while he sleeps.
- [ ] **Step 4:** `npm run dist`, install the `.exe` without admin, and repeat a quick smoke run (he appears; Start with Windows survives a reboot).
- [ ] **Step 5:** Commit `chore: packaging config and manual test record`.
