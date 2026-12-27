import {
  BULLDOZER_LIFETIME,
  BULLDOZER_COOLDOWN,
  BULLDOZER_SIZE_RATIO,
  BULLDOZER_MIN_SIZE,
  BULLDOZER_FADE_DURATION,
  BULLDOZER_SPEED,
  BULLDOZER_PUSH_SPEED,
  BULLDOZER_TURN_RATE,
  BULLDOZER_HAND_TURN_RATE,
  BULLDOZER_ACCEL,
  BULLDOZER_BLADE_REACH_RATIO,
  BULLDOZER_BLADE_HALF_RATIO,
  BULLDOZER_ENGAGE_RATIO,
  BULLDOZER_PIN_SLACK,
  BULLDOZER_CRUSH_INTERVAL,
} from './constants';
import { steer } from './flight';
import { bladeMeets, bladePush } from './blade';
import { Toy, type Grip } from './toy';

// The shape the bulldozer needs from a balloon. Balloon satisfies this
// structurally, so the manager stays decoupled and unit-testable with fakes.
// Unlike the dart/missile targets the bulldozer *moves* its target, so it needs
// the writable position/size fields plus the `dragged` flag it sets to freeze a
// balloon's drift while shoving it (the same flag the game uses for finger drags).
export interface PushTarget {
  x: number;
  y: number;
  baseX: number;
  radiusX: number;
  radiusY: number;
  dragged: boolean;
  // True once the tractor has claimed the balloon for its trailer. The bulldozer
  // relinquishes such a balloon so the two vehicles never own it at once.
  readonly loaded: boolean;
  hitTest(px: number, py: number): boolean;
}

export class BulldozerManager extends Toy {
  // Position (body centre) and facing heading (radians; 0 = pointing right).
  x: number = 0;
  y: number = 0;
  heading: number = 0;

  trackPhase: number = 0; // distance the tracks have rolled along the heading (CSS px)
  private speed: number = 0; // current forward speed while manoeuvring (CSS px/s)
  // True on the frame a crush bite lands — the renderer judders the blade.
  crushing: boolean = false;

  // Active sub-behaviour: line up behind a balloon ('seek'), then sweep its whole
  // lane into the wall and crush the row ('push').
  private phase: 'seek' | 'push' = 'seek';
  // Every balloon currently caught in the blade's lane (frozen and being shoved).
  private caught: PushTarget[] = [];
  private pushDir: number = 1; // locked push direction while pushing (-1 left, +1 right)
  private sweepY: number = 0;  // locked lane centre for the current push
  private crushTimer: number = 0;

  constructor() {
    super({
      lifetime: BULLDOZER_LIFETIME,
      cooldown: BULLDOZER_COOLDOWN,
      fade: BULLDOZER_FADE_DURATION,
      sizeRatio: BULLDOZER_SIZE_RATIO,
      minSize: BULLDOZER_MIN_SIZE,
      side: 'left',
      slot: 2,
    });
  }

  protected refit(): void {
    this.clampToScreen();
  }

  // ── Sizing / geometry ──────────────────────────────────────────────────────

  // How far in front of the body centre the blade reaches.
  get bladeReach(): number {
    return this.size * BULLDOZER_BLADE_REACH_RATIO;
  }

  // ── Spawning ───────────────────────────────────────────────────────────────

  protected deploy(): void {
    // Roll out from the button, facing into the play area. Clamp in
    // case the button sits near the bottom edge.
    this.x = Math.max(this.size * 0.5, this.buttonX);
    this.y = this.buttonY;
    this.heading = 0;
    this.speed = 0;
    this.clampToScreen();
  }

  // ── Being held ─────────────────────────────────────────────────────────────

  protected gripAt(px: number, py: number): Grip | null {
    return Math.hypot(px - this.x, py - this.y) <= this.size * 0.5 ? 'body' : null;
  }

  protected moveTo(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.clampToScreen();
  }

  // ── Per-frame update ───────────────────────────────────────────────────────

  update<T extends PushTarget>(
    dt: number,
    targets: T[],
    onCrush: (target: T) => void,
  ): void {
    if (!this.tick(dt)) return;

    this.crushing = false;

    const [x0, y0] = this.sweepStart();
    if (this.isDriven || x0 !== this.x || y0 !== this.y) this.pushByHand(x0, y0, dt, targets, onCrush);
    else if (this.phase === 'push') this.updatePush(dt, targets, onCrush);
    else this.updateSeek(dt, targets);
    // Tracks roll by the distance actually covered along the heading (negative
    // when the dozer backs or is shoved backwards).
    this.trackPhase += (this.x - x0) * Math.cos(this.heading) + (this.y - y0) * Math.sin(this.heading);

    this.retireIfSpent();
  }

  // The player drives: the blade shoves along whatever it is driven into, and still
  // crushes what ends up against a wall. Backing off or steering out of the lane leaves
  // the balloons behind; letting go mid-push leaves the dozer to finish the job.
  private pushByHand<T extends PushTarget>(
    fromX: number,
    fromY: number,
    dt: number,
    targets: T[],
    onCrush: (target: T) => void,
  ): void {
    const ahead = this.caught.length > 0 ? this.pushDir : Math.cos(this.heading) >= 0 ? 1 : -1;
    const dir = this.dragDir || ahead;
    if (dir !== this.pushDir) this.dropCaught();
    this.pushDir = dir;
    this.heading = steer(this.heading, dir < 0 ? Math.PI : 0, BULLDOZER_HAND_TURN_RATE * dt);
    this.speed = 0;

    const from = fromX + dir * this.bladeReach;
    const to = this.x + dir * this.bladeReach;
    this.keepCaught(b => this.inLane(b) && dir * (b.x - to) <= b.radiusX + this.size * 0.25);
    for (const b of targets) {
      if (this.caught.includes(b) || b.loaded || !b.hitTest(b.x, b.y)) continue;
      if (!bladeMeets(b, from, to, dir)) continue;
      // The lane the blade was in as it reached the balloon (the drive may be diagonal).
      const along = from === to ? 1 : Math.max(0, Math.min(1, (b.x - from) / (to - from)));
      if (!this.inLane(b, fromY + (this.y - fromY) * along) && !this.inLane(b)) continue;
      b.dragged = true;
      this.caught.push(b);
    }
    for (const b of this.caught) bladePush(b, from, to, dir, this.screenWidth, dt);
    this.crushPinned(dt, onCrush);

    this.phase = this.caught.length > 0 ? 'push' : 'seek';
    this.sweepY = this.y;
  }

  // Pick the nearest poppable balloon, drive in behind it (on the side away from
  // the nearer wall), then commit to a push once we're tucked in close.
  private updateSeek<T extends PushTarget>(dt: number, targets: T[]): void {
    const target = this.nearestTarget(targets);
    if (!target) {
      // Nothing to crush — coast to a stop and ease back to facing right.
      this.heading = steer(this.heading, 0, BULLDOZER_TURN_RATE * dt);
      this.throttle(0, dt);
      this.x += Math.cos(this.heading) * this.speed * dt;
      this.y += Math.sin(this.heading) * this.speed * dt;
      this.clampToScreen();
      return;
    }

    const dir = target.x < this.screenWidth / 2 ? -1 : 1; // nearer side wall
    const behindX = target.x - dir * this.standoff(target);
    const behindY = target.y;

    const dx = behindX - this.x;
    const dy = behindY - this.y;
    const dist = Math.hypot(dx, dy);

    const want = Math.atan2(dy, dx);
    this.heading = steer(this.heading, want, BULLDOZER_TURN_RATE * dt);
    // Throttle back in tight turns and brake on the approach, like a real dozer.
    const err = Math.abs(Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading)));
    const turnFactor = Math.max(0.35, Math.cos(Math.min(err, Math.PI / 2)));
    const approach = Math.sqrt(2 * BULLDOZER_ACCEL * dist);
    this.throttle(Math.min(BULLDOZER_SPEED * turnFactor, approach), dt);
    this.x += Math.cos(this.heading) * this.speed * dt;
    this.y += Math.sin(this.heading) * this.speed * dt;
    this.clampToScreen();

    // Tucked in behind the balloon → commit to a sweep of its whole lane toward
    // the wall. Freezing the lead balloon stops its drift; the lane is captured
    // continuously during the push. Heading squares up to the wall.
    if (dist <= this.size * BULLDOZER_ENGAGE_RATIO) {
      this.phase = 'push';
      this.pushDir = dir;
      this.sweepY = target.y;
      this.crushTimer = 0;
      target.dragged = true;
      this.caught = [target];
    }
  }

  // Sweep the whole lane: scoop every balloon in front of the blade, herd them
  // into the wall, and crush the pinned row together in rhythmic bites.
  private updatePush<T extends PushTarget>(dt: number, targets: T[], onCrush: (target: T) => void): void {
    this.keepCaught(() => true);

    // Scoop any other poppable balloon whose body overlaps the blade's lane and
    // sits ahead of the blade (between it and the wall).
    const bladeFront = this.x + this.pushDir * this.bladeReach;
    for (const b of targets) {
      if (this.caught.includes(b)) continue;
      if (!b.hitTest(b.x, b.y)) continue;
      if (!this.inLane(b)) continue;
      if (!this.aheadOfBlade(b, bladeFront)) continue;
      b.dragged = true;
      this.caught.push(b);
    }

    // Lane swept clear → look for the next one.
    if (this.caught.length === 0) {
      this.phase = 'seek';
      return;
    }

    // Drive in behind the rearmost caught balloon (the one nearest the dozer),
    // holding the lane at a steady height and facing the wall.
    const rear = this.rearmost();
    const behindX = rear.x - this.pushDir * this.standoff(rear);
    const dx = behindX - this.x;
    const dy = this.sweepY - this.y;
    const dist = Math.hypot(dx, dy);

    this.heading = steer(this.heading, this.pushDir < 0 ? Math.PI : 0, BULLDOZER_TURN_RATE * dt);
    const follow = Math.min(1, (BULLDOZER_SPEED * dt) / (dist || 1));
    const px = this.x;
    const py = this.y;
    this.x += dx * follow;
    this.y += dy * follow;
    this.clampToScreen();
    // Carry the pushing pace into the next seek so it doesn't jolt from rest.
    if (dt > 0) this.speed = Math.min(BULLDOZER_SPEED, Math.hypot(this.x - px, this.y - py) / dt);

    // Once the blade is in contact, shove the whole caught row toward the wall;
    // each balloon pins where it meets the wall, the rest stacking up in a column.
    if (dist <= this.size * 0.7) {
      for (const b of this.caught) {
        b.x += this.pushDir * BULLDOZER_PUSH_SPEED * dt;
        b.x = Math.max(b.radiusX, Math.min(this.screenWidth - b.radiusX, b.x));
        b.baseX = b.x;
      }
    }

    this.crushPinned(dt, onCrush);
  }

  // Keep only still-poppable balloons, re-asserting their freeze each frame so an
  // external clear (e.g. the player grabbing and releasing one mid-shove) self-heals
  // instead of letting it drift out from under the blade.
  private keepCaught(stillHeld: (b: PushTarget) => boolean): void {
    this.caught = this.caught.filter((b) => {
      // A balloon the tractor has loaded belongs solely to it now — drop it and clear
      // our freeze so it isn't held by both vehicles (the tractor uses its own `loaded`
      // flag to freeze it).
      b.dragged = !b.loaded && b.hitTest(b.x, b.y) && stillHeld(b);
      return b.dragged;
    });
  }

  private dropCaught(): void {
    this.keepCaught(() => false);
  }

  // Crush every pinned balloon together, in rhythmic bites.
  private crushPinned<T extends PushTarget>(dt: number, onCrush: (target: T) => void): void {
    const pinned = this.caught.filter((b) => this.isPinned(b));
    if (pinned.length === 0) {
      this.crushTimer = 0;
      return;
    }
    this.crushTimer += dt;
    if (this.crushTimer < BULLDOZER_CRUSH_INTERVAL) return;
    this.crushTimer = 0;
    this.crushing = true;
    for (const b of pinned) onCrush(b as T);
  }

  private throttle(goal: number, dt: number): void {
    const dv = BULLDOZER_ACCEL * dt;
    this.speed = Math.abs(goal - this.speed) <= dv ? goal : this.speed + Math.sign(goal - this.speed) * dv;
  }

  // Distance from a balloon's centre at which the dozer lines up behind it, so
  // the blade front meets the balloon's near edge.
  private standoff(t: PushTarget): number {
    return t.radiusX + this.bladeReach;
  }

  // A balloon whose body overlaps the blade's vertical capture lane.
  private inLane(t: PushTarget, laneY = this.y): boolean {
    return Math.abs(t.y - laneY) <= this.size * BULLDOZER_BLADE_HALF_RATIO + t.radiusY;
  }

  // A balloon at or beyond the blade front, on the wall side (so the blade can
  // push it). pushDir > 0 sweeps right; < 0 sweeps left.
  private aheadOfBlade(t: PushTarget, bladeFront: number): boolean {
    return this.pushDir > 0 ? t.x >= bladeFront - t.radiusX : t.x <= bladeFront + t.radiusX;
  }

  // The caught balloon nearest the dozer (least advanced toward the wall); the
  // blade tucks in behind it.
  private rearmost(): PushTarget {
    let best = this.caught[0];
    for (const b of this.caught) {
      if (this.pushDir > 0 ? b.x < best.x : b.x > best.x) best = b;
    }
    return best;
  }

  private isPinned(t: PushTarget): boolean {
    if (this.pushDir < 0) return t.x <= t.radiusX + BULLDOZER_PIN_SLACK;
    return t.x >= this.screenWidth - t.radiusX - BULLDOZER_PIN_SLACK;
  }

  private nearestTarget<T extends PushTarget>(targets: T[]): T | null {
    let best: T | null = null;
    let bestDist = Infinity;
    for (const t of targets) {
      // hitTest at the target's own centre is true only while it's poppable.
      if (!t.hitTest(t.x, t.y)) continue;
      const dx = t.x - this.x;
      const dy = t.y - this.y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = t;
      }
    }
    return best;
  }

  private clampToScreen(): void {
    const half = this.size * 0.5;
    this.x = Math.max(half, Math.min(this.screenWidth - half, this.x));
    this.y = Math.max(half, Math.min(this.screenHeight - half, this.y));
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  // Release every caught balloon (unfreeze) and forget them.
  protected stow(): void {
    this.dropCaught();
    this.phase = 'seek';
    this.crushTimer = 0;
    this.crushing = false;
  }

  reset(): void {
    super.reset();
    this.trackPhase = 0;
    this.speed = 0;
    this.heading = 0;
  }
}
