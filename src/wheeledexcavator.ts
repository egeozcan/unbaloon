import {
  WHEELED_EXCAVATOR_LIFETIME,
  WHEELED_EXCAVATOR_COOLDOWN,
  WHEELED_EXCAVATOR_FADE_DURATION,
  WHEELED_EXCAVATOR_SIZE_RATIO,
  WHEELED_EXCAVATOR_MIN_SIZE,
  WHEELED_EXCAVATOR_DRIVE_SPEED,
  WHEELED_EXCAVATOR_DRIVE_ACCEL,
  WHEELED_EXCAVATOR_ARM_ACCEL,
  WHEELED_EXCAVATOR_SWING_ACCEL,
  WHEELED_EXCAVATOR_GROUND_LOCAL,
  WHEELED_EXCAVATOR_BODY_HALF_RATIO,
  WHEELED_EXCAVATOR_BOOM_RATIO,
  WHEELED_EXCAVATOR_STICK_RATIO,
  WHEELED_EXCAVATOR_REACH_MARGIN,
  WHEELED_EXCAVATOR_ARM_SPEED,
  WHEELED_EXCAVATOR_GRAB_DIST,
  WHEELED_EXCAVATOR_SWING_SPEED,
  WHEELED_EXCAVATOR_SWING_ARC,
  WHEELED_EXCAVATOR_HIT_CAP,
  WHEELED_EXCAVATOR_RETARGET_DELAY,
} from './constants';
import { solveTwoLinkArm } from './armKinematics';
import { DiggerToy, type DigTarget } from './digger';
import { angleDiff } from './flight';
import { arrive2D, segmentPointDistance, smoothToward } from './motion';
import type { Grip } from './toy';

export type { DigTarget as SwingTarget } from './digger';

export type WheeledExcavatorPhase = 'seeking' | 'reaching' | 'swinging';

export class WheeledExcavatorManager extends DiggerToy {
  workPhase: WheeledExcavatorPhase = 'seeking';
  facing = 1;
  houseAngle = 0;
  bonkPulse = 0;

  private target: DigTarget | null = null;
  private swingAngle = 0;
  private swingTravel = 0;
  private swingArc = 0; // how far this swing travels (rad)
  private swingDir = 1; // +1 sweeps left → over the top → right, -1 the other way
  private swingVel = 0; // rad/s, wound up from rest
  private swingRadius = 0;
  // The balloon just flung away is left alone briefly so the bucket doesn't
  // re-grab it the moment it lets go.
  private immuneTarget: DigTarget | null = null;
  private immunityTimer = 0;
  private swingHits = new Set<DigTarget>();

  constructor() {
    super({
      lifetime: WHEELED_EXCAVATOR_LIFETIME,
      cooldown: WHEELED_EXCAVATOR_COOLDOWN,
      fade: WHEELED_EXCAVATOR_FADE_DURATION,
      sizeRatio: WHEELED_EXCAVATOR_SIZE_RATIO,
      minSize: WHEELED_EXCAVATOR_MIN_SIZE,
      side: 'right',
      slot: 4,
      speed: WHEELED_EXCAVATOR_DRIVE_SPEED,
      accel: WHEELED_EXCAVATOR_DRIVE_ACCEL,
      groundLocal: WHEELED_EXCAVATOR_GROUND_LOCAL,
      bodyHalfRatio: WHEELED_EXCAVATOR_BODY_HALF_RATIO,
      boomRatio: WHEELED_EXCAVATOR_BOOM_RATIO,
      stickRatio: WHEELED_EXCAVATOR_STICK_RATIO,
      seatRatio: 0.22,
    });
  }

  protected refit(): void {
    super.refit();
    this.solveArm();
    if (this.held) this.carryHeld();
  }

  get shoulderX(): number {
    return this.x + Math.cos(this.houseAngle) * this.size * 0.05;
  }

  get shoulderY(): number {
    return this.y - this.size * 0.20;
  }

  get gripping(): boolean {
    return this.held !== null;
  }

  protected deploy(): void {
    this.x = this.clampX(this.screenWidth / 2);
    this.vel = 0;
    this.houseAngle = -Math.PI / 2;
    this.snapArmToRest();
  }

  // ── Being held ─────────────────────────────────────────────────────────────

  protected bodyHit(px: number, py: number): boolean {
    return this.inBox(px, py, 0.5, -0.45, 0.41);
  }

  // Let go of the bucket and the machine swings the balloon on by itself.
  protected handBack(grip: Grip): void {
    if (grip === 'tool' && this.held) this.windUp();
  }

  update<T extends DigTarget>(
    dt: number,
    targets: T[],
    onBonk: (target: T) => void,
    onGrab?: () => void,
  ): void {
    this.bonkPulse = Math.max(0, this.bonkPulse - dt * 5);

    if (!this.tick(dt)) return;

    if (this.immunityTimer > 0) {
      this.immunityTimer -= dt;
      if (this.immunityTimer <= 0) this.immuneTarget = null;
    }
    if (this.held && !this.held.hitTest(this.held.x, this.held.y)) this.releaseHeld();

    if (this.isToolHeld) {
      this.swingByHand(dt, targets, onBonk, onGrab);
    } else if (this.held) {
      this.swing(dt, targets, onBonk);
    } else {
      this.seek(dt, targets, onGrab);
      // The upper house settles back to straight-ahead after a swing.
      this.houseAngle = smoothToward(this.houseAngle, -Math.PI / 2, 0.22, dt);
    }

    this.retireIfSpent();
  }

  // The player has the bucket: it picks up the first balloon it is swept across, and that
  // balloon then bonks every other one it is swung into.
  private swingByHand<T extends DigTarget>(
    dt: number,
    targets: T[],
    onBonk: (target: T) => void,
    onGrab?: () => void,
  ): void {
    const fromX = this.bucketX;
    const fromY = this.bucketY;
    this.followFinger(dt);
    // The upper house leans the way the arm is pointing.
    const lean = angleDiff(-Math.PI / 2, Math.atan2(this.tipY - this.shoulderY, this.tipX - this.shoulderX));
    this.houseAngle = smoothToward(this.houseAngle, -Math.PI / 2 + lean, 0.12, dt);

    if (this.held) {
      this.workPhase = 'swinging';
      const { x, y } = this.held;
      this.carryHeld();
      this.hitAlongSegment(x, y, this.held.x, this.held.y, targets, onBonk);
      if (this.swingHits.size >= WHEELED_EXCAVATOR_HIT_CAP) this.letFly(onBonk);
      return;
    }
    this.workPhase = 'reaching';
    this.target = null;
    const caught = this.touched(targets.filter(t => t !== this.immuneTarget), fromX, fromY);
    if (!caught) return;
    this.claimByHand(caught);
    this.swingHits.clear();
    onGrab?.();
  }

  private seek<T extends DigTarget>(dt: number, targets: T[], onGrab?: () => void): void {
    this.target = this.pickTarget(targets);
    if (!this.target) {
      this.workPhase = 'seeking';
      this.drive(this.screenWidth / 2, dt);
      this.moveTipToward(...this.restPoint(), dt);
      this.solveArm();
      return;
    }

    this.workPhase = 'reaching';
    this.facing = this.target.x >= this.x ? 1 : -1;
    const goalX = this.clampX(this.target.x);
    this.drive(goalX, dt);
    const grabX = this.target.x;
    const grabY = this.target.y - this.target.radiusY * 0.25;
    this.moveTipToward(grabX, grabY, dt);
    this.solveArm();

    if (
      this.isFree(this.target) &&
      Math.hypot(this.bucketX - grabX, this.bucketY - grabY) <= WHEELED_EXCAVATOR_GRAB_DIST
    ) {
      this.grab(this.target);
      onGrab?.();
    }
  }

  private swing<T extends DigTarget>(dt: number, targets: T[], onBonk: (target: T) => void): void {
    if (!this.held) return;
    this.workPhase = 'swinging';
    const previousX = this.held.x;
    const previousY = this.held.y;
    // Wind the house up to swing speed rather than starting at full tilt.
    this.swingVel = Math.min(WHEELED_EXCAVATOR_SWING_SPEED, this.swingVel + WHEELED_EXCAVATOR_SWING_ACCEL * dt);
    this.brake(dt);
    const delta = this.swingVel * dt;
    this.swingAngle += this.swingDir * delta;
    this.swingTravel += delta;
    this.houseAngle = this.swingAngle;

    // The arm draws in to its swing radius over the first part of the sweep.
    this.swingRadius = smoothToward(this.swingRadius, this.maxReach * 0.72, 0.15, dt);
    this.tipX = this.shoulderX + Math.cos(this.swingAngle) * this.swingRadius;
    this.tipY = this.shoulderY + Math.sin(this.swingAngle) * this.swingRadius;
    this.solveArm();
    this.carryHeld();
    this.hitAlongSegment(previousX, previousY, this.held.x, this.held.y, targets, onBonk);

    if (this.swingTravel >= this.swingArc) {
      this.letFly(onBonk);
      // Follow through: the arm keeps its swing momentum and the eased arm
      // controller brakes it back to rest instead of snapping.
      const v = this.swingDir * this.swingVel * this.swingRadius * 0.6;
      this.tipVX = -Math.sin(this.swingAngle) * v;
      this.tipVY = Math.cos(this.swingAngle) * v;
      this.swingVel = 0;
    }
  }

  // End of the swing: one last bonk for the balloon in the bucket, and off it goes.
  private letFly<T extends DigTarget>(onBonk: (target: T) => void): void {
    const held = this.held as T;
    onBonk(held);
    this.bonkPulse = 1;
    this.releaseHeld();
    this.immuneTarget = held;
    this.immunityTimer = WHEELED_EXCAVATOR_RETARGET_DELAY;
    this.workPhase = 'seeking';
  }

  private hitAlongSegment<T extends DigTarget>(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    targets: T[],
    onBonk: (target: T) => void,
  ): void {
    if (!this.held || this.swingHits.size >= WHEELED_EXCAVATOR_HIT_CAP) return;
    for (const target of targets) {
      if (target === this.held || this.swingHits.has(target)) continue;
      if (!this.isFree(target)) continue;
      const distance = segmentPointDistance(ax, ay, bx, by, target.x, target.y);
      const reach = Math.max(target.radiusX, target.radiusY) + this.held.radiusX * 0.65;
      if (distance > reach) continue;
      this.swingHits.add(target);
      onBonk(target);
      this.bonkPulse = 1;
      if (this.swingHits.size >= WHEELED_EXCAVATOR_HIT_CAP) return;
    }
  }

  private pickTarget<T extends DigTarget>(targets: T[]): T | null {
    const reach = this.maxReach * WHEELED_EXCAVATOR_REACH_MARGIN;
    let best: T | null = null;
    let bestDistance = Infinity;
    for (const target of targets) {
      if (target === this.immuneTarget || !this.isFree(target)) continue;
      const grabY = target.y - target.radiusY * 0.25;
      if (Math.abs(grabY - this.shoulderY) > reach) continue;
      const distance = Math.hypot(target.x - this.x, grabY - this.shoulderY);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = target;
      }
    }
    return best;
  }

  private grab(target: DigTarget): void {
    this.held = target;
    this.target = null;
    target.loaded = true;
    this.swingHits.clear();
    this.brakeArm();
    this.windUp();
    this.carryHeld();
  }

  private windUp(): void {
    this.swingTravel = 0;
    this.swingVel = 0;
    // Start the swing from wherever the arm caught the balloon and sweep up
    // over the top toward the other side.
    let start = Math.atan2(this.tipY - this.shoulderY, this.tipX - this.shoulderX);
    this.swingRadius = Math.hypot(this.tipX - this.shoulderX, this.tipY - this.shoulderY);
    if (Math.cos(start) < 0) {
      this.swingDir = 1;
      if (start > 0) start -= Math.PI * 2; // below-left: unwrap so it climbs through -π
      this.swingArc = Math.max(WHEELED_EXCAVATOR_SWING_ARC * 0.6, -Math.PI * 0.1 - start);
    } else {
      this.swingDir = -1;
      this.swingArc = Math.max(WHEELED_EXCAVATOR_SWING_ARC * 0.6, start + Math.PI * 0.9);
    }
    this.swingAngle = start;
    this.houseAngle = start;
  }

  protected releaseHeld(): void {
    super.releaseHeld();
    this.swingHits.clear();
    this.swingTravel = 0;
    this.target = null;
  }

  private brakeArm(): void {
    this.tipVX = 0;
    this.tipVY = 0;
  }

  protected restPoint(): [number, number] {
    return [this.x + this.facing * this.size * 0.42, this.y - this.size * 0.60];
  }

  // Eased arm: accelerates, cruises and settles onto the goal. The caller runs
  // the IK solve; solveArm() then keeps the velocity honest if reach clamps it.
  private moveTipToward(goalX: number, goalY: number, dt: number): void {
    // Follow-through can carry more speed than the cruise limit; let it bleed off.
    const speed = Math.max(WHEELED_EXCAVATOR_ARM_SPEED, Math.hypot(this.tipVX, this.tipVY));
    const m = arrive2D(this.tipX, this.tipY, this.tipVX, this.tipVY, goalX, goalY, speed, WHEELED_EXCAVATOR_ARM_ACCEL, dt);
    const x0 = this.tipX;
    const y0 = this.tipY;
    this.tipX = m.x;
    this.tipY = m.y;
    // The bucket never digs below the ground line.
    const floorY = this.screenHeight - this.size * 0.12;
    if (this.tipY > floorY) this.tipY = floorY;
    const [cx, cy] = this.clampToReach(this.tipX, this.tipY);
    this.tipX = cx;
    this.tipY = cy;
    if (dt > 0 && (m.vx !== 0 || m.vy !== 0)) {
      this.tipVX = (cx - x0) / dt;
      this.tipVY = (cy - y0) / dt;
    } else {
      this.tipVX = 0;
      this.tipVY = 0;
    }
  }

  private clampToReach(x: number, y: number): [number, number] {
    const arm = solveTwoLinkArm(this.shoulderX, this.shoulderY, x, y, this.boomLen, this.stickLen);
    return [arm.tipX, arm.tipY];
  }

  protected stow(): void {
    this.releaseHeld();
    this.workPhase = 'seeking';
    this.immuneTarget = null;
    this.immunityTimer = 0;
    this.bonkPulse = 0;
  }

  reset(): void {
    super.reset();
    this.houseAngle = 0;
    this.facing = 1;
  }
}
