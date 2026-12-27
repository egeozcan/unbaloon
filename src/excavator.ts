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
import { DiggerToy, type DigTarget } from './digger';
import { arrive2D } from './motion';

export type { DigTarget as GrabTarget } from './digger';

// An autonomous tracked digger: summoned from its own button, it trundles along the
// floor to get beneath the nearest reachable balloon, reaches up with a two-segment
// arm to grab it, hauls it aloft, savors it a beat, and devours it in ONE big chomp
// — the bite pops the balloon outright whatever its number (the only
// full-pop-in-one in the game, unlike the tractor's layer-by-layer processing) —
// then moves on to the next, roaming and working on its own, like the bulldozer.
export class ExcavatorManager extends DiggerToy {
  // True while a balloon is in the bucket (jaw clamped); chompPulse spikes to 1 on
  // each bite and decays, driving the renderer's jaw snap.
  gripping: boolean = false;
  chompPulse: number = 0;

  // The balloon being approached, and the savoring timer that runs once the catch is
  // hauled up to the perch (or straight away when it is in the player's hand).
  private target: DigTarget | null = null;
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
      boomRatio: EXCAVATOR_BOOM_RATIO,
      stickRatio: EXCAVATOR_STICK_RATIO,
      seatRatio: EXCAVATOR_GRAB_RISE, // it hangs just below the scoop teeth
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

  // Distance the tracks have rolled (the renderer's name for wheelPhase here).
  get trackPhase(): number {
    return this.wheelPhase;
  }

  // ── Spawning ───────────────────────────────────────────────────────────────

  protected deploy(): void {
    this.vel = 0;
    this.x = this.clampX(this.screenWidth / 2); // roll on near the centre, then seek
    this.snapArmToRest();
  }

  // ── Goal points (world space) the bucket tip eases toward ──────────────────

  // Where the bucket grips a balloon: a little above its centre, so the scoop bites
  // it from above. (Used both to aim while reaching and to seat the held balloon.)
  private grabPointOf(b: DigTarget): [number, number] {
    return [b.x, b.y - EXCAVATOR_GRAB_RISE * b.radiusY];
  }

  // Folded-away pose when there is nothing to grab: bucket tucked up in front.
  protected restPoint(): [number, number] {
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

  // ── Being held ─────────────────────────────────────────────────────────────

  protected bodyHit(px: number, py: number): boolean {
    return this.inBox(px, py, 0.52, -0.32, 0.42);
  }

  // ── Per-frame update ───────────────────────────────────────────────────────

  // `onChomp` devours a held balloon (pops it outright); `onGrab` fires once
  // when a balloon is first caught. Scans `balloons` (the free, un-loaded ones) to
  // pick the next target and tracks its held balloon by its own reference.
  update<T extends DigTarget>(
    dt: number,
    balloons: T[],
    onChomp: (target: T) => void,
    onGrab?: () => void,
  ): void {
    this.chompPulse = Math.max(0, this.chompPulse - dt / EXCAVATOR_CHOMP_INTERVAL);

    if (!this.tick(dt)) return;

    if (this.isToolHeld) {
      this.digByHand(dt, balloons, onChomp, onGrab);
    } else {
      this.dig(dt, balloons, onChomp, onGrab);
    }

    if (this.held) this.carryHeld();
    this.gripping = this.held !== null;

    this.retireIfSpent();
  }

  // The player has the bucket: it bites into the first balloon it is swept across and
  // eats it wherever it is being held.
  private digByHand<T extends DigTarget>(
    dt: number,
    balloons: T[],
    onChomp: (target: T) => void,
    onGrab?: () => void,
  ): void {
    const fromX = this.bucketX;
    const fromY = this.bucketY;
    this.followFinger(dt);
    if (this.held) {
      this.savor(dt, onChomp);
      return;
    }
    this.target = null;
    const caught = this.touched(balloons, fromX, fromY);
    if (!caught) return;
    this.claimByHand(caught);
    this.devourTimer = 0;
    onGrab?.();
  }

  private dig<T extends DigTarget>(
    dt: number,
    balloons: T[],
    onChomp: (target: T) => void,
    onGrab?: () => void,
  ): void {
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
  }

  // Nearest free, poppable balloon the arm can reach once the base drives in under
  // it. Reachability is judged on the *vertical* gap to the shoulder (the base
  // closes the horizontal gap), keeping the digger out of its own unreachable inner
  // dead zone and away from balloons that have risen out of reach overhead.
  private pickTarget<T extends DigTarget>(balloons: T[]): DigTarget | null {
    const sx = this.shoulderX;
    const sy = this.shoulderY;
    const reach = this.maxReach * EXCAVATOR_REACH_MARGIN;
    const minReach = Math.max(0, Math.abs(this.boomLen - this.stickLen) - EXCAVATOR_GRAB_DIST);
    let best: DigTarget | null = null;
    let bestD = Infinity;
    for (const b of balloons) {
      if (!this.isFree(b)) continue;                         // claimed, held or not grabbable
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

  // The bucket tip has eased onto the target's grip point.
  private reachedTarget(): boolean {
    if (!this.target) return false;
    const [gx, gy] = this.grabPointOf(this.target);
    return Math.hypot(this.bucketX - gx, this.bucketY - gy) <= EXCAVATOR_GRAB_DIST;
  }

  // Clamp a balloon into the bucket; the bite waits until it is hauled aloft.
  private grab<T extends DigTarget>(target: T, onGrab?: () => void): void {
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
  private crushHeld<T extends DigTarget>(dt: number, onChomp: (t: T) => void): void {
    if (!this.held) return;
    const [hx, hy] = this.haulPoint();
    if (Math.hypot(this.bucketX - hx, this.bucketY - hy) > EXCAVATOR_GRAB_DIST) {
      this.devourTimer = 0; // still hauling aloft
      return;
    }
    this.savor(dt, onChomp);
  }

  private savor<T extends DigTarget>(dt: number, onChomp: (t: T) => void): void {
    this.devourTimer += dt;
    if (this.devourTimer >= EXCAVATOR_DEVOUR_DELAY) {
      this.devourTimer = 0;
      this.bite(onChomp);
    }
  }

  // One chomp: a bite spike for the renderer, the tap, then release once popped.
  private bite<T extends DigTarget>(onChomp: (t: T) => void): void {
    if (!this.held) return;
    this.chompPulse = 1;
    onChomp(this.held as T);
    if (this.held && !this.held.hitTest(this.held.x, this.held.y)) {
      this.releaseHeld(); // popped — let its burst play out where it sits, free the bucket
    }
  }

  protected releaseHeld(): void {
    super.releaseHeld();
    this.devourTimer = 0;
    this.gripping = false;
  }

  protected snapArmToRest(): void {
    super.snapArmToRest();
    this.devourTimer = 0;
    this.chompPulse = 0;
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
