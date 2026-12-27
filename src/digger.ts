// A ground toy with a two-segment digging arm that can hold a balloon in its bucket:
// what the excavator, the backhoe and the wheeled excavator share. A subclass decides
// what the arm is after and what becomes of the catch.

import { solveTwoLinkArm } from './armKinematics';
import { segmentPointDistance, smoothToward } from './motion';
import { GroundToy, type Grip, type GroundToySpec } from './toy';

// The slice of a balloon a digger needs. Balloon satisfies this structurally, so the
// managers stay decoupled and unit-testable with fakes. A digger *holds* its target, so
// it needs the writable position fields plus the `loaded` flag it sets to claim a
// balloon — claiming freezes the balloon's drift and excludes it from every other
// interaction (player taps and all other vehicles skip a loaded balloon).
// `dragged`/`isDraggable` are read only: to skip balloons a finger or the bulldozer is
// already holding, and the non-draggable specials (which stay the player's to pop).
export interface DigTarget {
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

export interface DiggerSpec extends GroundToySpec {
  boomRatio: number;  // first arm segment (× size)
  stickRatio: number; // second arm segment (× size)
  seatRatio: number;  // a held balloon's centre hangs this × radiusY below the bucket tip
}

const HANDLE_RATIO = 0.24;    // the bucket can be grabbed from this × size away…
const HANDLE_MIN = 34;        // …and never from less than this (CSS px, small fingers)
const FOLLOW_TIME = 0.035;    // s the bucket lags behind a finger pulling it
const SEAT_TIME = 0.07;       // s a balloon takes to slide into a bucket swept across it
const TOUCH_RATIO = 0.9;      // how much of a balloon's radius counts as touching it
const FLOOR_RATIO = 0.12;     // the bucket stays this × size above the screen bottom

export abstract class DiggerToy extends GroundToy {
  // Arm joints in world space, solved each frame and read by the renderer. The bucket
  // sits at the tip.
  elbowX = 0;
  elbowY = 0;
  bucketX = 0;
  bucketY = 0;
  bucketAngle = 0; // stick direction (elbow → bucket), for orienting the scoop

  protected held: DigTarget | null = null; // the balloon in the bucket
  protected tipX = 0; // where the bucket is being taken; solveArm keeps it within reach
  protected tipY = 0;
  protected tipVX = 0;
  protected tipVY = 0;

  // How far a balloon caught on the sweep still is from its seat in the bucket.
  private slackX = 0;
  private slackY = 0;

  constructor(private readonly rig: DiggerSpec) {
    super(rig);
  }

  abstract get shoulderX(): number;
  abstract get shoulderY(): number;

  get boomLen(): number {
    return this.size * this.rig.boomRatio;
  }

  get stickLen(): number {
    return this.size * this.rig.stickRatio;
  }

  get maxReach(): number {
    return this.boomLen + this.stickLen;
  }

  // Where the bucket is tucked away when there is nothing to do.
  protected abstract restPoint(): [number, number];

  protected snapArmToRest(): void {
    [this.tipX, this.tipY] = this.restPoint();
    this.tipVX = 0;
    this.tipVY = 0;
    this.solveArm();
  }

  // Two-link inverse kinematics: the boom runs shoulder → elbow and the stick elbow →
  // bucket. The solver pulls the tip into reach and picks the higher elbow.
  protected solveArm(): void {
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

  // ── The catch ──────────────────────────────────────────────────────────────

  protected isFree(b: DigTarget): boolean {
    return !b.loaded && !b.dragged && b.isDraggable && b.hitTest(b.x, b.y);
  }

  protected carryHeld(): void {
    const b = this.held;
    if (!b) return;
    b.x = this.bucketX + this.slackX;
    b.y = this.bucketY + this.rig.seatRatio * b.radiusY + this.slackY;
    b.baseX = b.x;
  }

  protected releaseHeld(): void {
    if (this.held) {
      this.held.loaded = false;
      this.held = null;
    }
    this.slackX = 0;
    this.slackY = 0;
  }

  protected tick(dt: number): boolean {
    this.slackX = smoothToward(this.slackX, 0, SEAT_TIME, dt);
    this.slackY = smoothToward(this.slackY, 0, SEAT_TIME, dt);
    return super.tick(dt);
  }

  // ── Being held ─────────────────────────────────────────────────────────────

  protected abstract bodyHit(px: number, py: number): boolean;

  // The bucket (or the balloon in it) works the arm; anywhere else on the machine
  // drives it.
  protected gripAt(px: number, py: number): Grip | null {
    const handle = Math.max(HANDLE_MIN, this.size * HANDLE_RATIO);
    if (Math.hypot(px - this.bucketX, py - this.bucketY) <= handle) return 'tool';
    if (this.held?.hitTest(px, py)) return 'tool';
    return this.bodyHit(px, py) ? 'body' : null;
  }

  protected anchor(grip: Grip): [number, number] {
    return grip === 'tool' ? [this.bucketX, this.bucketY] : super.anchor(grip);
  }

  // The arm comes along with the body.
  protected moveTo(x: number): void {
    const from = this.x;
    super.moveTo(x);
    this.tipX += this.x - from;
  }

  // Bring the bucket to the finger that is pulling it, rolling the whole machine after
  // it when the arm alone can't get there.
  protected followFinger(dt: number): void {
    const radiusX = this.held?.radiusX ?? 0;
    const radiusY = this.held?.radiusY ?? 0;
    const floor = this.screenHeight - Math.max(this.size * FLOOR_RATIO, radiusY * 1.4);
    const goalX = Math.max(radiusX, Math.min(this.screenWidth - radiusX, this.pullX));
    const goalY = Math.max(radiusY, Math.min(floor, this.pullY));

    // The higher (or lower) the finger, the less far out the arm can reach.
    const reach = this.maxReach * 0.92;
    const rise = goalY - this.shoulderY;
    const span = Math.sqrt(Math.max(0, reach * reach - rise * rise));
    this.followTool(this.shoulderX, Math.max(this.size * 0.2, Math.min(this.maxReach * 0.75, span)), dt);

    this.tipX = smoothToward(this.tipX, goalX, FOLLOW_TIME, dt);
    this.tipY = smoothToward(this.tipY, goalY, FOLLOW_TIME, dt);
    this.tipVX = 0;
    this.tipVY = 0;
    this.solveArm();
  }

  // The free balloon a bucket swept from (fromX, fromY) to where it is now ran into, if
  // any: the one it passed closest to.
  protected touched<T extends DigTarget>(balloons: T[], fromX: number, fromY: number): T | null {
    let best: T | null = null;
    let bestDistance = Infinity;
    for (const b of balloons) {
      if (!this.isFree(b)) continue;
      const distance = segmentPointDistance(fromX, fromY, this.bucketX, this.bucketY, b.x, b.y);
      if (distance > Math.max(b.radiusX, b.radiusY) * TOUCH_RATIO || distance >= bestDistance) continue;
      bestDistance = distance;
      best = b;
    }
    return best;
  }

  // Claim a balloon the bucket was swept into. It slides into its seat from wherever it
  // was touched instead of jumping there.
  protected claimByHand(b: DigTarget): void {
    const { x, y } = b;
    this.held = b;
    b.loaded = true;
    this.slackX = 0;
    this.slackY = 0;
    this.carryHeld();
    this.slackX = x - b.x;
    this.slackY = y - b.y;
    this.carryHeld();
  }
}
