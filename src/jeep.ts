import {
  JEEP_LIFETIME,
  JEEP_COOLDOWN,
  JEEP_FADE_DURATION,
  JEEP_SIZE_RATIO,
  JEEP_MIN_SIZE,
  JEEP_SPEED,
  JEEP_ACCEL,
  JEEP_GROUND_LOCAL,
  JEEP_BODY_HALF_RATIO,
  JEEP_BUMPER_DX,
  JEEP_BUMPER_HEIGHT_RATIO,
  JEEP_BONK_NUDGE,
} from './constants';
import { segmentPointDistance } from './motion';
import { GroundToy } from './toy';

export interface JeepTarget {
  x: number;
  y: number;
  baseX: number;
  radiusX: number;
  radiusY: number;
  readonly loaded: boolean;
  readonly dragged: boolean;
  readonly isDraggable: boolean;
  hitTest(px: number, py: number): boolean;
}

export class JeepManager extends GroundToy {
  facing = -1;
  bonkPulse = 0;

  private lastDragX = 0;
  private lastBumperX = 0;
  private lastBumperY = 0;
  private touching = new Set<JeepTarget>();

  constructor() {
    super({
      lifetime: JEEP_LIFETIME,
      cooldown: JEEP_COOLDOWN,
      fade: JEEP_FADE_DURATION,
      sizeRatio: JEEP_SIZE_RATIO,
      minSize: JEEP_MIN_SIZE,
      side: 'right',
      slot: 2,
      speed: JEEP_SPEED,
      accel: JEEP_ACCEL,
      groundLocal: JEEP_GROUND_LOCAL,
      bodyHalfRatio: JEEP_BODY_HALF_RATIO,
    });
  }

  protected refit(): void {
    super.refit();
    this.lastBumperX = this.bumperX;
    this.lastBumperY = this.bumperY;
  }

  get bumperX(): number {
    return this.x + this.facing * this.size * JEEP_BUMPER_DX;
  }

  get bumperY(): number {
    return this.y - this.size * JEEP_BUMPER_HEIGHT_RATIO;
  }

  protected deploy(): void {
    this.facing = -1;
    this.vel = 0;
    this.x = this.clampX(this.screenWidth - this.bodyHalf - 4);
    this.lastBumperX = this.bumperX;
    this.lastBumperY = this.bumperY;
  }

  protected hitTest(px: number, py: number): boolean {
    return Math.abs(px - this.x) <= this.size * 0.62
      && Math.abs(py - (this.y - this.size * 0.12)) <= this.size * 0.48;
  }

  tryGrab(id: number, px: number, py: number): boolean {
    if (!super.tryGrab(id, px, py)) return false;
    this.lastDragX = this.x;
    return true;
  }

  protected moveTo(x: number): void {
    const delta = x - this.lastDragX;
    if (Math.abs(delta) > 1) this.facing = delta >= 0 ? 1 : -1;
    this.lastDragX = x;
    this.rollTo(x);
    this.vel = 0; // let go → it pulls away again from a standstill
  }

  update<T extends JeepTarget>(dt: number, targets: T[], onBonk: (target: T) => void): void {
    this.bonkPulse = Math.max(0, this.bonkPulse - dt * 6);
    if (!this.tick(dt)) return;

    if (!this.isGrabbed) this.putter(dt);
    this.checkBonks(targets, onBonk, this.lastBumperX, this.lastBumperY);
    this.lastBumperX = this.bumperX;
    this.lastBumperY = this.bumperY;

    this.retireIfSpent();
  }

  // Pull away, cruise, brake to a stop at the wall, then turn round.
  private putter(dt: number): void {
    const goal = this.clampX(this.facing > 0 ? this.screenWidth : 0);
    this.drive(goal, dt);
    if (dt > 0 && this.vel === 0 && Math.abs(this.x - goal) <= 0.5) {
      this.facing *= -1;
    }
  }

  private checkBonks<T extends JeepTarget>(
    targets: T[],
    onBonk: (target: T) => void,
    previousBumperX: number,
    previousBumperY: number,
  ): void {
    const nowTouching = new Set<JeepTarget>();
    for (const target of targets) {
      if (target.loaded || target.dragged || !target.isDraggable) continue;
      if (!target.hitTest(target.x, target.y)) continue;
      const paddingX = target.radiusX + this.size * 0.12;
      const paddingY = target.radiusY + this.size * 0.16;
      const dx = Math.abs(target.x - this.bumperX);
      const dy = Math.abs(target.y - this.bumperY);
      const touching = dx <= paddingX && dy <= paddingY;
      if (touching) nowTouching.add(target);

      // A pointer can move the jeep much farther than one body length between RAF
      // frames. Sweep the old-to-new bumper segment so those quick passes still bonk.
      const swept = segmentPointDistance(
        previousBumperX / paddingX,
        previousBumperY / paddingY,
        this.bumperX / paddingX,
        this.bumperY / paddingY,
        target.x / paddingX,
        target.y / paddingY,
      ) <= 1;
      if (!swept || this.touching.has(target)) continue;

      onBonk(target);
      this.bonkPulse = 1;
      const next = Math.max(target.radiusX, Math.min(
        this.screenWidth - target.radiusX,
        target.baseX + this.facing * JEEP_BONK_NUDGE,
      ));
      target.baseX = next;
      target.x = next;
    }
    this.touching = nowTouching;
  }

  protected stow(): void {
    this.touching.clear();
    this.bonkPulse = 0;
  }

  reset(): void {
    super.reset();
    this.facing = -1;
  }
}
