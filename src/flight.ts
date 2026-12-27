// Shared fixed-wing flight for the plane and the purple skywriter: both strafe
// around the player's focus point by flying at a waypoint a fixed overshoot PAST
// the focus (clamped on-screen), then reversing — plus a turn bias — for the next
// pass, so successive runs sweep in from varied directions.

import { smoothToward } from './motion';

// Smallest signed angle to rotate `from` toward `to`, in (-π, π].
export function angleDiff(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Turn `current` toward `target` by at most `maxStep` radians.
export function steer(current: number, target: number, maxStep: number): number {
  const d = angleDiff(current, target);
  if (d > maxStep) return current + maxStep;
  if (d < -maxStep) return current - maxStep;
  return target;
}

// The mutable pose a strafing craft shares with the solver. Both plane managers
// satisfy this structurally (the solver advances position, banks the heading, and
// rotates runAngle at each turnaround).
export interface StrafingCraft {
  x: number;
  y: number;
  heading: number;  // travel direction, radians
  runAngle: number; // direction of the current strafing run; rotated each pass
  turnVel: number;  // current yaw rate (rad/s) — eased, so turns roll in and out
  roll: number;     // visual roll, -1..1: ±1 upright facing right/left, 0 edge-on mid-roll
}

export interface StrafeParams {
  focusX: number;
  focusY: number;
  speed: number;        // CSS px/s cruise speed
  turnRate: number;     // rad/s banking limit
  turnAccel: number;    // rad/s² — how quickly the yaw rate can build or ease off
  overshoot: number;    // how far past the focus each run flies
  arriveRadius: number; // reaching within this of the waypoint ends the run
  turnBias: number;     // extra rotation on top of the reversal each pass
  margin: number;       // half the craft size — the craft is kept fully on-screen
  screenWidth: number;
  screenHeight: number;
}

// Advance one frame of the strafing flight; returns true when the waypoint was
// reached and the craft reversed for its next pass (the skywriter cashes in its
// marked balloons on that signal).
export function flyStrafe(craft: StrafingCraft, dt: number, p: StrafeParams): boolean {
  // The waypoint sits past the focus along the run direction, but is clamped
  // on-screen so the turnaround is anchored where the craft can actually reach.
  const wx = clamp(p.focusX + Math.cos(craft.runAngle) * p.overshoot, p.margin, p.screenWidth - p.margin);
  const wy = clamp(p.focusY + Math.sin(craft.runAngle) * p.overshoot, p.margin, p.screenHeight - p.margin);

  const desired = Math.atan2(wy - craft.y, wx - craft.x);
  // Ease the yaw rate: build into a turn and ease out of it so the heading
  // settles onto the new course without a kink (arrive-style, no overshoot).
  const d = angleDiff(craft.heading, desired);
  const wantRate = Math.sign(d) * Math.min(p.turnRate, Math.sqrt(2 * p.turnAccel * Math.abs(d)));
  const dv = p.turnAccel * dt;
  craft.turnVel += clamp(wantRate - craft.turnVel, -dv, dv);
  craft.heading += craft.turnVel * dt;
  // Roll over (through edge-on) when the course swings between left and right.
  craft.roll = smoothToward(craft.roll, Math.cos(craft.heading) >= 0 ? 1 : -1, 0.16, dt);
  craft.x += Math.cos(craft.heading) * p.speed * dt;
  craft.y += Math.sin(craft.heading) * p.speed * dt;

  // Safety net: a banking U-turn near an edge can briefly steer outward — never
  // let the craft leave the screen entirely.
  craft.x = clamp(craft.x, p.margin, p.screenWidth - p.margin);
  craft.y = clamp(craft.y, p.margin, p.screenHeight - p.margin);

  // Reached this run's waypoint → reverse direction and rotate so the next pass
  // returns from a fresh angle, sweeping around the focus over time.
  const dx = wx - craft.x;
  const dy = wy - craft.y;
  if (dx * dx + dy * dy > p.arriveRadius * p.arriveRadius) return false;
  craft.runAngle += Math.PI + p.turnBias;
  return true;
}

// A craft in the player's hand: the finger has already carried it by (dx, dy), so only
// the pose is left to work out. The nose swings round to wherever it is being carried,
// by distance rather than time, so a trembling finger doesn't spin it.
export function flyByHand(craft: StrafingCraft, dx: number, dy: number, dt: number): void {
  const travelled = Math.hypot(dx, dy);
  if (travelled > 0) {
    craft.heading += angleDiff(craft.heading, Math.atan2(dy, dx)) * (1 - Math.exp(-travelled / 24));
  }
  craft.turnVel = 0;
  craft.runAngle = craft.heading; // let go and it flies on the way it was pointing
  // Near-vertical flight keeps whichever side is up, rather than flickering between them.
  const sideways = Math.cos(craft.heading);
  const side = Math.abs(sideways) > 0.2 ? sideways : craft.roll;
  craft.roll = smoothToward(craft.roll, side >= 0 ? 1 : -1, 0.16, dt);
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
