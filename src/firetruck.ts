import {
  FIRETRUCK_LIFETIME,
  FIRETRUCK_COOLDOWN,
  FIRETRUCK_FADE_DURATION,
  FIRETRUCK_SIZE_RATIO,
  FIRETRUCK_MIN_SIZE,
  FIRETRUCK_DRIVE_SPEED,
  FIRETRUCK_DRIVE_ACCEL,
  FIRETRUCK_AIM_ACCEL,
  FIRETRUCK_HAND_AIM_SPEED,
  FIRETRUCK_HAND_AIM_ACCEL,
  FIRETRUCK_GROUND_LOCAL,
  FIRETRUCK_BODY_HALF_RATIO,
  FIRETRUCK_NOZZLE_DX,
  FIRETRUCK_NOZZLE_DY,
  FIRETRUCK_MAX_SWIVEL,
  FIRETRUCK_AIM_SPEED,
  FIRETRUCK_SPRAY_RANGE_RATIO,
  FIRETRUCK_SPRAY_HALF_ANGLE,
} from './constants';
import { angleDiff } from './flight';
import { arriveAngle } from './motion';
import { GroundToy, type Grip } from './toy';

// The slice of a balloon the fire truck needs. Balloon satisfies this structurally,
// so the manager stays decoupled and unit-testable with fakes. Like the rain cloud
// the truck *claims nothing* — it only reads a balloon's position (to aim at the
// nearest one and to test the spray cone) and calls `applyWaterLift()` on the ones
// the jet hits, so everything here is read-only except that one effect. `loaded` is
// read to skip balloons the tractor / excavator are carrying.
export interface SprayTarget {
  readonly x: number;
  readonly y: number;
  readonly loaded: boolean;
  applyWaterLift(): void;
}

// An autonomous fire truck: summoned from its own button, it trundles along the floor
// to get under the nearest balloon, swivels a roof-mounted water monitor to track it,
// and hoses an upward fan of water. Every balloon caught in the spray cone is boosted
// skyward — herded up toward the flying vehicles — and the boost fades once clear.
// The truck owns nothing, so when it fades the balloons return to their own gentle
// rise (the rain cloud is its opposite number, sinking balloons DOWN toward the
// ground crew). It roams and works on its own, like the bulldozer / excavator.
export class FiretruckManager extends GroundToy {
  private aimVel = 0;
  // Current monitor aim, in screen radians (atan2 convention; -π/2 = straight up).
  // Eased toward the target aim each frame and read by the renderer to orient the
  // cannon and the spray fan.
  aimAngle: number = -Math.PI / 2;

  private target: SprayTarget | null = null;

  constructor() {
    super({
      lifetime: FIRETRUCK_LIFETIME,
      cooldown: FIRETRUCK_COOLDOWN,
      fade: FIRETRUCK_FADE_DURATION,
      sizeRatio: FIRETRUCK_SIZE_RATIO,
      minSize: FIRETRUCK_MIN_SIZE,
      side: 'left',
      slot: 5,
      speed: FIRETRUCK_DRIVE_SPEED,
      accel: FIRETRUCK_DRIVE_ACCEL,
      groundLocal: FIRETRUCK_GROUND_LOCAL,
      bodyHalfRatio: FIRETRUCK_BODY_HALF_RATIO,
    });
  }

  // ── Sizing / geometry ──────────────────────────────────────────────────────

  // The water monitor's pivot, sitting on the rear deck above the body.
  get nozzleX(): number {
    return this.x + FIRETRUCK_NOZZLE_DX * this.size;
  }

  get nozzleY(): number {
    return this.y + FIRETRUCK_NOZZLE_DY * this.size;
  }

  // How far the jet reaches from the nozzle, and the half-angle of its spray cone.
  get sprayRange(): number {
    return this.size * FIRETRUCK_SPRAY_RANGE_RATIO;
  }

  get sprayHalfAngle(): number {
    return FIRETRUCK_SPRAY_HALF_ANGLE;
  }

  // True while the jet is on (the renderer draws the spray fan then). The truck hoses
  // continuously for its whole life, like the rain cloud rains continuously.
  get isSpraying(): boolean {
    return this.state === 'active';
  }

  // ── Spawning ───────────────────────────────────────────────────────────────

  protected deploy(): void {
    this.aimAngle = -Math.PI / 2; // monitor starts pointing straight up
    this.vel = 0;
    this.aimVel = 0;
    this.x = this.clampX(this.screenWidth / 2); // roll on near the centre, then seek
  }

  // ── Being held ─────────────────────────────────────────────────────────────

  // The water cannon can be aimed; the rest of the truck drives.
  protected gripAt(px: number, py: number): Grip | null {
    const handle = Math.max(34, this.size * 0.24);
    if (Math.hypot(px - this.nozzleX, py - this.nozzleY) <= handle) return 'tool';
    return this.inBox(px, py, 0.52, -0.24, 0.4) ? 'body' : null;
  }

  // ── Per-frame update ───────────────────────────────────────────────────────

  // Wanders the truck under the nearest balloon, swivels the monitor to track it, and
  // boosts every balloon in the jet. The truck claims nothing, so there is no callback:
  // it just calls `applyWaterLift()` on the targets the spray cone covers.
  update<T extends SprayTarget>(dt: number, balloons: T[]): void {
    if (!this.tick(dt)) return;

    // Pick the nearest sprayable balloon to chase and aim at; drive under it (or ease
    // back toward centre when the sky is empty) and swivel the monitor onto it.
    if (this.isToolHeld) {
      this.aimByHand(dt);
    } else {
      this.target = this.pickTarget(balloons);
      const goalX = this.target ? this.target.x : this.screenWidth / 2;
      this.drive(goalX, dt);
      this.aim(dt);
    }

    // Boost every free balloon the jet covers (the target plus any of its neighbours).
    this.sprayOn(balloons);

    this.retireIfSpent();
  }

  // The player has the cannon: it points at the finger, and the truck moves up when that
  // is too far to the side for the cannon to swivel to.
  private aimByHand(dt: number): void {
    this.target = null;
    const dx = this.fingerX - this.nozzleX;
    const dy = this.fingerY - this.nozzleY;
    const side = Math.max(this.size * 0.4, -dy * Math.tan(FIRETRUCK_MAX_SWIVEL));
    this.followTool(this.nozzleX, side, dt);
    // Right on top of the pivot every direction is as good as another: keep this one.
    const desired = Math.hypot(dx, dy) < this.size * 0.16 ? this.aimAngle : this.clampAim(Math.atan2(dy, dx));
    this.swivel(desired, FIRETRUCK_HAND_AIM_SPEED, FIRETRUCK_HAND_AIM_ACCEL, dt);
  }

  // The nearest free balloon within the jet's reach and above the nozzle (the truck
  // hoses upward, so balloons below it are never targets). Reach is judged on the
  // *vertical* gap to the nozzle (as the excavator judges its arm reach): the truck
  // closes the horizontal gap by driving in, so any balloon at a sprayable height
  // counts. Balloons risen past the jet's vertical reach are left alone (like rain
  // only reaching the band below the cloud). Nearest is then the closest by full gap.
  private pickTarget<T extends SprayTarget>(balloons: T[]): SprayTarget | null {
    const nx = this.nozzleX;
    const ny = this.nozzleY;
    const range = this.sprayRange;
    let best: SprayTarget | null = null;
    let bestD = Infinity;
    for (const b of balloons) {
      if (b.loaded) continue;       // claimed by the tractor / excavator
      if (b.y >= ny) continue;      // at or below the nozzle — the upward jet can't reach it
      if (ny - b.y > range) continue; // risen past the jet's vertical reach
      const dx = b.x - nx;
      const dy = b.y - ny;
      const d = dx * dx + dy * dy;  // nearest first → spray the closest/lowest
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  // Ease the monitor toward the aim that points at the current target, clamped to the
  // upper hemisphere so the cannon never sprays sideways or down — a far-to-the-side
  // balloon is reached by driving closer, not by flattening the jet. With no target
  // the monitor returns to straight up.
  private aim(dt: number): void {
    const desired = this.target ? this.clampAim(this.aimToTarget(this.target)) : -Math.PI / 2;
    this.swivel(desired, FIRETRUCK_AIM_SPEED, FIRETRUCK_AIM_ACCEL, dt);
  }

  // The heavy monitor swings up to speed and settles on its aim (the short way round).
  private swivel(desired: number, speed: number, accel: number, dt: number): void {
    const m = arriveAngle(this.aimAngle, this.aimVel, desired, speed, accel, dt);
    this.aimAngle = Math.atan2(Math.sin(m.pos), Math.cos(m.pos));
    this.aimVel = m.vel;
  }

  private aimToTarget(t: SprayTarget): number {
    return Math.atan2(t.y - this.nozzleY, t.x - this.nozzleX);
  }

  // Clamp an aim angle to within ±MAX_SWIVEL of straight up (-π/2).
  private clampAim(angle: number): number {
    const up = -Math.PI / 2;
    const swivel = angleDiff(up, angle);
    return up + Math.max(-FIRETRUCK_MAX_SWIVEL, Math.min(FIRETRUCK_MAX_SWIVEL, swivel));
  }

  // Boost every free balloon inside the spray cone: within the jet's reach of the
  // nozzle and within the cone half-angle of the current aim. Like the rain, the
  // gate is purely read-only — it just calls applyWaterLift on the covered balloons.
  private sprayOn<T extends SprayTarget>(balloons: T[]): void {
    const nx = this.nozzleX;
    const ny = this.nozzleY;
    const range = this.sprayRange;
    const half = this.sprayHalfAngle;
    for (const b of balloons) {
      if (b.loaded) continue;
      const dx = b.x - nx;
      const dy = b.y - ny;
      const dist = Math.hypot(dx, dy);
      if (dist > range) continue;
      if (dist < 1e-3) { b.applyWaterLift(); continue; } // sitting on the nozzle
      let diff = Math.atan2(dy, dx) - this.aimAngle;
      diff = ((diff + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      if (Math.abs(diff) <= half) b.applyWaterLift();
    }
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  // Balloons it was boosting settle back on their own — nothing to release.
  protected stow(): void {
    this.target = null;
  }

  reset(): void {
    super.reset();
    this.aimAngle = -Math.PI / 2;
  }
}
