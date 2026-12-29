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
import { bladeMeets } from './blade';
import { DiggerToy, type DigTarget } from './digger';
import { arrive2D } from './motion';
import type { Grip } from './toy';

export type { DigTarget as BackhoeTarget } from './digger';

export type BackhoeWorkPhase = 'seeking' | 'scooping' | 'swinging' | 'releasing';

export class BackhoeManager extends DiggerToy {
  workPhase: BackhoeWorkPhase = 'seeking';
  facing = 1;
  // 0 = front loader bucket down at scoop height, 1 = raised to hand its balloon
  // up to the rear arm. Eased, so the loader visibly lifts and lowers.
  loaderLift = 0;
  private releaseTimer = 0;
  private immunityTimer = 0;
  private target: DigTarget | null = null;
  private immuneTarget: DigTarget | null = null;
  private scoopFromX = 0;
  private scoopFromY = 0;
  private wishX = 0; // where the balloon in hand is wanted…
  private wishY = 0;
  private destinationX = 0; // …and as near to that as the arm can put it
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
      boomRatio: BACKHOE_BOOM_RATIO,
      stickRatio: BACKHOE_STICK_RATIO,
      seatRatio: 0,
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

  // ── Being held ─────────────────────────────────────────────────────────────

  // The front loader bucket is part of the body: drive it into a balloon to scoop it.
  protected bodyHit(px: number, py: number): boolean {
    return this.inBox(px, py, 0.56, -0.48, 0.4);
  }

  protected moveTo(x: number): void {
    const from = this.x;
    super.moveTo(x);
    this.scoopFromX += this.x - from;
    if (this.workPhase === 'releasing') this.destinationX += this.x - from;
  }

  // Let go of the digger bucket and it puts the balloon down right there.
  protected handBack(grip: Grip): void {
    if (grip !== 'tool' || !this.held || this.workPhase === 'scooping') return;
    this.destinationX = this.held.x;
    this.destinationY = this.held.y;
    this.workPhase = 'releasing';
    this.releaseTimer = 0;
  }

  update<T extends DigTarget>(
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

    const [fromX] = this.sweepStart();
    if (this.isToolHeld) {
      this.digByHand(dt, targets, onScoop);
    } else if (!this.held) {
      this.workPhase = 'seeking';
      this.liftLoader(0, dt);
      const byHand = this.isDriven || fromX !== this.x;
      this.target = byHand ? null : this.pickTarget(targets);
      if (byHand) {
        if (this.dragDir !== 0) this.facing = this.dragDir;
        const scooped = this.metByLoader(targets, fromX);
        if (scooped) {
          this.grab(scooped, focusX, focusY);
          onScoop?.();
        }
      } else if (this.target) {
        this.facing = this.target.x >= this.x ? 1 : -1;
        const standoff = this.target.radiusX + this.size * 0.62;
        const goalX = this.clampX(this.target.x - this.facing * standoff);
        this.drive(goalX, dt);
        if (Math.abs(this.x - goalX) <= this.size * 0.08 && this.isFree(this.target)) {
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
      this.chooseDestination();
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

  private pickTarget<T extends DigTarget>(targets: T[]): T | null {
    let best: T | null = null;
    let bestY = -Infinity;
    for (const target of targets) {
      if (target === this.immuneTarget || !this.isFree(target)) continue;
      if (!this.atLoaderHeight(target)) continue;
      if (target.y > bestY) {
        bestY = target.y;
        best = target;
      }
    }
    return best;
  }

  private atLoaderHeight(target: DigTarget): boolean {
    return Math.abs(target.y - this.frontBucketY) <= this.size * BACKHOE_REACH_V_RATIO;
  }

  // The first balloon the front bucket ran into as the player drove here from `fromX`.
  private metByLoader<T extends DigTarget>(targets: T[], fromX: number): T | null {
    const from = this.frontBucketX + fromX - this.x;
    let best: T | null = null;
    for (const target of targets) {
      if (target === this.immuneTarget || !this.isFree(target) || !this.atLoaderHeight(target)) continue;
      if (!bladeMeets(target, from, this.frontBucketX, this.facing)) continue;
      if (!best || Math.abs(target.x - from) < Math.abs(best.x - from)) best = target;
    }
    return best;
  }

  // The player has the digger bucket: it picks up the first balloon it is swept across
  // (or the one waiting in the raised front bucket) and carries it wherever it goes.
  private digByHand(dt: number, targets: DigTarget[], onScoop?: () => void): void {
    const fromX = this.bucketX;
    const fromY = this.bucketY;
    this.followFinger(dt);
    if (!this.held) {
      this.target = null;
      this.liftLoader(0, dt);
      const caught = this.touched(targets.filter(t => t !== this.immuneTarget), fromX, fromY);
      if (!caught) return;
      this.claimByHand(caught);
      this.workPhase = 'swinging';
      onScoop?.();
    } else if (this.workPhase === 'scooping') {
      this.liftLoader(1, dt);
      this.carryInLoader();
      const { x, y, radiusX } = this.held;
      if (this.loaderLift >= 1 && Math.hypot(this.bucketX - x, this.bucketY - y) <= radiusX) {
        this.claimByHand(this.held);
        this.workPhase = 'swinging';
      }
    } else {
      this.liftLoader(0, dt);
      this.workPhase = 'swinging';
    }
  }

  private grab(target: DigTarget, focusX: number, focusY: number): void {
    this.held = target;
    this.target = null;
    target.loaded = true;
    this.scoopFromX = target.x;
    this.scoopFromY = target.y;
    this.wishX = focusX;
    this.wishY = focusY;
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

  // As near to the wished-for spot as the balloon can be put: on-screen, clear of the
  // buttons and within the arm's reach. Chosen afresh all through the swing: the machine
  // may still be rolling to a stop, or be driven off by the player, and with a spot that
  // has slipped out of reach it would hold on to the balloon for good.
  private chooseDestination(): void {
    if (!this.held) return;
    const { radiusX, radiusY } = this.held;
    const x = this.clampBalloonX(this.wishX, radiusX);
    const y = this.clampBalloonY(this.wishY, radiusY);
    const dx = x - this.shoulderX;
    const dy = y - this.shoulderY;
    const distance = Math.hypot(dx, dy) || 1;
    const reach = this.maxReach * 0.92;
    this.destinationX = x;
    this.destinationY = y;
    if (distance <= reach) return;
    this.destinationX = this.clampBalloonX(this.shoulderX + (dx / distance) * reach, radiusX);
    this.destinationY = this.clampBalloonY(this.shoulderY + (dy / distance) * reach, radiusY);
  }

  private dropHeld(): void {
    if (!this.held) return;
    const released = this.held;
    released.x = this.destinationX;
    released.baseX = released.x;
    released.y = this.destinationY;
    this.releaseHeld();
    this.immuneTarget = released;
    this.immunityTimer = BACKHOE_RETARGET_DELAY;
    // The arm eases back to its travel pose from here (no snap).
  }

  protected releaseHeld(): void {
    super.releaseHeld();
    this.workPhase = 'seeking';
    this.releaseTimer = 0;
  }

  protected restPoint(): [number, number] {
    return [this.x - this.facing * this.size * 0.54, this.y - this.size * 0.48];
  }

  private moveTipToward(goalX: number, goalY: number, dt: number): void {
    const m = arrive2D(this.tipX, this.tipY, this.tipVX, this.tipVY, goalX, goalY, BACKHOE_ARM_SPEED, BACKHOE_ARM_ACCEL, dt);
    this.tipX = m.x;
    this.tipY = m.y;
    this.tipVX = m.vx;
    this.tipVY = m.vy;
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
