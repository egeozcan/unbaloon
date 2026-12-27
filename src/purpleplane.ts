import {
  PURPLE_PLANE_LIFETIME,
  PURPLE_PLANE_COOLDOWN,
  PURPLE_PLANE_FADE_DURATION,
  PURPLE_PLANE_SIZE_RATIO,
  PURPLE_PLANE_MIN_SIZE,
  PURPLE_PLANE_SPEED,
  PURPLE_PLANE_TURN_RATE,
  PLANE_TURN_ACCEL,
  PLANE_GRAB_RADIUS_RATIO,
  PURPLE_PLANE_PROP_SPEED,
  PURPLE_PLANE_OVERSHOOT_RATIO,
  PURPLE_PLANE_ARRIVE_RADIUS,
  PURPLE_PLANE_TRAIL_LIFETIME,
  PURPLE_PLANE_TRAIL_SPACING,
  PURPLE_PLANE_MARK_RADIUS,
  PURPLE_PLANE_MARK_CAP,
  PURPLE_PLANE_RUN_TURN_BIAS,
} from './constants';
import { flyByHand, flyStrafe } from './flight';
import { segmentPointDistance } from './motion';
import { Toy, type Grip } from './toy';

export interface SkywriterTarget {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  readonly loaded: boolean;
  readonly dragged: boolean;
  readonly isDraggable: boolean;
  hitTest(px: number, py: number): boolean;
}

export interface SkyPuff {
  x: number;
  y: number;
  age: number;
  radius: number;
}

export class PurplePlaneManager extends Toy {
  x = 0;
  y = 0;
  heading = 0;
  propAngle = 0;
  sparklePulse = 0;
  trail: SkyPuff[] = [];

  // Direction of the current strafing run; the shared flight solver flips/rotates
  // it each pass (public so the manager satisfies StrafingCraft).
  // Eased yaw rate and visual roll (see flight.ts).
  turnVel = 0;
  roll = 1;
  runAngle = 0;

  private focusX = 0;
  private focusY = 0;
  private lastPuffX = 0;
  private lastPuffY = 0;
  private marked = new Set<SkywriterTarget>();
  private letLoose = false; // just let go of by the player

  constructor() {
    super({
      lifetime: PURPLE_PLANE_LIFETIME,
      cooldown: PURPLE_PLANE_COOLDOWN,
      fade: PURPLE_PLANE_FADE_DURATION,
      sizeRatio: PURPLE_PLANE_SIZE_RATIO,
      minSize: PURPLE_PLANE_MIN_SIZE,
      side: 'right',
      slot: 5,
    });
  }

  setScreenSize(width: number, height: number): void {
    super.setScreenSize(width, height);
    if (this.focusX === 0 && this.focusY === 0) {
      this.focusX = width / 2;
      this.focusY = height / 2;
    }
  }

  protected refit(): void {
    this.moveTo(this.x, this.y);
  }

  protected gripAt(px: number, py: number): Grip | null {
    return Math.hypot(px - this.x, py - this.y) <= this.size * PLANE_GRAB_RADIUS_RATIO ? 'body' : null;
  }

  protected handBack(): void {
    this.letLoose = true;
  }

  protected moveTo(x: number, y: number): void {
    const margin = this.size * 0.5;
    this.x = Math.max(margin, Math.min(this.screenWidth - margin, x));
    this.y = Math.max(margin, Math.min(this.screenHeight - margin, y));
  }

  get overshoot(): number {
    return Math.max(140, Math.min(320, Math.min(this.screenWidth, this.screenHeight) * PURPLE_PLANE_OVERSHOOT_RATIO));
  }

  get markedCount(): number {
    return this.marked.size;
  }

  protected deploy(): void {
    this.sparklePulse = 0;
    this.x = Math.min(this.screenWidth - this.size * 0.5, this.buttonX);
    this.y = this.buttonY;
    this.runAngle = Math.atan2(this.focusY - this.y, this.focusX - this.x);
    if (!Number.isFinite(this.runAngle)) this.runAngle = Math.PI;
    this.heading = this.runAngle;
    this.turnVel = 0;
    this.roll = Math.cos(this.heading) >= 0 ? 1 : -1;
    this.lastPuffX = this.x;
    this.lastPuffY = this.y;
  }

  update<T extends SkywriterTarget>(
    dt: number,
    focusX: number,
    focusY: number,
    targets: T[],
    onHit: (target: T) => void,
    onSparkle?: () => void,
  ): void {
    this.propAngle += PURPLE_PLANE_PROP_SPEED * dt;
    this.sparklePulse = Math.max(0, this.sparklePulse - dt * 2.5);
    this.focusX = focusX;
    this.focusY = focusY;
    this.ageTrail(dt);

    if (!this.tick(dt)) return;

    const [fromX, fromY] = this.sweepStart();
    let turned = false;
    if (this.isDriven) flyByHand(this, this.x - fromX, this.y - fromY, dt);
    else turned = this.fly(dt);
    this.addTrailPuffs(fromX, fromY, this.x, this.y);
    this.markCrossedTargets(fromX, fromY, this.x, this.y, targets);

    // Flown by hand there is no turnaround to cash in on: the ribbon goes off when the
    // player lets go, or as soon as it has marked all it can.
    const byHand = this.letLoose || (this.isDriven && this.marked.size >= PURPLE_PLANE_MARK_CAP);
    this.letLoose = false;
    if (turned || (byHand && this.marked.size > 0)) {
      this.payoff(targets, onHit);
      this.sparklePulse = 1;
      onSparkle?.();
    }

    this.retireIfSpent();
  }

  // Shared strafing flight (flight.ts, also flown by the plane); returns true on
  // the turnaround, which is the skywriter's cue to cash in its marked balloons.
  private fly(dt: number): boolean {
    return flyStrafe(this, dt, {
      focusX: this.focusX,
      focusY: this.focusY,
      speed: PURPLE_PLANE_SPEED,
      turnRate: PURPLE_PLANE_TURN_RATE,
      turnAccel: PLANE_TURN_ACCEL,
      overshoot: this.overshoot,
      arriveRadius: PURPLE_PLANE_ARRIVE_RADIUS,
      turnBias: PURPLE_PLANE_RUN_TURN_BIAS,
      margin: this.size * 0.5,
      screenWidth: this.screenWidth,
      screenHeight: this.screenHeight,
    });
  }

  private addTrailPuffs(ax: number, ay: number, bx: number, by: number): void {
    const distance = Math.hypot(bx - this.lastPuffX, by - this.lastPuffY);
    if (distance < PURPLE_PLANE_TRAIL_SPACING) return;
    const segmentDistance = Math.hypot(bx - ax, by - ay) || 1;
    const count = Math.max(1, Math.floor(segmentDistance / PURPLE_PLANE_TRAIL_SPACING));
    for (let i = 0; i < count; i++) {
      const t = (i + 1) / count;
      this.trail.push({
        x: ax + (bx - ax) * t,
        y: ay + (by - ay) * t,
        age: 0,
        radius: this.size * (0.045 + (i % 3) * 0.008),
      });
    }
    this.lastPuffX = bx;
    this.lastPuffY = by;
  }

  private ageTrail(dt: number): void {
    for (const puff of this.trail) puff.age += dt;
    this.trail = this.trail.filter(puff => puff.age < PURPLE_PLANE_TRAIL_LIFETIME);
  }

  private markCrossedTargets<T extends SkywriterTarget>(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    targets: T[],
  ): void {
    if (this.marked.size >= PURPLE_PLANE_MARK_CAP) return;
    for (const target of targets) {
      if (this.marked.has(target) || !this.targetIsFree(target)) continue;
      const distance = segmentPointDistance(ax, ay, bx, by, target.x, target.y);
      const reach = Math.max(PURPLE_PLANE_MARK_RADIUS, Math.min(target.radiusX, target.radiusY));
      if (distance > reach) continue;
      this.marked.add(target);
      if (this.marked.size >= PURPLE_PLANE_MARK_CAP) return;
    }
  }

  private payoff<T extends SkywriterTarget>(targets: T[], onHit: (target: T) => void): void {
    for (const target of this.marked) {
      if (targets.includes(target as T) && this.targetIsFree(target)) onHit(target as T);
    }
    this.marked.clear();
  }

  private targetIsFree(target: SkywriterTarget): boolean {
    return !target.loaded && !target.dragged && target.isDraggable && target.hitTest(target.x, target.y);
  }

  protected stow(): void {
    this.marked.clear();
    this.letLoose = false;
    this.trail = [];
    this.sparklePulse = 0;
  }

  reset(): void {
    super.reset();
    this.x = 0;
    this.y = 0;
    this.heading = 0;
    this.propAngle = 0;
  }
}
