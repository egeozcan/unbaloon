import {
  WHEELLOADER_LIFETIME,
  WHEELLOADER_COOLDOWN,
  WHEELLOADER_FADE_DURATION,
  WHEELLOADER_SIZE_RATIO,
  WHEELLOADER_MIN_SIZE,
  WHEELLOADER_DRIVE_SPEED,
  WHEELLOADER_DRIVE_ACCEL,
  WHEELLOADER_GROUND_LOCAL,
  WHEELLOADER_BODY_HALF_RATIO,
  WHEELLOADER_BUCKET_DX,
  WHEELLOADER_BUCKET_UP,
  WHEELLOADER_REACH_V_RATIO,
  WHEELLOADER_SHOVE_SPEED,
  WHEELLOADER_CONTACT_RATIO,
  WHEELLOADER_DELIVER_RATIO,
} from './constants';
import { bladeMeets, bladePush } from './blade';
import { GroundToy, type Grip } from './toy';

// A point a popping vehicle occupies — the loader shoves balloons toward the nearest
// of these. The game supplies one per *active* popper (helicopter, plane, bulldozer,
// tractor, excavator) each frame; only the x matters (the shove is horizontal).
export interface PopperPoint {
  readonly x: number;
  readonly y: number;
}

// The slice of a balloon the wheel loader needs. Balloon satisfies this structurally,
// so the manager stays decoupled and unit-testable with fakes. Like the bulldozer the
// loader *moves* its target, so it needs the writable position fields plus the
// `dragged` flag it sets to freeze a balloon's drift while shoving it (the same flag
// the game uses for finger drags). `loaded` is read to skip balloons the tractor /
// excavator have claimed.
export interface ShoveTarget {
  x: number;
  y: number;
  baseX: number;
  radiusX: number;
  radiusY: number;
  dragged: boolean;
  readonly loaded: boolean;
  hitTest(px: number, py: number): boolean;
}

// What the loader has decided to do this frame: which balloon to shove, which way, and
// the x of the popper it is shoving toward.
interface ShovePlan {
  balloon: ShoveTarget;
  dir: number;      // +1 shove right, -1 shove left
  popperX: number;
}

// An autonomous wheel loader: summoned from its own button, it trundles along the floor
// with its bucket raised, tucks in beside a low balloon on the side away from the
// nearest popping vehicle, and shoves it horizontally under that vehicle so it can be
// popped. It pops nothing itself — it only relocates balloons, freezing one just while
// it is in the bucket (like a finger drag) and releasing it the moment it is delivered
// near a popper. It roams and works on its own, like the bulldozer / excavator / truck.
export class WheelLoaderManager extends GroundToy {
  // Which way the loader faces (its bucket end): +1 right, -1 left. Matches the shove
  // direction while working; the renderer mirrors the body by it.
  facing: number = 1;
  // True on frames the bucket is in contact and shoving (renderer adds a little dust).
  shoving: boolean = false;

  // The balloon currently frozen in the bucket, if any (so we can release it cleanly).
  private held: ShoveTarget | null = null;

  constructor() {
    super({
      lifetime: WHEELLOADER_LIFETIME,
      cooldown: WHEELLOADER_COOLDOWN,
      fade: WHEELLOADER_FADE_DURATION,
      sizeRatio: WHEELLOADER_SIZE_RATIO,
      minSize: WHEELLOADER_MIN_SIZE,
      side: 'right',
      slot: 1,
      speed: WHEELLOADER_DRIVE_SPEED,
      accel: WHEELLOADER_DRIVE_ACCEL,
      groundLocal: WHEELLOADER_GROUND_LOCAL,
      bodyHalfRatio: WHEELLOADER_BODY_HALF_RATIO,
    });
  }

  // ── Sizing / geometry ──────────────────────────────────────────────────────

  // The height the raised bucket catches balloons at.
  get bucketY(): number {
    return this.y - this.size * WHEELLOADER_BUCKET_UP;
  }

  // The bucket front, ahead of the body on the facing side (where it meets a balloon).
  get bucketX(): number {
    return this.x + this.facing * this.size * WHEELLOADER_BUCKET_DX;
  }

  // ── Spawning ───────────────────────────────────────────────────────────────

  protected deploy(): void {
    this.facing = 1;
    this.vel = 0;
    this.x = this.clampX(this.screenWidth / 2); // roll on near the centre, then seek
  }

  // ── Being held ─────────────────────────────────────────────────────────────

  // The raised bucket is as good a handle as the body.
  protected gripAt(px: number, py: number): Grip | null {
    if (this.inBox(px, py, 0.55, -0.3, 0.4)) return 'body';
    return Math.hypot(px - this.bucketX, py - this.bucketY) <= this.size * 0.25 ? 'body' : null;
  }

  // ── Per-frame update ───────────────────────────────────────────────────────

  // Wanders the loader beside the nearest low balloon and shoves it under the nearest
  // popper. The loader claims a balloon only while shoving it, so there is no pop
  // callback — it just relocates balloons (freezing the one in the bucket).
  update<T extends ShoveTarget>(dt: number, balloons: T[], poppers: readonly PopperPoint[]): void {
    if (!this.tick(dt)) return;

    this.shoving = false;

    const [fromX] = this.sweepStart();
    if (this.isDriven || fromX !== this.x) this.shoveByHand(fromX, dt, balloons);
    else this.work(dt, balloons, poppers);

    this.retireIfSpent();
  }

  // The player drives: the bucket pushes along the first balloon it runs into, wherever
  // the player likes, and leaves it there on turning round.
  private shoveByHand<T extends ShoveTarget>(fromX: number, dt: number, balloons: T[]): void {
    if (this.dragDir !== 0 && this.dragDir !== this.facing) {
      this.dropHeld();
      this.facing = this.dragDir;
    }
    const to = this.bucketX;
    const from = to + fromX - this.x;
    const { held, facing } = this;
    if (held && (!this.canShove(held) || facing * (held.x - to) > held.radiusX + this.size * 0.2)) this.dropHeld();
    if (!this.held) {
      for (const b of balloons) {
        if (b.dragged || !this.canShove(b) || !bladeMeets(b, from, to, facing)) continue;
        if (!this.held || Math.abs(b.x - from) < Math.abs(this.held.x - from)) this.held = b;
      }
    }
    if (!this.held) return;
    this.held.dragged = true;
    this.shoving = fromX !== this.x;
    bladePush(this.held, from, to, facing, this.screenWidth, dt);
  }

  // Live, not claimed by the tractor or a digger, and at the raised bucket's height.
  private canShove(b: ShoveTarget): boolean {
    return !b.loaded && b.hitTest(b.x, b.y) && this.reachable(b);
  }

  private work<T extends ShoveTarget>(dt: number, balloons: T[], poppers: readonly PopperPoint[]): void {
    const plan = this.pickPlan(balloons, poppers);

    // Nothing to shove (no popper out, or every reachable balloon already delivered) —
    // let go of anything we held and ease back toward centre.
    if (!plan) {
      this.dropHeld();
      this.drive(this.screenWidth / 2, dt);
      return;
    }

    this.facing = plan.dir;

    // Tuck the bucket in beside the balloon on the side away from the popper, so the
    // bucket front meets the balloon's near edge and a shove moves it toward the popper.
    const standoff = plan.balloon.radiusX + this.size * WHEELLOADER_BUCKET_DX;
    const desiredX = this.clampX(plan.balloon.x - plan.dir * standoff);
    this.drive(desiredX, dt);

    // Grab once the body has reached its shove position (and the balloon is at a
    // catchable height, which pickPlan already guaranteed). Once grabbed the hold is
    // sticky — we keep shoving the same balloon while it stays valid (pickPlan keeps
    // returning it) even if the body lags a pixel behind, so it never stutters free.
    const alreadyHolding = this.held === plan.balloon;
    const inContact = Math.abs(this.x - desiredX) <= this.size * WHEELLOADER_CONTACT_RATIO;
    if (alreadyHolding || inContact) {
      this.shove(plan, dt);
    } else {
      this.dropHeld();
    }
  }

  // Freeze the caught balloon and slide it toward the popper. Releases it the instant it
  // is delivered (within reach of the popper's x) so the next frame moves on.
  private shove(plan: ShovePlan, dt: number): void {
    const b = plan.balloon;
    if (this.held && this.held !== b) this.dropHeld(); // switched balloons — free the old one
    this.held = b;
    b.dragged = true;
    this.shoving = true;

    const nextX = this.clampBalloonX(b.baseX + plan.dir * WHEELLOADER_SHOVE_SPEED * dt, b.radiusX);
    b.x = nextX;
    b.baseX = nextX;

    if (Math.abs(b.baseX - plan.popperX) <= this.size * WHEELLOADER_DELIVER_RATIO) {
      this.dropHeld(); // delivered — hand it off to the popper
    }
  }

  // Choose the balloon to shove and which way. Picks the nearest catchable, still-free,
  // not-yet-delivered balloon and aims it at the nearest popper. Returns null when there
  // is no popper out or nothing worth shoving.
  private pickPlan<T extends ShoveTarget>(balloons: T[], poppers: readonly PopperPoint[]): ShovePlan | null {
    if (poppers.length === 0) return null;
    const deliver = this.size * WHEELLOADER_DELIVER_RATIO;

    // Stay locked on the balloon already in the bucket while it remains valid — so we
    // finish delivering it rather than switching to a newly-nearer one mid-shove.
    // Horizontal decisions use a balloon's baseX (its stable drift column), not its
    // swaying x — otherwise the gentle sway could rock a just-delivered balloon back
    // across the delivery line and trigger an endless re-grab.
    const held = this.held;
    if (held && balloons.indexOf(held as unknown as T) !== -1 && this.canShove(held)) {
      const popperX = this.nearestPopperX(poppers, held.baseX);
      if (Math.abs(popperX - held.baseX) > deliver) {
        return { balloon: held, dir: Math.sign(popperX - held.baseX), popperX };
      }
    }

    let best: ShovePlan | null = null;
    let bestD = Infinity;
    for (const b of balloons) {
      if (b.dragged && b !== this.held) continue; // held by the player or another vehicle
      if (!this.canShove(b)) continue;
      const popperX = this.nearestPopperX(poppers, b.baseX);
      const gap = popperX - b.baseX;
      if (Math.abs(gap) <= deliver) continue;       // already sitting at a popper
      const d = Math.abs(b.baseX - this.x);         // nearest by horizontal distance
      if (d < bestD) {
        bestD = d;
        best = { balloon: b, dir: Math.sign(gap), popperX };
      }
    }
    return best;
  }

  // A balloon is catchable when its centre sits within the bucket's height band. Reach
  // is judged on the *vertical* gap to the bucket (the loader closes the horizontal gap
  // by driving in), like the excavator / fire truck judge their reach.
  private reachable(b: ShoveTarget): boolean {
    return Math.abs(b.y - this.bucketY) <= this.size * WHEELLOADER_REACH_V_RATIO;
  }

  private nearestPopperX(poppers: readonly PopperPoint[], x: number): number {
    let best = poppers[0].x;
    let bestD = Math.abs(best - x);
    for (const p of poppers) {
      const d = Math.abs(p.x - x);
      if (d < bestD) {
        bestD = d;
        best = p.x;
      }
    }
    return best;
  }

  private clampBalloonX(x: number, r: number): number {
    return Math.max(r, Math.min(this.screenWidth - r, x));
  }

  // Release the held balloon (unfreeze) and forget it.
  private dropHeld(): void {
    if (this.held) {
      this.held.dragged = false;
      this.held = null;
    }
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  // Releasing the held balloon lets it resume rising on its own.
  protected stow(): void {
    this.dropHeld();
    this.shoving = false;
  }

  reset(): void {
    super.reset();
    this.facing = 1;
  }
}
