import {
  HELICOPTER_LIFETIME,
  HELICOPTER_COOLDOWN,
  HELICOPTER_SIZE_RATIO,
  HELICOPTER_MIN_SIZE,
  HELICOPTER_FADE_DURATION,
  HELICOPTER_BOB_AMPLITUDE,
  HELICOPTER_BOB_FREQUENCY,
  HELICOPTER_ROTOR_SPEED,
  HELICOPTER_GRAB_RADIUS_RATIO,
  DART_FIRE_INTERVAL,
  DART_SPEED,
  DART_LIFETIME,
  DART_MUZZLE_OFFSET_RATIO,
  DART_RANGE_RATIO,
  DART_RANGE_MIN,
  DART_RANGE_MAX,
  DART_SPREAD,
  HELICOPTER_MAX_TILT,
  HELICOPTER_TILT_PER_SPEED,
} from './constants';
import { smoothToward } from './motion';
import { Toy, type Grip } from './toy';

export interface Dart {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  traveled: number; // distance covered so far (for the range cap)
}

// Minimal shape the helicopter needs from a balloon. Balloon satisfies this
// structurally, so the manager stays decoupled and unit-testable with fakes.
export interface DartTarget {
  x: number;
  y: number;
  hitTest(px: number, py: number): boolean;
}

export class HelicopterManager extends Toy {
  // Hover anchor (where the helicopter sits / was last dragged to).
  x: number = 0;
  y: number = 0;

  rotorAngle: number = 0;
  // Body pitch (rad, + = nose down to the right). Like a real helicopter it
  // tips its rotor into the direction it is being flown.
  tilt: number = 0;
  darts: Dart[] = [];
  private lastX: number = 0;
  private velX: number = 0;

  private bobOffset: number = 0;
  private fireTimer: number = 0;

  constructor() {
    super({
      lifetime: HELICOPTER_LIFETIME,
      cooldown: HELICOPTER_COOLDOWN,
      fade: HELICOPTER_FADE_DURATION,
      sizeRatio: HELICOPTER_SIZE_RATIO,
      minSize: HELICOPTER_MIN_SIZE,
      side: 'left',
      slot: 0,
    });
  }

  // ── Sizing / geometry ──────────────────────────────────────────────────────

  // How far the helicopter can target and how far a dart travels before fizzling.
  get dartRange(): number {
    const r = Math.min(this.screenWidth, this.screenHeight) * DART_RANGE_RATIO;
    return Math.max(DART_RANGE_MIN, Math.min(DART_RANGE_MAX, r));
  }

  // Vertical position used for both drawing and firing (includes hover bob).
  get displayY(): number {
    return this.y + this.bobOffset;
  }

  protected deploy(): void {
    this.fireTimer = DART_FIRE_INTERVAL; // ready to fire as soon as a target exists
    // Spawn at the button, nudged on-screen so the rotor isn't clipped.
    this.x = Math.max(this.size * 0.5 + 4, this.buttonX);
    this.y = this.buttonY;
    this.bobOffset = 0;
    this.lastX = this.x;
    this.velX = 0;
    this.tilt = 0;
  }

  // ── Dragging ───────────────────────────────────────────────────────────────

  protected refit(): void {
    this.moveTo(this.x, this.displayY);
  }

  protected gripAt(px: number, py: number): Grip | null {
    return Math.hypot(px - this.x, py - this.displayY) <= this.size * HELICOPTER_GRAB_RADIUS_RATIO ? 'body' : null;
  }

  // The finger holds the helicopter where it is drawn, bob included.
  protected anchor(): [number, number] {
    return [this.x, this.displayY];
  }

  protected moveTo(x: number, y: number): void {
    const half = this.size * 0.5;
    this.x = Math.max(half, Math.min(this.screenWidth - half, x));
    this.y = Math.max(half, Math.min(this.screenHeight - half, y - this.bobOffset));
  }

  // ── Per-frame update ───────────────────────────────────────────────────────

  update<T extends DartTarget>(
    dt: number,
    targets: T[],
    onHit: (target: T) => void,
    onFire?: () => void,
  ): void {
    this.rotorAngle += HELICOPTER_ROTOR_SPEED * dt;
    if (!this.tick(dt)) return;

    if (dt > 0) {
      // Smoothed horizontal speed → pitch. Settles back level when hovering.
      this.velX = smoothToward(this.velX, (this.x - this.lastX) / dt, 0.12, dt);
      this.lastX = this.x;
      const want = Math.max(-HELICOPTER_MAX_TILT, Math.min(HELICOPTER_MAX_TILT, this.velX * HELICOPTER_TILT_PER_SPEED));
      this.tilt = smoothToward(this.tilt, want, 0.18, dt);
    }
    this.bobOffset = Math.sin(this.animTime * HELICOPTER_BOB_FREQUENCY * Math.PI * 2) * HELICOPTER_BOB_AMPLITUDE;

    // Fire at the nearest poppable target that is within range.
    this.fireTimer += dt;
    if (this.fireTimer >= DART_FIRE_INTERVAL) {
      const target = this.nearestTarget(targets);
      if (target && this.isWithinRange(target)) {
        this.fireDartAt(target.x, target.y);
        this.fireTimer = 0;
        onFire?.();
      } else {
        this.fireTimer = DART_FIRE_INTERVAL; // stay primed, but don't accumulate
      }
    }

    this.updateDarts(dt, targets, onHit);

    this.retireIfSpent();
  }

  private nearestTarget<T extends DartTarget>(targets: T[]): T | null {
    const ox = this.x;
    const oy = this.displayY;
    let best: T | null = null;
    let bestDist = Infinity;
    for (const t of targets) {
      // hitTest at the target's own centre is true only while it's poppable.
      if (!t.hitTest(t.x, t.y)) continue;
      const dx = t.x - ox;
      const dy = t.y - oy;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = t;
      }
    }
    return best;
  }

  private isWithinRange(t: DartTarget): boolean {
    const dx = t.x - this.x;
    const dy = t.y - this.displayY;
    const range = this.dartRange;
    return dx * dx + dy * dy <= range * range;
  }

  private fireDartAt(tx: number, ty: number): void {
    const ox = this.x;
    const oy = this.displayY;
    // Aim at the target, but with a random spread so it isn't pixel-perfect.
    const baseAngle = Math.atan2(ty - oy, tx - ox);
    const angle = baseAngle + (Math.random() - 0.5) * 2 * DART_SPREAD;
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const muzzle = this.size * DART_MUZZLE_OFFSET_RATIO;
    this.darts.push({
      x: ox + ux * muzzle,
      y: oy + uy * muzzle,
      vx: ux * DART_SPEED,
      vy: uy * DART_SPEED,
      age: 0,
      traveled: 0,
    });
  }

  private updateDarts<T extends DartTarget>(dt: number, targets: T[], onHit: (target: T) => void): void {
    const margin = 24;
    const range = this.dartRange;
    const next: Dart[] = [];
    for (const dart of this.darts) {
      const dx = dart.vx * dt;
      const dy = dart.vy * dt;
      dart.x += dx;
      dart.y += dy;
      dart.age += dt;
      dart.traveled += Math.hypot(dx, dy);

      // Cull darts that have reached their range, timed out, or left the screen.
      if (
        dart.traveled >= range ||
        dart.age >= DART_LIFETIME ||
        dart.x < -margin ||
        dart.x > this.screenWidth + margin ||
        dart.y < -margin ||
        dart.y > this.screenHeight + margin
      ) {
        continue;
      }

      // Hit test against poppable targets.
      let hit = false;
      for (const t of targets) {
        if (t.hitTest(dart.x, dart.y)) {
          onHit(t);
          hit = true;
          break;
        }
      }
      if (!hit) next.push(dart);
    }
    this.darts = next;
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  protected stow(): void {
    this.darts = [];
  }

  reset(): void {
    super.reset();
    this.bobOffset = 0;
    this.tilt = 0;
    this.velX = 0;
    this.rotorAngle = 0;
  }
}
