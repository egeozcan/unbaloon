import { arrive2D } from './motion';
import {
  EXCAVATOR_LIFETIME,
  EXCAVATOR_COOLDOWN,
  EXCAVATOR_FADE_DURATION,
  EXCAVATOR_SIZE_RATIO,
  EXCAVATOR_MIN_SIZE,
  EXCAVATOR_DRIVE_SPEED,
  EXCAVATOR_DRIVE_ACCEL,
  EXCAVATOR_ARM_ACCEL,
  EXCAVATOR_GROUND_LOCAL,
  EXCAVATOR_BODY_HALF_RATIO,
  EXCAVATOR_BOOM_RATIO,
  EXCAVATOR_STICK_RATIO,
  EXCAVATOR_REACH_MARGIN,
  EXCAVATOR_SHOULDER_DX,
  EXCAVATOR_SHOULDER_DY,
  EXCAVATOR_ARM_SPEED,
  EXCAVATOR_GRAB_DIST,
  EXCAVATOR_GRAB_RISE,
  EXCAVATOR_CHOMP_INTERVAL,
  EXCAVATOR_DEVOUR_DELAY,
} from './constants';
import { solveTwoLinkArm } from './armKinematics';
import { GroundToy } from './toy';

// The slice of a balloon the excavator needs. Balloon satisfies this structurally,
// so the manager stays decoupled and unit-testable with fakes. Like the tractor the
// excavator *holds* its target, so it needs the writable position fields plus the
// `loaded` flag it sets to claim a balloon — claiming freezes the balloon's drift
// and excludes it from every other interaction (player taps and all other vehicles
// skip a loaded balloon). `dragged`/`isDraggable` are read only: to skip balloons a
// finger or the bulldozer is already holding, and the non-draggable specials (which,
// as with the tractor, stay the player's to pop).
export interface GrabTarget {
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

// An autonomous tracked digger: summoned from its own button, it trundles along the
// floor to get beneath the nearest reachable balloon, reaches up with a two-segment
// arm to grab it, hauls it aloft, savors it a beat, and devours it in ONE big chomp
// — the bite pops the balloon outright whatever its number (the only
// full-pop-in-one in the game, unlike the tractor's layer-by-layer processing) —
// then moves on to the next, roaming and working on its own, like the bulldozer.
export class ExcavatorManager extends GroundToy {
  private tipVX = 0;
  private tipVY = 0;

  // Arm joint positions in world space, recomputed each frame by the IK solver and
  // read by the renderer. The bucket sits at (bucketX, bucketY).
  elbowX: number = 0;
  elbowY: number = 0;
  bucketX: number = 0;
  bucketY: number = 0;
  bucketAngle: number = 0; // stick direction (elbow → bucket), for orienting the scoop
  // True while a balloon is in the bucket (jaw clamped); chompPulse spikes to 1 on
  // each bite and decays, driving the renderer's jaw snap.
  gripping: boolean = false;
  chompPulse: number = 0;

  private tipX: number = 0; // eased bucket-tip goal tracker (world space)
  private tipY: number = 0;

  // The balloon currently clamped in the bucket, the one being approached, and the
  // savoring timer that runs once the catch is hauled up to the perch.
  private held: GrabTarget | null = null;
  private target: GrabTarget | null = null;
  private devourTimer: number = 0;

  constructor() {
    super({
      lifetime: EXCAVATOR_LIFETIME,
      cooldown: EXCAVATOR_COOLDOWN,
      fade: EXCAVATOR_FADE_DURATION,
      sizeRatio: EXCAVATOR_SIZE_RATIO,
      minSize: EXCAVATOR_MIN_SIZE,
      side: 'left',
      slot: 4,
      speed: EXCAVATOR_DRIVE_SPEED,
      accel: EXCAVATOR_DRIVE_ACCEL,
      groundLocal: EXCAVATOR_GROUND_LOCAL,
      bodyHalfRatio: EXCAVATOR_BODY_HALF_RATIO,
    });
  }

  protected refit(): void {
    super.refit();
    // A held balloon keeps its haul pose and savoring timer across a resize; only
    // re-fold the arm when it's empty (the bucket would otherwise jump to rest).
    if (!this.held) this.snapArmToRest();
  }

  // ── Sizing / geometry ──────────────────────────────────────────────────────

  get shoulderX(): number {
    return this.x + EXCAVATOR_SHOULDER_DX * this.size;
  }

  get shoulderY(): number {
    return this.y + EXCAVATOR_SHOULDER_DY * this.size;
  }

  get boomLen(): number {
    return this.size * EXCAVATOR_BOOM_RATIO;
  }

  get stickLen(): number {
    return this.size * EXCAVATOR_STICK_RATIO;
  }

  get maxReach(): number {
    return this.boomLen + this.stickLen;
  }

  // Distance the tracks have rolled (the renderer's name for wheelPhase here).
  get trackPhase(): number {
    return this.wheelPhase;
  }

  // ── Spawning ───────────────────────────────────────────────────────────────

  protected deploy(): void {
    this.vel = 0;
    this.tipVX = 0;
    this.tipVY = 0;
    this.x = this.clampX(this.screenWidth / 2); // roll on near the centre, then seek
    this.snapArmToRest();
  }

  // ── Goal points (world space) the bucket tip eases toward ──────────────────

  // Where the bucket grips a balloon: a little above its centre, so the scoop bites
  // it from above. (Used both to aim while reaching and to seat the held balloon.)
  private grabPointOf(b: GrabTarget): [number, number] {
    return [b.x, b.y - EXCAVATOR_GRAB_RISE * b.radiusY];
  }

  // Folded-away pose when there is nothing to grab: bucket tucked up in front.
  private restPoint(): [number, number] {
    const s = this.size;
    return [this.x + 0.34 * s, this.y - 0.52 * s];
  }

  // Where a caught balloon is hauled up to be chomped: aloft, just over the cab.
  private haulPoint(): [number, number] {
    const s = this.size;
    return [this.x + 0.04 * s, this.y - 1.04 * s];
  }

  private goal(): [number, number] {
    if (this.held) return this.haulPoint();
    if (this.target) return this.grabPointOf(this.target);
    return this.restPoint();
  }

  // ── Per-frame update ───────────────────────────────────────────────────────

  // `onChomp` devours a held balloon (pops it outright); `onGrab` fires once
  // when a balloon is first caught. Scans `balloons` (the free, un-loaded ones) to
  // pick the next target and tracks its held balloon by its own reference.
  update<T extends GrabTarget>(
    dt: number,
    balloons: T[],
    onChomp: (target: T) => void,
    onGrab?: () => void,
  ): void {
    this.chompPulse = Math.max(0, this.chompPulse - dt / EXCAVATOR_CHOMP_INTERVAL);

    if (!this.tick(dt)) return;

    if (this.held) {
      // Hold position, haul the catch aloft, and devour it in one big chomp.
      this.brake(dt);
      this.crushHeld(dt, onChomp);
    } else {
      // Seek the nearest reachable balloon and trundle in under it.
      this.target = this.pickTarget(balloons);
      if (this.target) this.drive(this.target.x, dt);
      else this.brake(dt);
    }

    this.moveArm(dt);

    // Reaching and the bucket tip has met the target's grip point → catch it.
    if (!this.held && this.target && this.reachedTarget()) {
      this.grab(this.target as T, onGrab);
    }

    if (this.held) this.carryHeld();
    this.gripping = this.held !== null;

    this.retireIfSpent();
  }

  // Nearest free, poppable balloon the arm can reach once the base drives in under
  // it. Reachability is judged on the *vertical* gap to the shoulder (the base
  // closes the horizontal gap), keeping the digger out of its own unreachable inner
  // dead zone and away from balloons that have risen out of reach overhead.
  private pickTarget<T extends GrabTarget>(balloons: T[]): GrabTarget | null {
    const sx = this.shoulderX;
    const sy = this.shoulderY;
    const reach = this.maxReach * EXCAVATOR_REACH_MARGIN;
    const minReach = Math.max(0, Math.abs(this.boomLen - this.stickLen) - EXCAVATOR_GRAB_DIST);
    let best: GrabTarget | null = null;
    let bestD = Infinity;
    for (const b of balloons) {
      if (b.loaded || b.dragged || !b.isDraggable) continue; // claimed / a finger / a non-grabbable special
      if (!b.hitTest(b.x, b.y)) continue;                    // only live, poppable balloons
      const gy = b.y - EXCAVATOR_GRAB_RISE * b.radiusY;
      const vert = Math.abs(gy - sy);
      if (vert > reach || vert < minReach) continue;         // unreachable height (too high, or its own dead zone)
      const dx = b.x - sx;
      const dy = gy - sy;
      const d = dx * dx + dy * dy;                           // nearest first → grab the closest/lowest
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  // Ease the bucket tip toward its current goal, then re-solve the arm.
  private moveArm(dt: number): void {
    const [gx, gy] = this.goal();
    const x0 = this.tipX;
    const y0 = this.tipY;
    const m = arrive2D(x0, y0, this.tipVX, this.tipVY, gx, gy, EXCAVATOR_ARM_SPEED, EXCAVATOR_ARM_ACCEL, dt);
    this.tipX = m.x;
    this.tipY = m.y;
    this.solveArm();
    // Keep the tip's velocity honest when the arm's reach clamps it.
    if (dt > 0) {
      this.tipVX = m.vx === 0 && m.vy === 0 ? 0 : (this.tipX - x0) / dt;
      this.tipVY = m.vx === 0 && m.vy === 0 ? 0 : (this.tipY - y0) / dt;
    }
  }

  // Two-link inverse kinematics: place the elbow so the boom runs shoulder → elbow
  // and the stick runs elbow → bucket (the eased tip). The shared solver clamps the
  // tip into the reachable annulus and chooses the higher elbow silhouette.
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

  // The bucket tip has eased onto the target's grip point.
  private reachedTarget(): boolean {
    if (!this.target) return false;
    const [gx, gy] = this.grabPointOf(this.target);
    return Math.hypot(this.bucketX - gx, this.bucketY - gy) <= EXCAVATOR_GRAB_DIST;
  }

  // Clamp a balloon into the bucket; the bite waits until it is hauled aloft.
  private grab<T extends GrabTarget>(target: T, onGrab?: () => void): void {
    this.held = target;
    this.target = null;
    target.loaded = true;
    target.baseX = target.x;
    this.devourTimer = 0;
    onGrab?.();
  }

  // Hold the caught balloon in the bucket: wait for the arm to haul it up to the
  // perch over the cab, savor it for the devour delay, then eat it in one big
  // chomp (Game.chompBalloon pops the balloon outright, whatever its number).
  private crushHeld<T extends GrabTarget>(dt: number, onChomp: (t: T) => void): void {
    if (!this.held) return;
    const [hx, hy] = this.haulPoint();
    if (Math.hypot(this.bucketX - hx, this.bucketY - hy) > EXCAVATOR_GRAB_DIST) {
      this.devourTimer = 0; // still hauling aloft
      return;
    }
    this.devourTimer += dt;
    if (this.devourTimer >= EXCAVATOR_DEVOUR_DELAY) {
      this.devourTimer = 0;
      this.bite(onChomp);
    }
  }

  // One chomp: a bite spike for the renderer, the tap, then release once popped.
  private bite<T extends GrabTarget>(onChomp: (t: T) => void): void {
    if (!this.held) return;
    this.chompPulse = 1;
    onChomp(this.held as T);
    if (this.held && !this.held.hitTest(this.held.x, this.held.y)) {
      this.releaseHeld(); // popped — let its burst play out where it sits, free the bucket
    }
  }

  // Seat the held balloon in the bucket (it hangs just below the scoop teeth).
  private carryHeld(): void {
    if (!this.held) return;
    this.held.x = this.bucketX;
    this.held.y = this.bucketY + EXCAVATOR_GRAB_RISE * this.held.radiusY;
    this.held.baseX = this.held.x;
  }

  private releaseHeld(): void {
    if (this.held) {
      this.held.loaded = false;
      this.held = null;
    }
    this.devourTimer = 0;
    this.gripping = false;
  }

  private snapArmToRest(): void {
    const [rx, ry] = this.restPoint();
    this.tipX = rx;
    this.tipY = ry;
    this.devourTimer = 0;
    this.chompPulse = 0;
    this.solveArm();
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  protected stow(): void {
    this.releaseHeld();
    this.target = null;
  }

  reset(): void {
    super.reset();
    this.chompPulse = 0;
  }
}
