import {
  RAIN_LIFETIME,
  RAIN_COOLDOWN,
  RAIN_SIZE_RATIO,
  RAIN_MIN_SIZE,
  RAIN_FADE_DURATION,
  RAIN_TOP_RATIO,
  RAIN_BODY_HALF_RATIO,
  RAIN_WANDER_SPEED,
  RAIN_RETARGET_MIN,
  RAIN_RETARGET_MAX,
  RAIN_EDGE_MARGIN,
  RAIN_BOB_AMPLITUDE,
  RAIN_BOB_FREQUENCY,
  RAIN_BAND_WIDTH_RATIO,
  RAIN_MAX_DROP_RATIO,
  RAIN_DROP_RETURN_TIME,
} from './constants';
import { smoothToward } from './motion';
import { Toy, type Grip } from './toy';

// The shape the rain cloud needs from a balloon. Balloon satisfies this
// structurally, so the manager stays decoupled and unit-testable with fakes. The
// cloud never moves or claims a balloon — it only reads its position and calls
// `applyRainWeight()` on the ones under its downpour (soaking them so heavy they
// sink), so everything here is read-only except that one effect. `loaded` is read
// to skip balloons the tractor is holding; `radiusY` to stop weighing on balloons
// already resting at the floor.
export interface RainTarget {
  readonly x: number;
  readonly y: number;
  readonly radiusY: number;
  readonly loaded: boolean;
  applyRainWeight(): void;
}

export class RainCloudManager extends Toy {
  // Cloud centre x (wanders) and the drift target it is easing toward.
  x: number = 0;
  private drop: number = 0; // how far below its usual height the player has pulled it

  private targetX: number = 0;
  private retargetTimer: number = 0;
  private retargetInterval: number = RAIN_RETARGET_MIN;

  constructor() {
    super({
      lifetime: RAIN_LIFETIME,
      cooldown: RAIN_COOLDOWN,
      fade: RAIN_FADE_DURATION,
      sizeRatio: RAIN_SIZE_RATIO,
      minSize: RAIN_MIN_SIZE,
      side: 'right',
      slot: 0,
    });
  }

  protected refit(): void {
    this.x = this.clampX(this.x);
    this.targetX = this.clampX(this.targetX);
  }

  // ── Sizing / geometry ──────────────────────────────────────────────────────

  // Cloud centre y — near the top, with a slow bob so it feels alive.
  get y(): number {
    const base = this.screenHeight * RAIN_TOP_RATIO + this.drop;
    return base + Math.sin(this.animTime * RAIN_BOB_FREQUENCY * Math.PI * 2) * RAIN_BOB_AMPLITUDE;
  }

  // Underside of the cloud, where the rain starts falling.
  get cloudBaseY(): number {
    return this.y + this.size * 0.18;
  }

  // The downpour fills the screen below the cloud (renderer clips drops to here).
  get fallBottomY(): number {
    return this.screenHeight;
  }

  // Half-width of the rain column; balloons within ±this of the cloud x get rained on.
  get rainHalfWidth(): number {
    return (this.size * RAIN_BAND_WIDTH_RATIO) / 2;
  }

  // The cloud centre stays a full body half-extent (not just size/2 — the puffy
  // lobes overhang to ~0.57·size) from each wall, so the whole drawn cloud stays
  // on-screen even when it drifts to a band edge.
  private get bandLeft(): number {
    return RAIN_EDGE_MARGIN + this.size * RAIN_BODY_HALF_RATIO;
  }

  private get bandRight(): number {
    return this.screenWidth - RAIN_EDGE_MARGIN - this.size * RAIN_BODY_HALF_RATIO;
  }

  private clampX(x: number): number {
    const left = this.bandLeft;
    const right = this.bandRight;
    if (right <= left) return (left + right) / 2; // cloud wider than the viewport — centre it
    return Math.max(left, Math.min(right, x));
  }

  // ── Spawning ───────────────────────────────────────────────────────────────

  protected deploy(): void {
    this.x = this.clampX(this.screenWidth / 2); // drift in from the centre
    this.drop = 0;
    this.pickTarget();
  }

  // ── Being held ─────────────────────────────────────────────────────────────

  // The cloud itself, not the rain under it.
  protected gripAt(px: number, py: number): Grip | null {
    return this.inBox(px, py, 0.55, -0.36, 0.38) ? 'body' : null;
  }

  protected moveTo(x: number, y: number): void {
    this.x = this.clampX(x);
    const top = this.y - this.drop;
    this.drop = Math.max(0, Math.min(this.screenHeight * RAIN_MAX_DROP_RATIO, y - top));
  }

  protected handBack(): void {
    this.pickTarget();
  }

  // ── Per-frame update ───────────────────────────────────────────────────────

  // Wanders the cloud and weighs down any balloon under the downpour, sinking it
  // toward the ground vehicles. The cloud claims nothing, so there is no callback:
  // it just calls `applyRainWeight()` on targets.
  update<T extends RainTarget>(dt: number, balloons: T[]): void {
    if (!this.tick(dt)) return;

    if (!this.isDriven) {
      this.wander(dt);
      this.drop = smoothToward(this.drop, 0, RAIN_DROP_RETURN_TIME, dt);
    }
    this.rainOn(balloons);

    this.retireIfSpent();
  }

  // Drift toward the current target; pick a fresh one once reached or the dwell
  // timer elapses. Random targets at random intervals read as an organic wander
  // rather than the tractor's predictable wall-to-wall sweep.
  private wander(dt: number): void {
    this.retargetTimer += dt;
    if (this.retargetTimer >= this.retargetInterval || Math.abs(this.targetX - this.x) < 2) {
      this.pickTarget();
    }
    const step = RAIN_WANDER_SPEED * dt;
    if (Math.abs(this.targetX - this.x) <= step) {
      this.x = this.targetX;
    } else {
      this.x += Math.sign(this.targetX - this.x) * step;
    }
    this.x = this.clampX(this.x);
  }

  private pickTarget(): void {
    this.retargetTimer = 0;
    this.retargetInterval = RAIN_RETARGET_MIN + Math.random() * (RAIN_RETARGET_MAX - RAIN_RETARGET_MIN);
    const left = this.bandLeft;
    const right = this.bandRight;
    if (right <= left) {
      this.targetX = (left + right) / 2;
      return;
    }
    const span = right - left;
    let t = left + Math.random() * span;
    // Keep the cloud genuinely roaming: if the fresh target landed too close to
    // where it already is, send it off toward the farther side instead of dithering.
    if (Math.abs(t - this.x) < span * 0.25) {
      const mid = (left + right) / 2;
      t = this.x < mid ? right - Math.random() * span * 0.4 : left + Math.random() * span * 0.4;
    }
    this.targetX = this.clampX(t);
  }

  // Weigh down every free balloon sitting in the column of rain below the cloud,
  // sinking it toward the floor. The top gate uses the cloud base (where the
  // visible downpour starts), so the soaked zone lines up with the drawn rain
  // rather than reaching up into the cloud body. The floor gate stops weighing on
  // balloons already resting at the bottom: recovery then lifts them a touch, the
  // rain catches them again, and they bob gently at the floor — in easy reach of
  // the ground vehicles — until the cloud moves on.
  private rainOn<T extends RainTarget>(balloons: T[]): void {
    const cx = this.x;
    const half = this.rainHalfWidth;
    const rainTop = this.cloudBaseY;
    const floor = this.screenHeight;
    for (const b of balloons) {
      if (b.loaded) continue;          // the tractor owns loaded balloons
      if (b.y < rainTop) continue;     // rain only falls on balloons below the cloud base
      if (b.y + b.radiusY >= floor) continue; // resting at the floor — let it bob, not sink away
      if (b.x < cx - half || b.x > cx + half) continue;
      b.applyRainWeight();
    }
  }
}
