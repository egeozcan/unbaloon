// Shared "heavy machine" motion: instead of snapping to a constant speed and
// stopping dead, things accelerate up to their top speed, coast, and brake so
// they settle exactly on the goal. Used for driving bases, arm tips, swivelling
// cannons and slewing houses.

export interface Motion1D {
  pos: number;
  vel: number;
}

// Advance `pos`/`vel` one step toward `goal`: accelerate (by at most `accel`
// per second²) up to `maxSpeed`, then brake along v = √(2·a·d) so the mover
// stops on the goal instead of overshooting it. A moving goal is simply chased.
export function arrive1D(pos: number, vel: number, goal: number, maxSpeed: number, accel: number, dt: number): Motion1D {
  if (dt <= 0) return { pos, vel };
  const d = goal - pos;
  const dist = Math.abs(d);
  const desired = Math.sign(d) * Math.min(maxSpeed, Math.sqrt(2 * accel * dist));
  const dvMax = accel * dt;
  vel += Math.max(-dvMax, Math.min(dvMax, desired - vel));
  const next = pos + vel * dt;
  // Landed (or would step past the goal while closing on it) → settle exactly.
  const passed = (goal - next) * d <= 0 && vel * d > 0;
  if (passed || (dist < 0.5 && Math.abs(vel) <= dvMax * 2)) return { pos: goal, vel: 0 };
  return { pos: next, vel };
}

export interface Motion2D {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

// The 2-D version of `arrive1D`: the velocity vector steers toward the goal with
// a bounded acceleration, so a tip sweeping between targets eases out, cruises
// and eases in (and curves naturally when the goal moves mid-swing).
export function arrive2D(
  x: number, y: number, vx: number, vy: number,
  gx: number, gy: number, maxSpeed: number, accel: number, dt: number,
): Motion2D {
  if (dt <= 0) return { x, y, vx, vy };
  const dx = gx - x;
  const dy = gy - y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-6) return { x: gx, y: gy, vx: 0, vy: 0 };
  const speed = Math.min(maxSpeed, Math.sqrt(2 * accel * dist));
  const wantX = (dx / dist) * speed;
  const wantY = (dy / dist) * speed;
  let ax = wantX - vx;
  let ay = wantY - vy;
  const dvMax = accel * dt;
  const dv = Math.hypot(ax, ay);
  if (dv > dvMax) {
    ax *= dvMax / dv;
    ay *= dvMax / dv;
  }
  vx += ax;
  vy += ay;
  const nx = x + vx * dt;
  const ny = y + vy * dt;
  const step = Math.hypot(vx, vy) * dt;
  // Close enough to land this frame (or about to pass it) → settle exactly.
  if (step >= dist || (dist < 0.5 && Math.hypot(vx, vy) <= dvMax * 2)) return { x: gx, y: gy, vx: 0, vy: 0 };
  return { x: nx, y: ny, vx, vy };
}

// Angular `arrive1D` that always turns the short way round. The returned angle
// may drift outside (-π, π]; callers that care can wrap it.
export function arriveAngle(angle: number, omega: number, goal: number, maxRate: number, accel: number, dt: number): Motion1D {
  let d = (goal - angle) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  const m = arrive1D(0, omega, d, maxRate, accel, dt);
  return { pos: angle + m.pos, vel: m.vel };
}

// Exponential smoothing that is frame-rate independent: moves `current` toward
// `target`, covering ~63% of the gap every `tau` seconds.
export function smoothToward(current: number, target: number, tau: number, dt: number): number {
  if (dt <= 0) return current;
  if (tau <= 0) return target;
  return target + (current - target) * Math.exp(-dt / tau);
}

// Distance from the point (px, py) to the segment a → b. Used to sweep a tool along
// the path it covered in one frame, so nothing slips through between two positions.
export function segmentPointDistance(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  px: number,
  py: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
