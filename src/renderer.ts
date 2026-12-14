import {
  BALLOON_HIGHLIGHTS,
  BG_COLOR_TOP,
  BG_COLOR_BOTTOM,
  STRING_LENGTH_RATIO,
  POP_EXPAND_SCALE,
  PARTICLE_LIFETIME,
  RAINBOW_GRADIENT_COLORS,
  RAINBOW_DURATION,
  STARBURST_DURATION,
  CONFETTI_DURATION,
  CONFETTI_WIDTH,
  CONFETTI_HEIGHT,
  DART_LENGTH,
  DART_WIDTH,
  DART_TIP_COLOR,
  HELICOPTER_BODY_COLOR,
  HELICOPTER_BODY_DARK,
  HELICOPTER_ACCENT_COLOR,
  HELICOPTER_WINDOW_COLOR,
  HELICOPTER_ROTOR_COLOR,
  HELICOPTER_SKID_COLOR,
  PLANE_BODY_COLOR,
  PLANE_WING_COLOR,
  PLANE_WINDOW_COLOR,
  PLANE_ACCENT_COLOR,
  PLANE_PROP_COLOR,
  MISSILE_LENGTH,
  MISSILE_WIDTH,
  MISSILE_NOSE_COLOR,
  MISSILE_FLAME_COLOR,
  BULLDOZER_BODY_COLOR,
  BULLDOZER_BODY_DARK,
  BULLDOZER_CAB_COLOR,
  BULLDOZER_WINDOW_COLOR,
  BULLDOZER_BLADE_COLOR,
  BULLDOZER_BLADE_DARK,
  BULLDOZER_TRACK_COLOR,
  BULLDOZER_WHEEL_COLOR,
  BULLDOZER_DETAIL_COLOR,
  TRACTOR_BODY_COLOR,
  TRACTOR_BODY_DARK,
  TRACTOR_CAB_COLOR,
  TRACTOR_WINDOW_COLOR,
  TRACTOR_WHEEL_COLOR,
  TRACTOR_WHEEL_HUB,
  TRACTOR_TRAILER_COLOR,
  TRACTOR_TRAILER_DARK,
  TRACTOR_DETAIL_COLOR,
  RAIN_CLOUD_DARK,
  RAIN_DROP_COLOR,
  RAIN_DROP_COUNT,
  RAIN_DROP_SPEED,
  RAIN_DROP_LENGTH,
  EXCAVATOR_BODY_COLOR,
  EXCAVATOR_BODY_DARK,
  EXCAVATOR_CAB_COLOR,
  EXCAVATOR_WINDOW_COLOR,
  EXCAVATOR_ARM_COLOR,
  EXCAVATOR_ARM_DARK,
  EXCAVATOR_BUCKET_COLOR,
  EXCAVATOR_BUCKET_DARK,
  EXCAVATOR_TRACK_COLOR,
  EXCAVATOR_WHEEL_COLOR,
  EXCAVATOR_DETAIL_COLOR,
  FIRETRUCK_NOZZLE_DX,
  FIRETRUCK_NOZZLE_DY,
  FIRETRUCK_SPRAY_DROPS,
  FIRETRUCK_SPRAY_SPEED,
  FIRETRUCK_SPRAY_DROP_LENGTH,
  FIRETRUCK_BODY_COLOR,
  FIRETRUCK_BODY_DARK,
  FIRETRUCK_CAB_COLOR,
  FIRETRUCK_WINDOW_COLOR,
  FIRETRUCK_TRIM_COLOR,
  FIRETRUCK_WHEEL_COLOR,
  FIRETRUCK_WHEEL_HUB,
  FIRETRUCK_MONITOR_COLOR,
  FIRETRUCK_MONITOR_DARK,
  FIRETRUCK_BEACON_COLOR,
  FIRETRUCK_DETAIL_COLOR,
  FIRETRUCK_WATER_COLOR,
  FIRETRUCK_WATER_LIGHT,
  WHEELLOADER_BUCKET_DX,
  WHEELLOADER_BUCKET_UP,
  WHEELLOADER_BODY_COLOR,
  WHEELLOADER_BODY_DARK,
  WHEELLOADER_CAB_COLOR,
  WHEELLOADER_WINDOW_COLOR,
  WHEELLOADER_ARM_COLOR,
  WHEELLOADER_ARM_DARK,
  WHEELLOADER_BUCKET_COLOR,
  WHEELLOADER_BUCKET_DARK,
  WHEELLOADER_WHEEL_COLOR,
  WHEELLOADER_WHEEL_HUB,
  WHEELLOADER_BEACON_COLOR,
  WHEELLOADER_DETAIL_COLOR,
  GRADER_BLADE_DX,
  GRADER_BLADE_HALF,
  GRADER_GOLD,
  GRADER_TEAL,
  JEEP_BODY_COLOR,
  JEEP_BODY_DARK,
  JEEP_SEAT_COLOR,
  JEEP_WINDOW_COLOR,
  JEEP_WHEEL_COLOR,
  JEEP_WHEEL_HUB,
  JEEP_DETAIL_COLOR,
  BACKHOE_BODY_COLOR,
  BACKHOE_BODY_DARK,
  BACKHOE_CAB_COLOR,
  BACKHOE_WINDOW_COLOR,
  BACKHOE_ARM_COLOR,
  BACKHOE_ARM_DARK,
  BACKHOE_BUCKET_COLOR,
  BACKHOE_BUCKET_DARK,
  BACKHOE_WHEEL_COLOR,
  BACKHOE_WHEEL_HUB,
  BACKHOE_DETAIL_COLOR,
  WHEELED_EXCAVATOR_BODY_COLOR,
  WHEELED_EXCAVATOR_BODY_DARK,
  WHEELED_EXCAVATOR_CAB_COLOR,
  WHEELED_EXCAVATOR_WINDOW_COLOR,
  WHEELED_EXCAVATOR_ARM_COLOR,
  WHEELED_EXCAVATOR_ARM_DARK,
  WHEELED_EXCAVATOR_BUCKET_COLOR,
  WHEELED_EXCAVATOR_WHEEL_COLOR,
  WHEELED_EXCAVATOR_WHEEL_HUB,
  WHEELED_EXCAVATOR_DETAIL_COLOR,
  PURPLE_PLANE_BODY_COLOR,
  PURPLE_PLANE_WING_COLOR,
  PURPLE_PLANE_WINDOW_COLOR,
  PURPLE_PLANE_ACCENT_COLOR,
  PURPLE_PLANE_PROP_COLOR,
  PURPLE_PLANE_TRAIL_COLOR,
  PURPLE_PLANE_TRAIL_LIFETIME,
} from './constants';
import type { Balloon, Particle } from './balloon';
import type { ActiveEvent, Bubble } from './surprise';
import type { Dart, HelicopterManager } from './helicopter';
import type { Missile, PlaneManager } from './plane';
import type { BulldozerManager } from './bulldozer';
import type { TractorManager } from './tractor';
import type { RainCloudManager } from './raincloud';
import type { ExcavatorManager } from './excavator';
import type { FiretruckManager } from './firetruck';
import type { WheelLoaderManager } from './wheelloader';
import type { GraderManager } from './grader';
import type { JeepManager } from './jeep';
import type { BackhoeManager } from './backhoe';
import type { WheeledExcavatorManager } from './wheeledexcavator';
import type { PurplePlaneManager } from './purpleplane';

// Chunky rounded display face for balloon numerals (falls back gracefully).
const NUMERAL_FONT = '"Baloo 2", "Arial Rounded MT Bold", "SF Pro Rounded", "Nunito", "Varela Round", system-ui, sans-serif';

interface PlanePalette {
  body: string;
  wing: string;
  window: string;
  accent: string;
  prop: string;
}

const DEFAULT_PLANE_PALETTE: PlanePalette = {
  body: PLANE_BODY_COLOR,
  wing: PLANE_WING_COLOR,
  window: PLANE_WINDOW_COLOR,
  accent: PLANE_ACCENT_COLOR,
  prop: PLANE_PROP_COLOR,
};

const PURPLE_PLANE_PALETTE: PlanePalette = {
  body: PURPLE_PLANE_BODY_COLOR,
  wing: PURPLE_PLANE_WING_COLOR,
  window: PURPLE_PLANE_WINDOW_COLOR,
  accent: PURPLE_PLANE_ACCENT_COLOR,
  prop: PURPLE_PLANE_PROP_COLOR,
};

export class Renderer {
  private ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    // Sprites containing text bake in whatever face was available; re-bake once
    // web fonts finish loading.
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    fonts?.addEventListener?.('loadingdone', () => this.sprites.clear());
  }

  // ── Sprite cache ─────────────────────────────────────────────────────────────
  // Static artwork that is expensive to paint (blurred shadows, stacks of
  // gradients) is rendered once into an offscreen canvas at the current device
  // scale and blitted afterwards.
  private sprites = new Map<string, HTMLCanvasElement>();

  /**
   * Draw `paint` (which paints in local units around the origin, covering the
   * box x0,y0,w,h) via a cached sprite keyed by `key`. Returns false when
   * sprites are unavailable (no DOM, e.g. tests), in which case nothing is drawn.
   */
  private drawCached(key: string, x0: number, y0: number, w: number, h: number, paint: () => void): boolean {
    if (typeof document === 'undefined' || typeof this.ctx.getTransform !== 'function') return false;
    const m = this.ctx.getTransform();
    // Device px per local unit, rounded up to a quarter step so sprites are
    // shared across tiny scale differences but never blurrier than needed.
    const sc = Math.ceil(Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)) * 4) / 4;
    if (!(sc > 0) || !(w > 0) || !(h > 0)) return false;
    const fullKey = `${key}|${sc}`;
    let spr = this.sprites.get(fullKey);
    if (spr) {
      // Refresh recency (Map keeps insertion order → simple LRU).
      this.sprites.delete(fullKey);
      this.sprites.set(fullKey, spr);
    } else {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil(w * sc));
      c.height = Math.max(1, Math.ceil(h * sc));
      const g = c.getContext('2d');
      if (!g) return false;
      g.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc);
      const prev = this.ctx;
      this.ctx = g;
      try {
        paint();
      } finally {
        this.ctx = prev;
      }
      spr = c;
      this.sprites.set(fullKey, spr);
      if (this.sprites.size > 256) {
        const oldest = this.sprites.keys().next().value;
        if (oldest !== undefined) this.sprites.delete(oldest);
      }
    }
    this.ctx.drawImage(spr, x0, y0, spr.width / sc, spr.height / sc);
    return true;
  }

  // ── Pop afterglow (renderer-owned, purely cosmetic) ──────────────────────────
  private poppedSeen = new WeakSet<Balloon>();
  private popFx: Array<{
    kind: 'confetti' | 'numeral';
    x: number; y: number; vx: number; vy: number;
    rot: number; spin: number; size: number;
    color: string; age: number; life: number; text?: string;
  }> = [];
  private popFxTime = -1;

  private spawnPopFx(b: Balloon): void {
    const special = b.specialType !== undefined || b.isFinale;
    if (!special) {
      this.popFx.push({
        kind: 'numeral', x: b.x, y: b.y, vx: 0, vy: -70, rot: 0, spin: 0,
        size: b.radiusY, color: b.color, age: 0, life: 0.38, text: String(b.number || 1),
      });
    }
    const palette = special
      ? RAINBOW_GRADIENT_COLORS
      : [b.color, '#FFD23F', '#3FA2FF', '#FF5FA8', b.color, '#4CCB6A'];
    const n = 26;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const sp = 140 + Math.random() * 180;
      this.popFx.push({
        kind: 'confetti',
        x: b.x + Math.cos(a) * b.radiusX * 0.4,
        y: b.y + Math.sin(a) * b.radiusY * 0.4,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120,
        rot: Math.random() * 6, spin: (Math.random() - 0.5) * 18,
        size: Math.max(4, b.radiusX * (0.08 + Math.random() * 0.05)),
        color: palette[i % palette.length], age: 0, life: 0.9 + Math.random() * 0.4,
      });
    }
  }

  /** Lingering confetti + floating numerals after pops. Call once per frame. */
  drawPopFx(): void {
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
    const dt = this.popFxTime < 0 ? 0 : Math.min(0.05, now - this.popFxTime);
    this.popFxTime = now;
    if (this.popFx.length === 0) return;
    const ctx = this.ctx;
    for (const f of this.popFx) {
      f.age += dt;
      if (f.kind === 'confetti') {
        f.vx *= 1 - 2.2 * dt;          // air drag
        f.vy = f.vy * (1 - 2.2 * dt) + 520 * dt; // gravity
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.rot += f.spin * dt;
    }
    this.popFx = this.popFx.filter(f => f.age < f.life);
    for (const f of this.popFx) {
      const k = f.age / f.life;
      ctx.save();
      if (f.kind === 'numeral') {
        // Crisp and opaque while it floats; then a quick swell-and-vanish (a
        // half-transparent outlined glyph reads as a muddy ghost).
        // Ease-out-back "punch" over the first third, then drift and vanish.
        const u = Math.min(1, k * 2.2);
        const c1 = 1.70158;
        const back = 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
        const out = k < 0.55 ? 0 : (k - 0.55) / 0.45;
        ctx.translate(f.x, f.y);
        const sc = (0.8 + 0.4 * back) * (1 + 0.6 * out);
        ctx.scale(sc, sc);
        this.drawNumeral(f.text!, f.size, f.color, 1 - out * out);
      } else {
        ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.scale(1, Math.cos(f.rot * 1.3)); // flutter
        ctx.fillStyle = f.color;
        ctx.fillRect(-f.size, -f.size * 0.5, f.size * 2, f.size);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fillRect(-f.size, -f.size * 0.5, f.size * 2, f.size * 0.3);
      }
      ctx.restore();
    }
  }

  /** Redirect subsequent drawing (e.g. into the offscreen actor layer). */
  setContext(ctx: CanvasRenderingContext2D): void {
    this.ctx = ctx;
  }

  drawBackground(width: number, height: number): void {
    const grad = this.ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, BG_COLOR_TOP);
    grad.addColorStop(1, BG_COLOR_BOTTOM);
    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, width, height);
  }

  drawBalloon(b: Balloon): void {
    if (b.state === 'popping') {
      this.drawPoppingBalloon(b);
      return;
    }

    if (b.specialType || b.isFinale) {
      this.drawSpecialBalloon(b);
      return;
    }

    const ctx = this.ctx;
    const rx = b.radiusX * b.scaleX;
    const ry = b.radiusY * b.scaleY;

    const highlightColor = BALLOON_HIGHLIGHTS[b.number] || '#FFFFFF';
    const edgeColor = this.shadeColor(b.color, -0.34); // saturated/darker rim
    const aoColor = this.shadeColor(b.color, -0.55); // lower-right ambient occlusion

    // Calm, subtle motion only: a ~1px highlight drift and a faint string sway.
    const t = b.animTime || 0;
    const drift = Math.sin(t * 1.1) * rx * 0.012;

    ctx.save();
    ctx.translate(b.x, b.y);

    // Body + gloss + numeral + knot are static for a given balloon look, so they
    // come from a sprite; only the swaying string is drawn live.
    const knotR = rx * 0.13;
    // A squeezing balloon changes shape every frame — draw it live rather than
    // minting a sprite per frame.
    const squeezing = b.scaleX !== 1 || b.scaleY !== 1;
    const cached = !squeezing && this.drawCached(
      `balloon|${b.color}|${b.number}|${rx.toFixed(2)}|${ry.toFixed(2)}`,
      -rx - 2, -ry - 2, rx * 2 + 4, ry * 2 + knotR * 2.4 + 6,
      () => this.paintBalloonBody(b, rx, ry, highlightColor, edgeColor, aoColor, 0),
    );
    if (cached) {
      this.drawString(rx, ry, t);
    } else {
      this.paintBalloonBody(b, rx, ry, highlightColor, edgeColor, aoColor, drift);
      this.drawString(rx, ry, t);
    }

    ctx.restore();
  }

  private paintBalloonBody(
    b: Balloon, rx: number, ry: number,
    highlightColor: string, edgeColor: string, aoColor: string, drift: number,
  ): void {
    const ctx = this.ctx;
    // --- Body: every fill is clipped to the exact (rx, ry) hit-test ellipse so
    // no pixel paints beyond it. The teardrop pinch is faked with shading only. ---
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();

    // 1) Base volumetric gradient: bright upper-left falling to a saturated rim.
    const body = ctx.createRadialGradient(
      -rx * 0.32, -ry * 0.40, rx * 0.05,
      -rx * 0.05, -ry * 0.05, ry * 1.18
    );
    body.addColorStop(0, this.shadeColor(b.color, 0.30));
    body.addColorStop(0.45, b.color);
    body.addColorStop(1, edgeColor);
    ctx.fillStyle = body;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);

    this.paintBalloonGloss(rx, ry, aoColor, highlightColor, drift);

    ctx.restore(); // end body clip

    // --- Number: drawn over the body, never rotated, with a subtle drop shadow ---
    this.paintNumeral(String(b.number), ry, b.color);

    this.drawKnot(rx, ry, b.color, edgeColor);
  }

  // A sticker-style numeral: dark balloon-tinted outline under a white face, with
  // a soft drop shadow and a faint top sheen. Drawn at the local origin.
  private drawNumeral(text: string, ry: number, color: string, alpha: number): void {
    // The blurred drop shadow is very slow to rasterise (especially on Safari),
    // so the finished numeral is cached as a sprite.
    const fontSize = Math.round(ry * 0.74);
    const half = fontSize * 0.5 * Math.max(1, text.length) + ry * 0.3;
    const vh = fontSize * 0.75 + ry * 0.3;
    if (alpha <= 0) return;
    const prevAlpha = this.ctx.globalAlpha;
    this.ctx.globalAlpha = prevAlpha * alpha;
    const ok = this.drawCached(
      `num|${text}|${color}|${ry.toFixed(1)}`, -half, -vh, half * 2, vh * 2,
      () => this.paintNumeral(text, ry, color),
    );
    this.ctx.globalAlpha = prevAlpha;
    if (!ok) this.paintNumeral(text, ry, color, alpha);
  }

  private paintNumeral(text: string, ry: number, color: string, alpha: number = 1): void {
    const ctx = this.ctx;
    const fontSize = Math.round(ry * 0.74);
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = `800 ${fontSize}px ${NUMERAL_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const y = ry * 0.04;
    ctx.shadowColor = 'rgba(10, 20, 50, 0.32)';
    ctx.shadowBlur = Math.max(2, ry * 0.08);
    ctx.shadowOffsetY = Math.max(1, ry * 0.04);
    ctx.lineWidth = Math.max(2, ry * 0.13);
    ctx.strokeStyle = this.shadeColor(color, -0.5);
    ctx.strokeText(text, 0, y);
    ctx.shadowColor = 'transparent';
    const face = ctx.createLinearGradient(0, y - fontSize * 0.5, 0, y + fontSize * 0.5);
    face.addColorStop(0, '#FFFFFF');
    face.addColorStop(0.55, '#FFFFFF');
    face.addColorStop(1, this.shadeColor(color, 0.72));
    ctx.fillStyle = face;
    ctx.fillText(text, 0, y);
    ctx.restore();
  }

  /**
   * Lighten (amount > 0) or darken (amount < 0) a #RRGGBB color.
   * amount is in [-1, 1]; returns an #RRGGBB string. Pure, stable, no DOM.
   */
  private shadeColor(hex: string, amount: number): string {
    const { r, g, b } = this.parseHex(hex);
    const mix = (c: number) =>
      amount >= 0
        ? Math.round(c + (255 - c) * amount)
        : Math.round(c * (1 + amount));
    const clamp = (n: number) => Math.max(0, Math.min(255, mix(n)));
    const to2 = (n: number) => clamp(n).toString(16).padStart(2, '0');
    return `#${to2(r)}${to2(g)}${to2(b)}`;
  }

  /** Convert a #RRGGBB color to an rgba() string with the given alpha. */
  private withAlpha(hex: string, alpha: number): string {
    const { r, g, b } = this.parseHex(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /** Parse a #RGB or #RRGGBB color into 0-255 components. */
  private parseHex(hex: string): { r: number; g: number; b: number } {
    let h = hex.replace('#', '');
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    const num = parseInt(h, 16);
    return {
      r: (num >> 16) & 0xff,
      g: (num >> 8) & 0xff,
      b: num & 0xff,
    };
  }

  // Layered "gloss" overlays shared by every balloon: a lower-right ambient
  // occlusion crescent, a teardrop pinch toward the knot, an upper-left rim
  // sheen, a bright specular highlight, and a tiny sparkle. Call this with an
  // active ellipse clip at the local origin so nothing escapes the body.
  // `specAlpha` pulses the highlight (star balloons twinkle); `aoScale` eases
  // the shadows back for already-busy fills like the rainbow gradient.
  private paintBalloonGloss(
    rx: number,
    ry: number,
    aoColor: string,
    highlightColor: string,
    drift: number,
    specAlpha: number = 1,
    aoScale: number = 1,
  ): void {
    const ctx = this.ctx;

    // Lower-right ambient-occlusion crescent for grounded volume.
    const ao = ctx.createRadialGradient(
      rx * 0.55, ry * 0.62, rx * 0.1,
      rx * 0.40, ry * 0.50, ry * 1.05
    );
    ao.addColorStop(0, this.withAlpha(aoColor, 0.5 * aoScale));
    ao.addColorStop(0.55, this.withAlpha(aoColor, 0.16 * aoScale));
    ao.addColorStop(1, this.withAlpha(aoColor, 0));
    ctx.fillStyle = ao;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);

    // Teardrop pinch toward the knot: a soft dark gather at the very bottom.
    const pinch = ctx.createRadialGradient(
      0, ry * 0.92, rx * 0.05,
      0, ry * 0.98, rx * 0.95
    );
    pinch.addColorStop(0, this.withAlpha(aoColor, 0.38 * aoScale));
    pinch.addColorStop(1, this.withAlpha(aoColor, 0));
    ctx.fillStyle = pinch;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);

    // Soft inner-rim light along the upper-left edge for a latex sheen.
    const rim = ctx.createRadialGradient(
      -rx * 0.18, -ry * 0.18, ry * 0.62,
      -rx * 0.18, -ry * 0.18, ry * 1.02
    );
    rim.addColorStop(0, this.withAlpha(highlightColor, 0));
    rim.addColorStop(0.82, this.withAlpha(highlightColor, 0));
    rim.addColorStop(1, this.withAlpha(highlightColor, 0.28));
    ctx.fillStyle = rim;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);

    // Bright elongated specular highlight, upper-left, gently drifting.
    if (specAlpha > 0) {
      ctx.save();
      ctx.translate(-rx * 0.34 + drift, -ry * 0.40 + drift);
      ctx.rotate(-0.62);
      const specPath = new Path2D();
      specPath.ellipse(0, 0, rx * 0.20, ry * 0.34, 0, 0, Math.PI * 2);
      const spec = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * 0.30);
      spec.addColorStop(0, this.withAlpha('#FFFFFF', 0.85 * specAlpha));
      spec.addColorStop(0.5, this.withAlpha(highlightColor, 0.45 * specAlpha));
      spec.addColorStop(1, this.withAlpha(highlightColor, 0));
      ctx.fillStyle = spec;
      ctx.fill(specPath);
      ctx.restore();
    }

    // Tiny crisp hotspot for glossy sparkle.
    ctx.beginPath();
    ctx.ellipse(-rx * 0.40 + drift, -ry * 0.50 + drift, rx * 0.08, ry * 0.07, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = this.withAlpha('#FFFFFF', 0.9);
    ctx.fill();
  }

  // The knot (a crisp double-lobe just below the body) and a thin, gently
  // swaying string. Shared by numbered and special balloons.
  private drawKnotAndString(
    rx: number,
    ry: number,
    knotColor: string,
    edgeColor: string,
    t: number,
  ): void {
    this.drawKnot(rx, ry, knotColor, edgeColor);
    this.drawString(rx, ry, t);
  }

  private drawKnot(rx: number, ry: number, knotColor: string, edgeColor: string): void {
    const ctx = this.ctx;
    const knotTop = ry * 0.985;
    const knotR = rx * 0.13;
    const knotGrad = ctx.createLinearGradient(0, knotTop, 0, knotTop + knotR * 2.4);
    knotGrad.addColorStop(0, knotColor);
    knotGrad.addColorStop(1, edgeColor);
    ctx.fillStyle = knotGrad;
    ctx.beginPath();
    ctx.moveTo(0, knotTop);
    ctx.bezierCurveTo(-knotR * 1.7, knotTop + knotR * 0.5, -knotR * 1.2, knotTop + knotR * 2.4, 0, knotTop + knotR * 2.1);
    ctx.bezierCurveTo(knotR * 1.2, knotTop + knotR * 2.4, knotR * 1.7, knotTop + knotR * 0.5, 0, knotTop);
    ctx.closePath();
    ctx.fill();
  }

  private drawString(rx: number, ry: number, t: number): void {
    const ctx = this.ctx;
    const knotTop = ry * 0.985;
    const knotR = rx * 0.13;
    const stringLen = ry * STRING_LENGTH_RATIO;
    const stringTop = knotTop + knotR * 2.1;
    const sway = Math.sin(t * 0.9) * rx * 0.18;
    ctx.beginPath();
    ctx.moveTo(0, stringTop);
    ctx.bezierCurveTo(
      rx * 0.32 + sway, stringTop + stringLen * 0.40,
      -rx * 0.20 + sway, stringTop + stringLen * 0.72,
      sway * 0.6, stringTop + stringLen
    );
    ctx.strokeStyle = 'rgba(96, 92, 110, 0.8)';
    ctx.lineWidth = Math.max(1.5, rx * 0.035);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  private drawSpecialBalloon(b: Balloon): void {
    const ctx = this.ctx;
    const rx = b.radiusX * b.scaleX;
    const ry = b.radiusY * b.scaleY;
    const isRainbow = b.specialType === 'rainbow' || b.isFinale;

    const t = b.animTime || 0;
    const drift = Math.sin(t * 1.1) * rx * 0.012;

    // Colour roles, mirroring the numbered balloons' light model.
    const knotColor = isRainbow ? RAINBOW_GRADIENT_COLORS[0] : b.color;
    const edgeColor = this.shadeColor(knotColor, -0.34);
    const aoColor = isRainbow ? '#2A2740' : this.shadeColor(b.color, -0.55);
    const highlightColor = isRainbow ? '#FFFFFF' : this.shadeColor(b.color, 0.5);
    // Star balloons keep their twinkle: pulse the specular highlight.
    const specAlpha = b.specialType === 'star' ? 0.55 + 0.45 * Math.sin(t * 4) : 1;
    const aoScale = isRainbow ? 0.8 : 1;

    ctx.save();
    ctx.translate(b.x, b.y);

    // --- Body, clipped to the exact hit-test ellipse ---
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();

    if (isRainbow) {
      // Diagonal rainbow sweep — the signature special-balloon fill.
      const grad = ctx.createLinearGradient(-rx, -ry, rx, ry);
      RAINBOW_GRADIENT_COLORS.forEach((color, i) => {
        grad.addColorStop(i / (RAINBOW_GRADIENT_COLORS.length - 1), color);
      });
      ctx.fillStyle = grad;
    } else {
      // The same volumetric body the numbered balloons use.
      const body = ctx.createRadialGradient(
        -rx * 0.32, -ry * 0.40, rx * 0.05,
        -rx * 0.05, -ry * 0.05, ry * 1.18
      );
      body.addColorStop(0, this.shadeColor(b.color, 0.30));
      body.addColorStop(0.45, b.color);
      body.addColorStop(1, edgeColor);
      ctx.fillStyle = body;
    }
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);

    this.paintBalloonGloss(rx, ry, aoColor, highlightColor, drift, specAlpha, aoScale);

    ctx.restore(); // end body clip

    // --- Icon / face on top, kept crisp like the number on numbered balloons ---
    if (b.specialType === 'star') {
      this.drawStarIcon(rx, ry);
    } else if (b.specialType?.startsWith('animal-')) {
      this.drawAnimalFace(b.specialType, rx, ry);
    }

    this.drawKnotAndString(rx, ry, knotColor, edgeColor, t);

    ctx.restore();
  }

  private drawStarIcon(rx: number, ry: number): void {
    const ctx = this.ctx;
    const size = Math.min(rx, ry) * 0.5;
    const spikes = 5;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const angle = (Math.PI * 2 * i) / (spikes * 2) - Math.PI / 2;
      const r = i % 2 === 0 ? size : size * 0.45;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fill();
  }

  private drawAnimalFace(type: string, rx: number, ry: number): void {
    const ctx = this.ctx;
    const s = Math.min(rx, ry) * 0.62;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = Math.max(2.5, s * 0.09);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (type) {
      case 'animal-cat': {
        // Ears
        ctx.beginPath();
        ctx.moveTo(-s * 0.7, -s * 0.3);
        ctx.lineTo(-s * 0.4, -s);
        ctx.lineTo(-s * 0.1, -s * 0.3);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(s * 0.1, -s * 0.3);
        ctx.lineTo(s * 0.4, -s);
        ctx.lineTo(s * 0.7, -s * 0.3);
        ctx.fill();
        // Eyes with dark pupils and catch-lights.
        ctx.beginPath();
        ctx.ellipse(-s * 0.25, 0, s * 0.12, s * 0.14, 0, 0, Math.PI * 2);
        ctx.ellipse(s * 0.25, 0, s * 0.12, s * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1E2A44';
        ctx.beginPath();
        ctx.ellipse(-s * 0.24, s * 0.02, s * 0.05, s * 0.1, 0, 0, Math.PI * 2);
        ctx.ellipse(s * 0.26, s * 0.02, s * 0.05, s * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        // "w" mouth
        ctx.beginPath();
        ctx.moveTo(-s * 0.2, s * 0.25);
        ctx.lineTo(-s * 0.05, s * 0.4);
        ctx.lineTo(s * 0.05, s * 0.25);
        ctx.lineTo(s * 0.15, s * 0.4);
        ctx.lineTo(s * 0.3, s * 0.25);
        ctx.stroke();
        break;
      }
      case 'animal-frog': {
        // Big eyes
        ctx.beginPath();
        ctx.arc(-s * 0.3, -s * 0.15, s * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(s * 0.3, -s * 0.15, s * 0.2, 0, Math.PI * 2);
        ctx.fill();
        // Pupils
        ctx.fillStyle = '#1E2A44';
        ctx.beginPath();
        ctx.arc(-s * 0.3, -s * 0.15, s * 0.08, 0, Math.PI * 2);
        ctx.arc(s * 0.3, -s * 0.15, s * 0.08, 0, Math.PI * 2);
        ctx.fill();
        // Smile
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(0, s * 0.05, s * 0.4, 0.1, Math.PI - 0.1);
        ctx.stroke();
        break;
      }
      case 'animal-bird': {
        // Big friendly eyes: white sclera, dark pupil, catch-light.
        for (const ex of [-s * 0.26, s * 0.26]) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
          ctx.beginPath();
          ctx.ellipse(ex, -s * 0.14, s * 0.17, s * 0.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1E2A44';
          ctx.beginPath();
          ctx.ellipse(ex + s * 0.03, -s * 0.1, s * 0.09, s * 0.11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(ex + s * 0.06, -s * 0.15, s * 0.035, 0, Math.PI * 2);
          ctx.fill();
        }
        // Rosy cheeks.
        ctx.fillStyle = 'rgba(255, 140, 160, 0.5)';
        ctx.beginPath();
        ctx.ellipse(-s * 0.42, s * 0.14, s * 0.1, s * 0.06, 0, 0, Math.PI * 2);
        ctx.ellipse(s * 0.42, s * 0.14, s * 0.1, s * 0.06, 0, 0, Math.PI * 2);
        ctx.fill();
        // Beak with a lit upper mandible.
        const beak = ctx.createLinearGradient(0, s * 0.05, 0, s * 0.36);
        beak.addColorStop(0, '#FFE066');
        beak.addColorStop(1, '#F59E0B');
        ctx.fillStyle = beak;
        ctx.beginPath();
        ctx.moveTo(-s * 0.16, s * 0.08);
        ctx.quadraticCurveTo(0, s * 0.02, s * 0.16, s * 0.08);
        ctx.quadraticCurveTo(s * 0.04, s * 0.38, 0, s * 0.36);
        ctx.quadraticCurveTo(-s * 0.04, s * 0.38, -s * 0.16, s * 0.08);
        ctx.closePath();
        ctx.fill();
        break;
      }
    }
  }

  private drawPoppingBalloon(b: Balloon): void {
    const ctx = this.ctx;
    const t = b.popProgress;

    // Expanding and fading balloon body, with a bright flash and shockwave ring.
    if (t < 0.5) {
      const expandT = t / 0.5;
      const ease = 1 - (1 - expandT) * (1 - expandT);
      const scale = 1 + (POP_EXPAND_SCALE - 1) * ease;
      const alpha = 1 - expandT;
      const rx = b.radiusX * scale;
      const ry = b.radiusY * scale;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.globalAlpha = alpha * 0.85;
      const body = ctx.createRadialGradient(-rx * 0.3, -ry * 0.35, rx * 0.05, 0, 0, ry);
      body.addColorStop(0, this.shadeColor(b.color, 0.45));
      body.addColorStop(0.6, b.color);
      body.addColorStop(1, this.withAlpha(b.color, 0));
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = body;
      ctx.fill();

      // Shockwave ring.
      const ringR = b.radiusY * (1 + 0.9 * ease);
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(1.5, b.radiusX * 0.2 * (1 - expandT));
      ctx.strokeStyle = this.withAlpha(this.shadeColor(b.color, 0.55), 0.95);
      ctx.beginPath();
      ctx.ellipse(0, 0, ringR * (b.radiusX / b.radiusY), ringR, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Bright flash at the instant of the pop. (Plain blending: additive
      // 'lighter' is several times slower in WebKit, and a near-white flash
      // reads the same.)
      if (expandT < 0.7) {
        const f = 1 - expandT / 0.7;
        ctx.globalAlpha = f * 0.9;
        const fr = b.radiusY * (1.2 + 0.5 * ease);
        const flash = ctx.createRadialGradient(0, 0, 0, 0, 0, fr);
        flash.addColorStop(0, 'rgba(255, 255, 240, 1)');
        flash.addColorStop(0.35, this.withAlpha(this.shadeColor(b.color, 0.5), 0.6));
        flash.addColorStop(1, this.withAlpha(b.color, 0));
        ctx.fillStyle = flash;
        ctx.fillRect(-fr, -fr, fr * 2, fr * 2);
      }
      ctx.restore();
    }

    if (!this.poppedSeen.has(b)) {
      this.poppedSeen.add(b);
      this.spawnPopFx(b);
    }

    // Particles — star balloons get star-shaped
    if (b.specialType === 'star') {
      this.drawStarParticles(b.particles);
    } else {
      this.drawParticles(b.particles, Math.max(1, b.radiusX / 24));
    }

    // Animal silhouette floating up
    if (b.specialType?.startsWith('animal-') && t < 1) {
      this.drawAnimalSilhouette(b, t);
    }
  }

  private drawStarParticles(particles: Particle[]): void {
    const ctx = this.ctx;
    for (const p of particles) {
      if (p.age >= PARTICLE_LIFETIME) continue;
      const alpha = 1 - p.age / PARTICLE_LIFETIME;
      const twinkle = 0.5 + 0.5 * Math.sin(p.age * 12);
      ctx.save();
      ctx.globalAlpha = alpha * twinkle;
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10 - Math.PI / 2;
        const r = i % 2 === 0 ? p.radius : p.radius * 0.45;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#FFD700';
      ctx.fill();
      ctx.restore();
    }
  }

  private drawAnimalSilhouette(b: Balloon, progress: number): void {
    const ctx = this.ctx;
    const floatY = b.y - progress * 150;
    const alpha = 1 - progress;
    const scale = 1 + progress * 0.3;
    ctx.save();
    ctx.globalAlpha = alpha * 0.6;
    ctx.translate(b.x, floatY);
    ctx.scale(scale, scale);
    const rx = b.radiusX;
    const ry = b.radiusY;
    this.drawAnimalFace(b.specialType!, rx, ry);
    ctx.restore();
  }

  private drawParticles(particles: Particle[], scale: number = 1): void {
    const ctx = this.ctx;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.age >= PARTICLE_LIFETIME) continue;
      const life = p.age / PARTICLE_LIFETIME;
      // Stay solid and shrink away (fading translucent shards read as grey smudges).
      const alpha = life < 0.8 ? 1 : 1 - (life - 0.8) / 0.2;
      const r = p.radius * scale * (1.25 - life * 0.75);
      ctx.save();
      // Soft glow so the burst reads as lit (plain blending — see the pop flash).
      ctx.globalAlpha = alpha * 0.35;
      const hr = r * 2.4;
      const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, hr);
      halo.addColorStop(0, this.withAlpha(this.shadeColor(p.color, 0.6), 0.9));
      halo.addColorStop(1, this.withAlpha(p.color, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(p.x - hr, p.y - hr, hr * 2, hr * 2);

      // Tumbling curved latex shards (a big one plus a trailing scrap), lit on
      // their outer face.
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = alpha;
      const spin = (i % 2 ? 1 : -1) * (7 + (i % 3) * 3);
      const heading = Math.atan2(p.vy, p.vx);
      const shardAt = (sx: number, sy: number, sr: number, rot: number) => {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        const flip = Math.cos(rot * 0.9);
        const inner = flip < 0; // tumbling: show the matte inside of the latex
        ctx.scale(1, (inner ? -1 : 1) * (0.3 + 0.7 * Math.abs(flip))); // flutter
        // Chunky rounded latex petal with one soft torn notch (friendly, not spiky).
        ctx.beginPath();
        ctx.moveTo(-sr * 1.0, sr * 0.1);
        ctx.bezierCurveTo(-sr * 0.95, -sr * 0.85, sr * 0.85, -sr * 0.95, sr * 1.05, -sr * 0.05);
        ctx.bezierCurveTo(sr * 0.75, sr * 0.3, sr * 0.3, sr * 0.1, sr * 0.05, sr * 0.38);
        ctx.quadraticCurveTo(-sr * 0.55, sr * 0.62, -sr * 1.0, sr * 0.1);
        ctx.closePath();
        const shard = ctx.createLinearGradient(0, -sr * 0.9, 0, sr * 0.45);
        if (inner) {
          shard.addColorStop(0, this.shadeColor(p.color, -0.18));
          shard.addColorStop(1, this.shadeColor(p.color, -0.42));
        } else {
          shard.addColorStop(0, this.shadeColor(p.color, 0.45));
          shard.addColorStop(0.45, p.color);
          shard.addColorStop(1, this.shadeColor(p.color, -0.3));
        }
        ctx.fillStyle = shard;
        ctx.fill();
        ctx.strokeStyle = this.shadeColor(p.color, -0.45);
        ctx.lineWidth = Math.max(0.8, sr * 0.06);
        ctx.stroke();
        if (!inner) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
          ctx.beginPath();
          ctx.ellipse(-sr * 0.2, -sr * 0.45, sr * 0.28, sr * 0.08, -0.25, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = this.withAlpha(this.shadeColor(p.color, inner ? 0.1 : 0.6), 0.8);
        ctx.lineWidth = Math.max(0.8, sr * 0.08);
        ctx.beginPath();
        ctx.moveTo(-sr * 0.85, -sr * 0.15);
        ctx.bezierCurveTo(-sr * 0.75, -sr * 0.72, sr * 0.62, -sr * 0.8, sr * 0.9, -sr * 0.12);
        ctx.stroke();
        ctx.restore();
      };
      const big = r * (1.2 + 0.5 * ((i * 7) % 5) / 4); // 1.2–1.7× size variety
      shardAt(p.x, p.y, big, heading + p.age * spin);
      shardAt(p.x - p.vx * 0.07, p.y - p.vy * 0.07 + 6, big * 0.55, heading + 1.7 - p.age * spin * 1.3);
      // Confetti fleck drifting off to the side of each shard.
      const side = (i % 2 ? 1 : -1) * p.age * 60 * scale;
      const fx = p.x - (p.vy / 200) * side;
      const fy = p.y + (p.vx / 200) * side + p.age * p.age * 120;
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(fx, fy);
      ctx.rotate(p.age * spin * 1.5);
      ctx.fillStyle = i % 3 === 1 ? '#FFFFFF' : this.shadeColor(p.color, 0.3);
      ctx.fillRect(-r * 0.45, -r * 0.22, r * 0.9, r * 0.44);
      ctx.restore();

      // Every third fragment trails a twinkling sparkle.
      if (i % 3 === 0 && life < 0.8) {
        const tw = Math.max(0, Math.sin(p.age * 20 + i));
        const sx = p.x - p.vx * 0.04;
        const sy = p.y - p.vy * 0.04;
        const sr = r * (0.6 + 0.6 * tw);
        ctx.save();
        ctx.globalAlpha = alpha * (0.4 + 0.6 * tw);
        ctx.fillStyle = '#FFFBEA';
        ctx.beginPath();
        ctx.moveTo(sx, sy - sr * 1.6);
        ctx.quadraticCurveTo(sx, sy, sx + sr * 1.6, sy);
        ctx.quadraticCurveTo(sx, sy, sx, sy + sr * 1.6);
        ctx.quadraticCurveTo(sx, sy, sx - sr * 1.6, sy);
        ctx.quadraticCurveTo(sx, sy, sx, sy - sr * 1.6);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  drawSurpriseEventBelow(event: ActiveEvent, width: number, height: number): void {
    switch (event.type) {
      case 'rainbow': this.drawRainbow(event, width, height); break;
      case 'confetti': this.drawConfetti(event); break;
      case 'starburst': this.drawStarBurst(event); break;
    }
  }

  drawSurpriseEventAbove(event: ActiveEvent): void {
    if (event.type === 'bubbles' && event.bubbles) {
      this.drawBubbles(event.bubbles, event.age, event.duration);
    }
  }

  private drawRainbow(event: ActiveEvent, width: number, height: number): void {
    const ctx = this.ctx;
    const t = event.age / RAINBOW_DURATION;
    let alpha: number;
    if (t < 0.3) alpha = t / 0.3;
    else if (t < 0.7) alpha = 1;
    else alpha = 1 - (t - 0.7) / 0.3;
    const cx = width / 2;
    const cy = height * 0.6;
    const outer = Math.min(width, height) * 0.42;
    // The arc paints itself in from the left as it appears.
    const sweep = Math.min(1, t / 0.3);
    const art = this.rainbowArt(outer);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (sweep < 1) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, outer * 1.2, Math.PI, Math.PI + Math.PI * sweep);
      ctx.closePath();
      ctx.clip();
    }
    if (art) {
      ctx.drawImage(art.canvas, cx - art.half, cy - art.half, art.half * 2, art.half);
    } else {
      this.paintRainbowBand(ctx, cx, cy, outer, 0.6);
    }
    ctx.restore();
  }

  private rainbowCache: { outer: number; canvas: HTMLCanvasElement; half: number } | null = null;

  // Pre-rendered band + halo with legs feathered out by an alpha mask (no seams).
  private rainbowArt(outer: number): { canvas: HTMLCanvasElement; half: number } | null {
    if (typeof document === 'undefined') return null;
    if (this.rainbowCache && this.rainbowCache.outer === outer) return this.rainbowCache;
    const scale = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    const half = outer * 1.15;
    const c = document.createElement('canvas');
    c.width = Math.ceil(half * 2 * scale);
    c.height = Math.ceil(half * scale);
    const g = c.getContext('2d');
    if (!g) return null;
    g.scale(scale, scale);
    this.paintRainbowBand(g, half, half, outer, 0.62);
    g.globalCompositeOperation = 'destination-out';
    const fade = g.createLinearGradient(0, half * 0.5, 0, half);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = fade;
    g.fillRect(0, 0, half * 2, half);
    this.rainbowCache = { outer, canvas: c, half };
    return this.rainbowCache;
  }

  private paintRainbowBand(g: CanvasRenderingContext2D, cx: number, cy: number, outer: number, bandAlpha: number): void {
    const inner = outer * 0.72;
    const band = g.createRadialGradient(cx, cy, inner, cx, cy, outer);
    const cols = RAINBOW_GRADIENT_COLORS.slice().reverse(); // violet inside, red outside
    band.addColorStop(0, this.withAlpha(cols[0], 0));
    cols.forEach((c, i) => band.addColorStop(0.1 + (i / (cols.length - 1)) * 0.8, c));
    band.addColorStop(1, this.withAlpha(cols[cols.length - 1], 0));
    g.save();
    g.globalAlpha = bandAlpha;
    g.fillStyle = band;
    g.beginPath();
    g.arc(cx, cy, outer, Math.PI, 0);
    g.arc(cx, cy, inner, 0, Math.PI, true);
    g.closePath();
    g.fill();
    // Faint luminous halo hugging the band.
    g.globalAlpha = 0.3;
    g.globalCompositeOperation = 'lighter';
    const glow = g.createRadialGradient(cx, cy, inner * 0.9, cx, cy, outer * 1.1);
    glow.addColorStop(0, 'rgba(255,255,255,0)');
    glow.addColorStop(0.5, 'rgba(255,250,235,0.35)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(cx, cy, outer * 1.1, Math.PI, 0);
    g.arc(cx, cy, inner * 0.9, 0, Math.PI, true);
    g.closePath();
    g.fill();
    g.restore();
  }

  private drawConfetti(event: ActiveEvent): void {
    if (!event.confetti) return;
    const ctx = this.ctx;
    for (const c of event.confetti) {
      const alpha = 1 - c.age / CONFETTI_DURATION;
      if (alpha <= 0) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rotation);
      ctx.fillStyle = c.color;
      ctx.fillRect(-CONFETTI_WIDTH / 2, -CONFETTI_HEIGHT / 2, CONFETTI_WIDTH, CONFETTI_HEIGHT);
      ctx.restore();
    }
  }

  private drawStarBurst(event: ActiveEvent): void {
    if (!event.stars) return;
    const ctx = this.ctx;
    for (const s of event.stars) {
      const alpha = 1 - s.age / STARBURST_DURATION;
      if (alpha <= 0) continue;
      const twinkle = 0.5 + 0.5 * Math.sin(s.age * 12);
      ctx.save();
      ctx.globalAlpha = alpha * twinkle;
      ctx.translate(s.x, s.y);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10 - Math.PI / 2;
        const r = i % 2 === 0 ? s.size : s.size * 0.45;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#FFD700';
      ctx.fill();
      ctx.restore();
    }
  }

  private drawBubbles(bubbles: Bubble[], eventAge: number, duration: number): void {
    const ctx = this.ctx;
    for (const b of bubbles) {
      if (b.popped) {
        if (b.popAge < 0.3) {
          const splashAlpha = 1 - b.popAge / 0.3;
          const splashR = b.radius * (1 + b.popAge * 3);
          ctx.save();
          ctx.globalAlpha = splashAlpha * 0.4;
          ctx.beginPath();
          ctx.arc(b.x, b.y, splashR, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(150, 200, 255, 1)';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }
        continue;
      }
      const alpha = Math.min(1, 1 - (eventAge - duration + 0.5) / 0.5);
      if (alpha <= 0) continue;
      // Soap film: nearly clear body, iridescent rim, crisp specular crescent.
      const R = b.radius;
      ctx.save();
      ctx.globalAlpha = alpha;
      const film = ctx.createRadialGradient(b.x, b.y, R * 0.55, b.x, b.y, R);
      film.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
      film.addColorStop(0.8, 'rgba(200, 230, 255, 0.10)');
      film.addColorStop(1, 'rgba(255, 255, 255, 0.28)');
      ctx.fillStyle = film;
      ctx.beginPath();
      ctx.arc(b.x, b.y, R, 0, Math.PI * 2);
      ctx.fill();
      const swirl = eventAge * 0.8 + b.x * 0.01;
      const hues = ['rgba(120, 230, 255, 0.6)', 'rgba(255, 140, 230, 0.55)', 'rgba(255, 236, 120, 0.55)', 'rgba(140, 255, 190, 0.5)'];
      ctx.lineWidth = Math.max(1.5, R * 0.06);
      for (let k = 0; k < hues.length; k++) {
        const a0 = swirl + (k / hues.length) * Math.PI * 2;
        ctx.strokeStyle = hues[k];
        ctx.beginPath();
        ctx.arc(b.x, b.y, R * 0.97, a0, a0 + (Math.PI * 2) / hues.length + 0.05);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = Math.max(1.5, R * 0.08);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(b.x, b.y, R * 0.78, Math.PI * 1.1, Math.PI * 1.45);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.arc(b.x + R * 0.45, b.y + R * 0.45, R * 0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ── Helicopter, darts, spawn button ────────────────────────────────────────

  drawDarts(darts: Dart[]): void {
    const ctx = this.ctx;
    for (const d of darts) {
      const len = Math.hypot(d.vx, d.vy) || 1;
      const ux = d.vx / len;
      const uy = d.vy / len;
      const angle = Math.atan2(uy, ux);
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(angle);
      const L = DART_LENGTH;
      const W = DART_WIDTH;
      // Speed streak.
      const streak = ctx.createLinearGradient(-L * 2.6, 0, -L, 0);
      streak.addColorStop(0, 'rgba(255, 255, 255, 0)');
      streak.addColorStop(1, 'rgba(255, 255, 255, 0.7)');
      ctx.fillStyle = streak;
      ctx.fillRect(-L * 2.6, -W * 0.35, L * 1.6, W * 0.7);
      // Fletching: two bright feathers.
      ctx.fillStyle = '#FFC928';
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-L * 0.55, 0);
        ctx.quadraticCurveTo(-L * 0.9, sgn * W * 1.6, -L * 1.15, sgn * W * 1.3);
        ctx.lineTo(-L * 0.95, 0);
        ctx.closePath();
        ctx.fill();
      }
      // Foam body with a soft cylindrical shade.
      const fb = ctx.createLinearGradient(0, -W * 0.6, 0, W * 0.6);
      fb.addColorStop(0, '#7CC4FF');
      fb.addColorStop(0.5, '#3C8EF0');
      fb.addColorStop(1, '#2058B8');
      ctx.fillStyle = fb;
      this.roundedRectPath(-L, -W * 0.6, L * 1.45, W * 1.2, W * 0.6);
      ctx.fill();
      // Rubber tip.
      const tip = ctx.createRadialGradient(L * 0.5, -W * 0.25, 0, L * 0.55, 0, W);
      tip.addColorStop(0, '#FFB59E');
      tip.addColorStop(1, DART_TIP_COLOR);
      ctx.fillStyle = tip;
      ctx.beginPath();
      ctx.arc(L * 0.55, 0, W * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fillRect(-L * 0.85, -W * 0.38, L * 1.1, W * 0.2);
      ctx.restore();
    }
  }

  drawHelicopter(heli: HelicopterManager): void {
    this.drawHelicopterShape(heli.x, heli.displayY, heli.size, heli.rotorAngle, heli.alpha, heli.tilt);
  }

  // Side-view helicopter: nose to the right, tail to the left.
  private drawHelicopterShape(cx: number, cy: number, size: number, rotorAngle: number, alpha: number, tilt = 0): void {
    if (alpha <= 0) return;
    const ctx = this.ctx;
    const s = size;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    if (tilt !== 0) ctx.rotate(tilt);

    // Tail boom with a shaded underside.
    ctx.fillStyle = HELICOPTER_BODY_COLOR;
    ctx.beginPath();
    ctx.moveTo(-s * 0.08, -s * 0.07);
    ctx.lineTo(-s * 0.46, -s * 0.03);
    ctx.lineTo(-s * 0.46, s * 0.04);
    ctx.lineTo(-s * 0.08, s * 0.09);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = HELICOPTER_BODY_DARK;
    ctx.beginPath();
    ctx.moveTo(-s * 0.08, s * 0.045);
    ctx.lineTo(-s * 0.46, s * 0.015);
    ctx.lineTo(-s * 0.46, s * 0.04);
    ctx.lineTo(-s * 0.08, s * 0.09);
    ctx.closePath();
    ctx.fill();

    // Tail fin (vertical stabiliser): a swept fin rising off the boom end, with
    // an accent band across its tip.
    const finPath = (): void => {
      ctx.beginPath();
      ctx.moveTo(-s * 0.35, -s * 0.04);
      ctx.lineTo(-s * 0.435, -s * 0.165);
      ctx.quadraticCurveTo(-s * 0.45, -s * 0.185, -s * 0.475, -s * 0.18);
      ctx.lineTo(-s * 0.5, -s * 0.17);
      ctx.lineTo(-s * 0.48, -s * 0.02);
      ctx.closePath();
    };
    ctx.fillStyle = HELICOPTER_BODY_COLOR;
    finPath();
    ctx.fill();
    ctx.save();
    finPath();
    ctx.clip();
    ctx.fillStyle = HELICOPTER_ACCENT_COLOR;
    ctx.fillRect(-s * 0.52, -s * 0.2, s * 0.2, s * 0.055);
    ctx.restore();
    // Rounded cap on the boom end.
    ctx.fillStyle = HELICOPTER_BODY_COLOR;
    ctx.beginPath();
    ctx.arc(-s * 0.46, s * 0.005, s * 0.035, Math.PI * 0.5, Math.PI * 1.5);
    ctx.fill();

    // Skids
    ctx.strokeStyle = HELICOPTER_SKID_COLOR;
    ctx.lineWidth = Math.max(2, s * 0.025);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.16, s * 0.3);
    ctx.lineTo(s * 0.24, s * 0.3);
    ctx.moveTo(-s * 0.06, s * 0.18);
    ctx.lineTo(-s * 0.09, s * 0.3);
    ctx.moveTo(s * 0.14, s * 0.18);
    ctx.lineTo(s * 0.16, s * 0.3);
    ctx.stroke();

    // Cabin body with a shaded belly and a top sheen for roundness.
    ctx.beginPath();
    ctx.ellipse(s * 0.05, 0, s * 0.27, s * 0.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = HELICOPTER_BODY_COLOR;
    ctx.fill();
    ctx.fillStyle = HELICOPTER_BODY_DARK;
    ctx.beginPath();
    ctx.ellipse(s * 0.05, 0, s * 0.27, s * 0.2, 0, Math.PI * 0.18, Math.PI * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = this.shadeColor(HELICOPTER_BODY_COLOR, 0.28);
    ctx.beginPath();
    ctx.ellipse(s * 0.02, -s * 0.12, s * 0.16, s * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();

    // Accent cheat-line running from the cabin down the boom.
    ctx.strokeStyle = HELICOPTER_ACCENT_COLOR;
    ctx.lineWidth = Math.max(2, s * 0.026);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s * 0.02, s * 0.026);
    ctx.lineTo(-s * 0.4, s * 0.003);
    ctx.stroke();

    // Cockpit window with a glare glint.
    ctx.beginPath();
    ctx.ellipse(s * 0.15, -s * 0.01, s * 0.1, s * 0.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = HELICOPTER_WINDOW_COLOR;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.ellipse(s * 0.12, -s * 0.045, s * 0.032, s * 0.02, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Mast
    ctx.strokeStyle = HELICOPTER_ROTOR_COLOR;
    ctx.lineWidth = Math.max(2, s * 0.03);
    ctx.beginPath();
    ctx.moveTo(s * 0.05, -s * 0.18);
    ctx.lineTo(s * 0.05, -s * 0.26);
    ctx.stroke();

    // Main rotor (edge-on bar) with spinning shimmer + slight wobble
    const rotorSpan = s * 0.5;
    const wob = Math.sin(rotorAngle) * s * 0.012;
    ctx.save();
    ctx.translate(s * 0.05, -s * 0.27 + wob);
    // Blurred blade disc seen nearly edge-on: soft lens with darker rim streaks.
    const disc = ctx.createRadialGradient(0, 0, 0, 0, 0, rotorSpan);
    disc.addColorStop(0, 'rgba(70, 80, 100, 0.5)');
    disc.addColorStop(0.7, 'rgba(70, 80, 100, 0.22)');
    disc.addColorStop(1, 'rgba(70, 80, 100, 0)');
    ctx.save();
    ctx.scale(1, 0.09);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(0, 0, rotorSpan, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = alpha * 0.55;
    ctx.strokeStyle = 'rgba(60, 68, 86, 0.8)';
    ctx.lineWidth = Math.max(1, s * 0.008);
    for (const k of [0.55, 0.85]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, rotorSpan * k, rotorSpan * k * 0.09, 0, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
    }
    // One blade momentarily caught by the eye.
    const bl = Math.cos(rotorAngle);
    ctx.globalAlpha = alpha * 0.9;
    ctx.fillStyle = HELICOPTER_ROTOR_COLOR;
    ctx.beginPath();
    ctx.ellipse(bl * rotorSpan * 0.5, 0, Math.abs(bl) * rotorSpan * 0.5 + s * 0.01, s * 0.012, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rotor hub.
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#4A5163';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.04, s * 0.022, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha * 0.7;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(Math.cos(rotorAngle) * rotorSpan * 0.75, 0, s * 0.05, s * 0.02, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Tail rotor (spinning disc, seen face-on from the side), hubbed on the fin.
    ctx.save();
    ctx.translate(-s * 0.465, -s * 0.085);
    const tr = s * 0.07;
    ctx.globalAlpha = alpha * 0.25;
    ctx.fillStyle = HELICOPTER_ROTOR_COLOR;
    ctx.beginPath();
    ctx.arc(0, 0, tr, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = HELICOPTER_ROTOR_COLOR;
    ctx.lineWidth = Math.max(1.5, s * 0.018);
    ctx.beginPath();
    ctx.moveTo(-Math.cos(rotorAngle) * tr, -Math.sin(rotorAngle) * tr);
    ctx.lineTo(Math.cos(rotorAngle) * tr, Math.sin(rotorAngle) * tr);
    ctx.stroke();
    ctx.fillStyle = '#4A5163';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.016, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  drawHelicopterButton(heli: HelicopterManager): void {
    if (heli.isActive) return; // helicopter is out — no button
    const ctx = this.ctx;
    const cx = heli.buttonX;
    const cy = heli.buttonY;
    const r = heli.buttonRadius;
    const available = heli.isAvailable;

    // Invite-to-tap pulse glow when available
    if (available) {
      const pulse = heli.buttonPulse;
      this.paintButtonHalo(cx, cy, r, pulse);
    }

    // Button disc
    this.paintButtonDisc(cx, cy, r, available, HELICOPTER_BODY_COLOR);

    // Helicopter icon inside (dimmed during cooldown)
    this.drawHelicopterShape(cx, cy + r * 0.05, r * 1.4, heli.rotorAngle, available ? 1 : 0.4);

    // Cooldown loading ring
    if (!available) {
      const progress = heli.cooldownProgress;
      ctx.save();
      ctx.lineWidth = Math.max(3, r * 0.12);
      ctx.lineCap = 'round';
      ctx.strokeStyle = HELICOPTER_BODY_COLOR;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ── Plane, missiles, spawn button ──────────────────────────────────────────

  drawMissiles(missiles: Missile[]): void {
    const ctx = this.ctx;
    for (const m of missiles) {
      const angle = Math.atan2(m.vy, m.vx); // atan2 is scale-invariant
      const L = MISSILE_LENGTH;
      const W = MISSILE_WIDTH;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(angle);

      // Puffy smoke trail, then a glowing flame.
      const flick = 0.6 + 0.4 * Math.sin(m.age * 40);
      for (let k = 4; k >= 1; k--) {
        const px = -L * (0.9 + k * 0.55);
        const pr = W * (0.35 + k * 0.16);
        ctx.globalAlpha = 0.45 - k * 0.08;
        const sg = ctx.createRadialGradient(px, -pr * 0.3, pr * 0.1, px, 0, pr);
        sg.addColorStop(0, '#FFFFFF');
        sg.addColorStop(1, 'rgba(220, 228, 240, 0)');
        ctx.fillStyle = sg;
        ctx.fillRect(px - pr, -pr, pr * 2, pr * 2);
      }
      ctx.globalAlpha = 1;
      const fl = ctx.createRadialGradient(-L * 0.75, 0, 0, -L * 0.75, 0, L * 0.75 * flick + W * 0.3);
      fl.addColorStop(0, '#FFF7C2');
      fl.addColorStop(0.4, MISSILE_FLAME_COLOR);
      fl.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = fl;
      ctx.beginPath();
      ctx.moveTo(-L * 0.7, -W * 0.38);
      ctx.quadraticCurveTo(-L * 0.9 - L * 0.6 * flick, 0, -L * 0.7, W * 0.38);
      ctx.closePath();
      ctx.fill();

      // Fins (behind the body): bright toy blue.
      ctx.fillStyle = '#3C8EF0';
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-L * 0.35, sgn * W * 0.45);
        ctx.quadraticCurveTo(-L * 0.7, sgn * W * 1.15, -L * 0.82, sgn * W * 1.05);
        ctx.lineTo(-L * 0.7, sgn * W * 0.4);
        ctx.closePath();
        ctx.fill();
      }
      // Body: a rounded cream capsule with a cylindrical sheen.
      const body = ctx.createLinearGradient(0, -W / 2, 0, W / 2);
      body.addColorStop(0, '#FFFFFF');
      body.addColorStop(0.45, '#F3F0E6');
      body.addColorStop(1, '#B9B4A6');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-L * 0.7, -W / 2);
      ctx.lineTo(L * 0.35, -W / 2);
      ctx.quadraticCurveTo(L * 1.05, -W * 0.3, L, 0);
      ctx.quadraticCurveTo(L * 1.05, W * 0.3, L * 0.35, W / 2);
      ctx.lineTo(-L * 0.7, W / 2);
      ctx.arc(-L * 0.7, 0, W / 2, Math.PI / 2, -Math.PI / 2);
      ctx.closePath();
      ctx.fill();
      // Red nose cap + candy stripe.
      ctx.save();
      ctx.clip();
      ctx.fillStyle = MISSILE_NOSE_COLOR;
      ctx.fillRect(L * 0.5, -W, L, W * 2);
      ctx.fillRect(-L * 0.2, -W, L * 0.18, W * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(-L * 0.7, -W * 0.38, L * 1.5, W * 0.16);
      ctx.restore();
      // Porthole.
      ctx.fillStyle = '#3C8EF0';
      ctx.beginPath();
      ctx.arc(L * 0.18, 0, W * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(L * 0.15, -W * 0.07, W * 0.07, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  drawPlane(plane: PlaneManager): void {
    this.drawPlaneShape(
      plane.x, plane.y, plane.size, plane.heading, plane.propAngle, plane.alpha, DEFAULT_PLANE_PALETTE, plane.roll,
    );
  }

  // Side-view plane drawn nose-to-the-right, then rotated to its heading. When it
  // banks left we mirror vertically so it stays upright rather than belly-up.
  private drawPlaneShape(
    cx: number,
    cy: number,
    size: number,
    heading: number,
    propAngle: number,
    alpha: number,
    palette: PlanePalette = DEFAULT_PLANE_PALETTE,
    roll: number = Math.cos(heading) < 0 ? -1 : 1,
  ): void {
    if (alpha <= 0) return;
    const ctx = this.ctx;
    const s = size;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(heading);
    // Roll: ±1 keeps it upright facing right/left; in between it rolls through
    // edge-on (never fully flat, so it doesn't vanish).
    ctx.scale(1, planeRollScale(roll));

    const lw = Math.max(1.5, s * 0.012);

    // Tail fin (vertical stabiliser): tall & swept, unmistakably the BACK.
    ctx.fillStyle = palette.body;
    ctx.beginPath();
    ctx.moveTo(-s * 0.22, -s * 0.05);
    ctx.lineTo(-s * 0.40, -s * 0.30);
    ctx.quadraticCurveTo(-s * 0.435, -s * 0.34, -s * 0.45, -s * 0.295);
    ctx.quadraticCurveTo(-s * 0.45, -s * 0.16, -s * 0.36, -s * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.moveTo(-s * 0.395, -s * 0.255);
    ctx.lineTo(-s * 0.435, -s * 0.295);
    ctx.quadraticCurveTo(-s * 0.45, -s * 0.225, -s * 0.40, -s * 0.18);
    ctx.closePath();
    ctx.fill();

    // Fuselage: rounded nose -> smooth taper to a slim tail (NOT an ellipse).
    ctx.fillStyle = palette.body;
    ctx.beginPath();
    ctx.moveTo(s * 0.41, -s * 0.005);
    ctx.quadraticCurveTo(s * 0.41, -s * 0.135, s * 0.20, -s * 0.135);
    ctx.quadraticCurveTo(-s * 0.06, -s * 0.145, -s * 0.42, -s * 0.035);
    ctx.quadraticCurveTo(-s * 0.47, 0, -s * 0.42, s * 0.05);
    ctx.quadraticCurveTo(-s * 0.10, s * 0.155, s * 0.18, s * 0.15);
    ctx.quadraticCurveTo(s * 0.41, s * 0.14, s * 0.41, -s * 0.005);
    ctx.closePath();
    ctx.fill();

    // Belly shading for depth.
    ctx.fillStyle = palette.wing;
    ctx.beginPath();
    ctx.moveTo(s * 0.36, s * 0.085);
    ctx.quadraticCurveTo(-s * 0.06, s * 0.155, -s * 0.42, s * 0.05);
    ctx.quadraticCurveTo(-s * 0.28, s * 0.10, -s * 0.04, s * 0.115);
    ctx.quadraticCurveTo(s * 0.18, s * 0.115, s * 0.36, s * 0.05);
    ctx.closePath();
    ctx.fill();

    // Main wing: a bold slab projecting down-and-back below the belly.
    ctx.fillStyle = palette.wing;
    ctx.beginPath();
    ctx.moveTo(s * 0.10, s * 0.085);
    ctx.lineTo(s * 0.02, s * 0.255);
    ctx.lineTo(-s * 0.18, s * 0.255);
    ctx.quadraticCurveTo(-s * 0.24, s * 0.235, -s * 0.16, s * 0.10);
    ctx.closePath();
    ctx.fill();
    // Lit leading edge so the slab reads as a wing, not a flap of fuselage.
    ctx.strokeStyle = this.shadeColor(palette.body, 0.25);
    ctx.lineWidth = Math.max(1, s * 0.014);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s * 0.085, s * 0.115);
    ctx.lineTo(s * 0.025, s * 0.235);
    ctx.stroke();

    // Horizontal tailplane: the near-side stabiliser, a small swept slab under the fin.
    ctx.fillStyle = palette.wing;
    ctx.beginPath();
    ctx.moveTo(-s * 0.27, s * 0.025);
    ctx.lineTo(-s * 0.44, s * 0.005);
    ctx.quadraticCurveTo(-s * 0.49, s * 0.01, -s * 0.47, s * 0.045);
    ctx.lineTo(-s * 0.30, s * 0.06);
    ctx.closePath();
    ctx.fill();

    // Accent cheat-line along the upper fuselage.
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = Math.max(2, s * 0.03);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s * 0.33, -s * 0.015);
    ctx.quadraticCurveTo(-s * 0.04, -s * 0.0, -s * 0.36, -s * 0.012);
    ctx.stroke();

    // Cockpit canopy: two cheerful windows on the nose shoulder.
    ctx.fillStyle = palette.window;
    ctx.beginPath();
    ctx.moveTo(s * 0.06, -s * 0.10);
    ctx.quadraticCurveTo(s * 0.20, -s * 0.155, s * 0.29, -s * 0.075);
    ctx.lineTo(s * 0.27, -s * 0.06);
    ctx.lineTo(s * 0.05, -s * 0.07);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = palette.wing;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(s * 0.165, -s * 0.135);
    ctx.lineTo(s * 0.155, -s * 0.065);
    ctx.stroke();

    // Fixed landing-gear hint: a single wheel on a strut under the belly.
    ctx.strokeStyle = palette.prop;
    ctx.lineWidth = Math.max(1.5, s * 0.022);
    ctx.beginPath();
    ctx.moveTo(s * 0.22, s * 0.12);
    ctx.lineTo(s * 0.245, s * 0.215);
    ctx.stroke();
    ctx.fillStyle = palette.prop;
    ctx.beginPath();
    ctx.arc(s * 0.25, s * 0.235, s * 0.028, 0, Math.PI * 2);
    ctx.fill();

    // Nose spinner + spinning two-blade propeller (animated via propAngle).
    ctx.save();
    ctx.translate(s * 0.41, 0);
    const a0 = ctx.globalAlpha;
    ctx.globalAlpha = a0 * 0.15;
    ctx.fillStyle = palette.prop;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.028, s * 0.21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = a0;
    const blade = s * 0.215 * Math.abs(Math.cos(propAngle));
    const tip = Math.max(s * 0.012, s * 0.024 * Math.abs(Math.cos(propAngle)));
    ctx.fillStyle = palette.prop;
    ctx.beginPath();
    ctx.moveTo(-s * 0.013, 0);
    ctx.quadraticCurveTo(-tip, -blade * 0.6, 0, -blade);
    ctx.quadraticCurveTo(tip, -blade * 0.6, s * 0.013, 0);
    ctx.quadraticCurveTo(tip, blade * 0.6, 0, blade);
    ctx.quadraticCurveTo(-tip, blade * 0.6, -s * 0.013, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.prop;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.022, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  drawPlaneButton(plane: PlaneManager): void {
    if (plane.isActive) return; // plane is out — no button
    const ctx = this.ctx;
    const cx = plane.buttonX;
    const cy = plane.buttonY;
    const r = plane.buttonRadius;
    const available = plane.isAvailable;

    // Invite-to-tap pulse glow when available.
    if (available) {
      const pulse = plane.buttonPulse;
      this.paintButtonHalo(cx, cy, r, pulse);
    }

    // Button disc.
    this.paintButtonDisc(cx, cy, r, available, PLANE_BODY_COLOR);

    // Plane icon inside (dimmed during cooldown), nose pointing up-right.
    this.drawPlaneShape(cx, cy, r * 1.5, -0.35, plane.propAngle, available ? 1 : 0.4);

    // Cooldown loading ring.
    if (!available) {
      const progress = plane.cooldownProgress;
      ctx.save();
      ctx.lineWidth = Math.max(3, r * 0.12);
      ctx.lineCap = 'round';
      ctx.strokeStyle = PLANE_BODY_COLOR;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ── Bulldozer, spawn button ────────────────────────────────────────────────

  drawBulldozer(dozer: BulldozerManager): void {
    this.drawBulldozerShape(
      dozer.x, dozer.y, dozer.size, dozer.heading, dozer.trackPhase, dozer.alpha, dozer.crushing,
    );
  }

  // Build a rounded-rect path (caller fills/strokes). x,y is the top-left corner.
  private roundedRectPath(x: number, y: number, w: number, h: number, r: number): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // Shared toy tyre used by every wheeled vehicle: dark rubber with tread lugs
  // riding the rim, a coloured hub with a bright ring, rotating spokes, and a
  // centre cap with a glint. `phase` is the distance rolled in px (pass
  // facing * wheelPhase when the rig is mirrored so treads still roll the right
  // way); the wheel turns by distance / radius, so it never skids.
  private drawToyWheel(
    wx: number,
    wy: number,
    wr: number,
    phase: number,
    tire: string,
    hub: string,
    detail: string,
  ): void {
    const ctx = this.ctx;
    const spin = phase / Math.max(1, wr);
    // Tyre.
    ctx.fillStyle = tire;
    ctx.beginPath();
    ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.fill();
    // Tread lugs around the rim.
    ctx.fillStyle = detail;
    for (let a = 0; a < 8; a++) {
      const ang = (Math.PI * 2 * a) / 8 + spin;
      const tx = wx + Math.cos(ang) * wr * 0.97;
      const ty = wy + Math.sin(ang) * wr * 0.97;
      ctx.beginPath();
      ctx.arc(tx, ty, wr * 0.17, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hub with a bright trim ring.
    ctx.fillStyle = hub;
    ctx.beginPath();
    ctx.arc(wx, wy, wr * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1, wr * 0.055);
    ctx.beginPath();
    ctx.arc(wx, wy, wr * 0.53, 0, Math.PI * 2);
    ctx.stroke();
    // Spokes that turn with the wheel.
    ctx.strokeStyle = detail;
    ctx.lineWidth = Math.max(1.5, wr * 0.095);
    ctx.lineCap = 'round';
    for (let k = 0; k < 5; k++) {
      const a = spin + (k * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(a) * wr * 0.51, wy + Math.sin(a) * wr * 0.51);
      ctx.stroke();
    }
    // Centre cap + glint.
    ctx.fillStyle = detail;
    ctx.beginPath();
    ctx.arc(wx, wy, wr * 0.21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(wx - wr * 0.06, wy - wr * 0.06, wr * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shared track sprocket used by the crawler vehicles (bulldozer, excavator):
  // a dark roller with rotating spokes, a body-coloured hub and a glint.
  // `phase` is the distance the track has rolled (px).
  private drawSprocketWheel(
    wx: number,
    wy: number,
    wr: number,
    phase: number,
    roller: string,
    spoke: string,
    hub: string,
  ): void {
    const ctx = this.ctx;
    // Road wheel: dark roller, recessed steel rim, solid body-coloured hub
    // with three turning bolts (reads as a wheel, never a fan).
    ctx.fillStyle = roller;
    ctx.beginPath();
    ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = spoke;
    ctx.beginPath();
    ctx.arc(wx, wy, wr * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = roller;
    ctx.beginPath();
    ctx.arc(wx, wy, wr * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hub;
    ctx.beginPath();
    ctx.arc(wx, wy, wr * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = spoke;
    for (let k = 0; k < 3; k++) {
      const a = phase / Math.max(1, wr) + (k * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(wx + Math.cos(a) * wr * 0.3, wy + Math.sin(a) * wr * 0.3, Math.max(0.8, wr * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.arc(wx - wr * 0.09, wy - wr * 0.09, wr * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }

  // Side-view bulldozer drawn nose/blade-to-the-right, then rotated to its
  // heading. When it drives left we mirror vertically so it stays upright (same
  // trick the plane uses) rather than flipping belly-up.
  private drawBulldozerShape(
    cx: number,
    cy: number,
    size: number,
    heading: number,
    trackPhase: number,
    alpha: number,
    crushing: boolean,
  ): void {
    if (alpha <= 0) return;
    const ctx = this.ctx;
    const s = size;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(heading);
    if (Math.cos(heading) < 0) ctx.scale(1, -1);

    // ── Tracks (dark stadium frame + wheels) ──
    const trackTop = 0.10 * s;
    const trackBot = 0.345 * s;
    const trackL = -0.32 * s;
    const trackR = 0.24 * s;
    const trackCy = (trackTop + trackBot) / 2;
    const trackRad = (trackBot - trackTop) / 2;
    ctx.fillStyle = BULLDOZER_TRACK_COLOR;
    ctx.beginPath();
    ctx.moveTo(trackL, trackTop);
    ctx.lineTo(trackR, trackTop);
    ctx.arc(trackR, trackCy, trackRad, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(trackL, trackBot);
    ctx.arc(trackL, trackCy, trackRad, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();
    // Tread lugs along the bottom (short ticks that ride with trackPhase).
    ctx.strokeStyle = BULLDOZER_WHEEL_COLOR;
    ctx.lineWidth = Math.max(1.5, s * 0.02);
    ctx.lineCap = 'butt';
    const lugSpan = trackR - trackL;
    // The bottom run is planted on the ground, so relative to the body it slides
    // backward by exactly the distance driven.
    const lugGap = lugSpan / 7;
    const lugOff = (((-trackPhase % lugGap) + lugGap) % lugGap);
    for (let i = 0; i < 7; i++) {
      const lx = trackL + ((i * lugGap + lugOff) % lugSpan);
      ctx.beginPath();
      ctx.moveTo(lx, trackBot - s * 0.01);
      ctx.lineTo(lx, trackBot - s * 0.05);
      ctx.stroke();
    }
    this.drawSprocketWheel(-0.23 * s, trackCy, 0.115 * s, trackPhase, BULLDOZER_WHEEL_COLOR, BULLDOZER_BODY_DARK, BULLDOZER_BODY_COLOR);
    this.drawSprocketWheel(0.15 * s, trackCy, 0.10 * s, trackPhase, BULLDOZER_WHEEL_COLOR, BULLDOZER_BODY_DARK, BULLDOZER_BODY_COLOR);

    // ── Chassis body ──
    ctx.fillStyle = BULLDOZER_BODY_COLOR;
    this.roundedRectPath(-0.30 * s, -0.03 * s, 0.48 * s, 0.17 * s, 0.04 * s);
    ctx.fill();
    // Top sheen and lower shading band for roundness (matches the other rigs).
    ctx.fillStyle = this.shadeColor(BULLDOZER_BODY_COLOR, 0.22);
    this.roundedRectPath(-0.28 * s, -0.03 * s, 0.42 * s, 0.035 * s, 0.017 * s);
    ctx.fill();
    ctx.fillStyle = BULLDOZER_BODY_DARK;
    this.roundedRectPath(-0.30 * s, 0.085 * s, 0.48 * s, 0.06 * s, 0.03 * s);
    ctx.fill();

    // Engine grille louvres on the hood side.
    ctx.strokeStyle = BULLDOZER_BODY_DARK;
    ctx.lineWidth = Math.max(1, s * 0.012);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const vx = 0.02 * s + k * 0.045 * s;
      ctx.moveTo(vx, 0.005 * s);
      ctx.lineTo(vx, 0.07 * s);
    }
    ctx.stroke();

    // ── Operator cab (slanted windshield) ──
    ctx.fillStyle = BULLDOZER_CAB_COLOR;
    ctx.beginPath();
    ctx.moveTo(-0.27 * s, -0.03 * s);
    ctx.lineTo(-0.27 * s, -0.20 * s);
    ctx.lineTo(-0.20 * s, -0.235 * s);
    ctx.lineTo(-0.075 * s, -0.235 * s);
    ctx.lineTo(-0.055 * s, -0.03 * s);
    ctx.closePath();
    ctx.fill();
    // Window.
    ctx.fillStyle = BULLDOZER_WINDOW_COLOR;
    ctx.beginPath();
    ctx.moveTo(-0.235 * s, -0.055 * s);
    ctx.lineTo(-0.235 * s, -0.175 * s);
    ctx.lineTo(-0.185 * s, -0.205 * s);
    ctx.lineTo(-0.095 * s, -0.205 * s);
    ctx.lineTo(-0.08 * s, -0.055 * s);
    ctx.closePath();
    ctx.fill();
    // Diagonal glare glint on the glass (matches the other cabs).
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.moveTo(-0.19 * s, -0.19 * s);
    ctx.lineTo(-0.14 * s, -0.19 * s);
    ctx.lineTo(-0.19 * s, -0.07 * s);
    ctx.lineTo(-0.225 * s, -0.07 * s);
    ctx.closePath();
    ctx.fill();
    // ROPS roof post hint.
    ctx.strokeStyle = BULLDOZER_DETAIL_COLOR;
    ctx.lineWidth = Math.max(1.5, s * 0.018);
    ctx.beginPath();
    ctx.moveTo(-0.20 * s, -0.235 * s);
    ctx.lineTo(-0.075 * s, -0.235 * s);
    ctx.stroke();

    // ── Exhaust stack ──
    ctx.fillStyle = BULLDOZER_DETAIL_COLOR;
    ctx.fillRect(0.055 * s, -0.205 * s, 0.035 * s, 0.18 * s);
    ctx.fillRect(0.045 * s, -0.225 * s, 0.055 * s, 0.025 * s);

    // ── Push arm + blade (front) ──
    const jit = crushing ? Math.sin(performance.now() / 25) * s * 0.02 : 0;
    // Arm from the chassis out to the blade.
    ctx.strokeStyle = BULLDOZER_BLADE_DARK;
    ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.05 * s, 0.10 * s);
    ctx.lineTo(0.30 * s + jit, 0.18 * s);
    ctx.stroke();

    ctx.save();
    ctx.translate(jit, 0);
    // Steel moldboard, side profile: a straight back plate and a concave front
    // face that curls forward into a rolled top lip, ending at a cutting edge
    // level with the track bottom.
    const blade = (): void => {
      ctx.beginPath();
      ctx.moveTo(0.30 * s, -0.06 * s);
      ctx.lineTo(0.43 * s, -0.085 * s);
      ctx.quadraticCurveTo(0.33 * s, 0.13 * s, 0.44 * s, 0.345 * s);
      ctx.lineTo(0.30 * s, 0.345 * s);
      ctx.quadraticCurveTo(0.275 * s, 0.14 * s, 0.30 * s, -0.06 * s);
      ctx.closePath();
    };
    ctx.fillStyle = BULLDOZER_BLADE_COLOR;
    blade();
    ctx.fill();
    // Shade the back half so the curved front face reads as the lit side.
    ctx.save();
    blade();
    ctx.clip();
    ctx.fillStyle = BULLDOZER_BLADE_DARK;
    ctx.globalAlpha *= 0.45;
    ctx.beginPath();
    ctx.moveTo(0.26 * s, -0.1 * s);
    ctx.lineTo(0.33 * s, -0.1 * s);
    ctx.quadraticCurveTo(0.30 * s, 0.14 * s, 0.33 * s, 0.36 * s);
    ctx.lineTo(0.26 * s, 0.36 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Concave face edge.
    ctx.strokeStyle = BULLDOZER_BLADE_DARK;
    ctx.lineWidth = Math.max(1, s * 0.012);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.43 * s, -0.085 * s);
    ctx.quadraticCurveTo(0.33 * s, 0.13 * s, 0.44 * s, 0.345 * s);
    ctx.stroke();
    // Rolled top lip.
    ctx.fillStyle = BULLDOZER_BLADE_DARK;
    ctx.beginPath();
    ctx.arc(0.42 * s, -0.075 * s, 0.028 * s, 0, Math.PI * 2);
    ctx.fill();
    // Hardened cutting edge along the bottom.
    ctx.beginPath();
    ctx.moveTo(0.30 * s, 0.31 * s);
    ctx.lineTo(0.415 * s, 0.31 * s);
    ctx.lineTo(0.445 * s, 0.345 * s);
    ctx.lineTo(0.30 * s, 0.345 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  drawBulldozerButton(dozer: BulldozerManager): void {
    if (dozer.isActive) return; // bulldozer is out — no button
    const ctx = this.ctx;
    const cx = dozer.buttonX;
    const cy = dozer.buttonY;
    const r = dozer.buttonRadius;
    const available = dozer.isAvailable;

    // Invite-to-tap pulse glow when available.
    if (available) {
      const pulse = dozer.buttonPulse;
      this.paintButtonHalo(cx, cy, r, pulse);
    }

    // Button disc.
    this.paintButtonDisc(cx, cy, r, available, BULLDOZER_BODY_DARK);

    // Bulldozer icon inside (dimmed during cooldown), level and facing right.
    this.drawBulldozerShape(cx, cy + r * 0.08, r * 1.55, 0, dozer.trackPhase, available ? 1 : 0.4, false);

    // Cooldown loading ring.
    if (!available) {
      const progress = dozer.cooldownProgress;
      ctx.save();
      ctx.lineWidth = Math.max(3, r * 0.12);
      ctx.lineCap = 'round';
      ctx.strokeStyle = BULLDOZER_BODY_DARK;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ── Tractor, trailer, spawn button ───────────────────────────────────────────

  drawTractor(tractor: TractorManager): void {
    const alpha = tractor.alpha;
    if (alpha <= 0) return;
    const s = tractor.size;
    // Trailer (behind, to the left) first, then the drawbar, then the body on top
    // so the tractor's rear overlaps the hitch.
    this.drawTrailer(tractor.trailerCenterX, tractor.bedSurfaceY, tractor.bedHalfWidth, s, tractor.wheelPhase, alpha);
    this.drawDrawbar(tractor, s, alpha);
    this.drawTractorBody(tractor.x, tractor.y, s, tractor.wheelPhase, alpha);
  }

  // A tractor tyre: the shared toy wheel with dark rubber and sunny yellow hubs.
  private drawTractorWheel(wx: number, wy: number, wr: number, wheelPhase: number): void {
    this.drawToyWheel(wx, wy, wr, wheelPhase, TRACTOR_WHEEL_COLOR, TRACTOR_WHEEL_HUB, TRACTOR_DETAIL_COLOR);
  }

  // Side-view tractor drawn nose-to-the-right around (cx, cy). The tractor always
  // faces right, so no rotation/mirroring is needed. Kept clean and uncluttered:
  // solid body, simple wheels, subtle sheen and a framed cab window.
  private drawTractorBody(cx: number, cy: number, s: number, wheelPhase: number, alpha: number): void {
    if (alpha <= 0) return;
    const ctx = this.ctx;
    const green = TRACTOR_BODY_COLOR;
    const greenDark = TRACTOR_BODY_DARK;
    const greenLight = this.shadeColor(green, 0.22);

    const rwX = -0.15 * s, rwY = 0.16 * s, rwR = 0.26 * s; // rear wheel
    const fwX = 0.32 * s, fwY = 0.26 * s, fwR = 0.16 * s;  // front wheel (edge = FRONT_LOCAL)

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);

    // Chassis bar linking the axles (behind the wheels, so it never hides a hub).
    ctx.fillStyle = greenDark;
    this.roundedRectPath(-0.14 * s, 0.10 * s, 0.50 * s, 0.09 * s, 0.03 * s);
    ctx.fill();

    // Front wheel sits under the hood; the big rear wheel is drawn later, in front
    // of the cab, the way a tractor's outboard drive wheel reads from the side.
    this.drawTractorWheel(fwX, fwY, fwR, wheelPhase);

    // Engine hood (front), with a top sheen and a lower shade for roundness.
    ctx.fillStyle = green;
    this.roundedRectPath(0.04 * s, -0.04 * s, 0.39 * s, 0.18 * s, 0.05 * s);
    ctx.fill();
    ctx.fillStyle = greenLight;
    this.roundedRectPath(0.06 * s, -0.04 * s, 0.34 * s, 0.04 * s, 0.02 * s);
    ctx.fill();
    ctx.fillStyle = greenDark;
    this.roundedRectPath(0.06 * s, 0.10 * s, 0.35 * s, 0.04 * s, 0.02 * s);
    ctx.fill();

    // Grille panel at the nose and a round headlight with a glint.
    ctx.fillStyle = greenDark;
    this.roundedRectPath(0.38 * s, 0.0 * s, 0.05 * s, 0.12 * s, 0.018 * s);
    ctx.fill();
    ctx.fillStyle = TRACTOR_WHEEL_HUB;
    ctx.beginPath();
    ctx.arc(0.41 * s, -0.04 * s, 0.035 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(0.40 * s, -0.052 * s, 0.012 * s, 0, Math.PI * 2);
    ctx.fill();

    // Cab: a rounded-roof block over the rear.
    ctx.fillStyle = TRACTOR_CAB_COLOR;
    ctx.beginPath();
    ctx.moveTo(-0.34 * s, 0.10 * s);
    ctx.lineTo(-0.34 * s, -0.31 * s);
    ctx.quadraticCurveTo(-0.34 * s, -0.40 * s, -0.25 * s, -0.40 * s);
    ctx.lineTo(-0.06 * s, -0.40 * s);
    ctx.quadraticCurveTo(0.03 * s, -0.39 * s, 0.05 * s, -0.24 * s);
    ctx.lineTo(0.07 * s, 0.04 * s);
    ctx.lineTo(0.0 * s, 0.10 * s);
    ctx.closePath();
    ctx.fill();

    // Window (framed light-blue glass) with a slanted windshield and a glint.
    ctx.fillStyle = TRACTOR_WINDOW_COLOR;
    ctx.beginPath();
    ctx.moveTo(-0.30 * s, -0.34 * s);
    ctx.lineTo(-0.07 * s, -0.34 * s);
    ctx.quadraticCurveTo(0.0 * s, -0.33 * s, 0.022 * s, -0.20 * s);
    ctx.lineTo(0.027 * s, -0.17 * s);
    ctx.lineTo(-0.30 * s, -0.17 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.moveTo(-0.25 * s, -0.32 * s);
    ctx.lineTo(-0.18 * s, -0.32 * s);
    ctx.lineTo(-0.245 * s, -0.19 * s);
    ctx.lineTo(-0.29 * s, -0.19 * s);
    ctx.closePath();
    ctx.fill();
    // Window divider post.
    ctx.strokeStyle = TRACTOR_CAB_COLOR;
    ctx.lineWidth = Math.max(1.5, s * 0.02);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.12 * s, -0.34 * s);
    ctx.lineTo(-0.12 * s, -0.17 * s);
    ctx.stroke();

    // Exhaust stack with a flared cap, rising past the cab roof.
    ctx.fillStyle = TRACTOR_DETAIL_COLOR;
    ctx.fillRect(0.085 * s, -0.43 * s, 0.03 * s, 0.39 * s);
    this.roundedRectPath(0.073 * s, -0.46 * s, 0.054 * s, 0.034 * s, 0.012 * s);
    ctx.fill();

    // Big rear drive wheel in front of the cab, under a rounded fender.
    this.drawTractorWheel(rwX, rwY, rwR, wheelPhase);
    ctx.strokeStyle = greenDark;
    ctx.lineWidth = 0.06 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(rwX, rwY, rwR + 0.025 * s, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.strokeStyle = green;
    ctx.lineWidth = 0.035 * s;
    ctx.beginPath();
    ctx.arc(rwX, rwY, rwR + 0.03 * s, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();

    ctx.restore();
  }

  // The flatbed trailer the tractor tows. Drawn as a low deck so loaded balloons
  // (painted earlier, in the balloon pass) sit visibly on top, cradled by the
  // end boards.
  private drawTrailer(
    centerX: number,
    surfaceY: number,
    half: number,
    s: number,
    wheelPhase: number,
    alpha: number,
  ): void {
    if (alpha <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Steel chassis beam the axles hang from.
    const beam = ctx.createLinearGradient(0, surfaceY + 0.1 * s, 0, surfaceY + 0.2 * s);
    beam.addColorStop(0, '#5A5F6E');
    beam.addColorStop(1, '#2C303B');
    ctx.fillStyle = beam;
    this.roundedRectPath(centerX - half * 0.8, surfaceY + 0.1 * s, half * 1.6, 0.09 * s, 0.02 * s);
    ctx.fill();

    // Wheels under the bed (aligned to the same floor as the tractor).
    this.drawTractorWheel(centerX - half * 0.45, surfaceY + 0.30 * s, 0.16 * s, wheelPhase);
    this.drawTractorWheel(centerX + half * 0.45, surfaceY + 0.30 * s, 0.16 * s, wheelPhase);

    // Mudguards arching over each wheel.
    for (const wx of [centerX - half * 0.45, centerX + half * 0.45]) {
      ctx.beginPath();
      ctx.arc(wx, surfaceY + 0.30 * s, 0.205 * s, Math.PI * 1.08, Math.PI * 1.92);
      ctx.lineWidth = Math.max(2, 0.045 * s);
      ctx.strokeStyle = TRACTOR_TRAILER_DARK;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(wx, surfaceY + 0.30 * s, 0.205 * s, Math.PI * 1.45, Math.PI * 1.85);
      ctx.lineWidth = Math.max(1, 0.012 * s);
      ctx.strokeStyle = this.withAlpha('#FFFFFF', 0.45);
      ctx.stroke();
    }

    // Deck (the platform balloons rest on) — painted wood with a lit top face.
    const deck = ctx.createLinearGradient(0, surfaceY, 0, surfaceY + 0.12 * s);
    deck.addColorStop(0, this.shadeColor(TRACTOR_TRAILER_COLOR, 0.12));
    deck.addColorStop(0.55, TRACTOR_TRAILER_COLOR);
    deck.addColorStop(1, this.shadeColor(TRACTOR_TRAILER_COLOR, -0.18));
    ctx.fillStyle = deck;
    this.roundedRectPath(centerX - half, surfaceY, half * 2, 0.12 * s, 0.03 * s);
    ctx.fill();
    // Top-edge sheen and underside shading for a little depth.
    ctx.fillStyle = this.shadeColor(TRACTOR_TRAILER_COLOR, 0.18);
    this.roundedRectPath(centerX - half + 0.02 * s, surfaceY + 0.008 * s, half * 2 - 0.04 * s, 0.022 * s, 0.01 * s);
    ctx.fill();
    ctx.fillStyle = TRACTOR_TRAILER_DARK;
    this.roundedRectPath(centerX - half, surfaceY + 0.07 * s, half * 2, 0.05 * s, 0.025 * s);
    ctx.fill();
    // Plank seams across the deck.
    ctx.strokeStyle = TRACTOR_TRAILER_DARK;
    ctx.lineWidth = Math.max(1, s * 0.008);
    const planks = 5;
    for (let i = 1; i < planks; i++) {
      const px = centerX - half + (half * 2 * i) / planks;
      ctx.beginPath();
      ctx.moveTo(px, surfaceY + 0.012 * s);
      ctx.lineTo(px, surfaceY + 0.105 * s);
      ctx.stroke();
    }
    // Bolt heads along the side rail.
    ctx.fillStyle = this.shadeColor(TRACTOR_TRAILER_COLOR, 0.45);
    for (let i = 0; i < planks; i++) {
      const bx = centerX - half + (half * 2 * (i + 0.5)) / planks;
      ctx.beginPath();
      ctx.arc(bx, surfaceY + 0.092 * s, Math.max(1, 0.011 * s), 0, Math.PI * 2);
      ctx.fill();
    }

    // Low end boards (stake posts) that cradle the cargo, each with a cap.
    for (const ex of [centerX - half, centerX + half - 0.055 * s]) {
      ctx.fillStyle = TRACTOR_TRAILER_DARK;
      this.roundedRectPath(ex, surfaceY - 0.20 * s, 0.055 * s, 0.22 * s, 0.02 * s);
      ctx.fill();
      ctx.fillStyle = this.shadeColor(TRACTOR_TRAILER_COLOR, 0.1);
      this.roundedRectPath(ex - 0.006 * s, surfaceY - 0.215 * s, 0.067 * s, 0.03 * s, 0.012 * s);
      ctx.fill();
    }

    ctx.restore();
  }

  // The hitch bar linking the trailer's front board to the tractor's rear.
  private drawDrawbar(tractor: TractorManager, s: number, alpha: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = TRACTOR_DETAIL_COLOR;
    ctx.lineWidth = Math.max(2, s * 0.04);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tractor.trailerCenterX + tractor.bedHalfWidth, tractor.bedSurfaceY + 0.05 * s);
    ctx.lineTo(tractor.x - 0.34 * s, tractor.y + 0.12 * s);
    ctx.stroke();
    ctx.restore();
  }

  drawTractorButton(tractor: TractorManager): void {
    if (tractor.isActive) return; // tractor is out — no button
    const ctx = this.ctx;
    const cx = tractor.buttonX;
    const cy = tractor.buttonY;
    const r = tractor.buttonRadius;
    const available = tractor.isAvailable;

    // Invite-to-tap pulse glow when available.
    if (available) {
      const pulse = tractor.buttonPulse;
      this.paintButtonHalo(cx, cy, r, pulse);
    }

    // Button disc.
    this.paintButtonDisc(cx, cy, r, available, TRACTOR_BODY_DARK);

    // Tractor icon inside (dimmed during cooldown), level and facing right.
    this.cachedAt(`icon|tractor|${available}|${tractor.wheelPhase.toFixed(2)}`, cx, cy, r,
      () => this.drawTractorBody(cx - r * 0.12, cy + r * 0.1, r * 1.5, tractor.wheelPhase, available ? 1 : 0.4));

    // Cooldown loading ring.
    if (!available) {
      const progress = tractor.cooldownProgress;
      ctx.save();
      ctx.lineWidth = Math.max(3, r * 0.12);
      ctx.lineCap = 'round';
      ctx.strokeStyle = TRACTOR_BODY_DARK;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ── Rain cloud (effect), falling rain, spawn button ──────────────────────────

  drawRainCloud(rain: RainCloudManager): void {
    const alpha = rain.alpha;
    if (alpha <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    // Rain first so the cloud body sits over the top of the streaks.
    this.drawRainfall(rain, alpha);
    this.drawCloud(rain.x, rain.y, rain.size);
    ctx.restore();
  }

  // Procedural downpour: a fixed set of streaks falling within the rain column,
  // their positions derived from the cloud's anim clock so no per-drop state is
  // stored. Clipped to the band below the cloud base.
  private drawRainfall(rain: RainCloudManager, alpha: number): void {
    const ctx = this.ctx;
    const cx = rain.x;
    const half = rain.rainHalfWidth;
    const top = rain.cloudBaseY;
    const bottom = rain.fallBottomY;
    const span = bottom - top;
    if (span <= 0) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - half, top, half * 2, span);
    ctx.clip();
    ctx.strokeStyle = RAIN_DROP_COLOR;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.globalAlpha = alpha * 0.65;
    for (let i = 0; i < RAIN_DROP_COUNT * 2; i++) {
      const dx = cx - half + this.hash01(i) * half * 2;
      // Each streak loops down the band at a steady rate, offset per-drop so they
      // never fall in lockstep. The +DROP_LENGTH padding lets a drop slide fully
      // off the bottom before re-entering at the top.
      const cycle = span + RAIN_DROP_LENGTH;
      const speed = RAIN_DROP_SPEED * (0.85 + 0.3 * this.hash01(i + 53));
      const phase = (rain.animTime * speed + this.hash01(i + 101) * cycle) % cycle;
      const len = RAIN_DROP_LENGTH * (0.9 + 0.8 * this.hash01(i + 7));
      const dy = top - RAIN_DROP_LENGTH + phase;
      ctx.globalAlpha = alpha * (0.5 + 0.4 * this.hash01(i + 31));
      ctx.lineWidth = 2.6 + this.hash01(i + 17) * 1;
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(dx - len * 0.16, dy + len);
      ctx.stroke();
      // Bright glint on each streak so drops read as water, not ink.
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(dx + 0.6, dy + len * 0.1);
      ctx.lineTo(dx + 0.6 - len * 0.08, dy + len * 0.55);
      ctx.stroke();
      ctx.restore();
      // Splash ring where the drop lands at the bottom of the column.
      const landing = (phase - span) / RAIN_DROP_LENGTH; // 0..1 while sliding off
      if (landing > 0) {
        const sr = 3 + landing * 7;
        ctx.globalAlpha = alpha * 0.5 * (1 - landing);
        ctx.beginPath();
        ctx.ellipse(dx - len * 0.16, bottom - 3, sr, sr * 0.35, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // The cloud's art is static (two blurred shadow fills + a stack of gradients),
  // so it is painted once per size into a sprite.
  private drawCloud(cx: number, cy: number, w: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);
    const ok = this.drawCached(
      `cloud|${w.toFixed(1)}`, -w * 0.8, -w * 0.62, w * 1.6, w * 1.32,
      () => this.drawCloudShape(0, 0, w),
    );
    ctx.restore();
    if (!ok) this.drawCloudShape(cx, cy, w);
  }

  // A friendly puffy cloud, centred at (cx, cy) spanning width `w`. A union of
  // lobes filled with one top-lit gradient, a softer flat underside, and a faint
  // outline. Used for both the sky cloud and (smaller) the spawn-button icon.
  private drawCloudShape(cx: number, cy: number, w: number): void {
    const ctx = this.ctx;
    // Lobes as fractions of width — a lumpy top over a flatter base.
    const lobes = [
      { dx: -0.36, dy: 0.08, r: 0.19 },
      { dx: -0.22, dy: -0.06, r: 0.2 },
      { dx: -0.06, dy: -0.17, r: 0.22 },
      { dx: 0.13, dy: -0.15, r: 0.2 },
      { dx: 0.27, dy: -0.04, r: 0.17 },
      { dx: 0.37, dy: 0.07, r: 0.16 },
      { dx: 0.18, dy: 0.13, r: 0.22 },
      { dx: -0.04, dy: 0.15, r: 0.24 },
      { dx: -0.24, dy: 0.15, r: 0.2 },
      { dx: 0.02, dy: -0.02, r: 0.26 },
    ];

    ctx.save();
    ctx.translate(cx, cy);

    const path = new Path2D();
    for (const l of lobes) {
      path.addPath(this.circlePath(l.dx * w, l.dy * w, l.r * w));
    }

    // Feathered vapour edge (like the backdrop clouds), then a soft shadow.
    ctx.save();
    ctx.shadowColor = 'rgba(214, 222, 238, 0.95)';
    ctx.shadowBlur = w * 0.09;
    ctx.fillStyle = '#C9D1E2';
    ctx.fill(path);
    ctx.shadowColor = 'rgba(60, 80, 120, 0.22)';
    ctx.shadowBlur = w * 0.08;
    ctx.shadowOffsetY = w * 0.05;
    ctx.fill(path);
    ctx.restore();

    // Top-lit volume gradient. Filling the unioned lobe path (not stroking each
    // lobe) keeps a smooth puffy silhouette — stroking would draw every lobe's
    // full circle, including the arcs buried inside the cloud, reading as rings.
    const grad = ctx.createLinearGradient(0, -w * 0.34, 0, w * 0.34);
    grad.addColorStop(0, '#F2F5FB');
    grad.addColorStop(0.35, '#D6DCEA');
    grad.addColorStop(0.72, '#A4AFCB');
    grad.addColorStop(1, '#7C88AA');
    ctx.fillStyle = grad;
    ctx.fill(path);

    // Volumetric billows: self-shadow under each lobe, sun-lit caps on top-right.
    ctx.save();
    ctx.clip(path);
    for (const l of lobes) {
      const lx = l.dx * w;
      const ly = l.dy * w;
      const lr = l.r * w;
      const sh = ctx.createRadialGradient(lx - lr * 0.3, ly + lr * 0.55, 0, lx - lr * 0.3, ly + lr * 0.55, lr * 1.1);
      sh.addColorStop(0, 'rgba(110, 112, 160, 0.14)');
      sh.addColorStop(1, 'rgba(70, 82, 108, 0)');
      ctx.fillStyle = sh;
      ctx.fillRect(lx - lr * 1.5, ly - lr * 0.6, lr * 2.6, lr * 2.4);
      const hi = ctx.createRadialGradient(lx + lr * 0.3, ly - lr * 0.45, 0, lx + lr * 0.3, ly - lr * 0.45, lr * 0.8);
      hi.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
      hi.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = hi;
      ctx.fillRect(lx - lr, ly - lr * 1.3, lr * 2.4, lr * 1.8);
    }
    // Warm sunlit rim from the upper right, dark rain-laden belly below.
    const rim = ctx.createLinearGradient(w * 0.5, -w * 0.4, -w * 0.2, w * 0.2);
    rim.addColorStop(0, 'rgba(255, 238, 200, 0.35)');
    rim.addColorStop(0.4, 'rgba(255, 238, 200, 0)');
    ctx.fillStyle = rim;
    ctx.fillRect(-w, -w, w * 2, w * 2);
    const belly = ctx.createLinearGradient(0, w * 0.1, 0, w * 0.42);
    belly.addColorStop(0, 'rgba(60, 70, 96, 0)');
    belly.addColorStop(1, 'rgba(70, 78, 128, 0.42)');
    ctx.fillStyle = belly;
    ctx.fillRect(-w, w * 0.1, w * 2, w);
    ctx.restore();

    ctx.restore();
  }

  private circlePath(cx: number, cy: number, r: number): Path2D {
    const p = new Path2D();
    p.arc(cx, cy, r, 0, Math.PI * 2);
    return p;
  }

  // Stable [0,1) pseudo-random from an integer — keeps the raindrops deterministic
  // per frame (their motion comes only from the anim clock, not fresh randomness).
  private hash01(i: number): number {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  drawRainCloudButton(rain: RainCloudManager): void {
    if (rain.isActive) return; // cloud is out — no button
    const ctx = this.ctx;
    const cx = rain.buttonX;
    const cy = rain.buttonY;
    const r = rain.buttonRadius;
    const available = rain.isAvailable;

    // Invite-to-tap pulse glow when available.
    if (available) {
      const pulse = rain.buttonPulse;
      this.paintButtonHalo(cx, cy, r, pulse);
    }

    // Button disc.
    this.paintButtonDisc(cx, cy, r, available, RAIN_CLOUD_DARK);

    // Cloud icon + a few drops inside (dimmed during cooldown).
    ctx.save();
    ctx.globalAlpha = available ? 1 : 0.4;
    this.drawCloud(cx, cy - r * 0.22, r * 1.4);
    ctx.strokeStyle = RAIN_DROP_COLOR;
    ctx.lineWidth = Math.max(2, r * 0.07);
    ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      const dx = cx + k * r * 0.34;
      const dy0 = cy + r * 0.34;
      ctx.beginPath();
      ctx.moveTo(dx, dy0);
      ctx.lineTo(dx - r * 0.06, dy0 + r * 0.3);
      ctx.stroke();
    }
    ctx.restore();

    // Cooldown loading ring.
    if (!available) {
      const progress = rain.cooldownProgress;
      ctx.save();
      ctx.lineWidth = Math.max(3, r * 0.12);
      ctx.lineCap = 'round';
      ctx.strokeStyle = RAIN_CLOUD_DARK;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ── Excavator: tracked base, cab, articulated arm + bucket ───────────────────

  // The excavator is drawn straight in world space: the tracked base and cab sit
  // around (ex.x, ex.y), and the arm joints (shoulder → elbow → bucket) are already
  // world coordinates from the manager's IK solve, so no rotation is needed here.
  drawExcavator(ex: ExcavatorManager): void {
    const alpha = ex.alpha;
    if (alpha <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    this.drawExcavatorRig(
      ex.x, ex.y, ex.size, ex.trackPhase,
      ex.shoulderX, ex.shoulderY, ex.elbowX, ex.elbowY, ex.bucketX, ex.bucketY,
      ex.bucketAngle, ex.chompPulse,
    );
    ctx.restore();
  }

  // Draw the whole rig — tracks + cab + arm — from explicit base centre and world
  // joint positions, so both the live excavator and its button icon share it.
  private drawExcavatorRig(
    cx: number, cy: number, s: number, trackPhase: number,
    sx: number, sy: number, elx: number, ely: number, bx: number, by: number,
    bucketAngle: number, chompPulse: number,
  ): void {
    this.drawExcavatorTracks(cx, cy, s, trackPhase);
    this.drawExcavatorCab(cx, cy, s);
    this.drawExcavatorArm(s, sx, sy, elx, ely, bx, by, bucketAngle, chompPulse);
  }

  private drawExcavatorWheel(wx: number, wy: number, wr: number, phase: number): void {
    this.drawSprocketWheel(wx, wy, wr, phase, EXCAVATOR_WHEEL_COLOR, EXCAVATOR_BODY_DARK, EXCAVATOR_BODY_COLOR);
  }

  // Dark stadium track frame with drive sprockets, idler and tread lugs.
  private drawExcavatorTracks(cx: number, cy: number, s: number, phase: number): void {
    const ctx = this.ctx;
    const top = cy + 0.20 * s;
    const bot = cy + 0.46 * s;
    const left = cx - 0.42 * s;
    const right = cx + 0.42 * s;
    const midY = (top + bot) / 2;
    const rad = (bot - top) / 2;

    ctx.fillStyle = EXCAVATOR_TRACK_COLOR;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(right, top);
    ctx.arc(right, midY, rad, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(left, bot);
    ctx.arc(left, midY, rad, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();

    // Tread lugs riding along the bottom with the track phase.
    ctx.strokeStyle = EXCAVATOR_WHEEL_COLOR;
    ctx.lineWidth = Math.max(1.5, s * 0.02);
    ctx.lineCap = 'butt';
    const span = right - left;
    // The bottom run is planted on the ground: relative to the body it slides
    // backward by the distance driven. Normalised into [0, gap) so a negative
    // phase (driving left) never pushes a lug past the caps.
    const gap = span / 8;
    const off = (((-phase % gap) + gap) % gap);
    for (let i = 0; i < 8; i++) {
      const lx = left + ((i * gap + off) % span);
      ctx.beginPath();
      ctx.moveTo(lx, bot - s * 0.01);
      ctx.lineTo(lx, bot - s * 0.05);
      ctx.stroke();
    }

    this.drawExcavatorWheel(left, midY, rad * 0.9, phase);
    this.drawExcavatorWheel(right, midY, rad * 0.9, phase);
    this.drawExcavatorWheel(cx, midY, rad * 0.6, phase);
  }

  // The slew deck, counterweight, house and operator cab.
  private drawExcavatorCab(cx: number, cy: number, s: number): void {
    const ctx = this.ctx;

    // Slew deck the house rotates on, sitting on the tracks.
    ctx.fillStyle = EXCAVATOR_BODY_DARK;
    this.roundedRectPath(cx - 0.40 * s, cy + 0.10 * s, 0.80 * s, 0.13 * s, 0.03 * s);
    ctx.fill();

    // Counterweight block at the back (left).
    ctx.fillStyle = EXCAVATOR_BODY_DARK;
    this.roundedRectPath(cx - 0.43 * s, cy - 0.08 * s, 0.20 * s, 0.22 * s, 0.03 * s);
    ctx.fill();

    // House body with a top sheen and a lower shade for roundness.
    ctx.fillStyle = EXCAVATOR_BODY_COLOR;
    this.roundedRectPath(cx - 0.36 * s, cy - 0.13 * s, 0.68 * s, 0.25 * s, 0.05 * s);
    ctx.fill();
    ctx.fillStyle = this.shadeColor(EXCAVATOR_BODY_COLOR, 0.2);
    this.roundedRectPath(cx - 0.34 * s, cy - 0.13 * s, 0.42 * s, 0.04 * s, 0.02 * s);
    ctx.fill();
    ctx.fillStyle = EXCAVATOR_BODY_DARK;
    this.roundedRectPath(cx - 0.36 * s, cy + 0.07 * s, 0.68 * s, 0.05 * s, 0.025 * s);
    ctx.fill();

    // Exhaust stack rising from the house top (back).
    ctx.fillStyle = EXCAVATOR_DETAIL_COLOR;
    ctx.fillRect(cx - 0.24 * s, cy - 0.25 * s, 0.03 * s, 0.13 * s);
    this.roundedRectPath(cx - 0.252 * s, cy - 0.275 * s, 0.054 * s, 0.03 * s, 0.012 * s);
    ctx.fill();

    // Operator cab (front-right of the house) with a slanted windshield and glint.
    ctx.fillStyle = EXCAVATOR_CAB_COLOR;
    this.roundedRectPath(cx + 0.06 * s, cy - 0.30 * s, 0.24 * s, 0.30 * s, 0.04 * s);
    ctx.fill();
    ctx.fillStyle = EXCAVATOR_WINDOW_COLOR;
    ctx.beginPath();
    ctx.moveTo(cx + 0.09 * s, cy - 0.04 * s);
    ctx.lineTo(cx + 0.09 * s, cy - 0.22 * s);
    ctx.lineTo(cx + 0.16 * s, cy - 0.27 * s);
    ctx.lineTo(cx + 0.27 * s, cy - 0.27 * s);
    ctx.lineTo(cx + 0.27 * s, cy - 0.04 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.moveTo(cx + 0.13 * s, cy - 0.25 * s);
    ctx.lineTo(cx + 0.19 * s, cy - 0.25 * s);
    ctx.lineTo(cx + 0.12 * s, cy - 0.06 * s);
    ctx.lineTo(cx + 0.09 * s, cy - 0.06 * s);
    ctx.closePath();
    ctx.fill();
  }

  // Boom (shoulder → elbow) and stick (elbow → bucket), each a tapered plate with a
  // dark outline, plus joint pivots, a couple of hydraulic cylinders, and the bucket.
  private drawExcavatorArm(
    s: number,
    sx: number, sy: number, elx: number, ely: number, bx: number, by: number,
    bucketAngle: number, chompPulse: number,
  ): void {
    const ctx = this.ctx;

    // Hydraulic cylinders first, so the plates overlap their ends.
    ctx.strokeStyle = EXCAVATOR_DETAIL_COLOR;
    ctx.lineWidth = Math.max(1.5, s * 0.022);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + 0.02 * s, sy + 0.06 * s);
    ctx.lineTo(elx + (sx - elx) * 0.45, ely + (sy - ely) * 0.45);
    ctx.moveTo(elx, ely);
    ctx.lineTo(bx + (elx - bx) * 0.55, by + (ely - by) * 0.55);
    ctx.stroke();

    this.drawArmSegment(sx, sy, elx, ely, 0.15 * s, 0.11 * s);
    this.drawArmSegment(elx, ely, bx, by, 0.105 * s, 0.075 * s);

    // Joint pivots.
    this.drawArmPivot(sx, sy, 0.075 * s);
    this.drawArmPivot(elx, ely, 0.065 * s);

    this.drawExcavatorBucket(s, bx, by, bucketAngle, chompPulse);
  }

  // A tapered arm plate from (x1,y1) width w1 to (x2,y2) width w2, dark outline
  // under an arm-coloured fill.
  private drawArmSegment(x1: number, y1: number, x2: number, y2: number, w1: number, w2: number): void {
    const ctx = this.ctx;
    const o = Math.max(2, (w1 + w2) * 0.16); // outline thickness
    ctx.fillStyle = EXCAVATOR_ARM_DARK;
    this.armQuadPath(x1, y1, x2, y2, w1 + o, w2 + o);
    ctx.fill();
    ctx.fillStyle = EXCAVATOR_ARM_COLOR;
    this.armQuadPath(x1, y1, x2, y2, w1, w2);
    ctx.fill();
    this.shadeArmPlate(x1, y1, x2, y2, w1, w2, EXCAVATOR_ARM_DARK);
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = -(y2 - y1) / len;
    const ny = (x2 - x1) / len;
    const sgn = ny > 0 ? -1 : 1; // the normal that points up-screen
    const half = Math.max(w1, w2) / 2;
    // Hydraulic ram riding the upper flank: body-coloured barrel + chrome rod.
    const off = half * 1.05 * sgn;
    const ax = x1 + nx * off + (x2 - x1) * 0.08;
    const ay = y1 + ny * off + (y2 - y1) * 0.08;
    const bx = x1 + nx * off + (x2 - x1) * 0.72;
    const by = y1 + ny * off + (y2 - y1) * 0.72;
    const cxm = ax + (bx - ax) * 0.55;
    const cym = ay + (by - ay) * 0.55;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#D9DEE6';
    ctx.lineWidth = Math.max(1.5, half * 0.28);
    ctx.beginPath();
    ctx.moveTo(cxm, cym);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.strokeStyle = EXCAVATOR_ARM_DARK;
    ctx.lineWidth = Math.max(2.5, half * 0.5);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(cxm, cym);
    ctx.stroke();
  }

  /**
   * Fabricated-steel look for an arm plate: cross-lit flanks, a bright top
   * chamfer, a shaded underside band, a recessed centre seam and end bolts.
   */
  private shadeArmPlate(x1: number, y1: number, x2: number, y2: number, w1: number, w2: number, dark: string): void {
    const ctx = this.ctx;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len;
    let ny = dx / len;
    if (ny > 0) { nx = -nx; ny = -ny; } // (nx, ny) now points up-screen
    const half = Math.max(w1, w2) / 2;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    ctx.save();
    this.armQuadPath(x1, y1, x2, y2, w1, w2);
    ctx.clip();
    const lit = ctx.createLinearGradient(mx + nx * half, my + ny * half, mx - nx * half, my - ny * half);
    lit.addColorStop(0, 'rgba(255, 250, 230, 0.55)');
    lit.addColorStop(0.4, 'rgba(255, 255, 255, 0.05)');
    lit.addColorStop(0.6, 'rgba(0, 0, 0, 0)');
    lit.addColorStop(1, 'rgba(30, 15, 0, 0.4)');
    ctx.fillStyle = lit;
    ctx.fillRect(Math.min(x1, x2) - half * 2, Math.min(y1, y2) - half * 2, Math.abs(dx) + half * 4, Math.abs(dy) + half * 4);
    const band = (k: number, width: number, style: string) => {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1 + nx * half * k - dx * 0.1, y1 + ny * half * k - dy * 0.1);
      ctx.lineTo(x2 + nx * half * k + dx * 0.1, y2 + ny * half * k + dy * 0.1);
      ctx.stroke();
    };
    band(0.85, Math.max(1.5, half * 0.22), 'rgba(255, 252, 238, 0.75)');
    band(-0.85, Math.max(1.5, half * 0.3), this.withAlpha(dark, 0.45));
    band(0, Math.max(1, half * 0.1), this.withAlpha(dark, 0.5));
    ctx.restore();
    // Bolt heads near each end.
    for (const u of [0.18, 0.82]) {
      for (const k of [0.45, -0.45]) {
        const bx = x1 + dx * u + nx * half * k;
        const by = y1 + dy * u + ny * half * k;
        const br = Math.max(1, half * 0.11);
        ctx.fillStyle = this.withAlpha(dark, 0.7);
        ctx.beginPath();
        ctx.arc(bx + br * 0.3, by + br * 0.3, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
        ctx.beginPath();
        ctx.arc(bx, by, br * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private armQuadPath(x1: number, y1: number, x2: number, y2: number, w1: number, w2: number): void {
    const ctx = this.ctx;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * 0.5;
    const ny = (dx / len) * 0.5;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * w1, y1 + ny * w1);
    ctx.lineTo(x2 + nx * w2, y2 + ny * w2);
    ctx.lineTo(x2 - nx * w2, y2 - ny * w2);
    ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
    ctx.closePath();
  }

  private drawArmPivot(x: number, y: number, r: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = EXCAVATOR_ARM_DARK;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    this.paintPivotPin(x, y, r * 0.55);
  }

  /** Steel pivot pin: radial chrome face with a specular dot. */
  private paintPivotPin(x: number, y: number, r: number): void {
    const ctx = this.ctx;
    const pin = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    pin.addColorStop(0, '#FFFFFF');
    pin.addColorStop(0.45, '#C7CDD6');
    pin.addColorStop(1, '#6B7383');
    ctx.fillStyle = pin;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The steel scoop at the stick tip — opens downward to bite a balloon from above,
  // tilting toward the stick for a natural wrist and curling in on each chomp.
  private drawExcavatorBucket(
    s: number, bx: number, by: number, bucketAngle: number, chompPulse: number,
    body: string = EXCAVATOR_BUCKET_COLOR, dark: string = EXCAVATOR_BUCKET_DARK,
  ): void {
    const ctx = this.ctx;
    const w = 0.34 * s;
    const h = 0.32 * s;
    // Stick direction relative to straight down, wrapped to (-π, π] so a stick
    // pointing left tilts the same whether atan2 reported +π or -π.
    const rel = Math.atan2(Math.sin(bucketAngle - Math.PI / 2), Math.cos(bucketAngle - Math.PI / 2));
    const tilt = rel * 0.3 - 0.3 * chompPulse;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(tilt);

    // Scoop body, opening downward.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.08);
    ctx.quadraticCurveTo(-w * 0.62, h * 0.45, -w * 0.18, h * 0.62);
    ctx.lineTo(w * 0.18, h * 0.62);
    ctx.quadraticCurveTo(w * 0.62, h * 0.45, w * 0.5, -h * 0.08);
    ctx.closePath();
    ctx.fill();

    // Curved side shading for depth.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.08);
    ctx.quadraticCurveTo(-w * 0.62, h * 0.45, -w * 0.18, h * 0.62);
    ctx.lineTo(-w * 0.06, h * 0.62);
    ctx.quadraticCurveTo(-w * 0.42, h * 0.4, -w * 0.34, -h * 0.08);
    ctx.closePath();
    ctx.fill();

    // Worn inner face visible through the mouth, and a bright wear edge on
    // the outer shell.
    ctx.fillStyle = this.withAlpha('#20242E', 0.55);
    ctx.beginPath();
    ctx.moveTo(w * 0.42, -h * 0.02);
    ctx.quadraticCurveTo(w * 0.5, h * 0.4, w * 0.12, h * 0.55);
    ctx.lineTo(w * 0.05, h * 0.55);
    ctx.quadraticCurveTo(w * 0.32, h * 0.32, w * 0.24, -h * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = Math.max(1, s * 0.012);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w * 0.44, h * 0.05);
    ctx.quadraticCurveTo(-w * 0.52, h * 0.4, -w * 0.2, h * 0.55);
    ctx.stroke();

    // Hinge plate at the top where the stick attaches, with bolts.
    ctx.fillStyle = dark;
    this.roundedRectPath(-w * 0.5, -h * 0.26, w, h * 0.2, h * 0.05);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    this.roundedRectPath(-w * 0.46, -h * 0.25, w * 0.92, h * 0.05, h * 0.025);
    ctx.fill();
    for (const k of [-0.32, 0, 0.32]) {
      ctx.fillStyle = '#D3D8E0';
      ctx.beginPath();
      ctx.arc(w * k, -h * 0.16, h * 0.035, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = this.withAlpha('#20242E', 0.5);
      ctx.beginPath();
      ctx.arc(w * k + h * 0.01, -h * 0.15, h * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }

    // Steel-capped teeth along the bottom lip.
    for (let i = -1; i <= 1; i++) {
      const tx = i * w * 0.27;
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(tx - w * 0.07, h * 0.6);
      ctx.lineTo(tx + w * 0.07, h * 0.6);
      ctx.lineTo(tx, h * 0.6 + h * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#E4E8EE';
      ctx.beginPath();
      ctx.moveTo(tx - w * 0.035, h * 0.68);
      ctx.lineTo(tx + w * 0.01, h * 0.68);
      ctx.lineTo(tx, h * 0.6 + h * 0.16);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  drawExcavatorButton(ex: ExcavatorManager): void {
    if (ex.isActive) return; // excavator is out — no button
    const ctx = this.ctx;
    const cx = ex.buttonX;
    const cy = ex.buttonY;
    const r = ex.buttonRadius;
    const available = ex.isAvailable;

    // Invite-to-tap pulse glow when available.
    if (available) {
      const pulse = ex.buttonPulse;
      this.paintButtonHalo(cx, cy, r, pulse);
    }

    // Button disc.
    this.paintButtonDisc(cx, cy, r, available, EXCAVATOR_BODY_DARK);

    // Excavator icon inside (dimmed during cooldown): the rig with its arm raised in
    // a compact, parked pose that fits the disc.
    const si = r * 1.16;
    const icy = cy + r * 0.16;
    const sx = cx - 0.04 * si;
    const sy = icy - 0.18 * si;
    const elx = cx + 0.24 * si;
    const ely = icy - 0.64 * si;
    const bx = cx + 0.50 * si;
    const by = icy - 0.18 * si;
    const ba = Math.atan2(by - ely, bx - elx);
    ctx.save();
    ctx.globalAlpha = available ? 1 : 0.4;
    this.cachedAt('icon|excavator', cx, cy, r, () => this.drawExcavatorRig(cx, icy, si, 0, sx, sy, elx, ely, bx, by, ba, 0));
    ctx.restore();

    // Cooldown loading ring.
    if (!available) {
      const progress = ex.cooldownProgress;
      ctx.save();
      ctx.lineWidth = Math.max(3, r * 0.12);
      ctx.lineCap = 'round';
      ctx.strokeStyle = EXCAVATOR_BODY_DARK;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ── Fire truck: wheeled body, standpipe monitor, upward water jet ────────────

  // The fire truck is drawn straight in world space: the wheeled body sits around
  // (truck.x, truck.y) and the roof monitor swivels to truck.aimAngle. The jet is
  // drawn first so the body and monitor read over its base.
  // `withSpray` false lets the caller draw the water jet separately (outside the
  // shadow-casting actor layer, so the translucent spray never casts a dark column).
  drawFiretruck(truck: FiretruckManager, withSpray: boolean = true): void {
    const alpha = truck.alpha;
    if (alpha <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (withSpray && truck.isSpraying) {
      this.drawFiretruckSpray(truck, alpha);
    }
    this.drawFiretruckRig(truck.x, truck.y, truck.size, truck.wheelPhase, truck.aimAngle);
    ctx.restore();
  }

  /** Just the water jet, for drawing after the actor layer is composited. */
  drawFiretruckWater(truck: FiretruckManager): void {
    const alpha = truck.alpha;
    if (alpha <= 0 || !truck.isSpraying) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    this.drawFiretruckSpray(truck, alpha);
    ctx.restore();
  }

  // Body + swivelling monitor, from an explicit base centre and aim, so both the live
  // truck and its button icon share it.
  private drawFiretruckRig(cx: number, cy: number, s: number, wheelPhase: number, aimAngle: number): void {
    this.drawFiretruckBody(cx, cy, s, wheelPhase);
    this.drawFiretruckMonitor(cx + FIRETRUCK_NOZZLE_DX * s, cy + FIRETRUCK_NOZZLE_DY * s, s, aimAngle);
  }

  // A fire-truck tyre: the shared toy wheel with dark rubber and silver hubs.
  private drawFiretruckWheel(wx: number, wy: number, wr: number, wheelPhase: number): void {
    this.drawToyWheel(wx, wy, wr, wheelPhase, FIRETRUCK_WHEEL_COLOR, FIRETRUCK_WHEEL_HUB, FIRETRUCK_DETAIL_COLOR);
  }

  // Side-view fire truck drawn nose-to-the-right around (cx, cy). Always faces right,
  // so no rotation/mirroring is needed. A chunky red apparatus body with a cab up
  // front, a white safety stripe, a roof beacon, and the standpipe the monitor rides.
  private drawFiretruckBody(cx: number, cy: number, s: number, wheelPhase: number): void {
    const ctx = this.ctx;
    const red = FIRETRUCK_BODY_COLOR;
    const redDark = FIRETRUCK_BODY_DARK;
    const redLight = this.shadeColor(red, 0.22);

    const rwX = -0.27 * s, fwX = 0.29 * s, wY = 0.26 * s, wR = 0.17 * s; // wheels

    ctx.save();
    ctx.translate(cx, cy);

    // Dark chassis bridging the wheels at the axle line — sits low so it shows below
    // the body belly between the wheels. Drawn first so it never covers a hub.
    ctx.fillStyle = FIRETRUCK_DETAIL_COLOR;
    this.roundedRectPath(-0.28 * s, 0.22 * s, 0.58 * s, 0.10 * s, 0.03 * s);
    ctx.fill();

    // Wheels next so the body overlaps their tops.
    this.drawFiretruckWheel(rwX, wY, wR, wheelPhase);
    this.drawFiretruckWheel(fwX, wY, wR, wheelPhase);

    // Apparatus body (rear/pump section), with a top sheen and a lower shade.
    ctx.fillStyle = red;
    this.roundedRectPath(-0.50 * s, -0.06 * s, 0.68 * s, 0.32 * s, 0.05 * s);
    ctx.fill();
    ctx.fillStyle = redLight;
    this.roundedRectPath(-0.48 * s, -0.06 * s, 0.40 * s, 0.04 * s, 0.02 * s);
    ctx.fill();
    ctx.fillStyle = redDark;
    this.roundedRectPath(-0.48 * s, 0.20 * s, 0.64 * s, 0.06 * s, 0.025 * s);
    ctx.fill();

    // Equipment-bay roller-door lines along the body side.
    ctx.strokeStyle = redDark;
    ctx.lineWidth = Math.max(1, s * 0.01);
    for (let i = 0; i < 3; i++) {
      const bx = -0.44 * s + i * 0.18 * s;
      this.roundedRectPath(bx, 0.0 * s, 0.15 * s, 0.15 * s, 0.02 * s);
      ctx.stroke();
    }

    // Standpipe the roof monitor rides, rising from the rear deck to the pivot.
    const pipeX = FIRETRUCK_NOZZLE_DX * s;
    const pipeTop = FIRETRUCK_NOZZLE_DY * s;
    ctx.fillStyle = FIRETRUCK_MONITOR_DARK;
    this.roundedRectPath(pipeX - 0.035 * s, pipeTop, 0.07 * s, (-0.06 * s) - pipeTop, 0.02 * s);
    ctx.fill();
    // Mount base where the pipe meets the deck.
    ctx.fillStyle = redDark;
    this.roundedRectPath(pipeX - 0.09 * s, -0.10 * s, 0.18 * s, 0.07 * s, 0.02 * s);
    ctx.fill();

    // Cab up front: a rounded block with a slanted windshield.
    ctx.fillStyle = FIRETRUCK_CAB_COLOR;
    this.roundedRectPath(0.14 * s, -0.12 * s, 0.34 * s, 0.38 * s, 0.06 * s);
    ctx.fill();
    // Windshield (framed light-blue glass) with a glint.
    ctx.fillStyle = FIRETRUCK_WINDOW_COLOR;
    ctx.beginPath();
    ctx.moveTo(0.21 * s, 0.04 * s);
    ctx.lineTo(0.21 * s, -0.05 * s);
    ctx.quadraticCurveTo(0.22 * s, -0.085 * s, 0.27 * s, -0.085 * s);
    ctx.lineTo(0.45 * s, -0.085 * s);
    ctx.lineTo(0.45 * s, 0.04 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.moveTo(0.27 * s, -0.06 * s);
    ctx.lineTo(0.34 * s, -0.06 * s);
    ctx.lineTo(0.27 * s, 0.03 * s);
    ctx.lineTo(0.235 * s, 0.03 * s);
    ctx.closePath();
    ctx.fill();

    // White safety stripe running the length of the truck.
    ctx.fillStyle = FIRETRUCK_TRIM_COLOR;
    this.roundedRectPath(-0.50 * s, 0.07 * s, 0.98 * s, 0.045 * s, 0.02 * s);
    ctx.fill();

    // Front bumper, grille and a round headlight with a glint.
    ctx.fillStyle = FIRETRUCK_DETAIL_COLOR;
    this.roundedRectPath(0.45 * s, 0.05 * s, 0.045 * s, 0.18 * s, 0.015 * s);
    ctx.fill();
    ctx.fillStyle = FIRETRUCK_WHEEL_HUB;
    ctx.beginPath();
    ctx.arc(0.455 * s, 0.0 * s, 0.032 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(0.448 * s, -0.01 * s, 0.011 * s, 0, Math.PI * 2);
    ctx.fill();

    // Red/blue light bar on the cab roof, alternating glow.
    const blink = Math.sin(performance.now() / 160) > 0;
    ctx.fillStyle = '#3A3F52';
    this.roundedRectPath(0.2 * s, -0.15 * s, 0.22 * s, 0.035 * s, 0.012 * s);
    ctx.fill();
    for (const [lx, col, on] of [[0.25, '#FF3B3B', blink], [0.37, '#3B8BFF', !blink]] as const) {
      if (on) {
        const gl = ctx.createRadialGradient(lx * s, -0.17 * s, 0, lx * s, -0.17 * s, 0.09 * s);
        gl.addColorStop(0, this.withAlpha(col, 0.35));
        gl.addColorStop(1, this.withAlpha(col, 0));
        ctx.fillStyle = gl;
        ctx.fillRect(lx * s - 0.13 * s, -0.3 * s, 0.26 * s, 0.26 * s);
      }
      ctx.fillStyle = on ? this.shadeColor(col, 0.35) : this.shadeColor(col, -0.35);
      this.roundedRectPath(lx * s - 0.045 * s, -0.19 * s, 0.09 * s, 0.05 * s, 0.022 * s);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      this.roundedRectPath(lx * s - 0.03 * s, -0.183 * s, 0.035 * s, 0.012 * s, 0.006 * s);
      ctx.fill();
    }

    // Silver ladder racked along the body roof.
    ctx.strokeStyle = '#C9D0DA';
    ctx.lineWidth = Math.max(1.2, s * 0.014);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.49 * s, -0.085 * s);
    ctx.lineTo(-0.04 * s, -0.085 * s);
    ctx.moveTo(-0.49 * s, -0.125 * s);
    ctx.lineTo(-0.04 * s, -0.125 * s);
    for (let r = 0; r < 8; r++) {
      const rx = -0.47 * s + r * 0.058 * s;
      ctx.moveTo(rx, -0.085 * s);
      ctx.lineTo(rx, -0.125 * s);
    }
    ctx.stroke();
    ctx.fillStyle = '#7E8796';
    for (const lx of [-0.42, -0.12]) {
      this.roundedRectPath(lx * s, -0.085 * s, 0.03 * s, 0.03 * s, 0.006 * s);
      ctx.fill();
    }

    // Hose reel on the middle bay door.
    const hx = -0.17 * s, hy = 0.075 * s, hr = 0.06 * s;
    ctx.fillStyle = '#2F3442';
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F2C14E';
    ctx.lineWidth = Math.max(1, s * 0.012);
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(hx, hy, hr * (0.45 + k * 0.17), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#C9D0DA';
    ctx.beginPath();
    ctx.arc(hx, hy, hr * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // The swivelling water monitor at (px, py): a knuckle joint and a short steel barrel
  // pointing along the aim, with a flared nozzle the jet bursts from.
  private drawFiretruckMonitor(px: number, py: number, s: number, aimAngle: number): void {
    const ctx = this.ctx;
    const barrel = 0.17 * s;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(aimAngle);
    // After rotate, local +x runs along the aim direction.
    // Barrel.
    ctx.fillStyle = FIRETRUCK_MONITOR_DARK;
    this.roundedRectPath(-0.01 * s, -0.045 * s, barrel + 0.02 * s, 0.09 * s, 0.025 * s);
    ctx.fill();
    ctx.fillStyle = FIRETRUCK_MONITOR_COLOR;
    this.roundedRectPath(0.0, -0.032 * s, barrel, 0.064 * s, 0.02 * s);
    ctx.fill();
    // Flared brass nozzle tip.
    const brass = ctx.createLinearGradient(0, -0.05 * s, 0, 0.05 * s);
    brass.addColorStop(0, '#FFE69A');
    brass.addColorStop(0.45, '#E2A93B');
    brass.addColorStop(1, '#9A6A1C');
    ctx.fillStyle = brass;
    this.roundedRectPath(barrel - 0.01 * s, -0.05 * s, 0.05 * s, 0.10 * s, 0.018 * s);
    ctx.fill();
    ctx.restore();

    // Knuckle joint at the pivot (drawn unrotated so it reads as a ball mount).
    ctx.fillStyle = FIRETRUCK_MONITOR_DARK;
    ctx.beginPath();
    ctx.arc(px, py, 0.06 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = FIRETRUCK_MONITOR_COLOR;
    ctx.beginPath();
    ctx.arc(px, py, 0.035 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // The upward water jet: a soft translucent cone plus procedural droplet streaks that
  // loop out from the nozzle along the aim, derived from the truck's anim clock (so no
  // per-drop state is stored), like the rain's downpour.
  private drawFiretruckSpray(truck: FiretruckManager, alpha: number): void {
    const ctx = this.ctx;
    const nx = truck.nozzleX;
    const ny = truck.nozzleY;
    const a = truck.aimAngle;
    const range = truck.sprayRange;
    const half = truck.sprayHalfAngle;

    // Soft mist that blooms wider as the jet breaks up (no hard wedge edges).
    ctx.save();
    const steps = 7;
    for (let k = 1; k <= steps; k++) {
      const u = k / steps;
      const d = range * u;
      const wob = Math.sin(truck.animTime * 6 + k * 1.7) * half * 0.25;
      const mx = nx + Math.cos(a + wob) * d;
      const my = ny + Math.sin(a + wob) * d;
      const mr = Math.max(4, d * Math.tan(half) * 1.1);
      const mg = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
      mg.addColorStop(0, this.withAlpha(FIRETRUCK_WATER_LIGHT, 0.5));
      mg.addColorStop(1, this.withAlpha(FIRETRUCK_WATER_LIGHT, 0));
      ctx.globalAlpha = alpha * 0.4 * (1 - u * 0.7);
      ctx.fillStyle = mg;
      ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    }
    ctx.restore();

    // Solid water stream: a thick tapered jet with a bright core.
    ctx.save();
    const jetLen = range * 0.55;
    const ca0 = Math.cos(a);
    const sa0 = Math.sin(a);
    const wob = Math.sin(truck.animTime * 9) * 0.04;
    const ex = nx + Math.cos(a + wob) * jetLen;
    const ey = ny + Math.sin(a + wob) * jetLen;
    const midx = nx + ca0 * jetLen * 0.5 - sa0 * jetLen * 0.03;
    const midy = ny + sa0 * jetLen * 0.5 + ca0 * jetLen * 0.03;
    // Tapered ribbon that swells as the jet spreads, with a wobbling edge.
    const sz = truck.size;
    const ribbon = (w0: number, w1: number, col: string, fadeAt: number) => {
      const N = 14;
      const left: [number, number][] = [];
      const right: [number, number][] = [];
      for (let k = 0; k <= N; k++) {
        const u = k / N;
        // Point on the quadratic centre line and its normal.
        const px = (1 - u) * (1 - u) * nx + 2 * (1 - u) * u * midx + u * u * ex;
        const py = (1 - u) * (1 - u) * ny + 2 * (1 - u) * u * midy + u * u * ey;
        const tx = 2 * (1 - u) * (midx - nx) + 2 * u * (ex - midx);
        const ty = 2 * (1 - u) * (midy - ny) + 2 * u * (ey - midy);
        const tl = Math.hypot(tx, ty) || 1;
        const nxn = -ty / tl;
        const nyn = tx / tl;
        const wv = 1 + 0.18 * Math.sin(truck.animTime * 14 - u * 9) * u;
        const hw = (w0 + (w1 - w0) * u) * 0.5 * wv;
        left.push([px + nxn * hw, py + nyn * hw]);
        right.push([px - nxn * hw, py - nyn * hw]);
      }
      const grad = ctx.createLinearGradient(nx, ny, ex, ey);
      grad.addColorStop(0, col);
      grad.addColorStop(fadeAt, col);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(left[0][0], left[0][1]);
      for (const [x, y] of left) ctx.lineTo(x, y);
      for (let k = right.length - 1; k >= 0; k--) ctx.lineTo(right[k][0], right[k][1]);
      ctx.closePath();
      ctx.fill();
    };
    ctx.globalAlpha = alpha;
    ribbon(sz * 0.07, sz * 0.2, 'rgba(70, 160, 240, 0.55)', 0.55);
    ribbon(sz * 0.05, sz * 0.13, 'rgba(150, 215, 255, 0.85)', 0.5);
    ribbon(sz * 0.018, sz * 0.04, 'rgba(255, 255, 255, 0.95)', 0.4);
    // Fat droplets breaking off the jet's head.
    for (let i = 0; i < 9; i++) {
      const t = (truck.animTime * 1.6 + this.hash01(i + 7)) % 1;
      const spread = (this.hash01(i + 31) * 2 - 1) * 0.35;
      const d = jetLen * (0.75 + t * 0.7);
      const dx = nx + Math.cos(a + spread * t) * d;
      const dy = ny + Math.sin(a + spread * t) * d + t * t * sz * 0.25;
      const dr = sz * (0.018 + this.hash01(i + 55) * 0.02) * (1 - t * 0.5);
      ctx.globalAlpha = alpha * (1 - t);
      ctx.fillStyle = 'rgba(120, 200, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(dx - dr * 0.3, dy - dr * 0.3, dr * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Droplet streaks fanning out within the cone.
    ctx.save();
    ctx.strokeStyle = FIRETRUCK_WATER_COLOR;
    ctx.lineCap = 'round';
    const cycle = range + FIRETRUCK_SPRAY_DROP_LENGTH;
    for (let i = 0; i < FIRETRUCK_SPRAY_DROPS; i++) {
      const ang = a + (this.hash01(i) * 2 - 1) * half;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const d = (truck.animTime * FIRETRUCK_SPRAY_SPEED + this.hash01(i + 101) * cycle) % cycle;
      // Clamp the streak's head and tail into [0, range] so it slides out from the
      // nozzle and fades off at the cone edge — never poking back behind the pivot or
      // overshooting the wedge (mirrors the rain's clipped/offset streaks).
      const head = Math.min(range, d);
      const tail = Math.max(0, d - FIRETRUCK_SPRAY_DROP_LENGTH);
      // Streaks thin and fade as they fly out, reading as the jet breaking into mist.
      const fade = 1 - d / cycle;
      ctx.globalAlpha = alpha * (0.35 + 0.6 * fade);
      ctx.lineWidth = Math.max(1.5, 4.5 * fade);
      ctx.beginPath();
      ctx.moveTo(nx + ca * head, ny + sa * head);
      ctx.lineTo(nx + ca * tail, ny + sa * tail);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawFiretruckButton(truck: FiretruckManager): void {
    if (truck.isActive) return; // truck is out — no button
    const ctx = this.ctx;
    const cx = truck.buttonX;
    const cy = truck.buttonY;
    const r = truck.buttonRadius;
    const available = truck.isAvailable;

    // Invite-to-tap pulse glow when available.
    if (available) {
      const pulse = truck.buttonPulse;
      this.paintButtonHalo(cx, cy, r, pulse);
    }

    // Button disc.
    this.paintButtonDisc(cx, cy, r, available, FIRETRUCK_BODY_DARK);

    // Fire-truck icon inside (dimmed during cooldown), level and facing right with the
    // monitor pointing up, plus a couple of water droplets above the nozzle.
    const si = r * 1.32;
    const icy = cy + r * 0.12;
    ctx.save();
    ctx.globalAlpha = available ? 1 : 0.4;
    this.cachedAt('icon|firetruck', cx, cy, r, () => this.drawFiretruckRig(cx - r * 0.06, icy, si, 0, -Math.PI / 2));
    ctx.strokeStyle = FIRETRUCK_WATER_COLOR;
    ctx.lineWidth = Math.max(2, r * 0.07);
    ctx.lineCap = 'round';
    const jx = cx - r * 0.06 + FIRETRUCK_NOZZLE_DX * si;
    const jy = icy + FIRETRUCK_NOZZLE_DY * si;
    const dropBottom = jy - 0.24 * si; // just above the monitor's nozzle tip, clear of the barrel
    for (let k = -1; k <= 1; k++) {
      const dx = jx + k * r * 0.15;
      ctx.beginPath();
      ctx.moveTo(dx, dropBottom);
      ctx.lineTo(dx + k * r * 0.05, dropBottom - r * 0.2);
      ctx.stroke();
    }
    ctx.restore();

    // Cooldown loading ring.
    if (!available) {
      const progress = truck.cooldownProgress;
      ctx.save();
      ctx.lineWidth = Math.max(3, r * 0.12);
      ctx.lineCap = 'round';
      ctx.strokeStyle = FIRETRUCK_BODY_DARK;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ── Wheel loader: wheeled body, cab, lift arms + raised front bucket ──────────

  drawWheelLoader(loader: WheelLoaderManager): void {
    const alpha = loader.alpha;
    if (alpha <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    this.drawWheelLoaderRig(loader.x, loader.y, loader.size, loader.facing, loader.wheelPhase);
    ctx.restore();
  }

  // Body + lift arms + bucket, from an explicit centre / facing, so both the live loader
  // and its button icon share it. Drawn nose-to-the-right, mirrored by `facing`.
  private drawWheelLoaderRig(cx: number, cy: number, s: number, facing: number, wheelPhase: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(facing >= 0 ? 1 : -1, 1); // mirror horizontally when facing left
    this.drawWheelLoaderShape(s, facing * wheelPhase); // counter-rotate so treads still roll forward
    ctx.restore();
  }

  // A chunky loader tyre: the shared toy wheel with dark rubber and silver hubs.
  private drawWheelLoaderWheel(wx: number, wy: number, wr: number, wheelPhase: number): void {
    this.drawToyWheel(wx, wy, wr, wheelPhase, WHEELLOADER_WHEEL_COLOR, WHEELLOADER_WHEEL_HUB, WHEELLOADER_DETAIL_COLOR);
  }

  // The loader body around the origin, facing right: two big tyres, a rear engine hood,
  // an operator cab, and a front frame carrying the lift arms up to a raised bucket.
  private drawWheelLoaderShape(s: number, wheelPhase: number): void {
    const ctx = this.ctx;
    const blue = WHEELLOADER_BODY_COLOR;
    const blueDark = WHEELLOADER_BODY_DARK;
    const blueLight = this.shadeColor(blue, 0.22);
    const detailColor = WHEELLOADER_DETAIL_COLOR;

    const rwX = -0.30 * s, fwX = 0.30 * s, wY = 0.26 * s, wR = 0.20 * s;

    // Dark chassis bridging the axles (behind the tyres so hubs stay visible).
    ctx.fillStyle = detailColor;
    this.roundedRectPath(-0.33 * s, 0.20 * s, 0.66 * s, 0.11 * s, 0.03 * s);
    ctx.fill();

    // Wheels next so the body overlaps their tops.
    this.drawWheelLoaderWheel(rwX, wY, wR, wheelPhase);
    this.drawWheelLoaderWheel(fwX, wY, wR, wheelPhase);

    // Rear counterweight block
    ctx.fillStyle = detailColor;
    this.roundedRectPath(-0.53 * s, 0.05 * s, 0.12 * s, 0.22 * s, 0.04 * s);
    ctx.fill();

    // Rear engine hood, with a top sheen and a lower shade.
    ctx.fillStyle = blue;
    this.roundedRectPath(-0.50 * s, -0.10 * s, 0.46 * s, 0.34 * s, 0.05 * s);
    ctx.fill();
    ctx.fillStyle = blueLight;
    this.roundedRectPath(-0.48 * s, -0.10 * s, 0.30 * s, 0.045 * s, 0.02 * s);
    ctx.fill();
    ctx.fillStyle = blueDark;
    this.roundedRectPath(-0.48 * s, 0.18 * s, 0.42 * s, 0.06 * s, 0.025 * s);
    ctx.fill();

    // High-visibility safety stripe along the engine hood
    ctx.fillStyle = '#FFC043'; // amber/yellow
    this.roundedRectPath(-0.48 * s, 0.13 * s, 0.40 * s, 0.03 * s, 0.01 * s);
    ctx.fill();

    // Engine cooling louvers/vents
    ctx.strokeStyle = detailColor;
    ctx.lineWidth = 0.012 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const vx = -0.42 * s + k * 0.035 * s;
      ctx.moveTo(vx, 0.0 * s);
      ctx.lineTo(vx, 0.09 * s);
    }
    ctx.stroke();

    // Exhaust stack on the hood, taller and with a flapped lid.
    ctx.fillStyle = detailColor;
    this.roundedRectPath(-0.40 * s, -0.25 * s, 0.05 * s, 0.16 * s, 0.02 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-0.41 * s, -0.25 * s);
    ctx.lineTo(-0.33 * s, -0.28 * s);
    ctx.lineWidth = 0.01 * s;
    ctx.stroke();

    // Articulation joint (the waist the front frame pivots on).
    ctx.fillStyle = blueDark;
    this.roundedRectPath(-0.09 * s, -0.02 * s, 0.12 * s, 0.24 * s, 0.03 * s);
    ctx.fill();

    // Operator cab with a light-blue window and a glint.
    ctx.fillStyle = WHEELLOADER_CAB_COLOR;
    this.roundedRectPath(-0.11 * s, -0.25 * s, 0.25 * s, 0.25 * s, 0.05 * s);
    ctx.fill();

    // Cab roof rim for added structure
    ctx.fillStyle = detailColor;
    this.roundedRectPath(-0.12 * s, -0.28 * s, 0.27 * s, 0.04 * s, 0.015 * s);
    ctx.fill();

    ctx.fillStyle = WHEELLOADER_WINDOW_COLOR;
    this.roundedRectPath(-0.06 * s, -0.21 * s, 0.16 * s, 0.15 * s, 0.03 * s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.moveTo(-0.02 * s, -0.20 * s);
    ctx.lineTo(0.05 * s, -0.20 * s);
    ctx.lineTo(-0.02 * s, -0.09 * s);
    ctx.lineTo(-0.05 * s, -0.09 * s);
    ctx.closePath();
    ctx.fill();

    // Access ladder on the side
    ctx.strokeStyle = WHEELLOADER_WHEEL_HUB; // silver
    ctx.lineWidth = 0.015 * s;
    ctx.beginPath();
    ctx.moveTo(-0.12 * s, -0.0 * s);
    ctx.lineTo(-0.12 * s, 0.21 * s);
    ctx.moveTo(-0.06 * s, -0.0 * s);
    ctx.lineTo(-0.06 * s, 0.21 * s);
    for (let r = 0; r < 4; r++) {
      const ry = 0.03 * s + r * 0.05 * s;
      ctx.moveTo(-0.12 * s, ry);
      ctx.lineTo(-0.06 * s, ry);
    }
    ctx.stroke();

    // Amber roof beacon.
    ctx.fillStyle = WHEELLOADER_BEACON_COLOR;
    ctx.beginPath();
    ctx.arc(0.01 * s, -0.28 * s, 0.04 * s, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(-0.005 * s, -0.29 * s, 0.013 * s, 0, Math.PI * 2);
    ctx.fill();

    // Front mudguard over the wheel: drawn before the frame block, so only its
    // forward sweep shows, hugging the tyre ahead of the frame.
    ctx.strokeStyle = detailColor;
    ctx.lineWidth = 0.03 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(fwX, wY, wR + 0.035 * s, Math.PI * 1.25, Math.PI * 1.97);
    ctx.stroke();

    // Front frame block over the front wheel (carries the lift arms).
    ctx.fillStyle = blue;
    this.roundedRectPath(0.03 * s, -0.02 * s, 0.30 * s, 0.24 * s, 0.05 * s);
    ctx.fill();
    ctx.fillStyle = blueDark;
    this.roundedRectPath(0.03 * s, 0.16 * s, 0.30 * s, 0.06 * s, 0.02 * s);
    ctx.fill();

    // Headlight with a glint and an angled mounting bracket.
    ctx.fillStyle = detailColor;
    this.roundedRectPath(0.28 * s, 0.0 * s, 0.05 * s, 0.05 * s, 0.01 * s);
    ctx.fill();
    ctx.fillStyle = WHEELLOADER_WHEEL_HUB;
    ctx.beginPath();
    ctx.arc(0.32 * s, 0.02 * s, 0.03 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(0.312 * s, 0.01 * s, 0.011 * s, 0, Math.PI * 2);
    ctx.fill();

    // Lift arms rising forward from the front frame to the raised bucket.
    const bx = WHEELLOADER_BUCKET_DX * s;
    const by = -WHEELLOADER_BUCKET_UP * s;
    const px = 0.07 * s, py = -0.05 * s; // arm pivot on the frame

    // Hydraulic cylinder for the boom
    ctx.strokeStyle = detailColor;
    ctx.lineWidth = 0.05 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.12 * s, 0.15 * s); // pivot on front frame
    ctx.lineTo(0.26 * s, 0.02 * s); // cylinder body
    ctx.stroke();
    // Chrome piston rod
    ctx.strokeStyle = WHEELLOADER_WHEEL_HUB;
    ctx.lineWidth = 0.02 * s;
    ctx.beginPath();
    ctx.moveTo(0.26 * s, 0.02 * s);
    ctx.lineTo(bx - 0.20 * s, by + 0.15 * s); // attached to boom
    ctx.stroke();

    // Main lift arm
    ctx.strokeStyle = WHEELLOADER_ARM_COLOR;
    ctx.lineWidth = 0.10 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(bx - 0.11 * s, by + 0.07 * s);
    ctx.stroke();
    ctx.strokeStyle = WHEELLOADER_ARM_DARK;
    ctx.lineWidth = 0.028 * s;
    ctx.beginPath();
    ctx.moveTo(px, py + 0.035 * s);
    ctx.lineTo(bx - 0.11 * s, by + 0.105 * s);
    ctx.stroke();
    
    // Bucket tilt cylinder (attaches to the middle of the arm and top of bucket)
    ctx.strokeStyle = detailColor;
    ctx.lineWidth = 0.035 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.32 * s, -0.28 * s);
    ctx.lineTo(0.42 * s, -0.38 * s);
    ctx.stroke();
    // Tilt piston rod
    ctx.strokeStyle = WHEELLOADER_WHEEL_HUB;
    ctx.lineWidth = 0.015 * s;
    ctx.beginPath();
    ctx.moveTo(0.42 * s, -0.38 * s);
    ctx.lineTo(bx - 0.14 * s, by - 0.10 * s); // attach to top of bucket bracket
    ctx.stroke();

    // Pivot bolt.
    ctx.fillStyle = WHEELLOADER_ARM_DARK;
    ctx.beginPath();
    ctx.arc(px, py, 0.04 * s, 0, Math.PI * 2);
    ctx.fill();

    // The bucket at the arm end, tilted back to cradle a balloon.
    this.drawWheelLoaderBucket(bx, by, s);
  }

  // A steel loader bucket around (bx, by): a back wall, a curved floor and a toothed
  // front lip, opening up-and-forward so it scoops the balloon it shoves.
  private drawWheelLoaderBucket(bx: number, by: number, s0: number): void {
    const ctx = this.ctx;
    const s = s0 * 0.82;
    ctx.save();
    ctx.translate(bx, by);

    // Dark mounting bracket where the lift arm and tilt link pin on.
    ctx.fillStyle = WHEELLOADER_BUCKET_DARK;
    this.roundedRectPath(-0.2 * s, -0.12 * s, 0.1 * s, 0.2 * s, 0.03 * s);
    ctx.fill();

    // Side plate of a curled scoop: rounded back sweeping into a flat floor and
    // a forward lip, the classic side-profile "C".
    const side = () => {
      ctx.beginPath();
      ctx.moveTo(-0.04 * s, -0.2 * s);
      ctx.bezierCurveTo(-0.22 * s, -0.12 * s, -0.2 * s, 0.17 * s, 0.02 * s, 0.18 * s);
      ctx.lineTo(0.26 * s, 0.18 * s);
      ctx.lineTo(0.26 * s, 0.11 * s);
      ctx.quadraticCurveTo(0.12 * s, -0.06 * s, -0.04 * s, -0.2 * s);
      ctx.closePath();
    };
    const steel = ctx.createLinearGradient(0, -0.2 * s, 0, 0.18 * s);
    steel.addColorStop(0, this.shadeColor(WHEELLOADER_BUCKET_COLOR, 0.28));
    steel.addColorStop(0.55, WHEELLOADER_BUCKET_COLOR);
    steel.addColorStop(1, this.shadeColor(WHEELLOADER_BUCKET_COLOR, -0.25));
    ctx.fillStyle = WHEELLOADER_BUCKET_DARK;
    ctx.save();
    ctx.translate(0.012 * s, 0.014 * s);
    side();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = steel;
    side();
    ctx.fill();

    // The curled shell's thick rolled edge (reads as the bucket's back wall).
    ctx.strokeStyle = this.shadeColor(WHEELLOADER_BUCKET_COLOR, 0.42);
    ctx.lineWidth = Math.max(1.5, 0.03 * s);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.04 * s, -0.19 * s);
    ctx.bezierCurveTo(-0.2 * s, -0.11 * s, -0.18 * s, 0.15 * s, 0.02 * s, 0.165 * s);
    ctx.stroke();

    // Inset side panel with two stiffening ribs.
    ctx.fillStyle = this.withAlpha(WHEELLOADER_BUCKET_DARK, 0.45);
    ctx.beginPath();
    ctx.moveTo(-0.02 * s, -0.1 * s);
    ctx.bezierCurveTo(-0.12 * s, -0.04 * s, -0.11 * s, 0.11 * s, 0.03 * s, 0.12 * s);
    ctx.lineTo(0.18 * s, 0.12 * s);
    ctx.quadraticCurveTo(0.08 * s, 0.0, -0.02 * s, -0.1 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = this.withAlpha(WHEELLOADER_BUCKET_DARK, 0.8);
    ctx.lineWidth = Math.max(1, 0.018 * s);
    for (const rx of [0.03, 0.1]) {
      ctx.beginPath();
      ctx.moveTo(rx * s, 0.165 * s);
      ctx.lineTo((rx - 0.05) * s, -0.02 * s);
      ctx.stroke();
    }

    // Hardened cutting edge and bolt-on teeth along the lip.
    ctx.fillStyle = WHEELLOADER_DETAIL_COLOR;
    this.roundedRectPath(0.0, 0.165 * s, 0.27 * s, 0.035 * s, 0.012 * s);
    ctx.fill();
    for (let k = 0; k < 2; k++) {
      const tx = 0.24 * s + k * 0.018 * s;
      const ty = 0.19 * s - k * 0.03 * s;
      ctx.fillStyle = '#D7DCE3';
      ctx.beginPath();
      ctx.moveTo(tx, ty - 0.03 * s);
      ctx.lineTo(tx + 0.07 * s, ty - 0.005 * s);
      ctx.lineTo(tx, ty + 0.01 * s);
      ctx.closePath();
      ctx.fill();
    }
    // Pin bosses on the bracket.
    this.paintPivotPin(-0.15 * s, -0.07 * s, 0.025 * s);
    this.paintPivotPin(-0.15 * s, 0.04 * s, 0.025 * s);

    ctx.restore();
  }

  drawWheelLoaderButton(loader: WheelLoaderManager): void {
    if (loader.isActive) return; // loader is out — no button
    const ctx = this.ctx;
    const cx = loader.buttonX;
    const cy = loader.buttonY;
    const r = loader.buttonRadius;
    const available = loader.isAvailable;

    // Invite-to-tap pulse glow when available.
    if (available) {
      const pulse = loader.buttonPulse;
      this.paintButtonHalo(cx, cy, r, pulse);
    }

    // Button disc.
    this.paintButtonDisc(cx, cy, r, available, WHEELLOADER_BODY_DARK);

    // Loader icon inside (dimmed during cooldown), facing right with the bucket raised,
    // plus a couple of motion chevrons ahead of the bucket to read as "shove".
    const si = r * 1.12;
    const icy = cy + r * 0.20;
    ctx.save();
    ctx.globalAlpha = available ? 1 : 0.4;
    this.cachedAt('icon|wheelloader', cx, cy, r, () => this.drawWheelLoaderRig(cx - r * 0.10, icy, si, 1, 0));
    ctx.strokeStyle = WHEELLOADER_BODY_DARK;
    ctx.lineWidth = Math.max(2, r * 0.08);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const chevBase = cx + r * 0.52;
    const chevY = icy - WHEELLOADER_BUCKET_UP * si;
    for (let k = 0; k < 2; k++) {
      const gx = chevBase + k * r * 0.2;
      ctx.beginPath();
      ctx.moveTo(gx, chevY - r * 0.14);
      ctx.lineTo(gx + r * 0.13, chevY);
      ctx.lineTo(gx, chevY + r * 0.14);
      ctx.stroke();
    }
    ctx.restore();

    // Cooldown loading ring.
    if (!available) {
      const progress = loader.cooldownProgress;
      ctx.save();
      ctx.lineWidth = Math.max(3, r * 0.12);
      ctx.lineCap = 'round';
      ctx.strokeStyle = WHEELLOADER_BODY_DARK;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ── Motor grader ─────────────────────────────────────────────────────────

  drawGrader(grader: GraderManager): void {
    if (grader.alpha <= 0) return;
    this.ctx.save();
    this.ctx.globalAlpha = grader.alpha;
    this.drawGraderRig(grader.x, grader.y + grader.size * 0.43, grader.size,
      grader.wheelPhase, grader.bladeTilt, grader.bladePulse);
    this.ctx.restore();
  }

  drawGraderButton(grader: GraderManager): void {
    if (grader.isActive) return;
    const { buttonX: x, buttonY: y, buttonRadius: r } = grader;
    this.drawNewVehicleButton(
      x, y, r, grader.isAvailable, grader.buttonPulse, GRADER_TEAL, grader.cooldownProgress,
      () => this.drawGraderRig(x, y + r * 0.4, r * 1.72, 0, 1, 0, true), 'grader',
    );
  }

  // Side elevation in a 200-unit wheelbase drawing, with the ground at y=0.
  private drawGraderRig(
    x: number, ground: number, size: number, travel: number, tilt: number, pulse: number, icon = false,
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, ground);
    ctx.scale(size / 200, size / 200);
    ctx.lineJoin = ctx.lineCap = 'round';
    const ink = '#253946';
    const orange = '#B45D12';
    const panel = (x: number, y: number, w: number, h: number, radius: number, fill: string) => {
      ctx.fillStyle = fill;
      this.roundedRectPath(x, y, w, h, radius);
      ctx.fill();
    };

    // The high, open gooseneck leaves daylight above the mid-mounted blade.
    ctx.beginPath();
    ctx.moveTo(-26, -28);
    ctx.quadraticCurveTo(8, -54, 51, -54);
    ctx.lineTo(81, -20);
    ctx.strokeStyle = orange;
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = GRADER_GOLD;
    ctx.lineWidth = 10;
    ctx.stroke();
    if (!icon) {
      ctx.strokeStyle = '#FFED94';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, -39);
      ctx.quadraticCurveTo(10, -57, 51, -57);
      ctx.lineTo(72, -34);
      ctx.stroke();
      panel(61, -49, 10, 8, 3, GRADER_TEAL);
      panel(66, -48, 5, 6, 2, '#FFFAD1');
      panel(-84, -68, 6, 24, 2, ink);
      panel(-86, -70, 10, 5, 2, '#49626C');
    }

    // Engine, tandem bogie, glazed cab and sunny overhanging roof.
    panel(-98, -51, 84, 31, 7, orange);
    panel(-97, -51, 83, 25, 6, GRADER_GOLD);
    panel(-96, -28, 79, 12, 4, GRADER_TEAL);
    panel(-55, -83, 42, 52, 5, GRADER_TEAL);
    panel(-50, -78, 32, 32, 3, '#77D8FC');
    ctx.fillStyle = '#DDF8FF';
    ctx.beginPath();
    ctx.moveTo(-48, -77);
    ctx.lineTo(-27, -77);
    ctx.lineTo(-49, -55);
    ctx.closePath();
    ctx.fill();
    panel(-55, -44, 42, 13, 3, GRADER_GOLD);
    panel(-60, -88, 52, 8, 4, GRADER_GOLD);
    panel(-46, -96, 12, 9, 4, '#FF672E');
    if (!icon) {
      panel(-46, -90, 13, 3, 1, ink);
      panel(-43, -95, 4, 4, 2, '#FFF1B6');
      panel(-54, -87, 40, 2, 1, '#FFF1AD');
      panel(-42, -79, 3, 34, 1, GRADER_TEAL);
      panel(-50, -42, 9, 3, 1, ink);
      panel(-98, -45, 5, 9, 2, '#FF492E');
      for (let i = 0; i < 5; i++) panel(-88 + 6 * i, -46, 3, 10, 1.5, GRADER_TEAL);
      panel(-97, -35, 75, 4, 2, '#FFDD60');
    }

    // Twin hydraulic links follow the blade as it lifts and changes pitch.
    const bladeX = 200 * GRADER_BLADE_DX;
    const half = 200 * GRADER_BLADE_HALF;
    const bladeY = -19 - 9 * (1 - Math.abs(tilt)) - 6 * pulse;
    ctx.strokeStyle = GRADER_TEAL;
    ctx.lineWidth = icon ? 6 : 4;
    ctx.beginPath();
    ctx.moveTo(1, -46);
    ctx.lineTo(bladeX + 4, bladeY);
    ctx.lineTo(34, -52);
    ctx.stroke();
    if (!icon) {
      panel(-3, -50, 8, 8, 4, orange);
      panel(30, -56, 8, 8, 4, orange);
    }
    ctx.save();
    ctx.translate(bladeX, bladeY);
    ctx.rotate(tilt * 0.26);
    panel(-half, -9, half * 2, 19, 3, ink);
    panel(-half + 2, -7, half * 2 - 4, 13, 2, '#93C6D9');
    panel(-half, -9, half * 2, 4, 2, '#E7FCFF');
    if (!icon) {
      for (let i = -20; i <= 20; i += 10) panel(i - 1, 2, 2.5, 2.5, 1, '#476477');
      panel(-half + 1, -6, 5, 12, 2, GRADER_GOLD);
      panel(half - 6, -6, 5, 12, 2, GRADER_GOLD);
    }
    if (pulse > 0) {
      ctx.globalAlpha *= pulse;
      ctx.fillStyle = '#FFFFD2';
      for (const side of [-1, 1]) {
        const dx = side * (half + 3);
        const dy = -14 - 18 * (1 - pulse);
        ctx.beginPath();
        ctx.moveTo(dx, dy - 11);
        ctx.quadraticCurveTo(dx, dy, dx + 8, dy);
        ctx.quadraticCurveTo(dx, dy, dx, dy + 11);
        ctx.quadraticCurveTo(dx, dy, dx - 8, dy);
        ctx.quadraticCurveTo(dx, dy, dx, dy - 11);
        ctx.fill();
      }
    }
    ctx.restore();

    for (const wx of [-80, -40, 80]) {
      this.drawToyWheel(wx, -19, 17, travel * 200 / size, '#28313E', GRADER_GOLD, ink);
    }
    ctx.restore();
  }

  // ── New right-column toy vehicles ──────────────────────────────────────────

  drawJeep(jeep: JeepManager): void {
    if (jeep.alpha <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = jeep.alpha;
    this.drawJeepRig(jeep.x, jeep.y, jeep.size, jeep.facing, jeep.wheelPhase, jeep.bonkPulse, jeep.vel);
    ctx.restore();
  }

  private drawJeepRig(
    cx: number, cy: number, s: number, facing: number, wheelPhase: number, bonkPulse: number, speed = 0,
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(facing >= 0 ? 1 : -1, 1);
    // Suspension: the body jiggles over the bumps in proportion to its speed
    // (wheels stay planted). Tied to distance rolled so it settles when parked.
    const bounce = Math.min(1, Math.abs(speed) / 115);
    const bob = bounce * s * (0.009 * Math.sin(wheelPhase * 0.11) + 0.005 * Math.sin(wheelPhase * 0.29 + 1.3));

    const bodyColor = JEEP_BODY_COLOR;
    const darkBody = JEEP_BODY_DARK;
    const highlightBody = this.shadeColor(bodyColor, 0.35);
    const detailColor = JEEP_DETAIL_COLOR;
    const wheelColor = JEEP_WHEEL_COLOR;
    const hubColor = JEEP_WHEEL_HUB;

    ctx.save();
    ctx.translate(0, bob);

    // 2. Chassis / Underbody & Rocker Step Rails
    ctx.fillStyle = detailColor;
    this.roundedRectPath(-0.46 * s, 0.12 * s, 0.92 * s, 0.10 * s, 0.03 * s);
    ctx.fill();

    ctx.fillStyle = darkBody;
    this.roundedRectPath(-0.16 * s, 0.14 * s, 0.32 * s, 0.04 * s, 0.015 * s);
    ctx.fill();
    ctx.fillStyle = '#A0B0B8';
    this.roundedRectPath(-0.14 * s, 0.145 * s, 0.28 * s, 0.015 * s, 0.005 * s);
    ctx.fill();

    // 3. Main Jeep Body & Hood
    ctx.fillStyle = bodyColor;
    this.roundedRectPath(-0.48 * s, -0.06 * s, 0.44 * s, 0.20 * s, 0.04 * s);
    ctx.fill();

    this.roundedRectPath(-0.08 * s, -0.14 * s, 0.56 * s, 0.28 * s, 0.05 * s);
    ctx.fill();

    // Door cutout & tub rim
    ctx.beginPath();
    ctx.moveTo(-0.48 * s, -0.06 * s);
    ctx.lineTo(-0.10 * s, -0.06 * s);
    ctx.lineTo(-0.06 * s, -0.14 * s);
    ctx.lineTo(0.48 * s, -0.14 * s);
    ctx.lineTo(0.48 * s, 0.14 * s);
    ctx.lineTo(-0.48 * s, 0.14 * s);
    ctx.closePath();
    ctx.fill();

    // Top Hood Sheen / Cowl Highlight
    ctx.fillStyle = highlightBody;
    this.roundedRectPath(-0.04 * s, -0.14 * s, 0.50 * s, 0.04 * s, 0.02 * s);
    ctx.fill();

    // Lower Body Shadow Trim Line
    ctx.fillStyle = darkBody;
    this.roundedRectPath(-0.46 * s, 0.08 * s, 0.92 * s, 0.05 * s, 0.02 * s);
    ctx.fill();

    // Heavy black fender flares hugging the top of each wheel.
    ctx.strokeStyle = detailColor;
    ctx.lineWidth = 0.05 * s;
    ctx.lineCap = 'round';
    for (const wx of [-0.28 * s, 0.28 * s]) {
      ctx.beginPath();
      ctx.arc(wx, 0.22 * s, 0.215 * s, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }

    // 4. Iconic Vertical Front Grille Slots
    ctx.fillStyle = detailColor;
    this.roundedRectPath(0.45 * s, -0.13 * s, 0.04 * s, 0.23 * s, 0.015 * s);
    ctx.fill();
    ctx.fillStyle = darkBody;
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(0.46 * s, -0.10 * s + i * 0.05 * s, 0.025 * s, 0.03 * s);
    }

    // 5. Classic Round Headlight & Indicator
    ctx.fillStyle = detailColor;
    ctx.beginPath();
    ctx.arc(0.47 * s, -0.04 * s, 0.05 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF8D0';
    ctx.beginPath();
    ctx.arc(0.475 * s, -0.04 * s, 0.04 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0.465 * s, -0.055 * s, 0.015 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF9800';
    ctx.beginPath();
    ctx.arc(0.47 * s, 0.05 * s, 0.022 * s, 0, Math.PI * 2);
    ctx.fill();

    // 6. Rear Taillight Assembly
    ctx.fillStyle = detailColor;
    this.roundedRectPath(-0.50 * s, -0.01 * s, 0.03 * s, 0.07 * s, 0.01 * s);
    ctx.fill();
    ctx.fillStyle = '#E53935';
    this.roundedRectPath(-0.505 * s, 0.0 * s, 0.025 * s, 0.05 * s, 0.008 * s);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-0.505 * s, 0.01 * s, 0.008 * s, 0.015 * s);

    // 7. Interior: Bucket Seats, Headrests, Steering Wheel & Dashboard
    ctx.fillStyle = JEEP_SEAT_COLOR;
    this.roundedRectPath(-0.38 * s, -0.24 * s, 0.18 * s, 0.18 * s, 0.04 * s);
    ctx.fill();
    this.roundedRectPath(-0.35 * s, -0.32 * s, 0.12 * s, 0.09 * s, 0.03 * s);
    ctx.fill();

    this.roundedRectPath(-0.16 * s, -0.28 * s, 0.22 * s, 0.22 * s, 0.05 * s);
    ctx.fill();
    this.roundedRectPath(-0.12 * s, -0.37 * s, 0.14 * s, 0.10 * s, 0.035 * s);
    ctx.fill();

    ctx.strokeStyle = this.shadeColor(JEEP_SEAT_COLOR, -0.25);
    ctx.lineWidth = Math.max(1, s * 0.012);
    ctx.beginPath();
    ctx.moveTo(-0.05 * s, -0.28 * s);
    ctx.lineTo(-0.05 * s, -0.06 * s);
    ctx.stroke();

    ctx.fillStyle = detailColor;
    this.roundedRectPath(0.04 * s, -0.16 * s, 0.06 * s, 0.10 * s, 0.02 * s);
    ctx.fill();

    ctx.strokeStyle = detailColor;
    ctx.lineWidth = Math.max(2, s * 0.02);
    ctx.beginPath();
    ctx.moveTo(0.08 * s, -0.10 * s);
    ctx.lineTo(0.16 * s, -0.20 * s);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.8, s * 0.018);
    ctx.beginPath();
    ctx.arc(0.18 * s, -0.22 * s, 0.045 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = Math.max(1, s * 0.01);
    ctx.beginPath();
    ctx.moveTo(0.18 * s, -0.22 * s);
    ctx.lineTo(0.18 * s, -0.265 * s);
    ctx.moveTo(0.18 * s, -0.22 * s);
    ctx.lineTo(0.14 * s, -0.19 * s);
    ctx.moveTo(0.18 * s, -0.22 * s);
    ctx.lineTo(0.22 * s, -0.19 * s);
    ctx.stroke();

    // 8. Slanted Windshield & Frame
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(0.04 * s, -0.14 * s);
    ctx.lineTo(-0.03 * s, -0.48 * s);
    ctx.lineTo(0.26 * s, -0.48 * s);
    ctx.lineTo(0.24 * s, -0.14 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = detailColor;
    ctx.lineWidth = Math.max(1.5, s * 0.015);
    ctx.stroke();

    ctx.fillStyle = JEEP_WINDOW_COLOR;
    ctx.beginPath();
    ctx.moveTo(0.06 * s, -0.16 * s);
    ctx.lineTo(-0.01 * s, -0.45 * s);
    ctx.lineTo(0.24 * s, -0.45 * s);
    ctx.lineTo(0.22 * s, -0.16 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.moveTo(0.02 * s, -0.42 * s);
    ctx.lineTo(0.09 * s, -0.42 * s);
    ctx.lineTo(0.14 * s, -0.18 * s);
    ctx.lineTo(0.08 * s, -0.18 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = detailColor;
    ctx.fillRect(0.10 * s, -0.47 * s, 0.03 * s, 0.03 * s);

    ctx.strokeStyle = detailColor;
    ctx.lineWidth = Math.max(1, s * 0.012);
    ctx.beginPath();
    ctx.moveTo(0.09 * s, -0.17 * s);
    ctx.lineTo(0.14 * s, -0.28 * s);
    ctx.moveTo(0.19 * s, -0.17 * s);
    ctx.lineTo(0.23 * s, -0.27 * s);
    ctx.stroke();

    // 9. Heavy Tubular Roll Cage
    ctx.strokeStyle = detailColor;
    ctx.lineWidth = Math.max(2.5, s * 0.028);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(-0.02 * s, -0.48 * s);
    ctx.lineTo(-0.22 * s, -0.48 * s);
    ctx.lineTo(-0.46 * s, -0.06 * s);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-0.22 * s, -0.06 * s);
    ctx.lineTo(-0.22 * s, -0.48 * s);
    ctx.stroke();

    ctx.lineWidth = Math.max(1.8, s * 0.02);
    ctx.beginPath();
    ctx.moveTo(-0.22 * s, -0.28 * s);
    ctx.lineTo(-0.42 * s, -0.06 * s);
    ctx.stroke();

    // 10. Heavy Front Bumper & Winch / Bonk Push Plate
    const pushNudge = bonkPulse * 0.035 * s;
    ctx.fillStyle = detailColor;
    this.roundedRectPath(0.44 * s, 0.06 * s, 0.08 * s, 0.09 * s, 0.02 * s);
    ctx.fill();

    ctx.fillStyle = detailColor;
    this.roundedRectPath(0.46 * s + pushNudge, 0.04 * s, 0.16 * s, 0.10 * s, 0.03 * s);
    ctx.fill();

    ctx.fillStyle = '#C0D0D8';
    this.roundedRectPath(0.48 * s + pushNudge, 0.055 * s, 0.12 * s, 0.025 * s, 0.01 * s);
    ctx.fill();

    ctx.fillStyle = hubColor;
    this.roundedRectPath(0.50 * s + pushNudge, 0.075 * s, 0.06 * s, 0.04 * s, 0.015 * s);
    ctx.fill();

    // 11. Mounted Tailgate Spare Tire (at rear)
    ctx.save();
    ctx.translate(-0.54 * s, 0.03 * s);
    ctx.fillStyle = detailColor;
    ctx.fillRect(0.04 * s, -0.05 * s, 0.06 * s, 0.10 * s);
    ctx.fillStyle = wheelColor;
    this.roundedRectPath(-0.06 * s, -0.13 * s, 0.09 * s, 0.24 * s, 0.04 * s);
    ctx.fill();
    ctx.fillStyle = detailColor;
    for (let k = -2; k <= 2; k++) {
      ctx.fillRect(-0.07 * s, k * 0.04 * s - 0.01 * s, 0.03 * s, 0.02 * s);
    }
    ctx.fillStyle = hubColor;
    this.roundedRectPath(-0.05 * s, -0.06 * s, 0.05 * s, 0.12 * s, 0.02 * s);
    ctx.fill();
    ctx.restore();

    ctx.restore(); // end of the sprung body

    // 12. Off-Road Wheels (Front & Rear)
    const effectivePhase = facing * wheelPhase;
    for (const wx of [-0.28 * s, 0.28 * s]) {
      this.drawToyWheel(wx, 0.22 * s, 0.19 * s, effectivePhase, wheelColor, hubColor, detailColor);
    }

    ctx.restore();
  }

  drawBackhoe(backhoe: BackhoeManager): void {
    if (backhoe.alpha <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = backhoe.alpha;
    this.drawBackhoeRig(backhoe, backhoe.x, backhoe.y, backhoe.size, backhoe.facing, backhoe.wheelPhase);
    ctx.restore();
  }

  private drawBackhoeRig(backhoe: BackhoeManager | null, cx: number, cy: number, s: number, facing: number, wheelPhase: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(facing >= 0 ? 1 : -1, 1);
    const effectivePhase = facing * wheelPhase;

    const bodyColor = BACKHOE_BODY_COLOR;
    const darkBody = BACKHOE_DETAIL_COLOR;
    const highlightBody = this.shadeColor(BACKHOE_BODY_COLOR, 0.28);
    const cabColor = BACKHOE_CAB_COLOR;
    const windowColor = BACKHOE_WINDOW_COLOR;
    const wheelColor = BACKHOE_WHEEL_COLOR;
    const hubColor = BACKHOE_WHEEL_HUB;
    const bucketColor = BACKHOE_BUCKET_COLOR;
    const bucketDark = BACKHOE_BUCKET_DARK;

    // 2. Heavy Steel Underbody & Chassis Beam
    ctx.fillStyle = darkBody;
    this.roundedRectPath(-0.50 * s, 0.08 * s, 0.98 * s, 0.14 * s, 0.03 * s);
    ctx.fill();

    // Side Step Ladder to Cab
    ctx.fillStyle = '#5A626C';
    this.roundedRectPath(-0.10 * s, 0.12 * s, 0.16 * s, 0.08 * s, 0.015 * s);
    ctx.fill();
    ctx.fillStyle = darkBody;
    ctx.fillRect(-0.08 * s, 0.14 * s, 0.12 * s, 0.015 * s);
    ctx.fillRect(-0.08 * s, 0.17 * s, 0.12 * s, 0.015 * s);

    // 3. Rear Vertical Outrigger Stabilizers
    // Raised for travel: an angled leg reaching back past the rear tyre, ending
    // in a ground pad.
    ctx.strokeStyle = darkBody;
    ctx.lineWidth = 0.05 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.42 * s, -0.04 * s);
    ctx.lineTo(-0.58 * s, 0.10 * s);
    ctx.stroke();
    ctx.fillStyle = darkBody;
    this.roundedRectPath(-0.65 * s, 0.10 * s, 0.13 * s, 0.035 * s, 0.012 * s);
    ctx.fill();

    // 4. Rear Swivel Kingpost Vertical Carriage (JCB Chevron Stripes) — the
    // digger arm's shoulder pin sits at its top.
    ctx.fillStyle = bodyColor;
    this.roundedRectPath(-0.44 * s, -0.30 * s, 0.10 * s, 0.40 * s, 0.03 * s);
    ctx.fill();
    ctx.fillStyle = darkBody;
    for (let c = 0; c < 3; c++) {
      const cyPos = -0.18 * s + c * 0.08 * s;
      ctx.beginPath();
      ctx.moveTo(-0.44 * s, cyPos);
      ctx.lineTo(-0.39 * s, cyPos + 0.03 * s);
      ctx.lineTo(-0.44 * s, cyPos + 0.06 * s);
      ctx.lineTo(-0.39 * s, cyPos + 0.03 * s);
      ctx.lineTo(-0.34 * s, cyPos + 0.06 * s);
      ctx.lineTo(-0.34 * s, cyPos + 0.03 * s);
      ctx.lineTo(-0.39 * s, cyPos);
      ctx.closePath();
      ctx.fill();
    }

    // 5. Main Slanted Engine Hood (Front)
    ctx.fillStyle = bodyColor;
    this.roundedRectPath(0.04 * s, -0.16 * s, 0.44 * s, 0.28 * s, 0.05 * s);
    ctx.fill();

    ctx.fillStyle = highlightBody;
    this.roundedRectPath(0.06 * s, -0.16 * s, 0.40 * s, 0.04 * s, 0.02 * s);
    ctx.fill();

    // Black Side Air Vents on Hood
    ctx.fillStyle = darkBody;
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(0.24 * s + i * 0.045 * s, -0.10 * s, 0.025 * s, 0.12 * s);
    }

    // Chrome Vertical Exhaust Pipe with Rain Flapper Cap
    ctx.fillStyle = '#A0ABBA';
    ctx.fillRect(0.18 * s, -0.38 * s, 0.035 * s, 0.24 * s);
    this.roundedRectPath(0.16 * s, -0.41 * s, 0.075 * s, 0.035 * s, 0.01 * s);
    ctx.fill();
    ctx.fillStyle = darkBody;
    this.roundedRectPath(0.165 * s, -0.43 * s, 0.065 * s, 0.022 * s, 0.008 * s);
    ctx.fill();

    // 6. High-Visibility Full-Glass Cab
    ctx.fillStyle = cabColor;
    this.roundedRectPath(-0.34 * s, -0.46 * s, 0.44 * s, 0.40 * s, 0.06 * s);
    ctx.fill();

    ctx.fillStyle = highlightBody;
    this.roundedRectPath(-0.32 * s, -0.46 * s, 0.40 * s, 0.04 * s, 0.02 * s);
    ctx.fill();

    // Panoramic Windows
    ctx.fillStyle = windowColor;
    this.roundedRectPath(-0.30 * s, -0.40 * s, 0.38 * s, 0.28 * s, 0.03 * s);
    ctx.fill();

    // Dual Diagonal Glare Reflections
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.moveTo(-0.24 * s, -0.38 * s);
    ctx.lineTo(-0.16 * s, -0.38 * s);
    ctx.lineTo(-0.22 * s, -0.14 * s);
    ctx.lineTo(-0.28 * s, -0.14 * s);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-0.08 * s, -0.38 * s);
    ctx.lineTo(-0.02 * s, -0.38 * s);
    ctx.lineTo(-0.08 * s, -0.14 * s);
    ctx.lineTo(-0.14 * s, -0.14 * s);
    ctx.closePath();
    ctx.fill();

    // Door Frame & Window Pillars
    ctx.strokeStyle = darkBody;
    ctx.lineWidth = Math.max(1.5, s * 0.015);
    ctx.beginPath();
    ctx.moveTo(-0.04 * s, -0.40 * s);
    ctx.lineTo(-0.04 * s, -0.12 * s);
    ctx.strokeRect(-0.20 * s, -0.40 * s, 0.24 * s, 0.28 * s);
    ctx.stroke();

    // Orange Safety Strobe Beacon on Roof
    ctx.fillStyle = '#FF9800';
    this.roundedRectPath(-0.02 * s, -0.51 * s, 0.05 * s, 0.05 * s, 0.015 * s);
    ctx.fill();
    ctx.fillStyle = '#FFF8D0';
    ctx.fillRect(-0.01 * s, -0.50 * s, 0.03 * s, 0.02 * s);

    // 7. Headlights & Spotlights
    ctx.fillStyle = '#FFF8D0';
    ctx.beginPath();
    ctx.arc(0.46 * s, -0.06 * s, 0.04 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0.45 * s, -0.075 * s, 0.014 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF5C2';
    ctx.beginPath();
    ctx.arc(-0.32 * s, -0.40 * s, 0.03 * s, 0, Math.PI * 2);
    ctx.fill();

    // 8. Front Loader Arms & Bucket (Dynamic Pose)
    // loaderLift eases 0 (bucket down) → 1 (raised to hand off), smoothstepped.
    const rawLift = backhoe?.loaderLift ?? 0;
    const lift = rawLift * rawLift * (3 - 2 * rawLift);
    const lerp = (a: number, b: number): number => (a + (b - a) * lift) * s;

    const armEndX = lerp(0.52, 0.56);
    const armEndY = lerp(0.04, -0.36);
    const bucketTopY = lerp(-0.16, -0.56);
    const bucketBotY = lerp(0.10, -0.30);

    // Main Triangulated Loader Arm
    ctx.fillStyle = darkBody;
    ctx.beginPath();
    ctx.moveTo(0.06 * s, 0.04 * s);
    ctx.lineTo(armEndX, armEndY);
    ctx.lineTo(armEndX - 0.04 * s, armEndY + 0.08 * s);
    ctx.lineTo(0.02 * s, 0.10 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(0.08 * s, 0.05 * s);
    ctx.lineTo(armEndX - 0.02 * s, armEndY + 0.02 * s);
    ctx.lineTo(armEndX - 0.05 * s, armEndY + 0.06 * s);
    ctx.lineTo(0.04 * s, 0.08 * s);
    ctx.closePath();
    ctx.fill();

    // Arm Frame Pivot Pins
    for (const [px, py] of [[0.06 * s, 0.07 * s], [armEndX - 0.03 * s, armEndY + 0.04 * s]] as const) {
      ctx.fillStyle = darkBody;
      ctx.beginPath();
      ctx.arc(px, py, 0.03 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E0E8F0';
      ctx.beginPath();
      ctx.arc(px, py, 0.012 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Upper Hydraulic Ram for Front Loader Bucket
    const cylStartX = 0.16 * s;
    const cylStartY = lerp(-0.12, -0.04);
    const cylEndX = 0.40 * s;
    const cylEndY = lerp(-0.04, -0.22);

    ctx.strokeStyle = darkBody;
    ctx.lineWidth = Math.max(3, s * 0.03);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cylStartX, cylStartY);
    ctx.lineTo((cylStartX + cylEndX) / 2, (cylStartY + cylEndY) / 2);
    ctx.stroke();

    ctx.strokeStyle = '#E0E8F0';
    ctx.lineWidth = Math.max(1.8, s * 0.018);
    ctx.beginPath();
    ctx.moveTo((cylStartX + cylEndX) / 2, (cylStartY + cylEndY) / 2);
    ctx.lineTo(cylEndX, cylEndY);
    ctx.stroke();

    // Heavy Front Loader Scoop Bucket
    ctx.fillStyle = bucketColor;
    ctx.beginPath();
    ctx.moveTo(0.46 * s, bucketTopY);
    ctx.lineTo(0.72 * s, bucketTopY + 0.08 * s);
    ctx.quadraticCurveTo(0.76 * s, bucketBotY - 0.02 * s, 0.64 * s, bucketBotY + 0.04 * s);
    ctx.lineTo(0.44 * s, bucketBotY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bucketDark;
    ctx.beginPath();
    ctx.moveTo(0.50 * s, bucketTopY + 0.04 * s);
    ctx.lineTo(0.68 * s, bucketTopY + 0.10 * s);
    ctx.lineTo(0.60 * s, bucketBotY - 0.04 * s);
    ctx.lineTo(0.46 * s, bucketBotY - 0.04 * s);
    ctx.closePath();
    ctx.fill();

    // Digger Teeth on Front Bucket
    ctx.fillStyle = '#E0E6ED';
    for (let t = 0; t < 4; t++) {
      const ty = bucketTopY + 0.06 * s + t * 0.05 * s;
      ctx.beginPath();
      ctx.moveTo(0.70 * s, ty);
      ctx.lineTo(0.78 * s, ty + 0.015 * s);
      ctx.lineTo(0.68 * s, ty + 0.03 * s);
      ctx.closePath();
      ctx.fill();
    }

    // 9. Black fender flares hugging the top of each wheel.
    ctx.strokeStyle = darkBody;
    ctx.lineCap = 'round';
    for (const [fx, fr] of [[-0.30, 0.21], [0.29, 0.16]] as const) {
      ctx.lineWidth = 0.05 * s;
      ctx.beginPath();
      ctx.arc(fx * s, 0.23 * s, (fr + 0.025) * s, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }

    // 10. Off-Road Wheels: big rear drive wheel, medium front steering wheel.
    this.drawToyWheel(-0.30 * s, 0.23 * s, 0.21 * s, effectivePhase, wheelColor, hubColor, darkBody);
    this.drawToyWheel(0.29 * s, 0.23 * s, 0.16 * s, effectivePhase, wheelColor, hubColor, darkBody);

    ctx.restore();

    if (backhoe) {
      this.drawColoredArm(
        s, backhoe.shoulderX, backhoe.shoulderY, backhoe.elbowX, backhoe.elbowY,
        backhoe.bucketX, backhoe.bucketY, backhoe.bucketAngle,
        BACKHOE_ARM_COLOR, BACKHOE_ARM_DARK, BACKHOE_BUCKET_COLOR,
      );
    }
  }

  drawWheeledExcavator(ex: WheeledExcavatorManager): void {
    if (ex.alpha <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = ex.alpha;
    this.drawWheeledExcavatorBase(ex.x, ex.y, ex.size, ex.facing, ex.wheelPhase, ex.houseAngle);
    this.drawColoredArm(
      ex.size, ex.shoulderX, ex.shoulderY, ex.elbowX, ex.elbowY,
      ex.bucketX, ex.bucketY, ex.bucketAngle,
      WHEELED_EXCAVATOR_ARM_COLOR, WHEELED_EXCAVATOR_ARM_DARK, WHEELED_EXCAVATOR_BUCKET_COLOR,
    );
    ctx.restore();
  }

  private drawWheeledExcavatorBase(cx: number, cy: number, s: number, facing: number, wheelPhase: number, houseAngle: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(facing >= 0 ? 1 : -1, 1);
    const effectivePhase = facing * wheelPhase;
    const detail = WHEELED_EXCAVATOR_DETAIL_COLOR;

    // Chassis deck, with a teal trim line.
    ctx.fillStyle = detail;
    this.roundedRectPath(-0.48 * s, 0.08 * s, 0.96 * s, 0.15 * s, 0.04 * s);
    ctx.fill();
    ctx.fillStyle = WHEELED_EXCAVATOR_BODY_DARK;
    this.roundedRectPath(-0.46 * s, 0.095 * s, 0.92 * s, 0.03 * s, 0.015 * s);
    ctx.fill();

    // Stabilizer blade on the undercarriage front: push arm + a curved plate.
    ctx.strokeStyle = detail;
    ctx.lineWidth = 0.045 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.40 * s, 0.18 * s);
    ctx.lineTo(0.535 * s, 0.25 * s);
    ctx.stroke();
    ctx.fillStyle = WHEELED_EXCAVATOR_BODY_DARK;
    ctx.beginPath();
    ctx.moveTo(0.52 * s, 0.15 * s);
    ctx.lineTo(0.575 * s, 0.15 * s);
    ctx.quadraticCurveTo(0.55 * s, 0.25 * s, 0.59 * s, 0.36 * s);
    ctx.lineTo(0.525 * s, 0.36 * s);
    ctx.quadraticCurveTo(0.50 * s, 0.25 * s, 0.52 * s, 0.15 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = detail;
    this.roundedRectPath(0.52 * s, 0.335 * s, 0.075 * s, 0.03 * s, 0.01 * s);
    ctx.fill();

    // Two axles of chunky road tyres under black fender flares.
    for (const wx of [-0.29 * s, 0.29 * s]) {
      ctx.strokeStyle = detail;
      ctx.lineWidth = 0.05 * s;
      ctx.beginPath();
      ctx.arc(wx, 0.25 * s, 0.19 * s, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      this.drawToyWheel(
        wx, 0.25 * s, 0.165 * s, effectivePhase,
        WHEELED_EXCAVATOR_WHEEL_COLOR, WHEELED_EXCAVATOR_WHEEL_HUB, detail,
      );
    }

    // Slew ring the house turns on (fills the seam when the house leans).
    ctx.fillStyle = detail;
    this.roundedRectPath(-0.32 * s, 0.04 * s, 0.64 * s, 0.06 * s, 0.02 * s);
    ctx.fill();

    // The house leans a touch with the swing, pivoting on the slew ring centre.
    ctx.save();
    ctx.translate(0, 0.07 * s);
    ctx.rotate((houseAngle + Math.PI / 2) * 0.08);
    ctx.translate(0, -0.07 * s);

    // Exhaust stack rising behind the house.
    ctx.fillStyle = detail;
    ctx.fillRect(-0.30 * s, -0.32 * s, 0.04 * s, 0.14 * s);
    ctx.fillRect(-0.33 * s, -0.36 * s, 0.10 * s, 0.04 * s);

    // Counterweight block at the back of the house.
    ctx.fillStyle = WHEELED_EXCAVATOR_BODY_DARK;
    this.roundedRectPath(-0.43 * s, -0.14 * s, 0.14 * s, 0.22 * s, 0.03 * s);
    ctx.fill();

    // House body with a top sheen and a lower shade for roundness.
    ctx.fillStyle = WHEELED_EXCAVATOR_BODY_COLOR;
    this.roundedRectPath(-0.37 * s, -0.18 * s, 0.70 * s, 0.27 * s, 0.06 * s);
    ctx.fill();
    ctx.fillStyle = this.shadeColor(WHEELED_EXCAVATOR_BODY_COLOR, 0.25);
    this.roundedRectPath(-0.35 * s, -0.18 * s, 0.42 * s, 0.04 * s, 0.02 * s);
    ctx.fill();
    ctx.fillStyle = WHEELED_EXCAVATOR_BODY_DARK;
    this.roundedRectPath(-0.37 * s, 0.035 * s, 0.70 * s, 0.055 * s, 0.025 * s);
    ctx.fill();

    // Engine grille louvres.
    ctx.fillStyle = detail;
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(-0.25 * s + i * 0.04 * s, -0.10 * s, 0.02 * s, 0.12 * s);
    }

    // Handrail along the house top (walkway to the cab).
    ctx.strokeStyle = detail;
    ctx.lineWidth = Math.max(1, s * 0.014);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.33 * s, -0.26 * s);
    ctx.lineTo(-0.02 * s, -0.26 * s);
    ctx.moveTo(-0.30 * s, -0.26 * s);
    ctx.lineTo(-0.30 * s, -0.18 * s);
    ctx.moveTo(-0.16 * s, -0.26 * s);
    ctx.lineTo(-0.16 * s, -0.18 * s);
    ctx.moveTo(-0.04 * s, -0.26 * s);
    ctx.lineTo(-0.04 * s, -0.18 * s);
    ctx.stroke();

    // Operator cab with a roof rim and an amber beacon.
    ctx.fillStyle = WHEELED_EXCAVATOR_CAB_COLOR;
    this.roundedRectPath(0.05 * s, -0.39 * s, 0.27 * s, 0.27 * s, 0.05 * s);
    ctx.fill();
    ctx.fillStyle = detail;
    this.roundedRectPath(0.04 * s, -0.415 * s, 0.29 * s, 0.035 * s, 0.015 * s);
    ctx.fill();
    ctx.fillStyle = '#FFC043';
    ctx.beginPath();
    ctx.arc(0.185 * s, -0.415 * s, 0.035 * s, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(0.175 * s, -0.425 * s, 0.012 * s, 0, Math.PI * 2);
    ctx.fill();

    // Cab glass with a diagonal glare glint (matches the other cabs).
    ctx.fillStyle = WHEELED_EXCAVATOR_WINDOW_COLOR;
    this.roundedRectPath(0.10 * s, -0.34 * s, 0.17 * s, 0.16 * s, 0.03 * s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.beginPath();
    ctx.moveTo(0.15 * s, -0.33 * s);
    ctx.lineTo(0.20 * s, -0.33 * s);
    ctx.lineTo(0.15 * s, -0.19 * s);
    ctx.lineTo(0.11 * s, -0.19 * s);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  private drawColoredArm(
    s: number,
    sx: number, sy: number, ex: number, ey: number, bx: number, by: number,
    bucketAngle: number,
    armColor: string,
    darkColor: string,
    bucketColor: string,
  ): void {
    const ctx = this.ctx;
    const drawSegment = (x1: number, y1: number, x2: number, y2: number, w1: number, w2: number) => {
      ctx.fillStyle = darkColor;
      this.armQuadPath(x1, y1, x2, y2, w1 + s * 0.035, w2 + s * 0.035);
      ctx.fill();
      ctx.fillStyle = armColor;
      this.armQuadPath(x1, y1, x2, y2, w1, w2);
      ctx.fill();
      this.shadeArmPlate(x1, y1, x2, y2, w1, w2, darkColor);
    };
    drawSegment(sx, sy, ex, ey, s * 0.14, s * 0.10);
    drawSegment(ex, ey, bx, by, s * 0.10, s * 0.07);

    // Parallel Hydraulic Cylinders on Boom and Stick
    const drawHydraulicCylinder = (x1: number, y1: number, x2: number, y2: number, offset: number) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      const p1x = x1 + nx * offset;
      const p1y = y1 + ny * offset;
      const p2x = x2 + nx * offset;
      const p2y = y2 + ny * offset;

      // Dark Cylinder Housing
      ctx.strokeStyle = '#2B303A';
      ctx.lineWidth = Math.max(2.5, s * 0.025);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p1x + dx * 0.55, p1y + dy * 0.55);
      ctx.stroke();

      // Shiny Chrome Piston Rod
      ctx.strokeStyle = '#E0E8F0';
      ctx.lineWidth = Math.max(1.5, s * 0.015);
      ctx.beginPath();
      ctx.moveTo(p1x + dx * 0.45, p1y + dy * 0.45);
      ctx.lineTo(p2x, p2y);
      ctx.stroke();
    };

    // Boom Hydraulic Cylinder
    drawHydraulicCylinder(sx, sy, ex, ey, -s * 0.07);
    // Stick Hydraulic Cylinder
    drawHydraulicCylinder(ex, ey, bx, by, -s * 0.05);
    for (const [jx, jy, jr] of [[sx, sy, 0.07], [ex, ey, 0.06]] as const) {
      ctx.fillStyle = darkColor;
      ctx.beginPath();
      ctx.arc(jx, jy, jr * s, 0, Math.PI * 2);
      ctx.fill();
      this.paintPivotPin(jx, jy, jr * s * 0.52);
    }
    // Same steel scoop as the tracked excavator, in this rig's bucket colour.
    this.drawExcavatorBucket(s, bx, by, bucketAngle, 0, bucketColor, this.shadeColor(bucketColor, -0.25));
  }

  drawPurplePlaneTrail(plane: PurplePlaneManager): void {
    if (plane.alpha <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    for (const puff of plane.trail) {
      const fade = Math.max(0, 1 - puff.age / PURPLE_PLANE_TRAIL_LIFETIME) * plane.alpha;
      const pr = puff.radius * (1.1 + puff.age * 0.45);
      ctx.globalAlpha = fade * 0.5;
      const pg = ctx.createRadialGradient(puff.x - pr * 0.25, puff.y - pr * 0.3, pr * 0.1, puff.x, puff.y, pr);
      pg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      pg.addColorStop(0.45, this.withAlpha(PURPLE_PLANE_TRAIL_COLOR, 0.7));
      pg.addColorStop(1, this.withAlpha(PURPLE_PLANE_TRAIL_COLOR, 0));
      ctx.fillStyle = pg;
      ctx.fillRect(puff.x - pr, puff.y - pr, pr * 2, pr * 2);
    }
    ctx.restore();
  }

  drawPurplePlane(plane: PurplePlaneManager): void {
    this.drawPlaneShape(
      plane.x, plane.y, plane.size, plane.heading, plane.propAngle, plane.alpha, PURPLE_PLANE_PALETTE, plane.roll,
    );

    // Magical stars on the fuselage
    if (plane.alpha > 0) {
      const ctx = this.ctx;
      ctx.save();
      ctx.globalAlpha = plane.alpha * 0.8;
      ctx.translate(plane.x, plane.y);
      ctx.rotate(plane.heading);
      ctx.scale(1, planeRollScale(plane.roll));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      for (const [sx, sy, sr] of [[-0.10, 0.06, 0.025], [-0.26, 0.035, 0.015], [0.20, 0.065, 0.015]]) {
        const ps = plane.size * sr;
        ctx.beginPath();
        ctx.moveTo(plane.size * sx, plane.size * sy - ps);
        ctx.quadraticCurveTo(plane.size * sx, plane.size * sy, plane.size * sx + ps, plane.size * sy);
        ctx.quadraticCurveTo(plane.size * sx, plane.size * sy, plane.size * sx, plane.size * sy + ps);
        ctx.quadraticCurveTo(plane.size * sx, plane.size * sy, plane.size * sx - ps, plane.size * sy);
        ctx.quadraticCurveTo(plane.size * sx, plane.size * sy, plane.size * sx, plane.size * sy - ps);
        ctx.fill();
      }
      ctx.restore();
    }

    if (plane.sparklePulse <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = plane.sparklePulse * plane.alpha;
    ctx.strokeStyle = PURPLE_PLANE_ACCENT_COLOR;
    ctx.lineWidth = Math.max(2, plane.size * 0.018);
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + plane.animTime * 2;
      const inner = plane.size * 0.46;
      const outer = inner + plane.size * (0.10 + 0.08 * plane.sparklePulse);
      ctx.beginPath();
      ctx.moveTo(plane.x + Math.cos(angle) * inner, plane.y + Math.sin(angle) * inner);
      ctx.lineTo(plane.x + Math.cos(angle) * outer, plane.y + Math.sin(angle) * outer);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ── Shared spawn-button chrome ─────────────────────────────────────────────

  // Breathing "tap me" halo: a soft luminous ring rather than a flat disc.
  private paintButtonHalo(cx: number, cy: number, r: number, pulse: number): void {
    const ctx = this.ctx;
    const outer = r * (1.16 + 0.08 * pulse);
    const g = ctx.createRadialGradient(cx, cy, r * 0.95, cx, cy, outer);
    g.addColorStop(0, `rgba(255, 255, 255, ${0.45 + 0.35 * pulse})`);
    g.addColorStop(0.45, `rgba(255, 250, 225, ${0.18 + 0.18 * pulse})`);
    g.addColorStop(1, 'rgba(255, 250, 225, 0)');
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, outer, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // A beveled, glassy medallion: soft contact shadow, a lit metal-ish accent
  // bezel, a pearlescent inset face with a top inner shadow, and a gloss sheen.
  private paintButtonDisc(cx: number, cy: number, r: number, available: boolean, accent: string): void {
    this.cachedAt(`disc|${accent}|${available}`, cx, cy, r, () => this.paintButtonDiscFace(cx, cy, r, available, accent));
  }

  /**
   * Draw `paint` (which draws at absolute coordinates around (cx, cy), within
   * 1.75·r) through a sprite cached by `key` and r. Used for spawn-button discs
   * and static icons, which otherwise repaint dozens of gradients per frame.
   */
  private cachedAt(key: string, cx: number, cy: number, r: number, paint: () => void): void {
    const ctx = this.ctx;
    const e = r * 1.75;
    ctx.save();
    ctx.translate(cx, cy);
    const ok = this.drawCached(`${key}|${r.toFixed(2)}`, -e, -e, e * 2, e * 2, () => {
      this.ctx.translate(-cx, -cy);
      paint();
    });
    ctx.restore();
    if (!ok) paint();
  }

  private paintButtonDiscFace(cx: number, cy: number, r: number, available: boolean, accent: string): void {
    const ctx = this.ctx;
    const hex = accent.startsWith('#') ? accent : '#5C7894';
    const tone = available ? hex : '#8D9AA8';
    ctx.save();

    // Contact shadow (offset down-left, away from the sun).
    const shy = cy + r * 0.16;
    const shx = cx - r * 0.08;
    const sh = ctx.createRadialGradient(shx, shy, r * 0.7, shx, shy, r * 1.28);
    sh.addColorStop(0, 'rgba(12, 30, 70, 0.34)');
    sh.addColorStop(1, 'rgba(12, 30, 70, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(shx, shy, r * 1.28, 0, Math.PI * 2);
    ctx.fill();

    // Bezel ring.
    const ring = ctx.createLinearGradient(cx + r * 0.5, cy - r, cx - r * 0.5, cy + r);
    ring.addColorStop(0, this.shadeColor(tone, 0.55));
    ring.addColorStop(0.35, this.shadeColor(tone, 0.08));
    ring.addColorStop(0.75, tone);
    ring.addColorStop(1, this.shadeColor(tone, -0.4));
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Thin dark groove separating bezel from face.
    const fr = r * 0.85;
    ctx.beginPath();
    ctx.arc(cx, cy, fr + Math.max(1, r * 0.025), 0, Math.PI * 2);
    ctx.fillStyle = this.withAlpha(this.shadeColor(tone, -0.55), 0.55);
    ctx.fill();

    // Face.
    const face = ctx.createRadialGradient(cx + fr * 0.25, cy - fr * 0.35, fr * 0.05, cx, cy, fr);
    if (available) {
      face.addColorStop(0, '#FFFFFF');
      face.addColorStop(0.6, '#F6FAFE');
      face.addColorStop(1, this.shadeColor(tone, 0.8));
    } else {
      face.addColorStop(0, '#EEF2F6');
      face.addColorStop(1, '#C9D2DC');
    }
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.arc(cx, cy, fr, 0, Math.PI * 2);
    ctx.fill();

    // Inner shadow cast by the bezel lip onto the top of the face.
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, fr, 0, Math.PI * 2);
    ctx.clip();
    const lip = ctx.createRadialGradient(cx, cy + fr * 0.18, fr * 0.82, cx, cy + fr * 0.18, fr * 1.22);
    lip.addColorStop(0, 'rgba(20, 40, 80, 0)');
    lip.addColorStop(1, 'rgba(20, 40, 80, 0.28)');
    ctx.fillStyle = lip;
    ctx.fillRect(cx - fr, cy - fr, fr * 2, fr * 2);
    // Glass sheen across the upper half.
    const gl = ctx.createLinearGradient(cx, cy - fr, cx, cy + fr * 0.1);
    gl.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    gl.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.ellipse(cx, cy - fr * 0.42, fr * 0.78, fr * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp specular glint on the bezel.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.93, -Math.PI * 0.62, -Math.PI * 0.18);
    ctx.stroke();
    ctx.restore();
  }

  private drawNewVehicleButton(
    cx: number,
    cy: number,
    r: number,
    available: boolean,
    pulse: number,
    color: string,
    cooldownProgress: number,
    drawIcon: () => void,
    iconKey?: string, // set when the icon is static, so it can be cached
  ): void {
    const ctx = this.ctx;
    if (available) this.paintButtonHalo(cx, cy, r, pulse);
    this.paintButtonDisc(cx, cy, r, available, color);
    ctx.save();
    ctx.globalAlpha = available ? 1 : 0.4;
    if (iconKey) this.cachedAt(`icon|${iconKey}`, cx, cy, r, drawIcon);
    else drawIcon();
    ctx.restore();
    if (!available) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(3, r * 0.12);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cooldownProgress);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawJeepButton(jeep: JeepManager): void {
    if (jeep.isActive) return;
    this.drawNewVehicleButton(
      jeep.buttonX, jeep.buttonY, jeep.buttonRadius, jeep.isAvailable, jeep.buttonPulse,
      JEEP_BODY_DARK, jeep.cooldownProgress,
      () => this.drawJeepRig(jeep.buttonX, jeep.buttonY + jeep.buttonRadius * 0.16, jeep.buttonRadius * 1.18, -1, 0, 0),
      'jeep',
    );
  }

  drawBackhoeButton(backhoe: BackhoeManager): void {
    if (backhoe.isActive) return;
    this.drawNewVehicleButton(
      backhoe.buttonX, backhoe.buttonY, backhoe.buttonRadius, backhoe.isAvailable, backhoe.buttonPulse,
      BACKHOE_BODY_DARK, backhoe.cooldownProgress,
      () => {
        const s = backhoe.buttonRadius * 1.05;
        const cy = backhoe.buttonY + backhoe.buttonRadius * 0.17;
        this.drawBackhoeRig(null, backhoe.buttonX, cy, s, 1, 0);
        const sx = backhoe.buttonX - 0.20 * s;
        const sy = cy - 0.32 * s;
        const ex = backhoe.buttonX - 0.40 * s;
        const ey = cy - 0.67 * s;
        const bx = backhoe.buttonX - 0.58 * s;
        const by = cy - 0.30 * s;
        this.drawColoredArm(
          s, sx, sy, ex, ey, bx, by, Math.atan2(by - ey, bx - ex),
          BACKHOE_ARM_COLOR, BACKHOE_ARM_DARK, BACKHOE_BUCKET_COLOR,
        );
      },
      'backhoe',
    );
  }

  drawWheeledExcavatorButton(ex: WheeledExcavatorManager): void {
    if (ex.isActive) return;
    this.drawNewVehicleButton(
      ex.buttonX, ex.buttonY, ex.buttonRadius, ex.isAvailable, ex.buttonPulse,
      WHEELED_EXCAVATOR_BODY_DARK, ex.cooldownProgress,
      () => {
        const s = ex.buttonRadius * 1.02;
        const cy = ex.buttonY + ex.buttonRadius * 0.18;
        this.drawWheeledExcavatorBase(ex.buttonX, cy, s, 1, 0, -Math.PI / 2);
        const sx = ex.buttonX + 0.04 * s;
        const sy = cy - 0.20 * s;
        const elx = ex.buttonX + 0.17 * s;
        const ely = cy - 0.72 * s;
        const bx = ex.buttonX + 0.56 * s;
        const by = cy - 0.43 * s;
        this.drawColoredArm(
          s, sx, sy, elx, ely, bx, by, Math.atan2(by - ely, bx - elx),
          WHEELED_EXCAVATOR_ARM_COLOR, WHEELED_EXCAVATOR_ARM_DARK, WHEELED_EXCAVATOR_BUCKET_COLOR,
        );
      },
      'wheeledexcavator',
    );
  }

  drawPurplePlaneButton(plane: PurplePlaneManager): void {
    if (plane.isActive) return;
    this.drawNewVehicleButton(
      plane.buttonX, plane.buttonY, plane.buttonRadius, plane.isAvailable, plane.buttonPulse,
      PURPLE_PLANE_BODY_COLOR, plane.cooldownProgress,
      () => this.drawPlaneShape(
        plane.buttonX, plane.buttonY, plane.buttonRadius * 1.48, Math.PI + 0.35,
        plane.propAngle, plane.isAvailable ? 1 : 0.4, PURPLE_PLANE_PALETTE,
      ),
    );
  }

}

// Vertical scale for a plane's roll (-1..1), kept off zero so it stays visible.
function planeRollScale(roll: number): number {
  const min = 0.12;
  if (Math.abs(roll) >= min) return roll;
  return roll < 0 ? -min : min;
}
