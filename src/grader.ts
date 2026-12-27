import type { Balloon } from './balloon';
import {
  GRADER_BLADE_DX, GRADER_BLADE_HALF, GRADER_COOLDOWN, GRADER_FADE_DURATION,
  GRADER_LIFETIME, GRADER_LIFT_DURATION, GRADER_TURN_DURATION,
} from './constants';
import { GroundToy, type Grip } from './toy';

interface Lift {
  startY: number;
  elapsed: number;
}

function free(b: Balloon): boolean {
  return b.isDraggable && !b.dragged && !b.loaded && b.hitTest(b.x, b.y);
}

export class GraderManager extends GroundToy {
  bladePulse = 0;

  private direction = 1;
  private turnRemaining = 0;
  private graded = new Set<Balloon>();
  private turnContacts = new Set<Balloon>();
  private lifts = new Map<Balloon, Lift>();

  constructor() {
    super({
      lifetime: GRADER_LIFETIME,
      cooldown: GRADER_COOLDOWN,
      fade: GRADER_FADE_DURATION,
      sizeRatio: 0.25,
      minSize: 124,
      side: 'left',
      slot: 6,
      speed: 115,
      accel: 230,
      groundLocal: 0.49,
      bodyHalfRatio: 0.5,
    });
  }

  setScreenSize(width: number, height: number): void {
    const level = this.levelY;
    super.setScreenSize(width, height);
    if (this.levelY !== level) this.lifts.clear(); // the old release height no longer applies
  }

  protected refit(): void {
    super.refit();
    this.vel = 0;
  }

  get size(): number {
    // On small phones the centre blade must still reach a balloon at either wall.
    return Math.min(this.screenWidth * 0.31, this.screenHeight * 0.62, super.size);
  }

  // Wide screens are graded at a brisker pace, so a pass never drags on.
  protected get topSpeed(): number {
    return Math.min(440, Math.max(super.topSpeed, this.screenWidth * 0.31));
  }

  protected get acceleration(): number {
    return this.topSpeed * 2;
  }

  get bladeX(): number { return this.x + this.size * GRADER_BLADE_DX; }
  get levelY(): number {
    return this.screenHeight - Math.min(this.screenHeight * 0.6, this.size * 0.98);
  }

  // The grader backs up for the return run. Lift and slew the blade at each stop.
  get bladeTilt(): number {
    return this.direction * Math.cos(Math.PI * this.turnRemaining / GRADER_TURN_DURATION);
  }

  protected deploy(): void {
    this.x = this.bodyHalf;
    this.vel = 0;
    this.wheelPhase = 0;
    this.direction = 1;
    this.turnRemaining = 0;
    this.bladePulse = 0;
    this.lifts.clear();
  }

  protected gripAt(px: number, py: number): Grip | null {
    return this.inBox(px, py, 0.5, -0.1, 0.49) ? 'body' : null;
  }

  cancelLift(b: Balloon): void {
    this.lifts.delete(b);
  }

  update(dt: number, balloons: Balloon[], tap: (b: Balloon) => void): void {
    const playing = this.tick(dt);
    // A final scoop can finish just after the grader fades out.
    this.updateLifts(dt, balloons);
    if (!playing || this.retireIfSpent()) return;

    this.bladePulse = Math.max(0, this.bladePulse - dt * 4);
    const [fromX] = this.sweepStart();
    const from = this.bladeX + fromX - this.x;
    if (this.turnRemaining > 0) {
      this.turnRemaining = Math.max(0, this.turnRemaining - dt);
      if (!this.isDriven && fromX === this.x) {
        this.releaseSeparatedContacts();
        return;
      }
    }

    // Driven by the player it works the same way, except that they choose where to turn.
    if (this.isDriven && this.dragDir !== 0 && this.dragDir !== this.direction) this.turnRound(from);
    const goal = this.direction > 0 ? this.screenWidth - this.bodyHalf : this.bodyHalf;
    this.drive(goal, dt);
    if (from !== this.bladeX) this.sweep(from, balloons, tap);
    this.releaseSeparatedContacts();
    if (!this.isDriven && this.x === goal) this.turnRound(this.bladeX);
  }

  // Begin a pass the other way, with the blade at `at`. Turning again mid-turn swings
  // the blade back from wherever it had got to.
  private turnRound(at: number): void {
    this.direction *= -1;
    this.turnRemaining = GRADER_TURN_DURATION - this.turnRemaining;
    // A balloon still touching the blade must separate before the return pass can
    // touch it again.
    this.turnContacts.clear();
    for (const b of this.graded) {
      if (this.inReach(b, at, at)) this.turnContacts.add(b);
    }
    this.graded.clear();
  }

  // Compare positions from the same frame. A balloon swaying along with the
  // reversing blade can be out of range of its previous position only.
  private releaseSeparatedContacts(): void {
    for (const b of this.turnContacts) {
      if (!this.inReach(b, this.bladeX)) this.turnContacts.delete(b);
    }
  }

  // Is the balloon low enough, and near the blade anywhere between `from` and `to`?
  private inReach(b: Balloon, from: number, to = this.bladeX): boolean {
    const reach = this.size * GRADER_BLADE_HALF + b.radiusX;
    return b.y <= this.screenHeight && b.y >= this.levelY + 32 &&
      b.y + b.radiusY >= this.screenHeight - this.size * 0.4 &&
      b.x >= Math.min(from, to) - reach && b.x <= Math.max(from, to) + reach;
  }

  private sweep(from: number, balloons: Balloon[], tap: (b: Balloon) => void): void {
    for (const b of balloons) {
      if (this.graded.has(b) || this.turnContacts.has(b)) continue;
      if (!free(b) || !this.inReach(b, from)) continue;
      this.graded.add(b);
      this.bladePulse = 1;
      tap(b);
      if (free(b)) this.lifts.set(b, { startY: b.y, elapsed: 0 });
    }
  }

  private updateLifts(dt: number, balloons: Balloon[]): void {
    for (const [b, lift] of this.lifts) {
      if (!balloons.includes(b) || !free(b)) {
        this.lifts.delete(b);
        continue;
      }
      // Balloon.update has already integrated drift. Ease out with at least
      // 120px/s remaining, faster than normal float even for short lifts.
      const gap = lift.startY - this.levelY;
      lift.elapsed += dt;
      const t = Math.min(1, lift.elapsed / Math.min(GRADER_LIFT_DURATION, gap / 240));
      const y = lift.startY - gap * t * (1.5 - 0.5 * t);
      b.y = Math.min(b.y, y);
      if (t === 1 || b.y <= this.levelY) {
        if (!b.waterLift) b.y = this.levelY;
        this.lifts.delete(b);
      }
    }
  }

  protected stow(): void {
    this.graded.clear();
    this.turnContacts.clear();
  }

  clear(): void {
    super.clear();
    this.lifts.clear();
  }
}
