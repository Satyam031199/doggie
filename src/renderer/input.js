// Pointer handling. Events are { x, y, t } in native strip coordinates
// (y up from the floor) and milliseconds; app.js converts from the DOM.
const FLING_WINDOW_MS = 100;

export function flingVelocity(samples, now) {
  const recent = samples.filter((s) => s.t >= now - FLING_WINDOW_MS);
  if (recent.length < 2) return { vx: 0, vy: 0 };
  const a = recent[0];
  const b = recent[recent.length - 1];
  const dt = (b.t - a.t) / 1000;
  if (!(dt > 0)) return { vx: 0, vy: 0 };
  return { vx: (b.x - a.x) / dt, vy: (b.y - a.y) / dt };
}

export function createInput({ hitTest, commands, bridge }) {
  let clickThrough = null; // unknown until the first move
  let dragging = false;
  let pressed = null; // 'dog' | 'bowl' | 'bed' while a click is in progress
  let samples = [];
  let last = null; // last pointer position, for re-checking hover

  const setThrough = (v) => {
    if (clickThrough === v) return;
    clickThrough = v;
    bridge.setClickThrough(v);
  };
  const hover = (e) => {
    last = e;
    setThrough(!dragging && pressed === null && !hitTest(e.x, e.y));
  };

  return {
    onPointerMove(e) {
      commands.setPointer?.(e.x);
      if (dragging) {
        last = e;
        samples.push(e);
        if (samples.length > 64) samples = samples.slice(-32);
        commands.moveBall(e.x, e.y);
        return;
      }
      hover(e);
    },
    onPointerDown(e) {
      const hit = hitTest(e.x, e.y);
      if (!hit) return;
      if (hit === 'ball') {
        if (commands.grabBall(e.x, e.y) === false) return;
        dragging = true;
        samples = [e];
      } else {
        pressed = hit;
      }
      setThrough(false);
    },
    onPointerUp(e) {
      if (dragging) {
        samples.push(e);
        const { vx, vy } = flingVelocity(samples, e.t);
        commands.releaseBall(vx, vy);
        dragging = false;
        samples = [];
      } else if (pressed) {
        if (hitTest(e.x, e.y) === pressed) {
          if (pressed === 'bowl') commands.feed();
          else if (pressed === 'dog') commands.pet();
        }
        pressed = null;
      }
      hover(e);
    },
    // Things move under a still pointer: call every frame.
    recheck() {
      if (last && !dragging && pressed === null) hover(last);
    },
    isDragging: () => dragging,
  };
}
