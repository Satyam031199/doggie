import { BALL } from './constants.js';

// Strip coordinates, native px: y = 0 is the floor, increasing upward.
// (x, y) is the bottom-centre of the ball.

const finite = (v) => (Number.isFinite(v) ? v : 0);

export function createBall(x) {
  return { x, y: 0, vx: 0, vy: 0, held: false, atRest: true };
}

export function ballBounds(strip) {
  const r = BALL.radius;
  const minX = strip.left + r;
  const maxX = Math.max(minX, strip.right - r);
  const maxY = Math.max(0, strip.top - 2 * r);
  return { minX, maxX, maxY };
}

export function clampBall(ball, strip) {
  const { minX, maxX, maxY } = ballBounds(strip);
  return {
    ...ball,
    x: Math.min(maxX, Math.max(minX, finite(ball.x))),
    y: Math.min(maxY, Math.max(0, finite(ball.y))),
  };
}

export function throwBall(ball, vx, vy) {
  let x = finite(vx), y = finite(vy);
  // Scale first so 1e6-sized inputs don't overflow hypot's precision.
  const big = Math.max(Math.abs(x), Math.abs(y));
  if (big > BALL.maxSpeed) { x = (x / big) * BALL.maxSpeed; y = (y / big) * BALL.maxSpeed; }
  const speed = Math.hypot(x, y);
  if (speed > BALL.maxSpeed) { x *= BALL.maxSpeed / speed; y *= BALL.maxSpeed / speed; }
  return { ...ball, vx: x, vy: y, held: false, atRest: false };
}

const BOUNCE_STOP = 30; // below this vertical speed a floor hit stops bouncing

function substep(b, dt, bounds) {
  let { x, y, vx, vy } = b;
  const onFloor = y <= 0 && vy === 0;
  if (onFloor) {
    const dv = BALL.rollFriction * dt;
    vx = Math.abs(vx) <= dv ? 0 : vx - Math.sign(vx) * dv;
  } else {
    vy -= BALL.gravity * dt;
  }
  x += vx * dt;
  y += vy * dt;

  if (x < bounds.minX) { x = bounds.minX; vx = Math.abs(vx) * BALL.restitution; }
  if (x > bounds.maxX) { x = bounds.maxX; vx = -Math.abs(vx) * BALL.restitution; }
  if (y > bounds.maxY) { y = bounds.maxY; vy = -Math.abs(vy) * BALL.restitution; }
  if (y <= 0) {
    y = 0;
    if (vy < 0) {
      vy = -vy * BALL.restitution;
      vx *= 0.9; // a bounce scrubs a little speed
      if (vy < BOUNCE_STOP) vy = 0;
    }
  }
  const atRest = y === 0 && vy === 0 && Math.abs(vx) < BALL.restSpeed;
  if (atRest) vx = 0;
  return { ...b, x, y, vx, vy, atRest };
}

export function stepBall(ball, dtSec, strip) {
  if (ball.held) return ball;
  const bounds = ballBounds(strip);
  let b = clampBall({ ...ball, vx: finite(ball.vx), vy: finite(ball.vy) }, strip);
  if (b.atRest) return { ...b, vx: 0, vy: 0, y: 0 };
  let remaining = Math.max(0, finite(dtSec));
  while (remaining > 0 && !b.atRest) {
    const dt = Math.min(BALL.maxDt, remaining);
    b = substep(b, dt, bounds);
    remaining -= dt;
  }
  return b;
}
