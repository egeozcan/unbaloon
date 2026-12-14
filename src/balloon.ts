import {
  BALLOON_COLORS,
  BALLOON_WIDTH_RATIO,
  BALLOON_ASPECT,
  FLOAT_SPEED_MIN,
  FLOAT_SPEED_MAX,
  SWAY_AMPLITUDE,
  SWAY_FREQUENCY,
  SQUEEZE_SCALE_X,
  SQUEEZE_SCALE_Y,
  SQUEEZE_DURATION,
  POP_DURATION,
  PARTICLE_COUNT_MIN,
  PARTICLE_COUNT_MAX,
  PARTICLE_SPEED,
  PARTICLE_GRAVITY,
  PARTICLE_LIFETIME,
  PARTICLE_SIZE,
  SPECIAL_SPEED_MULTIPLIER,
  SPECIAL_RAINBOW_SIZE_MULTIPLIER,
  FINALE_BALLOON_SIZE_MULTIPLIER,
  FINALE_BALLOON_SPEED,
  SPECIAL_STAR_COLOR,
  SPECIAL_CAT_COLOR,
  SPECIAL_FROG_COLOR,
  SPECIAL_BIRD_COLOR,
  RAIN_SINK_FACTOR,
  RAIN_SLOW_RECOVERY,
  FIRETRUCK_LIFT_SPEED,
  FIRETRUCK_LIFT_DECAY,
} from './constants';

export type BalloonState = 'floating' | 'squeezing' | 'popping' | 'dead';

export type SpecialType = 'star' | 'animal-cat' | 'animal-frog' | 'animal-bird' | 'rainbow';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  color: string;
  radius: number;
}

export class Balloon {
  x: number;
  y: number;
  number: number;
  state: BalloonState = 'floating';

  // Computed sizes
  radiusX: number;
  radiusY: number;

  // Dragging
  dragged: boolean = false;

  // Claimed by a ground vehicle that carries it — the tractor's trailer or the
  // excavator's bucket: frozen in place (the vehicle positions it) while it is
  // processed, and excluded from every other interaction (player taps/drags and
  // the other vehicles all skip a loaded balloon).
  loaded: boolean = false;

  // Rise-speed multiplier (1 = full speed) — the rain's "soaked" channel. The rain
  // cloud drives this down to RAIN_SINK_FACTOR (negative: a rained-on balloon is so
  // heavy it sinks, drifting down toward the ground vehicles) each frame a balloon
  // sits under its downpour. It recovers back to 1 on its own once clear, so the
  // effect is purely transient — no cloud ↔ balloon ownership needed.
  rainSlow: number = 1;

  // Extra upward speed (CSS px/s) from the fire truck's water jet — the hose boosts
  // balloons skyward, toward the flying vehicles. Refreshed each frame a balloon
  // sits in the jet; decays to 0 once clear. Opposite number to the rain's sink.
  waterLift: number = 0;

  // Special type / finale
  specialType?: SpecialType;
  isFinale: boolean = false;
  animTime: number = 0;
  private screenHeight: number = 0;

  // Movement
  baseX: number;
  private speed: number;
  private swayOffset: number;
  private swayTime: number = 0;

  // Squeeze animation
  scaleX: number = 1;
  scaleY: number = 1;
  private squeezeTimer: number = 0;

  // Pop animation
  popProgress: number = 0;
  particles: Particle[] = [];

  constructor(screenWidth: number, screenHeight: number, speedMultiplier: number = 1, sizeMultiplier: number = 1) {
    this.radiusX = (screenWidth * BALLOON_WIDTH_RATIO * sizeMultiplier) / 2;
    this.radiusY = this.radiusX * BALLOON_ASPECT;

    // Random horizontal position, keeping balloon fully on screen
    const margin = this.radiusX + 10;
    this.x = margin + Math.random() * (screenWidth - margin * 2);
    this.baseX = this.x;

    // Start just below screen bottom
    this.y = screenHeight + this.radiusY;

    // Random float speed
    this.speed = (FLOAT_SPEED_MIN + Math.random() * (FLOAT_SPEED_MAX - FLOAT_SPEED_MIN)) * speedMultiplier;

    // Random sway phase offset
    this.swayOffset = Math.random() * Math.PI * 2;

    // Number will be set externally
    this.number = 1;

    this.screenHeight = screenHeight;
  }

  static createSpecial(screenWidth: number, screenHeight: number, type: SpecialType): Balloon {
    const speedMul = SPECIAL_SPEED_MULTIPLIER;
    const sizeMul = type === 'rainbow' ? SPECIAL_RAINBOW_SIZE_MULTIPLIER : 1;
    const b = new Balloon(screenWidth, screenHeight, speedMul, sizeMul);
    b.specialType = type;
    b.number = 1;
    return b;
  }

  static createFinale(screenWidth: number, screenHeight: number): Balloon {
    const b = new Balloon(screenWidth, screenHeight, 1, FINALE_BALLOON_SIZE_MULTIPLIER);
    b.isFinale = true;
    b.number = 1;
    b.x = screenWidth / 2;
    b.baseX = screenWidth / 2;
    b.speed = FINALE_BALLOON_SPEED;
    return b;
  }

  get color(): string {
    if (this.specialType) {
      switch (this.specialType) {
        case 'star': return SPECIAL_STAR_COLOR;
        case 'animal-cat': return SPECIAL_CAT_COLOR;
        case 'animal-frog': return SPECIAL_FROG_COLOR;
        case 'animal-bird': return SPECIAL_BIRD_COLOR;
        case 'rainbow': return '#FF4444';
      }
    }
    return BALLOON_COLORS[this.number] || BALLOON_COLORS[1];
  }

  get isDraggable(): boolean {
    return !this.specialType && !this.isFinale;
  }

  // The rain cloud calls this each frame a balloon is in its downpour, driving the
  // rise-speed multiplier down past zero so the soaked balloon sinks. Only ever
  // clamps lower, so overlapping calls are harmless; recovery happens in the
  // per-frame update.
  applyRainWeight(): void {
    this.rainSlow = Math.min(this.rainSlow, RAIN_SINK_FACTOR);
  }

  // The firefighter calls this each frame a balloon is in its water jet, topping up
  // the upward boost. A balloon under both rain and hose rises: the jet's push
  // out-muscles the rain's weight (the hose is the stronger, closer stream).
  applyWaterLift(): void {
    this.waterLift = FIRETRUCK_LIFT_SPEED;
  }

  hitTest(px: number, py: number): boolean {
    if (this.state !== 'floating' && this.state !== 'squeezing') return false;
    // Ellipse hit test: ((px-cx)/rx)^2 + ((py-cy)/ry)^2 <= 1
    const dx = (px - this.x) / this.radiusX;
    const dy = (py - this.y) / this.radiusY;
    return dx * dx + dy * dy <= 1;
  }

  tap(): 'decremented' | 'popped' | 'ignored' {
    // Ignore taps on balloons that are already popping or dead (e.g. a balloon a
    // dart popped while it was still being dragged).
    if (this.state !== 'floating' && this.state !== 'squeezing') return 'ignored';
    if (this.number > 1) {
      this.number--;
      // Trigger squeeze animation
      this.state = 'squeezing';
      this.squeezeTimer = 0;
      return 'decremented';
    } else {
      // Pop!
      this.state = 'popping';
      this.popProgress = 0;
      this.spawnParticles();
      return 'popped';
    }
  }

  private spawnParticles(): void {
    const count = PARTICLE_COUNT_MIN +
      Math.floor(Math.random() * (PARTICLE_COUNT_MAX - PARTICLE_COUNT_MIN + 1));
    const rainbowColors = ['#FF4444', '#FF8800', '#FFD700', '#44BB44', '#4488FF', '#AA44FF'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = PARTICLE_SPEED * (0.6 + Math.random() * 0.4);
      const color = this.specialType === 'rainbow' || this.isFinale
        ? rainbowColors[i % rainbowColors.length]
        : this.color;
      this.particles.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        color,
        radius: PARTICLE_SIZE * (0.7 + Math.random() * 0.6),
      });
    }
  }

  update(dt: number): void {
    switch (this.state) {
      case 'floating':
        this.updateFloating(dt);
        break;
      case 'squeezing':
        this.updateSqueeze(dt);
        break;
      case 'popping':
        this.updatePop(dt);
        break;
    }
  }

  private updateFloating(dt: number): void {
    if (!this.dragged && !this.loaded) {
      if (this.isFinale && this.y <= this.screenHeight / 2) {
        this.y = this.screenHeight / 2;
      } else {
        this.y -= (this.speed * this.rainSlow + this.waterLift) * dt;
      }
      this.swayTime += dt;
      this.x = this.baseX + Math.sin(this.swayTime * SWAY_FREQUENCY * Math.PI * 2 + this.swayOffset) * SWAY_AMPLITUDE;
    }
    this.recoverRainSlow(dt);
    this.decayWaterLift(dt);
    this.scaleX = 1;
    this.scaleY = 1;
    this.animTime += dt;
  }

  // Ease the rain weight back to full rise speed. Run AFTER the move so the value
  // the cloud last set is the one actually integrated this frame — otherwise a
  // balloon under continuous rain would move at RAIN_SINK_FACTOR + recovery·dt
  // (frame-rate dependent) instead of exactly RAIN_SINK_FACTOR. The cloud
  // re-applies the weight each frame it stays in the downpour (see
  // RainCloudManager.rainOn), so recovery only takes hold once the balloon drifts
  // clear or the cloud fades.
  private recoverRainSlow(dt: number): void {
    if (this.rainSlow < 1) {
      this.rainSlow = Math.min(1, this.rainSlow + RAIN_SLOW_RECOVERY * dt);
    }
  }

  // Fade the hose's upward boost once the balloon leaves the jet. Run after the
  // move for the same reason as recoverRainSlow: the value the truck last set is
  // the one integrated this frame (the truck re-applies it each frame in the jet).
  private decayWaterLift(dt: number): void {
    if (this.waterLift > 0) {
      this.waterLift = Math.max(0, this.waterLift - FIRETRUCK_LIFT_DECAY * dt);
    }
  }

  private updateSqueeze(dt: number): void {
    // Also keep floating during squeeze (unless dragged or loaded on the trailer)
    if (!this.dragged && !this.loaded) {
      this.y -= (this.speed * this.rainSlow + this.waterLift) * dt;
      this.swayTime += dt;
      this.x = this.baseX + Math.sin(this.swayTime * SWAY_FREQUENCY * Math.PI * 2 + this.swayOffset) * SWAY_AMPLITUDE;
    }
    this.recoverRainSlow(dt); // after the move — see updateFloating
    this.decayWaterLift(dt);

    this.squeezeTimer += dt;
    const t = Math.min(this.squeezeTimer / SQUEEZE_DURATION, 1);

    if (t < 0.5) {
      // First half: squeeze in
      const p = t * 2; // 0→1
      this.scaleX = 1 + (SQUEEZE_SCALE_X - 1) * p;
      this.scaleY = 1 + (SQUEEZE_SCALE_Y - 1) * p;
    } else {
      // Second half: bounce back
      const p = (t - 0.5) * 2; // 0→1
      this.scaleX = SQUEEZE_SCALE_X + (1 - SQUEEZE_SCALE_X) * p;
      this.scaleY = SQUEEZE_SCALE_Y + (1 - SQUEEZE_SCALE_Y) * p;
    }

    if (t >= 1) {
      this.state = 'floating';
      this.scaleX = 1;
      this.scaleY = 1;
    }
  }

  private updatePop(dt: number): void {
    this.popProgress += dt / POP_DURATION;

    // Update particles
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.vy += PARTICLE_GRAVITY * dt;
      p.y += p.vy * dt;
    }

    if (this.popProgress >= 1 && this.particles.every(p => p.age >= PARTICLE_LIFETIME)) {
      this.state = 'dead';
    }
  }

  isOffScreen(): boolean {
    return this.state === 'floating' && this.y < -this.radiusY * 2;
  }

  isDead(): boolean {
    return this.state === 'dead';
  }
}
