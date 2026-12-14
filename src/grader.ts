import type { Balloon } from './balloon';
import { vehicleButtonRadius, vehicleButtonX, vehicleButtonY } from './buttonLayout';
import {
  GRADER_BLADE_DX, GRADER_BLADE_HALF, GRADER_COOLDOWN, GRADER_FADE_DURATION,
  GRADER_LIFETIME, GRADER_LIFT_DURATION, GRADER_TURN_DURATION,
} from './constants';
import { arrive1D } from './motion';

interface Lift {
  startY: number;
  elapsed: number;
}

function free(b: Balloon): boolean {
  return b.isDraggable && !b.dragged && !b.loaded && b.hitTest(b.x, b.y);
}

export class GraderManager {
  state: 'idle' | 'active' | 'cooldown' = 'idle';
  x = 0;
  wheelPhase = 0;
  bladePulse = 0;

  private width = 0;
  private height = 0;
  private animTime = 0;
  private timer = 0;
  private direction = 1;
  private velocity = 0;
  private turnRemaining = 0;
  private graded = new Set<Balloon>();
  private turnContacts = new Set<Balloon>();
  private lifts = new Map<Balloon, Lift>();

  setScreenSize(width: number, height: number): void {
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    this.x = Math.max(this.size / 2, Math.min(width - this.size / 2, this.x));
    this.lifts.clear(); // the old release height no longer applies
    this.velocity = 0;
  }

  get size(): number {
    // On small phones the centre blade must still reach a balloon at either wall.
    return Math.min(this.width * 0.31, this.height * 0.62, Math.max(124, this.width * 0.25));
  }

  get y(): number { return this.height - this.size * 0.49; }
  get bladeX(): number { return this.x + this.size * GRADER_BLADE_DX; }
  get levelY(): number { return this.height - Math.min(this.height * 0.6, this.size * 0.98); }

  // The grader backs up for the return run. Lift and slew the blade at each stop.
  get bladeTilt(): number {
    return this.direction * Math.cos(Math.PI * this.turnRemaining / GRADER_TURN_DURATION);
  }

  get isActive(): boolean { return this.state === 'active'; }
  get isAvailable(): boolean { return this.state === 'idle'; }
  get buttonX(): number { return vehicleButtonX(this.width, this.height); }
  get buttonY(): number { return vehicleButtonY(6, this.width, this.height); }
  get buttonRadius(): number { return vehicleButtonRadius(this.width, this.height); }
  get buttonPulse(): number { return 0.5 + 0.5 * Math.sin(this.animTime * Math.PI * 2 * 0.8); }
  get cooldownProgress(): number {
    return this.state === 'cooldown' ? Math.min(1, this.timer / GRADER_COOLDOWN) : 1;
  }

  get alpha(): number {
    if (!this.isActive) return 0;
    return Math.min(1, this.timer / 0.3, (GRADER_LIFETIME - this.timer) / GRADER_FADE_DURATION);
  }

  buttonHitTest(x: number, y: number): boolean {
    return Math.hypot(x - this.buttonX, y - this.buttonY) <= this.buttonRadius * 1.25;
  }

  trySpawn(x: number, y: number): boolean {
    if (!this.isAvailable || !this.buttonHitTest(x, y)) return false;
    this.spawn();
    return true;
  }

  spawn(): void {
    this.clear();
    this.state = 'active';
    this.x = this.size / 2;
  }

  cancelLift(b: Balloon): void {
    this.lifts.delete(b);
  }

  update(dt: number, balloons: Balloon[], tap: (b: Balloon) => void): void {
    this.animTime += dt;
    if (this.isAvailable) return;
    this.timer += dt;
    // A final scoop can finish just after the grader fades out.
    this.updateLifts(dt, balloons);
    if (this.state === 'cooldown') {
      if (this.timer >= GRADER_COOLDOWN) this.clear();
      return;
    }
    if (this.timer >= GRADER_LIFETIME) {
      this.state = 'cooldown';
      this.timer = 0;
      this.graded.clear();
      this.turnContacts.clear();
      return;
    }

    this.bladePulse = Math.max(0, this.bladePulse - dt * 4);
    if (this.turnRemaining > 0) {
      this.turnRemaining = Math.max(0, this.turnRemaining - dt);
      this.releaseSeparatedContacts();
      return;
    }

    const from = this.bladeX;
    const goal = this.direction > 0 ? this.width - this.size / 2 : this.size / 2;
    const speed = Math.min(440, Math.max(115, this.width * 0.31));
    const { pos, vel } = arrive1D(this.x, this.velocity, goal, speed, speed * 2, dt);
    this.wheelPhase += pos - this.x;
    this.x = pos;
    this.velocity = vel;
    if (from !== this.bladeX) this.sweep(from, balloons, tap);
    this.releaseSeparatedContacts();

    if (this.x === goal) {
      this.direction *= -1;
      this.turnRemaining = GRADER_TURN_DURATION;
      // A balloon still touching the blade at the wall must separate before
      // the return pass can touch it again.
      this.turnContacts.clear();
      for (const b of this.graded) {
        if (this.inReach(b, this.bladeX)) this.turnContacts.add(b);
      }
      this.graded.clear();
    }
  }

  // Compare positions from the same frame. A balloon swaying along with the
  // reversing blade can be out of range of its previous position only.
  private releaseSeparatedContacts(): void {
    for (const b of this.turnContacts) {
      if (!this.inReach(b, this.bladeX)) this.turnContacts.delete(b);
    }
  }

  private inReach(b: Balloon, from: number): boolean {
    const reach = this.size * GRADER_BLADE_HALF + b.radiusX;
    return b.y <= this.height && b.y >= this.levelY + 32 &&
      b.y + b.radiusY >= this.height - this.size * 0.4 &&
      b.x >= Math.min(from, this.bladeX) - reach && b.x <= Math.max(from, this.bladeX) + reach;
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

  clear(): void {
    this.state = 'idle';
    this.timer = 0;
    this.turnRemaining = 0;
    this.velocity = 0;
    this.wheelPhase = 0;
    this.bladePulse = 0;
    this.direction = 1;
    this.graded.clear();
    this.turnContacts.clear();
    this.lifts.clear();
  }

  reset(): void {
    this.clear();
    this.animTime = 0;
  }
}
