// Adaptive render resolution.
//
// The scene is fill-rate bound (full-screen backdrop, actor layer, shadow and
// grade passes all scale with canvas pixels), so the cheapest universal fix for
// a struggling device is to render fewer pixels. Rendering starts at the device
// pixel ratio (capped — beyond 2× is invisible at arm's length but costs 2.25×
// the fill of 2×) and steps down whenever frames stay slow for a sustained
// stretch. It never steps back up within a session, so it cannot oscillate.

/** Highest backing-store scale we ever render at. */
export const MAX_RENDER_DPR = 2;

/** Frame interval (s) above which a frame counts as slow (≈ under 45 fps). */
export const SLOW_FRAME = 1 / 45;

/** Seconds of sustained slowness before dropping a quality level. */
export const SLOW_HOLD = 1.5;

/** Seconds ignored after start / a level change (loading, resize hitches). */
export const SETTLE_TIME = 1.5;

export class QualityGovernor {
  readonly levels: number[];
  private index = 0;
  private ema = 0;
  private samples = 0;
  private slowTime = 0;
  private settle = SETTLE_TIME;

  constructor(readonly nativeDpr: number) {
    const top = Math.min(MAX_RENDER_DPR, Math.max(1, nativeDpr || 1));
    const levels = [top];
    for (const l of [1.5, 1.25, 1]) if (l < top - 0.01) levels.push(l);
    this.levels = levels;
  }

  /** Current backing-store scale (device px per CSS px). */
  get dpr(): number {
    return this.levels[this.index];
  }

  /**
   * Feed one raw (uncapped) frame interval in seconds. Returns true when the
   * render scale changed and the canvas must be resized.
   */
  sample(dt: number): boolean {
    // Ignore pauses / backgrounded tabs and bogus values.
    if (!(dt > 0) || dt > 0.25) return false;
    if (this.settle > 0) {
      this.settle -= dt;
      return false;
    }
    this.ema = this.samples === 0 ? dt : this.ema + (dt - this.ema) * 0.1;
    this.samples++;
    if (this.samples < 20) return false;
    if (this.ema > SLOW_FRAME) this.slowTime += dt;
    else this.slowTime = Math.max(0, this.slowTime - dt);
    if (this.slowTime < SLOW_HOLD || this.index >= this.levels.length - 1) return false;
    this.index++;
    this.ema = 0;
    this.samples = 0;
    this.slowTime = 0;
    this.settle = SETTLE_TIME;
    return true;
  }
}
