// Renderer bootstrap: loads the save, runs the sim at a fixed 60 Hz, draws at
// most when something visible changes, and drops to 2 fps while he sleeps.
import { TIMING } from '../core/constants.js';
import { createClock } from '../core/away.js';
import { deserialize, serialize } from '../core/state.js';
import { layoutScene, clampSceneToStrip, hitTest } from '../core/scene.js';
import { createSim, stepSim, commands } from '../core/sim.js';
import { buildAll } from '../sprites/index.js';
import { createInput } from './input.js';
import { drawList, createSpriteCache, render, signature } from './render.js';

const bridge = window.petBridge;
const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
const anims = buildAll();
const sprite = createSpriteCache(anims, (w, h) => new OffscreenCanvas(w, h));

function currentLayout() {
  return layoutScene({ x: 0, y: 0, width: window.innerWidth, height: window.innerHeight }, window.devicePixelRatio);
}

function sizeCanvas(scene) {
  canvas.width = scene.widthDev;
  canvas.height = scene.floorDev;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
}

async function boot() {
  let scene = currentLayout();
  sizeCanvas(scene);

  const now = Date.now();
  const { state, awayMs } = deserialize(await bridge.loadState(), now);
  const sim = createSim(state, scene, now);
  if (awayMs > TIMING.maxNormalGapMs) commands.returnFromAway(sim, awayMs);

  const clock = createClock(Date.now());
  let acc = 0;
  let lastSig = '';
  let wakeLoop = () => {};

  const apply = ({ normalMs, awayMs: away }) => {
    if (away > 0) { commands.returnFromAway(sim, away); acc = 0; }
    if (normalMs > 0) acc += normalMs;
    wakeLoop();
  };

  const save = () => {
    sim.state.lastSeen = Date.now();
    return bridge.saveState(serialize(sim.state));
  };

  // Native strip coordinates from a pointer event.
  const toNative = (e) => ({
    x: (e.clientX * window.devicePixelRatio - scene.offsetXDev) / scene.scale,
    y: (scene.floorDev - e.clientY * window.devicePixelRatio) / scene.scale,
    t: e.timeStamp,
  });
  const input = createInput({
    hitTest: (x, y) => hitTest(sim, scene, x, y),
    bridge,
    commands: {
      feed: () => commands.feed(sim),
      pet: () => commands.pet(sim),
      grabBall: (x, y) => commands.grabBall(sim, x, y),
      moveBall: (x, y) => commands.moveBall(sim, x, y),
      releaseBall: (vx, vy) => commands.releaseBall(sim, vx, vy),
      setPointer: (x) => commands.setPointer(sim, x),
    },
  });
  const wrap = (fn) => (e) => { fn(toNative(e)); wakeLoop(); };
  window.addEventListener('pointermove', wrap(input.onPointerMove));
  window.addEventListener('pointerdown', (e) => { canvas.setPointerCapture?.(e.pointerId); wrap(input.onPointerDown)(e); });
  window.addEventListener('pointerup', wrap(input.onPointerUp));
  window.addEventListener('pointercancel', wrap(input.onPointerUp));
  document.addEventListener('mouseleave', () => commands.setPointer(sim, null));
  window.addEventListener('blur', () => bridge.setClickThrough(true));

  const relayout = () => {
    scene = currentLayout();
    sizeCanvas(scene);
    clampSceneToStrip(sim, scene);
    lastSig = '';
    wakeLoop();
  };
  window.addEventListener('resize', relayout);
  bridge.onWorkArea(relayout);

  bridge.onCommand((cmd) => {
    if (cmd === 'feed') commands.feed(sim);
    if (cmd === 'focusOn') { commands.setFocus(sim, true); save(); }
    if (cmd === 'focusOff') { commands.setFocus(sim, false); save(); }
    if (cmd === 'save') save();
    if (cmd === 'startWithWindowsOn') sim.state.startWithWindows = true;
    if (cmd === 'startWithWindowsOff') sim.state.startWithWindows = false;
    wakeLoop();
  });

  bridge.onAway((kind) => {
    const t = Date.now();
    if (kind === 'lock') apply(clock.lock(t));
    if (kind === 'unlock') apply(clock.unlock(t));
    if (kind === 'suspend') { apply(clock.suspend(t)); save(); }
    if (kind === 'resume') apply(clock.resume(t));
  });

  setInterval(save, TIMING.saveEveryMs);

  const quiet = () => sim.state.dog.asleep && sim.ball.atRest && sim.ballHolder === null && !input.isDragging() && sim.effects.length === 0;

  let timer = null;
  let rafId = null;
  function frame() {
    timer = null;
    rafId = null;
    apply(clock.tick(Date.now()));
    const stepMs = TIMING.stepMs;
    if (acc > 1000) {
      stepSim(sim, acc / 1000); // e.g. a 20-minute lock: lived, in 1 s chunks
      acc = 0;
    } else {
      let n = 0;
      while (acc >= stepMs && n < TIMING.maxStepsPerFrame) { stepSim(sim, stepMs / 1000); acc -= stepMs; n++; }
      if (n === TIMING.maxStepsPerFrame) acc = 0;
    }
    input.recheck();
    const list = drawList(sim, scene, anims, performance.now());
    const sig = signature(list);
    if (sig !== lastSig) { render(ctx, list, sprite); lastSig = sig; }
    schedule();
  }
  function schedule() {
    if (timer || rafId) return;
    if (quiet()) timer = setTimeout(frame, 1000 / TIMING.sleepFps);
    else rafId = requestAnimationFrame(frame);
  }
  wakeLoop = () => {
    if (timer && !quiet()) { clearTimeout(timer); timer = null; schedule(); }
  };
  schedule();
}

boot().catch((err) => console.error('Desktop Dog failed to start', err));
