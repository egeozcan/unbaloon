import {
  TRACTOR_LIFETIME,
  TRACTOR_COOLDOWN,
  TRACTOR_SIZE_RATIO,
  TRACTOR_MIN_SIZE,
  TRACTOR_FADE_DURATION,
  TRACTOR_SPEED,
  TRACTOR_ACCEL,
  TRACTOR_EDGE_MARGIN,
  TRACTOR_TRAILER_GAP_RATIO,
  TRACTOR_TRAILER_LENGTH_RATIO,
  TRACTOR_CAPACITY,
  TRACTOR_PROCESS_INTERVAL,
} from './constants';
import { GroundToy, type Grip } from './toy';

// The shape the tractor needs from a balloon. Balloon satisfies this
// structurally, so the manager stays decoupled and unit-testable with fakes.
// The tractor *carries* its targets, so it needs the writable position fields
// plus the `loaded` flag it sets to claim a balloon (which freezes its drift and
// excludes it from every other interaction). `dragged`/`isDraggable` are read
// only — to skip balloons being held elsewhere and the non-draggable specials.
export interface LoadTarget {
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

interface LoadedEntry {
  balloon: LoadTarget;
  timer: number; // counts up to TRACTOR_PROCESS_INTERVAL, then a layer is shed
}

// ── Sprite layout (fractions of body length `size`, drawn nose-to-the-right) ──
// The tractor always faces right and shuttles by reversing its velocity, towing
// the trailer on its left. (Mirroring the whole rig at a wall would fling the
// long trailer off-screen, so the body never flips — moving left simply reads as
// reversing.) These two also anchor the trailer the renderer hangs off the back.
const FRONT_LOCAL = 0.48;     // front extent ahead of body centre (front wheel edge)
const HITCH_LOCAL = -0.46;    // rear hitch point behind body centre
const BED_SURFACE_LOCAL = -0.06; // trailer bed top, relative to body centre y
const GROUND_LOCAL = 0.44;    // body centre sits this far above the screen bottom
const REST_LIFT = 0.85;       // a loaded balloon's centre rides this×radiusY above the bed

export class TractorManager extends GroundToy {
  // Travel direction (+1 right, -1 left). The body always faces right; `dir` is
  // just the velocity sign.
  dir: number = 1;
  private loaded: LoadedEntry[] = [];

  constructor() {
    super({
      lifetime: TRACTOR_LIFETIME,
      cooldown: TRACTOR_COOLDOWN,
      fade: TRACTOR_FADE_DURATION,
      sizeRatio: TRACTOR_SIZE_RATIO,
      minSize: TRACTOR_MIN_SIZE,
      side: 'left',
      slot: 3,
      speed: TRACTOR_SPEED,
      accel: TRACTOR_ACCEL,
      groundLocal: GROUND_LOCAL,
      bodyHalfRatio: FRONT_LOCAL,
    });
  }

  // ── Sizing / geometry ──────────────────────────────────────────────────────

  private get trailerLength(): number {
    return this.size * TRACTOR_TRAILER_LENGTH_RATIO;
  }

  // Half the trailer bed's width (its load footprint reaches this far each side).
  get bedHalfWidth(): number {
    return this.trailerLength / 2;
  }

  // World-x of the trailer bed centre (always behind the rightward-facing body).
  get trailerCenterX(): number {
    const gap = this.size * TRACTOR_TRAILER_GAP_RATIO;
    return this.x + HITCH_LOCAL * this.size - gap - this.trailerLength / 2;
  }

  // World-y of the trailer bed's top surface (loaded balloons rest on it).
  get bedSurfaceY(): number {
    return this.y + BED_SURFACE_LOCAL * this.size;
  }

  get loadedCount(): number {
    return this.loaded.length;
  }

  // Distance the body centre may travel: trailer tail to the left wall, nose to
  // the right wall. The body never reaches the left wall (the trailer does).
  private get bandLeft(): number {
    const gap = this.size * TRACTOR_TRAILER_GAP_RATIO;
    return TRACTOR_EDGE_MARGIN + (-HITCH_LOCAL * this.size) + gap + this.trailerLength;
  }

  private get bandRight(): number {
    return this.screenWidth - TRACTOR_EDGE_MARGIN - FRONT_LOCAL * this.size;
  }

  // Keep the whole rig on-screen, trailer included.
  protected clampX(x: number): number {
    const left = this.bandLeft;
    const right = this.bandRight;
    if (right <= left) return (left + right) / 2; // rig wider than the viewport — centre it
    return Math.max(left, Math.min(right, x));
  }

  // Resting centre-y for a balloon of the given radius sitting on the bed.
  private restY(radiusY: number): number {
    return this.bedSurfaceY - radiusY * REST_LIFT;
  }

  // ── Spawning ───────────────────────────────────────────────────────────────

  protected deploy(): void {
    this.dir = 1;
    this.vel = 0;
    // Roll on from the left, far enough in that the whole trailer is on-screen.
    this.x = this.clampX(this.bandLeft);
  }

  // ── Being held ─────────────────────────────────────────────────────────────

  // The trailer (and the load on it) is as good a handle as the tractor.
  protected gripAt(px: number, py: number): Grip | null {
    if (this.inBox(px, py, 0.48, -0.42, 0.44)) return 'body';
    const onTrailer = Math.abs(px - this.trailerCenterX) <= this.bedHalfWidth &&
      py >= this.bedSurfaceY - this.size * 0.08 && py <= this.y + this.size * GROUND_LOCAL;
    return onTrailer || this.loaded.some(e => e.balloon.hitTest(px, py)) ? 'body' : null;
  }

  // ── Per-frame update ───────────────────────────────────────────────────────

  // `onProcess` taps a loaded balloon (sheds one layer / pops it); `onLoad` fires
  // once whenever a free-floating balloon is auto-caught by the bed.
  update<T extends LoadTarget>(
    dt: number,
    balloons: T[],
    onProcess: (target: T) => void,
    onLoad?: (target: T) => void,
  ): void {
    if (!this.tick(dt)) return;

    const [fromX] = this.sweepStart();
    if (this.isDriven) this.dir = this.dragDir || this.dir; // it carries on this way later
    else this.shuttle(dt);
    this.dropPoppedCargo();
    this.catchTouchingBalloons(balloons, fromX - this.x, onLoad);
    this.carryCargo();
    this.processCargo(dt, onProcess);

    this.retireIfSpent();
  }

  // Trundle along the floor: pull away gently, ease off as an end of the rig
  // nears a wall, stop, then set off the other way.
  private shuttle(dt: number): void {
    const left = this.bandLeft;
    const right = this.bandRight;
    const goal = this.dir > 0 ? right : left;
    this.drive(goal, dt);
    if (left < right && this.x === goal && this.vel === 0) this.dir = -this.dir;
  }

  // Drop any cargo that has popped (hitTest fails once it leaves floating), so
  // its pop animation plays out freely and a bed slot frees up.
  private dropPoppedCargo(): void {
    const kept: LoadedEntry[] = [];
    for (const e of this.loaded) {
      if (e.balloon.hitTest(e.balloon.x, e.balloon.y)) {
        kept.push(e);
      } else {
        e.balloon.loaded = false;
      }
    }
    this.loaded = kept;
  }

  // Scoop up free-floating balloons whose body sits over the bed (or that it was just
  // driven past, coming from `swept` px away), up to capacity.
  private catchTouchingBalloons<T extends LoadTarget>(balloons: T[], swept: number, onLoad?: (t: T) => void): void {
    if (this.loaded.length >= TRACTOR_CAPACITY) return;
    const cx = this.trailerCenterX;
    const half = this.bedHalfWidth;
    for (const b of balloons) {
      if (this.loaded.length >= TRACTOR_CAPACITY) break;
      if (b.loaded || b.dragged || !b.isDraggable) continue;
      if (!b.hitTest(b.x, b.y)) continue; // only catch live, poppable balloons
      if (b.x < cx - half + Math.min(0, swept) || b.x > cx + half + Math.max(0, swept)) continue;
      const rest = this.restY(b.radiusY);
      if (b.y < rest - b.radiusY || b.y > rest + b.radiusY) continue;
      this.load(b);
      onLoad?.(b);
    }
  }

  // Hold every loaded balloon in its slot on the bed, riding along with the rig.
  private carryCargo(): void {
    const n = this.loaded.length;
    const cx = this.trailerCenterX;
    const half = this.bedHalfWidth;
    for (let i = 0; i < n; i++) {
      const b = this.loaded[i].balloon;
      const innerLeft = cx - half + b.radiusX;
      const innerRight = cx + half - b.radiusX;
      let slotX: number;
      if (innerRight <= innerLeft) {
        slotX = cx; // balloon wider than the bed — just centre it
      } else {
        const frac = n === 1 ? 0.5 : i / (n - 1);
        slotX = innerLeft + frac * (innerRight - innerLeft);
      }
      b.x = slotX;
      b.baseX = slotX;
      b.y = this.restY(b.radiusY);
    }
  }

  // Tick each cargo balloon's timer; shed a layer when it reaches the interval.
  private processCargo<T extends LoadTarget>(dt: number, onProcess: (t: T) => void): void {
    for (const e of this.loaded) {
      e.timer += dt;
      if (e.timer >= TRACTOR_PROCESS_INTERVAL) {
        e.timer -= TRACTOR_PROCESS_INTERVAL;
        onProcess(e.balloon as T);
      }
    }
  }

  // ── Drag-and-drop ────────────────────────────────────────────────────────────

  // Try to load a balloon the player dropped onto the trailer. Returns true if it
  // was accepted (the caller can then play a sound). Generous footprint so a drop
  // anywhere over the bed counts.
  tryDrop(b: LoadTarget): boolean {
    if (this.state !== 'active') return false;
    if (this.loaded.length >= TRACTOR_CAPACITY) return false;
    if (b.loaded || !b.isDraggable) return false;
    if (!b.hitTest(b.x, b.y)) return false;
    const cx = this.trailerCenterX;
    const half = this.bedHalfWidth;
    if (b.x < cx - half - b.radiusX || b.x > cx + half + b.radiusX) return false;
    if (b.y < this.bedSurfaceY - b.radiusY * 2.5 || b.y > this.screenHeight) return false;
    this.load(b);
    return true;
  }

  private load(b: LoadTarget): void {
    b.loaded = true;
    this.loaded.push({ balloon: b, timer: 0 });
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  protected stow(): void {
    for (const e of this.loaded) e.balloon.loaded = false;
    this.loaded = [];
  }
}
