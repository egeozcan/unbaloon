// What every summonable toy (the vehicles and the rain cloud) has in common: its
// spawn button, its idle → active → cooldown life, its fades, and being picked up
// by a finger. A subclass adds what makes the toy itself: how it moves and what it
// does to balloons.

import {
  effectButtonX,
  effectButtonY,
  vehicleButtonRadius,
  vehicleButtonX,
  vehicleButtonY,
} from './buttonLayout';
import { arrive1D } from './motion';

export type ToyState = 'idle' | 'active' | 'cooldown';

export interface ToySpec {
  lifetime: number;     // seconds the toy stays out
  cooldown: number;     // seconds before it can be summoned again
  fade: number;         // seconds it fades out at the end of its life
  sizeRatio: number;    // drawn size relative to screen width…
  minSize: number;      // …with this CSS px floor
  side: 'left' | 'right'; // which button column it is summoned from (see buttonLayout.ts)
  slot: number;         // row within that column, 0 = top
}

const FADE_IN = 0.3; // seconds

export abstract class Toy {
  state: ToyState = 'idle';
  animTime = 0; // free-running clock for idle animation; keeps going between summons

  // Body centre.
  abstract x: number;
  abstract readonly y: number;

  protected lifeTimer = 0;
  protected cooldownTimer = 0;
  protected screenWidth = 0;
  protected screenHeight = 0;

  private heldBy: number | null = null; // id of the pointer holding the toy
  private gripDX = 0; // finger → grabbed point, so the toy never snaps to the finger
  private gripDY = 0;

  constructor(private readonly spec: ToySpec) {}

  // ── Sizing ─────────────────────────────────────────────────────────────────

  setScreenSize(width: number, height: number): void {
    // Also called when only the render resolution changes; nothing to refit then.
    if (width === this.screenWidth && height === this.screenHeight) return;
    this.screenWidth = width;
    this.screenHeight = height;
    if (this.state === 'active') this.refit();
  }

  // Bring an active toy back on-screen after a resize / rotation.
  protected refit(): void {}

  get size(): number {
    return Math.max(this.spec.minSize, this.screenWidth * this.spec.sizeRatio);
  }

  // ── Spawn button ───────────────────────────────────────────────────────────

  get buttonRadius(): number {
    return vehicleButtonRadius(this.screenWidth, this.screenHeight);
  }

  get buttonX(): number {
    const columnX = this.spec.side === 'left' ? vehicleButtonX : effectButtonX;
    return columnX(this.screenWidth, this.screenHeight);
  }

  get buttonY(): number {
    const rowY = this.spec.side === 'left' ? vehicleButtonY : effectButtonY;
    return rowY(this.spec.slot, this.screenWidth, this.screenHeight);
  }

  // Gentle 0 → 1 oscillation for the idle button's invite-to-tap pulse.
  get buttonPulse(): number {
    return 0.5 + 0.5 * Math.sin(this.animTime * Math.PI * 2 * 0.8);
  }

  // 0 → 1 as the cooldown completes (for the button's loading ring).
  get cooldownProgress(): number {
    if (this.state !== 'cooldown') return 1;
    return Math.min(1, this.cooldownTimer / this.spec.cooldown);
  }

  buttonHitTest(px: number, py: number): boolean {
    // Generous touch target: a little larger than the visible radius.
    return Math.hypot(px - this.buttonX, py - this.buttonY) <= this.buttonRadius * 1.25;
  }

  // Returns true if the tap summoned the toy.
  trySpawn(px: number, py: number): boolean {
    if (this.state !== 'idle' || !this.buttonHitTest(px, py)) return false;
    this.spawn();
    return true;
  }

  // ── Life cycle ─────────────────────────────────────────────────────────────

  get isActive(): boolean {
    return this.state === 'active';
  }

  get isAvailable(): boolean {
    return this.state === 'idle';
  }

  // Fade in on spawn, fade out at end of life.
  get alpha(): number {
    if (this.state !== 'active') return 0;
    return Math.max(0, Math.min(
      1,
      this.lifeTimer / FADE_IN,
      (this.spec.lifetime - this.lifeTimer) / this.spec.fade,
    ));
  }

  spawn(): void {
    this.letGo();
    this.state = 'active';
    this.lifeTimer = 0;
    this.deploy();
  }

  // Put a freshly summoned toy in its starting pose.
  protected abstract deploy(): void;

  // Drop whatever the toy is holding or has in the air. Runs whenever it leaves the
  // screen: at the end of its life, when the finale begins, and on replay.
  protected stow(): void {}

  // Start a frame: advance the clocks. Returns true while the toy is out and playing.
  protected tick(dt: number): boolean {
    this.animTime += dt;
    if (this.state === 'cooldown') {
      this.cooldownTimer += dt;
      if (this.cooldownTimer >= this.spec.cooldown) {
        this.state = 'idle';
        this.cooldownTimer = 0;
      }
      return false;
    }
    if (this.state !== 'active') return false;
    this.lifeTimer += dt;
    return true;
  }

  // Start the cooldown once the toy has had its time. Returns true if it retired.
  protected retireIfSpent(): boolean {
    if (this.lifeTimer < this.spec.lifetime) return false;
    this.letGo();
    this.stow();
    this.state = 'cooldown';
    this.cooldownTimer = 0;
    return true;
  }

  // Remove the toy without starting a cooldown (used when the finale begins).
  clear(): void {
    this.letGo();
    this.stow();
    this.state = 'idle';
    this.lifeTimer = 0;
    this.cooldownTimer = 0;
  }

  reset(): void {
    this.clear();
    this.animTime = 0;
  }

  // ── Being held ─────────────────────────────────────────────────────────────

  get isGrabbed(): boolean {
    return this.heldBy !== null;
  }

  // Is this point on the toy? Toys that can't be picked up keep the default.
  protected hitTest(_px: number, _py: number): boolean {
    return false;
  }

  // Follow the finger: put the body centre at (x, y), as far as the toy can go.
  protected moveTo(_x: number, _y: number): void {}

  tryGrab(id: number, px: number, py: number): boolean {
    if (this.state !== 'active' || this.isGrabbed || !this.hitTest(px, py)) return false;
    this.heldBy = id;
    this.gripDX = this.x - px;
    this.gripDY = this.y - py;
    return true;
  }

  drag(id: number, px: number, py: number): boolean {
    if (this.heldBy !== id) return false;
    this.moveTo(px + this.gripDX, py + this.gripDY);
    return true;
  }

  release(id: number): boolean {
    if (this.heldBy !== id) return false;
    this.letGo();
    return true;
  }

  // Let go no matter which finger is holding on.
  letGo(): void {
    this.heldBy = null;
  }
}

export interface GroundToySpec extends ToySpec {
  speed: number;         // CSS px/s top speed under its own power
  accel: number;         // CSS px/s² pulling away and braking
  groundLocal: number;   // body centre sits this × size above the screen bottom
  bodyHalfRatio: number; // half the wheelbase footprint (× size), kept on-screen
}

// A toy that rolls along the floor: it only ever moves in x, with some weight to it.
export abstract class GroundToy extends Toy {
  x = 0;
  wheelPhase = 0; // distance the wheels / tracks have rolled (CSS px, signed)
  vel = 0;        // signed ground speed (CSS px/s)

  constructor(private readonly chassis: GroundToySpec) {
    super(chassis);
  }

  get y(): number {
    return this.screenHeight - this.size * this.chassis.groundLocal;
  }

  protected get bodyHalf(): number {
    return this.size * this.chassis.bodyHalfRatio;
  }

  // Keep the whole wheelbase on-screen (arms and buckets may overhang a wall).
  protected clampX(x: number): number {
    const left = this.bodyHalf;
    const right = this.screenWidth - this.bodyHalf;
    if (right <= left) return this.screenWidth / 2; // wider than the viewport — centre it
    return Math.max(left, Math.min(right, x));
  }

  protected refit(): void {
    this.x = this.clampX(this.x);
  }

  protected get topSpeed(): number {
    return this.chassis.speed;
  }

  protected get acceleration(): number {
    return this.chassis.accel;
  }

  // Trundle toward a goal x, accelerating and braking rather than snapping to speed.
  protected drive(goalX: number, dt: number): void {
    const m = arrive1D(this.x, this.vel, this.clampX(goalX), this.topSpeed, this.acceleration, dt);
    this.rollTo(m.pos);
    this.vel = this.x === m.pos ? m.vel : 0;
  }

  // Roll to a stop at full braking deceleration.
  protected brake(dt: number): void {
    const v = this.vel;
    const dv = this.acceleration * dt;
    this.vel = Math.abs(v) <= dv ? 0 : v - Math.sign(v) * dv;
    this.rollTo(this.x + (v + this.vel) * 0.5 * dt);
  }

  // Move to x (never past a wall), turning the wheels by the distance covered.
  protected rollTo(x: number): void {
    const from = this.x;
    this.x = this.clampX(x);
    this.wheelPhase += this.x - from;
  }

  reset(): void {
    super.reset();
    this.x = 0;
    this.wheelPhase = 0;
    this.vel = 0;
  }
}
