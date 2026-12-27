import { arrive2D } from './motion';
import {
  BACKHOE_LIFETIME,
  BACKHOE_COOLDOWN,
  BACKHOE_FADE_DURATION,
  BACKHOE_SIZE_RATIO,
  BACKHOE_MIN_SIZE,
  BACKHOE_DRIVE_SPEED,
  BACKHOE_DRIVE_ACCEL,
  BACKHOE_LOADER_LIFT_TIME,
  BACKHOE_ARM_ACCEL,
  BACKHOE_GROUND_LOCAL,
  BACKHOE_BODY_HALF_RATIO,
  BACKHOE_SCOOP_UP,
  BACKHOE_REACH_V_RATIO,
  BACKHOE_ARM_SPEED,
  BACKHOE_BOOM_RATIO,
  BACKHOE_STICK_RATIO,
  BACKHOE_GRAB_DIST,
  BACKHOE_RELEASE_DELAY,
  BACKHOE_RETARGET_DELAY,
} from './constants';
import { solveTwoLinkArm } from './armKinematics';
import { GroundToy } from './toy';

export type BackhoeWorkPhase = 'seeking' | 'scooping' | 'swinging' | 'releasing';

export interface BackhoeTarget {
  x: number;
  y: number;
  baseX: number;
  radiusX: number;
  radiusY: number;
  loaded: boolean;
  readonly dragged: boolean;
  readonly isDraggable: boolean;
  hitTest(px: number, py: number): boolean;
}

export class BackhoeManager extends GroundToy {
  workPhase: BackhoeWorkPhase = 'seeking';
  facing = 1;
  // 0 = front loader bucket down at scoop height, 1 = raised to hand its balloon
  // up to the rear arm. Eased, so the loader visibly lifts and lowers.
  loaderLift = 0;
  elbowX = 0;
  elbowY = 0;
  bucketX = 0;
  bucketY = 0;
  bucketAngle = 0;

  private releaseTimer = 0;
  private immunityTimer = 0;
  private held: BackhoeTarget | null = null;
  private target: BackhoeTarget | null = null;
  private immuneTarget: BackhoeTarget | null = null;
  private tipX = 0;
  private tipY = 0;
  private tipVX = 0;
  private tipVY = 0;
  private scoopFromX = 0;
  private scoopFromY = 0;
  private destinationX = 0;
  private destinationY = 0;

  constructor() {
    super({
      lifetime: BACKHOE_LIFETIME,
      cooldown: BACKHOE_COOLDOWN,
      fade: BACKHOE_FADE_DURATION,
      sizeRatio: BACKHOE_SIZE_RATIO,
      minSize: BACKHOE_MIN_SIZE,
      side: 'right',
      slot: 3,
      speed: BACKHOE_DRIVE_SPEED,
      accel: BACKHOE_DRIVE_ACCEL,
      groundLocal: BACKHOE_GROUND_LOCAL,
      bodyHalfRatio: BACKHOE_BODY_HALF_RATIO,
    });
  }

  protected refit(): void {
    super.refit();
    this.destinationX = this.clampBalloonX(this.destinationX, this.held?.radiusX ?? 0);
    this.destinationY = this.clampBalloonY(this.destinationY, this.held?.radiusY ?? 0);
    this.solveArm();
    if (this.held) this.carryHeld();
  }

  // Pinned atop the rear kingpost (behind the cab), not on the cab itself.
  get shoulderX(): number {
    return this.x - this.facing * this.size * 0.39;
  }

  get shoulderY(): number {
    return this.y - this.size * 0.26;
  }

  get frontBucketX(): number {
    return this.x + this.facing * this.size * 0.62;
  }

  get frontBucketY(): number {
    return this.y - this.size * BACKHOE_SCOOP_UP;
  }

  get boomLen(): number {
    return this.size * BACKHOE_BOOM_RATIO;
  }

  get stickLen(): number {
    return this.size * BACKHOE_STICK_RATIO;
  }

  get carrying(): boolean {
    return this.held !== null;
  }

  private clampBalloonX(x: number, radius: number): number {
    return Math.max(radius + this.buttonRadius * 1.4, Math.min(
      this.screenWidth - radius - this.buttonRadius * 1.4,
      x,
    ));
  }

  private clampBalloonY(y: number, radius: number): number {
    const top = radius + 12;
    const bottom = Math.max(top, this.screenHeight - this.size * 1.25);
    return Math.max(top, Math.min(bottom, y));
  }

  protected deploy(): void {
    this.releaseTimer = 0;
    this.x = this.clampX(this.screenWidth / 2);
    this.facing = 1;
    this.vel = 0;
    this.loaderLift = 0;
    this.snapArmToRest();
  }

  update<T extends BackhoeTarget>(
    dt: number,
    focusX: number,
    focusY: number,
    targets: T[],
    onScoop?: () => void,
    onDrop?: () => void,
  ): void {
    if (this.immunityTimer > 0) {
      this.immunityTimer -= dt;
      if (this.immunityTimer <= 0) this.immuneTarget = null;
    }

    if (!this.tick(dt)) return;

    if (this.held && !this.held.hitTest(this.held.x, this.held.y)) this.releaseHeld();

    if (!this.held) {
      this.workPhase = 'seeking';
      this.liftLoader(0, dt);
      this.target = this.pickTarget(targets);
      if (this.target) {
        this.facing = this.target.x >= this.x ? 1 : -1;
        const standoff = this.target.radiusX + this.size * 0.62;
        const goalX = this.clampX(this.target.x - this.facing * standoff);
        this.drive(goalX, dt);
        if (Math.abs(this.x - goalX) <= this.size * 0.08 && this.targetStillFree(this.target)) {
          this.grab(this.target, focusX, focusY);
          onScoop?.();
        }
      } else {
        this.drive(this.screenWidth / 2, dt);
      }
      // The digger folds back to its travel pose between jobs.
      this.moveTipToward(...this.restPoint(), dt);
    } else if (this.workPhase === 'scooping') {
      // Park, raise the front bucket with the balloon in it, and reach the rear
      // arm over the cab to take it.
      this.brake(dt);
      this.liftLoader(1, dt);
      const [hx, hy] = this.handOffPoint();
      this.moveTipToward(hx, hy, dt);
      this.carryInLoader();
      if (this.loaderLift >= 1 && Math.hypot(this.tipX - hx, this.tipY - hy) <= BACKHOE_GRAB_DIST) {
        this.workPhase = 'swinging';
      }
    } else if (this.workPhase === 'swinging') {
      this.brake(dt);
      this.liftLoader(0, dt);
      this.moveTipToward(this.destinationX, this.destinationY, dt);
      this.carryHeld();
      if (Math.hypot(this.tipX - this.destinationX, this.tipY - this.destinationY) <= BACKHOE_GRAB_DIST) {
        this.workPhase = 'releasing';
        this.releaseTimer = 0;
      }
    } else {
      this.brake(dt);
      this.liftLoader(0, dt);
      this.releaseTimer += dt;
      this.carryHeld();
      if (this.releaseTimer >= BACKHOE_RELEASE_DELAY) {
        this.dropHeld();
        onDrop?.();
      }
    }

    this.solveArm();
    if (this.held) {
      if (this.workPhase === 'scooping') this.carryInLoader();
      else this.carryHeld();
    }

    this.retireIfSpent();
  }

  private pickTarget<T extends BackhoeTarget>(targets: T[]): T | null {
    let best: T | null = null;
    let bestY = -Infinity;
    for (const target of targets) {
      if (target === this.immuneTarget || !this.targetStillFree(target)) continue;
      if (Math.abs(target.y - this.frontBucketY) > this.size * BACKHOE_REACH_V_RATIO) continue;
      if (target.y > bestY) {
        bestY = target.y;
        best = target;
      }
    }
    return best;
  }

  private targetStillFree(target: BackhoeTarget): boolean {
    return !target.loaded && !target.dragged && target.isDraggable && target.hitTest(target.x, target.y);
  }

  private grab(target: BackhoeTarget, focusX: number, focusY: number): void {
    this.held = target;
    this.target = null;
    target.loaded = true;
    this.scoopFromX = target.x;
    this.scoopFromY = target.y;
    [this.destinationX, this.destinationY] = this.reachableDestination(
      this.clampBalloonX(focusX, target.radiusX),
      this.clampBalloonY(focusY, target.radiusY),
      target.radiusX,
      target.radiusY,
    );
    this.workPhase = 'scooping';
    this.carryInLoader();
  }

  // Where the rear arm takes the balloon off the raised front bucket.
  private handOffPoint(): [number, number] {
    return [this.frontBucketX, this.frontBucketY];
  }

  // While scooping the balloon rides the front bucket as it lifts.
  private carryInLoader(): void {
    if (!this.held) return;
    const t = this.loaderLift * this.loaderLift * (3 - 2 * this.loaderLift); // smoothstep
    const [hx, hy] = this.handOffPoint();
    this.held.x = this.scoopFromX + (hx - this.scoopFromX) * t;
    this.held.y = this.scoopFromY + (hy - this.scoopFromY) * t;
    this.held.baseX = this.held.x;
  }

  private liftLoader(goal: number, dt: number): void {
    const step = dt / BACKHOE_LOADER_LIFT_TIME;
    this.loaderLift = goal > this.loaderLift
      ? Math.min(goal, this.loaderLift + step)
      : Math.max(goal, this.loaderLift - step);
  }

  private reachableDestination(x: number, y: number, radiusX: number, radiusY: number): [number, number] {
    const dx = x - this.shoulderX;
    const dy = y - this.shoulderY;
    const distance = Math.hypot(dx, dy) || 1;
    const reach = (this.boomLen + this.stickLen) * 0.92;
    if (distance <= reach) return [x, y];
    return [
      this.clampBalloonX(this.shoulderX + (dx / distance) * reach, radiusX),
      this.clampBalloonY(this.shoulderY + (dy / distance) * reach, radiusY),
    ];
  }

  private dropHeld(): void {
    if (!this.held) return;
    const released = this.held;
    released.x = this.destinationX;
    released.baseX = released.x;
    released.y = this.destinationY;
    released.loaded = false;
    this.held = null;
    this.immuneTarget = released;
    this.immunityTimer = BACKHOE_RETARGET_DELAY;
    this.workPhase = 'seeking';
    // The arm eases back to its travel pose from here (no snap).
  }

  private releaseHeld(): void {
    if (this.held) {
      this.held.loaded = false;
      this.held = null;
    }
    this.workPhase = 'seeking';
    this.releaseTimer = 0;
  }

  private carryHeld(): void {
    if (!this.held) return;
    this.held.x = this.bucketX;
    this.held.y = this.bucketY;
    this.held.baseX = this.held.x;
  }

  private restPoint(): [number, number] {
    return [this.x - this.facing * this.size * 0.54, this.y - this.size * 0.48];
  }

  private moveTipToward(goalX: number, goalY: number, dt: number): void {
    const m = arrive2D(this.tipX, this.tipY, this.tipVX, this.tipVY, goalX, goalY, BACKHOE_ARM_SPEED, BACKHOE_ARM_ACCEL, dt);
    this.tipX = m.x;
    this.tipY = m.y;
    this.tipVX = m.vx;
    this.tipVY = m.vy;
  }

  private solveArm(): void {
    const arm = solveTwoLinkArm(
      this.shoulderX,
      this.shoulderY,
      this.tipX,
      this.tipY,
      this.boomLen,
      this.stickLen,
    );
    this.elbowX = arm.elbowX;
    this.elbowY = arm.elbowY;
    this.tipX = arm.tipX;
    this.tipY = arm.tipY;
    this.bucketX = arm.tipX;
    this.bucketY = arm.tipY;
    this.bucketAngle = arm.endAngle;
  }

  private snapArmToRest(): void {
    [this.tipX, this.tipY] = this.restPoint();
    this.tipVX = 0;
    this.tipVY = 0;
    this.solveArm();
  }

  protected stow(): void {
    this.releaseHeld();
    this.target = null;
    this.immuneTarget = null;
    this.immunityTimer = 0;
  }

  reset(): void {
    super.reset();
    this.facing = 1;
  }
}
