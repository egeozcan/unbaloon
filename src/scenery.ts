// Painted environment + frame compositing for the play field.
//
// Everything expensive (sky, mountains, hills, meadow, cloud sprites, sun glow,
// vignette) is rendered ONCE per resize into offscreen canvases; each frame only
// blits those and animates a handful of cheap things (cloud drift, sun rays,
// birds, pollen motes, lens flare). The actor layer (balloons + vehicles) is
// drawn into its own canvas so we can give the whole cast one soft shared
// drop shadow and one coherent sun-lit colour grade in a couple of draw calls.
//
// All DOM use is guarded: under vitest (no `document`) `Scenery.supported` is
// false and callers fall back to the plain gradient path.

import { createPanelShadedContext, PaintBounds } from './panelShading';

type Ctx = CanvasRenderingContext2D;

// Light comes from the upper right, where the sun sits.
export const SUN_X_RATIO = 0.72;
export const SUN_Y_RATIO = 0.15;

// Stylised art palette — a warm, saturated "storybook" daylight.
const SKY_STOPS: Array<[number, string]> = [
  [0, '#2F86D8'],
  [0.38, '#62B3EC'],
  [0.66, '#A9DDF6'],
  [0.84, '#E6F5F7'],
  [1, '#FFF2D6'],
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Lighten (k > 0) or darken (k < 0) a #RRGGBB colour by mixing toward white/black. */
function shiftLight(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(c =>
    Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k)),
  );
  return `#${ch.map(c => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Bake a faint random (non-ordered) noise into a cached layer. Large smooth
 * gradients otherwise show the rasteriser's regular dither grid on some
 * renderers; ±1.5 levels of white noise hides it and reads as paper grain.
 */
function grain(c: HTMLCanvasElement, amount = 3): void {
  const g = c.getContext('2d');
  if (!g || c.width * c.height === 0) return;
  let img: ImageData;
  try {
    img = g.getImageData(0, 0, c.width, c.height);
  } catch {
    return;
  }
  const d = img.data;
  let seed = 0x9e3779b9;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const n = ((seed >>> 0) / 4294967296 - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

/**
 * Re-filter a cached gradient layer through a small blur: the rasteriser's
 * ordered dither (a fine regular grid, very visible in faint translucent
 * gradients and once a low-res sprite is scaled up) averages out.
 */
function soften(c: HTMLCanvasElement, px: number): HTMLCanvasElement {
  if (c.width * c.height === 0) return c;
  const out = makeCanvas(c.width, c.height);
  const g = out.getContext('2d');
  if (!g || !('filter' in g)) return c;
  g.filter = `blur(${px}px)`;
  g.drawImage(c, 0, 0);
  return out;
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

interface CloudSprite {
  canvas: HTMLCanvasElement;
  w: number; // CSS px
  h: number;
}

interface DriftingCloud {
  sprite: number;
  x: number; // CSS px, left edge
  y: number; // CSS px, top edge
  scale: number;
  speed: number; // CSS px / s
  alpha: number;
}

interface CloudLayer {
  clouds: DriftingCloud[];
}

interface Mote {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

interface Bird {
  x: number;
  y: number;
  speed: number;
  size: number;
  phase: number;
}

/** One vehicle queued for the batched lighting pass. */
export interface LitActorItem {
  key: object; // identifies the actor across frames (footprint prediction)
  x: number;
  y: number;
  size: number;
  alpha: number;
  ground: boolean;
  /** Draw the actor fully opaque, in CSS px, into the given context. */
  paint: (ctx: Ctx) => void;
}

interface LitCell {
  item: LitActorItem;
  // Screen-space (CSS px) origin of the cell's window onto the scene.
  x0: number;
  y0: number;
  // Cell rect in the atlas, device px.
  ax: number;
  ay: number;
  aw: number;
  ah: number;
  k: number; // rim offset, CSS px
  o: number; // outline offset, CSS px
  empty: boolean;
}

interface Footprint {
  l: number;
  t: number;
  r: number;
  b: number;
}

interface LitAtlas {
  c: HTMLCanvasElement; // full-res: every lit actor, each in its own cell
  g: Ctx;
  shaded: Ctx; // panel-shading + bounds-tracking view of g
  bounds: PaintBounds;
  eo: HTMLCanvasElement; // half-res outlines
  eog: Ctx;
  e2: HTMLCanvasElement; // half-res rim-band work buffer
  e2g: Ctx;
  r: HTMLCanvasElement; // half-res collected rim bands
  rg: Ctx;
}

function makeLitAtlas(): LitAtlas | null {
  const c = makeCanvas(1, 1);
  const eo = makeCanvas(1, 1);
  const e2 = makeCanvas(1, 1);
  const r = makeCanvas(1, 1);
  const g = c.getContext('2d');
  const eog = eo.getContext('2d');
  const e2g = e2.getContext('2d');
  const rg = r.getContext('2d');
  if (!g || !eog || !e2g || !rg) return null;
  const bounds = new PaintBounds();
  return { c, g, shaded: createPanelShadedContext(g, bounds), bounds, eo, eog, e2, e2g, r, rg };
}

/**
 * Make the atlas at least w×h device px (half-res buffers to match). Grows
 * with slack so moving actors don't reallocate every frame; shrinks when far
 * too big (memory matters on tablets).
 */
function sizeLitAtlas(atlas: LitAtlas, w: number, h: number, dpr: number, es: number): void {
  const { c } = atlas;
  const tooSmall = c.width < w || c.height < h;
  const tooBig = c.width * c.height > w * h * 3 && c.width * c.height > 1 << 20;
  if (!tooSmall && !tooBig) return;
  c.width = Math.ceil(Math.max(w, 1) * (tooSmall ? 1.1 : 1.05));
  c.height = Math.ceil(Math.max(h, 1) * (tooSmall ? 1.25 : 1.1));
  const hw = Math.ceil((c.width * es) / dpr) + 2;
  const hh = Math.ceil((c.height * es) / dpr) + 2;
  for (const b of [atlas.eo, atlas.e2, atlas.r]) {
    b.width = hw;
    b.height = hh;
  }
}

export class Scenery {
  static get supported(): boolean {
    return typeof document !== 'undefined' && typeof document.createElement === 'function';
  }

  private w = 0;
  private h = 0;
  private dpr = 1;

  // Cached artwork.
  private backdrop: HTMLCanvasElement | null = null; // sky + mountains + hills + meadow
  private skyOnly: HTMLCanvasElement | null = null; // used to clip clouds behind hills
  private sunGlow: HTMLCanvasElement | null = null;
  private raySprite: HTMLCanvasElement | null = null;
  private shaftSprite: HTMLCanvasElement | null = null;
  private vignette: HTMLCanvasElement | null = null;
  private cloudSprites: CloudSprite[] = [];
  private cloudLayers: CloudLayer[] = [];
  private motes: Mote[] = [];
  private birds: Bird[] = [];
  private horizonY = 0;

  // Actor compositing.
  private layer: HTMLCanvasElement | null = null;
  private layerCtx: Ctx | null = null;
  private shadow: HTMLCanvasElement | null = null;
  private shadowCtx: Ctx | null = null;
  private blur: HTMLCanvasElement | null = null;
  private blurCtx: Ctx | null = null;
  private grade: CanvasGradient | null = null;
  // Batched "toy" lighting pass for vehicles (see prepareLitActors).
  private litAtlas: LitAtlas | null = null;
  private litCells = new Map<object, LitCell>();
  private litFootprints = new Map<object, Footprint>();
  private lastTime = -1;

  resize(w: number, h: number, dpr: number): void {
    if (!Scenery.supported) return;
    if (w === this.w && h === this.h && dpr === this.dpr && this.backdrop) return;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.horizonY = h * 0.78;
    this.buildBackdrop();
    this.buildSunGlow();
    this.buildRaySprites();
    this.buildVignette();
    this.buildClouds();
    this.buildAmbient();
    this.buildLayers();
  }

  // ── Per-frame drawing ──────────────────────────────────────────────────────

  /** Paints the full environment; `t` in seconds. Ctx must be in CSS-px space. */
  drawEnvironment(ctx: Ctx, t: number): void {
    if (!this.backdrop || !this.skyOnly) return;
    const dt = this.lastTime < 0 ? 0 : Math.min(0.1, Math.max(0, t - this.lastTime));
    this.lastTime = t;
    const { w, h } = this;

    ctx.drawImage(this.skyOnly, 0, 0, w, h);
    this.drawSun(ctx, t);

    // Far clouds sit behind the mountains: draw them, then the terrain on top.
    this.drawCloudLayer(ctx, 0, dt);
    this.drawBirds(ctx, t, dt);
    ctx.drawImage(this.backdrop, 0, 0, w, h);
    this.drawCloudLayer(ctx, 1, dt);
    this.drawCloudLayer(ctx, 2, dt);
    this.drawSunShafts(ctx, t);
    this.drawMotes(ctx, t, dt);
  }

  /** Begins the actor pass. Returns the layer context (CSS-px transform), or null. */
  beginActors(): Ctx | null {
    const lctx = this.layerCtx;
    if (!lctx || !this.layer) return null;
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'source-over';
    lctx.globalAlpha = 1;
    lctx.clearRect(0, 0, this.layer.width, this.layer.height);
    lctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    return lctx;
  }

  /** Grades the actor layer, casts its soft shadow onto `ctx`, then blits it. */
  compositeActors(ctx: Ctx): void {
    const layer = this.layer;
    const lctx = this.layerCtx;
    const shadow = this.shadow;
    const sctx = this.shadowCtx;
    if (!layer || !lctx || !shadow || !sctx) return;
    const { w, h } = this;

    // 1) Unified sun lighting: warm key from the sun side, cool fill opposite.
    lctx.save();
    lctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    lctx.globalCompositeOperation = 'source-atop';
    if (this.grade) {
      lctx.fillStyle = this.grade;
      lctx.fillRect(0, 0, w, h);
    }
    lctx.restore();

    // 2) Soft drop shadow: downsample the layer (bilinear = blur), flatten it to
    //    a single cool shadow tint, and stretch it back up offset away from the sun.
    sctx.globalCompositeOperation = 'source-over';
    sctx.clearRect(0, 0, shadow.width, shadow.height);
    sctx.imageSmoothingEnabled = true;
    sctx.drawImage(layer, 0, 0, shadow.width, shadow.height);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = 'rgba(16, 36, 84, 0.34)';
    sctx.fillRect(0, 0, shadow.width, shadow.height);

    // Exact 3×3 box blur: nine additive taps at 1/9 alpha average the buffer, so
    // the stretched result is a smooth penumbra rather than stair-stepped blocks.
    let soft: HTMLCanvasElement = shadow;
    const bl = this.blur;
    const bctx = this.blurCtx;
    if (bl && bctx) {
      bctx.globalCompositeOperation = 'source-over';
      bctx.globalAlpha = 1;
      bctx.clearRect(0, 0, bl.width, bl.height);
      bctx.globalCompositeOperation = 'lighter';
      bctx.globalAlpha = 1 / 9;
      const r = 1.5;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) bctx.drawImage(shadow, dx * r, dy * r);
      }
      bctx.globalAlpha = 1;
      bctx.globalCompositeOperation = 'source-over';
      soft = bl;
    }

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const off = Math.max(5, Math.min(w, h) * 0.012);
    ctx.drawImage(soft, -off * 0.9, off * 1.3, w, h);
    ctx.restore();

    // 3) The actors themselves.
    ctx.drawImage(layer, 0, 0, w, h);
  }

  /**
   * Paint and light every vehicle for this frame in one batch: each is drawn
   * (fully opaque) into its own cell of a shared atlas, then the lighting passes
   * — a top-lit volume gradient, a soft ink outline, a warm rim on sun-facing
   * edges and a cool occlusion edge opposite — run once over the whole atlas.
   * Call `stampLitActor` afterwards, in z-order, to place each one.
   *
   * Why batched: browsers (WebKit especially) pay a fixed synchronisation cost
   * whenever a canvas that changed is drawn from. Lighting each vehicle in its
   * own buffers costs a handful of those per vehicle; the atlas costs a
   * handful per frame. Cells are sized from each actor's footprint last frame
   * (plus room to move); an actor that outgrows its cell triggers a re-layout.
   *
   * Returns false when offscreen buffers are unavailable (draw directly then).
   */
  prepareLitActors(items: LitActorItem[]): boolean {
    this.litCells.clear();
    if (!Scenery.supported || !this.layer) return false;
    if (items.length === 0) return true;
    const atlas = this.litAtlas ?? (this.litAtlas = makeLitAtlas());
    if (!atlas) return false;
    const { dpr } = this;
    const es = Math.max(1, Math.min(dpr, 2) * 0.5); // half-res buffers: px per CSS px
    const sc = es / dpr; // atlas px → half-res px

    let cells: LitCell[] = [];
    for (let attempt = 0; attempt < 2; attempt++) {
      cells = this.layoutLitCells(items, atlas);
      const { c, g, shaded, bounds } = atlas;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.clearRect(0, 0, c.width, c.height);
      let misfit = false;
      for (const cell of cells) {
        const it = cell.item;
        g.save();
        g.beginPath();
        g.rect(cell.ax, cell.ay, cell.aw, cell.ah);
        g.clip();
        g.setTransform(dpr, 0, 0, dpr, cell.ax - cell.x0 * dpr, cell.ay - cell.y0 * dpr);
        bounds.reset();
        it.paint(shaded);
        g.restore();
        if (bounds.empty) {
          cell.empty = true;
          this.litFootprints.delete(it.key);
          continue;
        }
        if (bounds.full) continue; // extent unknowable — keep the prediction
        const inset = (cell.k + cell.o + 2) * dpr;
        if (bounds.x0 < cell.ax + inset || bounds.y0 < cell.ay + inset
          || bounds.x1 > cell.ax + cell.aw - inset || bounds.y1 > cell.ay + cell.ah - inset) {
          misfit = true;
        }
        // Footprint relative to the actor's position, for next frame's layout.
        const ox = cell.x0 - cell.ax / dpr - it.x;
        const oy = cell.y0 - cell.ay / dpr - it.y;
        this.litFootprints.set(it.key, {
          l: bounds.x0 / dpr + ox,
          t: bounds.y0 / dpr + oy,
          r: bounds.x1 / dpr + ox,
          b: bounds.y1 / dpr + oy,
        });
      }
      if (!misfit) break;
    }

    const { c, g, eo, eog, e2, e2g, r, rg } = atlas;
    const AW = c.width;
    const AH = c.height;

    // 1) Volume: light falls from above — brighter tops, deeper undersides.
    g.save();
    g.globalCompositeOperation = 'source-atop';
    for (const cell of cells) {
      if (cell.empty) continue;
      const { y, size } = cell.item;
      g.setTransform(dpr, 0, 0, dpr, cell.ax - cell.x0 * dpr, cell.ay - cell.y0 * dpr);
      const vol = g.createLinearGradient(0, y - size * 0.75, 0, y + size * 0.6);
      vol.addColorStop(0, 'rgba(255, 250, 235, 0.22)');
      vol.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
      vol.addColorStop(1, 'rgba(18, 26, 70, 0.24)');
      g.fillStyle = vol;
      g.fillRect(cell.x0, cell.y0, cell.aw / dpr, cell.ah / dpr);
    }
    g.restore();

    // Each cell's content sits at least (k + o) inside its cell, so shifted
    // copies below never carry paint into a neighbouring cell.
    const tap = (ctx: Ctx, cell: LitCell, dx: number, dy: number): void => {
      ctx.drawImage(c, cell.ax, cell.ay, cell.aw, cell.ah,
        cell.ax * sc + dx * es, cell.ay * sc + dy * es, cell.aw * sc, cell.ah * sc);
    };

    // 2) Outline in a deepened tone of the neighbouring paint (not flat black):
    //    dilate each actor with four diagonal taps, then darken the lot.
    eog.setTransform(1, 0, 0, 1, 0, 0);
    eog.globalCompositeOperation = 'source-over';
    eog.clearRect(0, 0, eo.width, eo.height);
    for (const cell of cells) {
      if (cell.empty) continue;
      const o = cell.o;
      tap(eog, cell, -o, -o);
      tap(eog, cell, o, -o);
      tap(eog, cell, -o, o);
      tap(eog, cell, o, o);
    }
    eog.globalCompositeOperation = 'source-atop';
    eog.fillStyle = 'rgba(14, 18, 44, 0.5)';
    eog.fillRect(0, 0, eo.width, eo.height);
    eog.globalCompositeOperation = 'source-over';

    // 3) Silhouette edge bands: S minus S shifted by (dx, dy) leaves the edges
    //    facing away from the shift — a subset of S, so they are laid over the
    //    stamped actor. Both bands collect in `r`.
    rg.setTransform(1, 0, 0, 1, 0, 0);
    rg.globalCompositeOperation = 'source-over';
    rg.clearRect(0, 0, r.width, r.height);
    e2g.setTransform(1, 0, 0, 1, 0, 0);
    const band = (fx: number, fy: number, color: string): void => {
      e2g.globalCompositeOperation = 'source-over';
      e2g.clearRect(0, 0, e2.width, e2.height);
      e2g.drawImage(c, 0, 0, AW, AH, 0, 0, AW * sc, AH * sc);
      e2g.globalCompositeOperation = 'destination-out';
      for (const cell of cells) {
        if (!cell.empty) tap(e2g, cell, fx * cell.k, fy * cell.k);
      }
      e2g.globalCompositeOperation = 'source-in';
      e2g.fillStyle = color;
      e2g.fillRect(0, 0, e2.width, e2.height);
      e2g.globalCompositeOperation = 'source-over';
      rg.drawImage(e2, 0, 0);
    };
    // Warm rim where surfaces face the sun (upper right).
    band(-1, 1, 'rgba(255, 246, 214, 0.7)');
    // Cool occlusion on the edges turned away from it (lower left).
    band(0.8, -0.8, 'rgba(16, 24, 60, 0.3)');

    for (const cell of cells) this.litCells.set(cell.item.key, cell);
    return true;
  }

  /**
   * Stamp a vehicle lit by the last `prepareLitActors` into `dest` (the actor
   * layer). Returns false if it wasn't prepared (caller draws it directly).
   */
  stampLitActor(dest: Ctx, key: object): boolean {
    const cell = this.litCells.get(key);
    const atlas = this.litAtlas;
    if (!cell || !atlas) return false;
    const { x, y, size, alpha, ground } = cell.item;
    if (cell.empty) {
      this.drawGroundDressing(dest, x, y, size, alpha, ground);
      return true;
    }
    const { dpr } = this;
    const sc = Math.max(1, Math.min(dpr, 2) * 0.5) / dpr;
    const dx = cell.x0 * dpr;
    const dy = cell.y0 * dpr;
    dest.save();
    dest.setTransform(1, 0, 0, 1, 0, 0);
    dest.globalCompositeOperation = 'source-over';
    // Fades apply per pass to the finished actor, so parts never ghost through
    // each other.
    dest.globalAlpha = Math.max(0, Math.min(1, alpha));
    if (ground) this.drawContactShadow(dest, x, y, size);
    const hx = cell.ax * sc;
    const hy = cell.ay * sc;
    const hw = cell.aw * sc;
    const hh = cell.ah * sc;
    dest.drawImage(atlas.eo, hx, hy, hw, hh, dx, dy, cell.aw, cell.ah);
    dest.drawImage(atlas.c, cell.ax, cell.ay, cell.aw, cell.ah, dx, dy, cell.aw, cell.ah);
    dest.drawImage(atlas.r, hx, hy, hw, hh, dx, dy, cell.aw, cell.ah);
    if (ground) this.drawGrassBlades(dest, x, y, size);
    dest.restore();
    return true;
  }

  /**
   * Assign each item an atlas cell (shelf packing) from its predicted
   * footprint, and make sure the atlas buffers are big enough.
   */
  private layoutLitCells(items: LitActorItem[], atlas: LitAtlas): LitCell[] {
    const { dpr } = this;
    const maxW = Math.max(256, Math.ceil(this.w * dpr));
    const cells: LitCell[] = [];
    let sx = 0;
    let sy = 0;
    let shelfH = 0;
    let usedW = 0;
    // Tallest first keeps the shelves tight.
    const planned = items.map(item => {
      const { x, y, size } = item;
      const k = Math.max(1.2, size * 0.022);
      const o = Math.max(0.75, size * 0.007);
      const pad = Math.ceil(k + o + 4);
      const fp = this.litFootprints.get(item.key);
      const m = Math.max(6, size * 0.06); // room to move before a re-layout
      const pr = fp
        ? { l: fp.l - m, t: fp.t - m, r: fp.r + m, b: fp.b + m }
        : { l: -size * 1.6, t: -size * 1.3, r: size * 1.6, b: size * 1.1 };
      const x0 = Math.floor(x + pr.l - pad);
      const y0 = Math.floor(y + pr.t - pad);
      const aw = Math.min(maxW, Math.ceil((Math.ceil(x + pr.r + pad) - x0) * dpr));
      const ah = Math.ceil((Math.ceil(y + pr.b + pad) - y0) * dpr);
      return { item, x0, y0, aw, ah, k, o };
    });
    planned.sort((a, b) => b.ah - a.ah);
    for (const { item, x0, y0, aw, ah, k, o } of planned) {
      if (sx > 0 && sx + aw > maxW) {
        sx = 0;
        sy += shelfH + 2;
        shelfH = 0;
      }
      cells.push({ item, x0, y0, ax: sx, ay: sy, aw, ah, k, o, empty: false });
      sx += aw + 2;
      usedW = Math.max(usedW, sx);
      shelfH = Math.max(shelfH, ah);
    }
    sizeLitAtlas(atlas, usedW, sy + shelfH, dpr, Math.max(1, Math.min(dpr, 2) * 0.5));
    return cells;
  }

  /** Ground dressing alone, for an actor that painted nothing measurable. */
  private drawGroundDressing(dest: Ctx, cx: number, cy: number, size: number, alpha: number, ground: boolean): void {
    if (!ground) return;
    dest.save();
    dest.setTransform(1, 0, 0, 1, 0, 0);
    dest.globalAlpha = Math.max(0, Math.min(1, alpha));
    this.drawContactShadow(dest, cx, cy, size);
    this.drawGrassBlades(dest, cx, cy, size);
    dest.restore();
  }

  /** Soft contact shadow pooled under the wheels/tracks (dest in device px). */
  private drawContactShadow(dest: Ctx, cx: number, cy: number, size: number): void {
    const dpr = this.dpr;
    const gx = (cx - size * 0.04) * dpr;
    const gy = (cy + size * 0.43) * dpr;
    const rx = size * 0.62 * dpr;
    const ry = size * 0.09 * dpr;
    dest.save();
    dest.translate(gx, gy);
    dest.scale(1, ry / rx);
    const cs = dest.createRadialGradient(0, 0, 0, 0, 0, rx);
    cs.addColorStop(0, 'rgba(18, 40, 24, 0.5)');
    cs.addColorStop(0.6, 'rgba(18, 40, 24, 0.24)');
    cs.addColorStop(1, 'rgba(18, 40, 24, 0)');
    dest.fillStyle = cs;
    dest.beginPath();
    dest.arc(0, 0, rx, 0, Math.PI * 2);
    dest.fill();
    dest.restore();
  }

  /** A few grass blades in front of the wheels seat the vehicle in the meadow. */
  private drawGrassBlades(dest: Ctx, cx: number, cy: number, size: number): void {
    const dpr = this.dpr;
    dest.setTransform(dpr, 0, 0, dpr, 0, 0);
    const by = cy + size * 0.45;
    const n = 9;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const bx = cx + (u - 0.5) * size * 1.05 + Math.sin(i * 12.9) * size * 0.03;
      const bh = size * (0.06 + 0.05 * Math.abs(Math.sin(i * 7.3)));
      const lean = Math.sin(i * 3.1) * bh * 0.4;
      const bw = size * 0.012;
      dest.fillStyle = i % 3 === 0 ? 'rgba(150, 214, 96, 0.95)' : i % 3 === 1 ? 'rgba(96, 176, 70, 0.95)' : 'rgba(64, 142, 60, 0.95)';
      dest.beginPath();
      dest.moveTo(bx - bw, by);
      dest.quadraticCurveTo(bx + lean * 0.4, by - bh * 0.6, bx + lean, by - bh);
      dest.quadraticCurveTo(bx + lean * 0.4 + bw * 0.3, by - bh * 0.6, bx + bw, by);
      dest.closePath();
      dest.fill();
    }
  }

  /** Screen-space finishing: lens flare, light leak, vignette. */
  drawPost(ctx: Ctx, t: number): void {
    if (!this.vignette) return;
    const { w, h } = this;
    ctx.drawImage(this.vignette, 0, 0, w, h);
  }

  // ── Backdrop construction ──────────────────────────────────────────────────

  private buildBackdrop(): void {
    const { w, h, dpr } = this;
    const sky = makeCanvas(w * dpr, h * dpr);
    const sctx = sky.getContext('2d')!;
    sctx.scale(dpr, dpr);
    this.paintSky(sctx);
    this.skyOnly = sky;

    const back = makeCanvas(w * dpr, h * dpr);
    const bctx = back.getContext('2d')!;
    bctx.scale(dpr, dpr);
    this.paintMountains(bctx, 0);
    this.paintMountains(bctx, 1);
    this.paintHills(bctx);
    this.paintMeadow(bctx);
    grain(sky);
    grain(back);
    this.backdrop = back;
  }

  private paintSky(ctx: Ctx): void {
    const { w, h } = this;
    const g = ctx.createLinearGradient(0, 0, 0, this.horizonY);
    for (const [o, c] of SKY_STOPS) g.addColorStop(o, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Warm atmospheric scattering around the sun.
    const sx = w * SUN_X_RATIO;
    const sy = h * SUN_Y_RATIO;
    const R = Math.max(w, h) * 0.85;
    const warm = ctx.createRadialGradient(sx, sy, 0, sx, sy, R);
    warm.addColorStop(0, 'rgba(255, 246, 214, 0.35)');
    warm.addColorStop(0.25, 'rgba(255, 236, 190, 0.22)');
    warm.addColorStop(0.6, 'rgba(255, 226, 180, 0.06)');
    warm.addColorStop(1, 'rgba(255, 226, 180, 0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, w, h);

    // Deeper zenith on the far side from the sun.
    const cool = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(w, h) * 0.7);
    cool.addColorStop(0, 'rgba(22, 74, 160, 0.30)');
    cool.addColorStop(1, 'rgba(22, 74, 160, 0)');
    ctx.fillStyle = cool;
    ctx.fillRect(0, 0, w, h);

  }

  private ridge(seed: number, base: number, amp: number, freq: number, jag: number): (x: number) => number {
    const rnd = mulberry32(seed);
    const waves: Array<{ f: number; p: number; a: number }> = [];
    for (let i = 0; i < 6; i++) {
      const f = freq * Math.pow(2.1, i) * (0.8 + rnd() * 0.4);
      waves.push({ f, p: rnd() * Math.PI * 2, a: Math.pow(jag, i) * (0.7 + rnd() * 0.6) });
    }
    const norm = waves.reduce((s, wv) => s + wv.a, 0);
    return (x: number) => {
      let v = 0;
      for (const wv of waves) {
        // Sharpened sines read as craggy peaks rather than soft waves.
        const s = Math.sin(x * wv.f + wv.p);
        v += wv.a * (1 - Math.abs(s)) * 2 - wv.a;
      }
      return base - (v / norm) * amp;
    };
  }

  private paintMountains(ctx: Ctx, layer: 0 | 1): void {
    const { w, h } = this;
    const far = layer === 0;
    const base = far ? h * 0.66 : h * 0.72;
    // Size relief by the short edge and frequency by a landscape-ish span so
    // portrait phones get gentle ranges instead of needle peaks.
    const m = Math.min(w, h);
    const span = Math.max(w, m * 1.6);
    const amp = far ? m * 0.13 : m * 0.10;
    const f = this.ridge(far ? 11 : 23, base, amp, far ? 3.2 / span : 4.6 / span, far ? 0.52 : 0.48);

    const path = new Path2D();
    path.moveTo(0, h);
    const step = Math.max(2, w / 300);
    const pts: Array<[number, number]> = [];
    for (let x = 0; x <= w + step; x += step) {
      const y = f(x);
      pts.push([x, y]);
      path.lineTo(x, y);
    }
    path.lineTo(w, h);
    path.closePath();

    ctx.save();
    // Body: atmospheric perspective — far range is paler and bluer.
    const top = base - amp * 1.1;
    const g = ctx.createLinearGradient(0, top, 0, this.horizonY);
    if (far) {
      g.addColorStop(0, '#7F9FD6');
      g.addColorStop(0.6, '#A9C2E6');
      g.addColorStop(1, '#DCE9F0');
    } else {
      g.addColorStop(0, '#4E79B8');
      g.addColorStop(0.55, '#7FA6CF');
      g.addColorStop(1, '#C9E0E6');
    }
    ctx.fillStyle = g;
    ctx.fill(path);

    ctx.clip(path);
    // Sun-facing slopes: brighten where the ridge rises toward the sun (right).
    ctx.globalCompositeOperation = 'source-atop';
    // Slope lighting as ONE horizontal gradient (no per-strip seams): each stop's
    // colour comes from the smoothed ridge slope — sun-facing rises are warm and
    // bright, lee slopes cool and dark.
    const K = 6;
    const light = ctx.createLinearGradient(0, 0, w, 0);
    const stride = 2;
    for (let i = 0; i < pts.length; i += stride) {
      const a = pts[Math.max(0, i - K)];
      const b = pts[Math.min(pts.length - 1, i + K)];
      const slope = (a[1] - b[1]) / (b[0] - a[0]); // >0 ⇒ rising to the right ⇒ faces the sun
      const shade = Math.max(-1, Math.min(1, slope * 1.6));
      const stop = Math.max(0, Math.min(1, pts[i][0] / w));
      light.addColorStop(
        stop,
        shade >= 0
          ? `rgba(255, 244, 222, ${(far ? 0.3 : 0.4) * shade})`
          : `rgba(30, 50, 110, ${(far ? 0.16 : 0.26) * -shade})`,
      );
    }
    ctx.fillStyle = light;
    ctx.fillRect(0, base - amp * 1.3, w, h);

    // Snow caps on the higher peaks.
    const snowLine = base - amp * 0.55;
    const snow = ctx.createLinearGradient(0, base - amp * 1.1, 0, snowLine);
    snow.addColorStop(0, far ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.95)');
    snow.addColorStop(0.75, far ? 'rgba(244,248,255,0.55)' : 'rgba(244,248,255,0.7)');
    snow.addColorStop(1, 'rgba(244,248,255,0)');
    ctx.fillStyle = snow;
    ctx.fillRect(0, base - amp * 1.2, w, amp * 0.7);

    // Haze settling at the foot of the range.
    const haze = ctx.createLinearGradient(0, base - amp * 0.2, 0, base + h * 0.06);
    haze.addColorStop(0, 'rgba(236, 244, 246, 0)');
    haze.addColorStop(1, far ? 'rgba(236, 244, 246, 0.8)' : 'rgba(232, 242, 240, 0.6)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, base - amp, w, h);
    ctx.restore();

    // Crisp sunlit rim along the ridge line.
    ctx.save();
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = far ? 'rgba(255,255,255,0.35)' : 'rgba(255,250,236,0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  private paintHills(ctx: Ctx): void {
    const { w, h } = this;
    const hills = [
      { base: h * 0.80, amp: h * 0.045, f: 5.2, seed: 31, top: '#8CC96A', bot: '#5E9F52', trees: 9, tint: 'rgba(196,226,214,0.35)' },
      { base: h * 0.86, amp: h * 0.05, f: 3.6, seed: 47, top: '#7FC556', bot: '#3F8A3E', trees: 6, tint: 'rgba(0,0,0,0)' },
    ];
    for (const hl of hills) {
      const rnd = mulberry32(hl.seed);
      const p1 = rnd() * 6;
      const p2 = rnd() * 6;
      const yAt = (x: number) =>
        hl.base - hl.amp * (0.6 * Math.sin((x / w) * hl.f + p1) + 0.4 * Math.sin((x / w) * hl.f * 2.3 + p2));
      const path = new Path2D();
      path.moveTo(0, h);
      for (let x = 0; x <= w + 4; x += 4) path.lineTo(x, yAt(x));
      path.lineTo(w, h);
      path.closePath();

      ctx.save();
      const g = ctx.createLinearGradient(0, hl.base - hl.amp, 0, h);
      g.addColorStop(0, hl.top);
      g.addColorStop(1, hl.bot);
      ctx.fillStyle = g;
      ctx.fill(path);
      ctx.clip(path);

      // Sunlit crest glow along the top edge.
      ctx.globalCompositeOperation = 'source-atop';
      ctx.beginPath();
      for (let x = 0; x <= w + 4; x += 4) {
        const y = yAt(x);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineWidth = h * 0.012;
      ctx.strokeStyle = 'rgba(232, 255, 170, 0.45)';
      ctx.stroke();

      // Big soft light from the sun side, shadow on the far side.
      const lg = ctx.createLinearGradient(0, 0, w, 0);
      lg.addColorStop(0, 'rgba(20, 60, 60, 0.18)');
      lg.addColorStop(0.6, 'rgba(0,0,0,0)');
      lg.addColorStop(1, 'rgba(255, 240, 180, 0.18)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, w, h);

      // Broad contour bands that follow the hill's shape (mown-meadow stripes).
      for (let band = 1; band <= 4; band++) {
        const off = hl.amp * band * 0.9;
        ctx.beginPath();
        for (let x = 0; x <= w + 8; x += 8) {
          const y = yAt(x) + off + Math.sin(x * 0.01 + band) * hl.amp * 0.15;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.lineWidth = hl.amp * 0.45;
        ctx.strokeStyle = band % 2 ? 'rgba(255, 255, 210, 0.07)' : 'rgba(20, 70, 40, 0.07)';
        ctx.stroke();
      }
      ctx.restore();

      // Trees along the crest.
      const unit = Math.min(w, h);
      const placed: number[] = [];
      for (let i = 0; i < hl.trees; i++) {
        let x = rnd() * w;
        // Keep the button columns' backdrops a little calmer.
        if (x < w * 0.1 || x > w * 0.9) x = w * (0.15 + rnd() * 0.7);
        if (placed.some(px => Math.abs(px - x) < unit * 0.04)) continue;
        placed.push(x);
        const s = unit * (hl === hills[0] ? 0.022 : 0.034) * (0.8 + rnd() * 0.5);
        const clusters = 1 + Math.floor(rnd() * 3);
        for (let c = 0; c < clusters; c++) {
          const tx = x + (c - (clusters - 1) / 2) * s * 1.3 + (rnd() - 0.5) * s * 0.4;
          const kind = rnd();
          this.paintTree(
            ctx, tx, yAt(tx) + s * 0.25, s * (0.7 + rnd() * 0.6),
            kind < 0.35 ? 'conifer' : kind < 0.55 ? 'poplar' : 'round', Math.floor(rnd() * 3),
            (rnd() - 0.5) * 0.12,
          );
        }
      }
      if (hl === hills[0]) {
        // A little red barn + silo seated on the back hill's crest.
        const bx = w * 0.3;
        const bs = Math.min(w, h) * 0.05;
        this.paintBarn(ctx, bx, yAt(bx) + bs * 0.12, bs);
      }
      if (hl.tint !== 'rgba(0,0,0,0)') {
        // Atmospheric veil over the back hill.
        ctx.save();
        ctx.clip(path);
        ctx.fillStyle = hl.tint;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }

  }

  private paintTree(
    ctx: Ctx, x: number, y: number, s: number,
    kind: 'conifer' | 'poplar' | 'round', tone: number, jitter: number,
  ): void {
    const leaf = [
      ['#B4E26E', '#62AD4A', '#2F7140'],
      ['#D2E66A', '#86B43C', '#4C7A2A'],
      ['#9FDB8A', '#4FA35E', '#24603F'],
    ][tone].map(c => shiftLight(c, jitter));
    ctx.save();
    // Soft contact shadow, tinted with the meadow and cast away from the sun.
    const sh = ctx.createRadialGradient(x - s * 0.35, y + s * 0.05, 0, x - s * 0.35, y + s * 0.05, s * 0.85);
    sh.addColorStop(0, 'rgba(36, 92, 40, 0.4)');
    sh.addColorStop(1, 'rgba(36, 92, 40, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(x - s * 0.35, y + s * 0.05, s * 0.85, s * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Trunk.
    const tg = ctx.createLinearGradient(x - s * 0.08, 0, x + s * 0.08, 0);
    tg.addColorStop(0, '#5E3B25');
    tg.addColorStop(1, '#9A6A44');
    ctx.fillStyle = tg;
    ctx.fillRect(x - s * 0.08, y - s * 0.7, s * 0.16, s * 0.75);
    if (kind === 'conifer') {
      const g = ctx.createLinearGradient(x - s * 0.6, 0, x + s * 0.6, 0);
      g.addColorStop(0, '#24603F');
      g.addColorStop(0.55, '#3F8F52');
      g.addColorStop(1, '#79BE5A');
      ctx.fillStyle = g;
      for (let i = 0; i < 3; i++) {
        const ty = y - s * (0.5 + i * 0.55);
        const tw = s * (0.65 - i * 0.14);
        ctx.beginPath();
        ctx.moveTo(x - tw, ty);
        ctx.quadraticCurveTo(x, ty + s * 0.12, x + tw, ty);
        ctx.lineTo(x, ty - s * 0.85);
        ctx.closePath();
        ctx.fill();
      }
    } else if (kind === 'poplar') {
      const cy = y - s * 1.35;
      const g = ctx.createRadialGradient(x + s * 0.2, cy - s * 0.5, s * 0.05, x, cy, s * 1.0);
      g.addColorStop(0, leaf[0]);
      g.addColorStop(0.55, leaf[1]);
      g.addColorStop(1, leaf[2]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, cy, s * 0.38, s * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();
      // Lit flank on the sun side.
      const lf = ctx.createLinearGradient(x - s * 0.38, 0, x + s * 0.38, 0);
      lf.addColorStop(0, 'rgba(20, 60, 40, 0.18)');
      lf.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
      lf.addColorStop(1, 'rgba(240, 255, 190, 0.28)');
      ctx.fillStyle = lf;
      ctx.beginPath();
      ctx.ellipse(x, cy, s * 0.38, s * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const cy = y - s * 1.15;
      const g = ctx.createRadialGradient(x + s * 0.3, cy - s * 0.35, s * 0.1, x, cy, s * 0.95);
      g.addColorStop(0, leaf[0]);
      g.addColorStop(0.5, leaf[1]);
      g.addColorStop(1, leaf[2]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x - s * 0.3, cy + s * 0.15, s * 0.5, 0, Math.PI * 2);
      ctx.arc(x + s * 0.32, cy + s * 0.12, s * 0.52, 0, Math.PI * 2);
      ctx.arc(x, cy - s * 0.25, s * 0.6, 0, Math.PI * 2);
      ctx.fill();
      // Overlapping lobes in stepped shades give the crown clumped foliage.
      const lobes: Array<[number, number, number, string]> = [
        [-0.3, 0.2, 0.32, shiftLight(leaf[2], 0.04)],
        [0.32, 0.05, 0.3, leaf[1]],
        [0.12, -0.38, 0.3, shiftLight(leaf[0], -0.04)],
      ];
      for (const [lx, ly, lr, col] of lobes) {
        const lg = ctx.createRadialGradient(x + (lx + 0.12) * s, cy + (ly - 0.12) * s, 0, x + lx * s, cy + ly * s, lr * s);
        lg.addColorStop(0, col);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(x + lx * s, cy + ly * s, lr * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  private paintBarn(ctx: Ctx, x: number, y: number, s: number): void {
    ctx.save();
    ctx.fillStyle = 'rgba(40, 96, 40, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x - s * 0.2, y + s * 0.02, s * 1.2, s * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Silo.
    const sg = ctx.createLinearGradient(x + s * 0.7, 0, x + s * 1.1, 0);
    sg.addColorStop(0, '#9AA6B0');
    sg.addColorStop(0.6, '#DCE3E8');
    sg.addColorStop(1, '#F4F7F9');
    ctx.fillStyle = sg;
    ctx.fillRect(x + s * 0.7, y - s * 1.3, s * 0.4, s * 1.3);
    ctx.beginPath();
    ctx.arc(x + s * 0.9, y - s * 1.3, s * 0.2, Math.PI, 0);
    ctx.fill();
    // Barn walls.
    const bg = ctx.createLinearGradient(x - s * 0.6, 0, x + s * 0.6, 0);
    bg.addColorStop(0, '#8E2A26');
    bg.addColorStop(0.5, '#C63D32');
    bg.addColorStop(1, '#E4614A');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.6, y);
    ctx.lineTo(x - s * 0.6, y - s * 0.6);
    ctx.lineTo(x, y - s * 1.0);
    ctx.lineTo(x + s * 0.6, y - s * 0.6);
    ctx.lineTo(x + s * 0.6, y);
    ctx.closePath();
    ctx.fill();
    // Roof trim + door.
    ctx.strokeStyle = '#FFF4E6';
    ctx.lineWidth = Math.max(1, s * 0.06);
    ctx.beginPath();
    ctx.moveTo(x - s * 0.68, y - s * 0.56);
    ctx.lineTo(x, y - s * 1.02);
    ctx.lineTo(x + s * 0.68, y - s * 0.56);
    ctx.stroke();
    ctx.strokeRect(x - s * 0.22, y - s * 0.45, s * 0.44, s * 0.45);
    ctx.beginPath();
    ctx.moveTo(x - s * 0.22, y - s * 0.45);
    ctx.lineTo(x + s * 0.22, y);
    ctx.moveTo(x + s * 0.22, y - s * 0.45);
    ctx.lineTo(x - s * 0.22, y);
    ctx.stroke();
    ctx.restore();
  }

  private paintMeadow(ctx: Ctx): void {
    const { w, h } = this;
    const top = h * 0.93;
    const rnd = mulberry32(99);
    const yAt = (x: number) => top - h * 0.012 * Math.sin((x / w) * 7 + 1.3) - h * 0.008 * Math.sin((x / w) * 17);
    const path = new Path2D();
    path.moveTo(0, h);
    for (let x = 0; x <= w + 4; x += 4) path.lineTo(x, yAt(x));
    path.lineTo(w, h);
    path.closePath();
    ctx.save();
    const g = ctx.createLinearGradient(0, top - h * 0.02, 0, h);
    g.addColorStop(0, '#6DBA4A');
    g.addColorStop(1, '#2E7A37');
    ctx.fillStyle = g;
    ctx.fill(path);

    // Tapered grass blades in three tones, densest toward the bottom edge.
    const unit = Math.min(w, h);
    const tones = ['rgba(150, 214, 96, 0.95)', 'rgba(96, 176, 70, 0.95)', 'rgba(52, 128, 58, 0.95)'];
    const blade = (bx: number, by: number, bh: number, bw: number, lean: number, tone: string) => {
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.moveTo(bx - bw, by);
      ctx.quadraticCurveTo(bx - bw * 0.3 + lean * 0.4, by - bh * 0.55, bx + lean, by - bh);
      ctx.quadraticCurveTo(bx + bw * 0.3 + lean * 0.4, by - bh * 0.55, bx + bw, by);
      ctx.closePath();
      ctx.fill();
    };
    for (let row = 0; row < 3; row++) {
      const spacing = unit * (0.009 - row * 0.002);
      for (let x = -spacing; x < w + spacing; x += spacing) {
        const bx = x + rnd() * spacing;
        const by = yAt(bx) + h * (0.004 + row * 0.022) + rnd() * h * 0.01;
        const bh = unit * (0.016 + rnd() * 0.02) * (1 + row * 0.25);
        const lean = (rnd() - 0.35) * bh * 0.5;
        blade(bx, by, bh, unit * (0.0022 + row * 0.0006), lean, tones[(row + Math.floor(rnd() * 2)) % 3]);
      }
    }
    // Wildflower clusters with real petals.
    const petals = ['#FFFFFF', '#FFD84A', '#FF8FB3', '#B08CFF'];
    const clusters = Math.max(6, Math.round(w / 90));
    for (let c = 0; c < clusters; c++) {
      const cx = rnd() * w;
      const col = petals[Math.floor(rnd() * petals.length)];
      const n = 3 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        const fx = cx + (rnd() - 0.5) * unit * 0.05;
        const fy = yAt(fx) + h * (0.012 + rnd() * 0.045);
        const r = unit * (0.004 + rnd() * 0.003);
        ctx.strokeStyle = 'rgba(52, 120, 56, 0.9)';
        ctx.lineWidth = Math.max(1, r * 0.25);
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + r * 0.3, fy + r * 3);
        ctx.stroke();
        ctx.fillStyle = col;
        for (let pi = 0; pi < 5; pi++) {
          const pa = (pi / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(fx + Math.cos(pa) * r * 0.75, fy + Math.sin(pa) * r * 0.75, r * 0.62, r * 0.42, pa, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#F6B21A';
        ctx.beginPath();
        ctx.arc(fx, fy, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // ── Sun, rays, flare ───────────────────────────────────────────────────────

  private buildSunGlow(): void {
    const R = Math.max(this.w, this.h) * 0.32;
    const size = R * 2;
    const c = makeCanvas(size, size);
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(R, R, 0, R, R, R);
    grad.addColorStop(0, 'rgba(255, 253, 240, 1)');
    grad.addColorStop(0.08, 'rgba(255, 250, 225, 1)');
    grad.addColorStop(0.12, 'rgba(255, 242, 176, 0.6)');
    grad.addColorStop(0.24, 'rgba(255, 236, 170, 0.2)');
    grad.addColorStop(0.5, 'rgba(255, 232, 170, 0.06)');
    grad.addColorStop(1, 'rgba(255, 232, 170, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    this.sunGlow = soften(c, 2);
  }

  private drawSun(ctx: Ctx, t: number): void {
    if (!this.sunGlow) return;
    const sx = this.w * SUN_X_RATIO;
    const sy = this.h * SUN_Y_RATIO;
    const R = this.sunGlow.width / 2;
    const unit = Math.min(this.w, this.h);

    // Two counter-rotating, low-res (hence soft-edged) ray sprites interfere
    // into a gentle shimmer.
    if (this.raySprite) {
      const L = this.raySprite.width;
      const D = Math.max(this.w, this.h) * 1.5;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const [speed, alpha] of [[0.025, 0.75], [-0.016, 0.45]] as const) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(t * speed + (speed < 0 ? 0.6 : 0));
        ctx.globalAlpha = alpha * (0.85 + 0.15 * Math.sin(t * 0.5 + speed * 100));
        ctx.drawImage(this.raySprite, 0, 0, L, L, -D / 2, -D / 2, D, D);
        ctx.restore();
      }
      ctx.restore();
    }
    void unit;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const pulse = 1 + 0.02 * Math.sin(t * 1.3);
    ctx.drawImage(this.sunGlow, sx - R * pulse, sy - R * pulse, R * 2 * pulse, R * 2 * pulse);
    ctx.restore();
  }

  private drawSunShafts(ctx: Ctx, t: number): void {
    // Long, faint volumetric beams slanting down from the sun across the scene.
    if (!this.shaftSprite) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 0.35);
    ctx.drawImage(this.shaftSprite, 0, 0, this.w, this.h);
    ctx.restore();
  }

  private buildRaySprites(): void {
    const { w, h } = this;
    // Radial rays, centred sprite; drawn at ~1/5 res so edges blur when scaled up.
    const D = Math.max(w, h) * 1.5;
    const L = Math.max(64, Math.round(D / 3));
    const rays = makeCanvas(L, L);
    const r = rays.getContext('2d')!;
    const c = L / 2;
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const spread = 0.04 + 0.03 * Math.abs(Math.sin(i * 2.7));
      const g = r.createRadialGradient(c, c, L * 0.03, c, c, c);
      const o = 0.06 + 0.04 * Math.abs(Math.sin(i * 1.3));
      g.addColorStop(0, `rgba(255, 244, 210, ${o * 0.6})`);
      g.addColorStop(0.45, `rgba(255, 244, 210, ${o * 0.15})`);
      g.addColorStop(1, 'rgba(255, 244, 210, 0)');
      r.fillStyle = g;
      r.beginPath();
      r.moveTo(c, c);
      r.arc(c, c, c, a - spread, a + spread);
      r.closePath();
      r.fill();
    }
    this.raySprite = soften(rays, 1.5);

    // Shafts across the whole frame, static (breathing alpha only).
    const sw = Math.max(32, Math.round(w / 3));
    const sh = Math.max(32, Math.round(h / 3));
    const shafts = makeCanvas(sw, sh);
    const s = shafts.getContext('2d')!;
    s.scale(sw / w, sh / h);
    const sx = w * SUN_X_RATIO;
    const sy = h * SUN_Y_RATIO;
    const Ld = Math.hypot(w, h);
    const beams = [
      { a: 2.05, s: 0.05, o: 0.05 },
      { a: 2.3, s: 0.035, o: 0.045 },
      { a: 2.55, s: 0.06, o: 0.035 },
      { a: 1.8, s: 0.03, o: 0.035 },
    ];
    for (const b of beams) {
      const g = s.createRadialGradient(sx, sy, 0, sx, sy, Ld);
      g.addColorStop(0, `rgba(255, 248, 220, ${b.o})`);
      g.addColorStop(0.7, `rgba(255, 248, 220, ${b.o * 0.3})`);
      g.addColorStop(1, 'rgba(255, 248, 220, 0)');
      s.fillStyle = g;
      s.beginPath();
      s.moveTo(sx, sy);
      s.arc(sx, sy, Ld, b.a - b.s, b.a + b.s);
      s.closePath();
      s.fill();
    }
    this.shaftSprite = soften(shafts, 1.5);
  }

  private buildVignette(): void {
    const { w, h, dpr } = this;
    const c = makeCanvas(w * dpr, h * dpr);
    const g = c.getContext('2d')!;
    g.scale(dpr, dpr);
    const R = Math.hypot(w, h) * 0.62;
    const v = g.createRadialGradient(w * 0.55, h * 0.45, R * 0.45, w * 0.5, h * 0.5, R);
    v.addColorStop(0, 'rgba(10, 30, 70, 0)');
    v.addColorStop(0.7, 'rgba(10, 30, 70, 0.10)');
    v.addColorStop(1, 'rgba(10, 30, 70, 0.32)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    // Warm light leak from the sun's corner.
    const leak = g.createRadialGradient(w, 0, 0, w, 0, Math.max(w, h) * 0.55);
    leak.addColorStop(0, 'rgba(255, 214, 150, 0.16)');
    leak.addColorStop(1, 'rgba(255, 214, 150, 0)');
    g.fillStyle = leak;
    g.fillRect(0, 0, w, h);
    this.vignette = soften(c, 2 * dpr);
  }

  // ── Clouds ─────────────────────────────────────────────────────────────────

  private buildCloudSprite(rnd: () => number, baseW: number, tone: 'far' | 'mid' | 'near'): CloudSprite {
    const pad = baseW * 0.25;
    const cw = baseW;
    const ch = baseW * 0.48;
    const scale = Math.min(2, this.dpr);
    const W = cw + pad * 2;
    const H = ch + pad * 2;
    const c = makeCanvas(W * scale, H * scale);
    const g = c.getContext('2d')!;
    g.scale(scale, scale);

    // Puff layout: a flat-bottomed cumulus built from overlapping soft circles.
    const puffs: Array<{ x: number; y: number; r: number }> = [];
    const n = 7 + Math.floor(rnd() * 5);
    const bottom = pad + ch * 0.86;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const hump = Math.sin(u * Math.PI); // tallest in the middle
      const r = ch * (0.22 + 0.3 * hump) * (0.8 + rnd() * 0.4);
      const x = pad + cw * (0.08 + u * 0.84) + (rnd() - 0.5) * cw * 0.05;
      const y = bottom - r * (0.65 + 0.55 * hump * rnd());
      puffs.push({ x, y, r });
    }
    // Second row of top puffs for billow.
    for (let i = 0; i < Math.floor(n / 2); i++) {
      const u = 0.25 + rnd() * 0.5;
      const r = ch * (0.22 + rnd() * 0.18);
      puffs.push({ x: pad + cw * u, y: bottom - ch * (0.55 + rnd() * 0.25), r });
    }

    // 1) Silhouette with soft edges.
    for (const p of puffs) {
      const rg = g.createRadialGradient(p.x, p.y, p.r * 0.7, p.x, p.y, p.r);
      rg.addColorStop(0, 'rgba(255,255,255,1)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(p.x, p.y, p.r * 0.72, 0, Math.PI * 2);
      g.fillStyle = '#fff';
      g.fill();
    }
    // Flatten the base.
    g.globalCompositeOperation = 'destination-out';
    const cut = g.createLinearGradient(0, bottom - ch * 0.04, 0, bottom + ch * 0.12);
    cut.addColorStop(0, 'rgba(0,0,0,0)');
    cut.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = cut;
    g.fillRect(0, bottom - ch * 0.04, W, H);

    // 2) Volumetric shading (source-atop keeps it inside the silhouette).
    g.globalCompositeOperation = 'source-atop';
    const shadeTop = tone === 'far' ? '#F4F8FF' : '#FFFFFF';
    const shadeBot = tone === 'far' ? '#C9D8EE' : tone === 'mid' ? '#B8C9E4' : '#A9BCDD';
    const vg = g.createLinearGradient(0, pad, 0, bottom);
    vg.addColorStop(0, shadeTop);
    vg.addColorStop(0.55, shadeTop);
    vg.addColorStop(1, shadeBot);
    g.fillStyle = vg;
    g.fillRect(0, 0, W, H);

    // Per-puff self-shadowing (lower-left) and sun-lit caps (upper-right).
    for (const p of puffs) {
      const sh = g.createRadialGradient(p.x - p.r * 0.35, p.y + p.r * 0.45, 0, p.x - p.r * 0.35, p.y + p.r * 0.45, p.r * 1.1);
      sh.addColorStop(0, 'rgba(120, 140, 190, 0.22)');
      sh.addColorStop(1, 'rgba(120, 140, 190, 0)');
      g.fillStyle = sh;
      g.fillRect(p.x - p.r * 1.6, p.y - p.r * 0.8, p.r * 2.6, p.r * 2.6);
      const hi = g.createRadialGradient(p.x + p.r * 0.3, p.y - p.r * 0.45, 0, p.x + p.r * 0.3, p.y - p.r * 0.45, p.r * 0.8);
      hi.addColorStop(0, 'rgba(255, 252, 238, 0.9)');
      hi.addColorStop(1, 'rgba(255, 252, 238, 0)');
      g.fillStyle = hi;
      g.fillRect(p.x - p.r, p.y - p.r * 1.4, p.r * 2.6, p.r * 2);
    }
    // Warm silver lining on the sun-facing edge.
    const lining = g.createLinearGradient(W, 0, 0, H);
    lining.addColorStop(0, 'rgba(255, 236, 196, 0.45)');
    lining.addColorStop(0.35, 'rgba(255, 236, 196, 0)');
    g.fillStyle = lining;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';

    return { canvas: c, w: W, h: H };
  }

  private buildClouds(): void {
    const { w, h } = this;
    // Short-edge-aware so portrait phones don't get screen-swamping clouds.
    const unit = Math.min(Math.max(w, h), Math.min(w, h) * 1.6);
    const rnd = mulberry32(1234);
    this.cloudSprites = [];
    const tones: Array<'far' | 'mid' | 'near'> = ['far', 'mid', 'near'];
    for (let i = 0; i < 9; i++) {
      const tone = tones[i % 3];
      const base = unit * (tone === 'far' ? 0.13 : tone === 'mid' ? 0.2 : 0.28) * (0.8 + rnd() * 0.4);
      this.cloudSprites.push(this.buildCloudSprite(rnd, base, tone));
    }
    const layer = (tone: number, count: number, yMin: number, yMax: number, speed: number, alpha: number): CloudLayer => {
      const clouds: DriftingCloud[] = [];
      for (let i = 0; i < count; i++) {
        const sprite = tone + 3 * Math.floor(rnd() * 3);
        clouds.push({
          sprite,
          x: (i / count) * (w * 1.3) - w * 0.15 + rnd() * w * 0.15,
          y: h * (yMin + rnd() * (yMax - yMin)),
          scale: 0.85 + rnd() * 0.3,
          speed: speed * (0.8 + rnd() * 0.4),
          alpha,
        });
      }
      return { clouds };
    };
    this.cloudLayers = [
      layer(0, 4, 0.38, 0.52, 4, 0.85),
      layer(1, 3, 0.12, 0.36, 8, 0.82),
      layer(2, 2, 0.02, 0.2, 14, 0.7),
    ];
  }

  private drawCloudLayer(ctx: Ctx, index: number, dt: number): void {
    const layer = this.cloudLayers[index];
    if (!layer) return;
    for (const c of layer.clouds) {
      const sp = this.cloudSprites[c.sprite];
      const cw = sp.w * c.scale;
      const ch = sp.h * c.scale;
      c.x += c.speed * dt;
      if (c.x > this.w + cw * 0.1) c.x = -cw * 1.1;
      ctx.globalAlpha = c.alpha;
      ctx.drawImage(sp.canvas, c.x, c.y, cw, ch);
    }
    ctx.globalAlpha = 1;
  }

  // ── Ambient life ───────────────────────────────────────────────────────────

  private buildAmbient(): void {
    const rnd = mulberry32(555);
    this.motes = [];
    for (let i = 0; i < 12; i++) {
      this.motes.push({
        x: rnd() * this.w,
        y: rnd() * this.h,
        r: 0.8 + rnd() * 2.2,
        phase: rnd() * Math.PI * 2,
        speed: 6 + rnd() * 14,
      });
    }
    this.birds = [];
    const flockX = this.w * 0.2;
    const flockY = this.h * 0.28;
    for (let i = 0; i < 5; i++) {
      this.birds.push({
        x: flockX - i * this.w * 0.025 * (i % 2 ? 1 : 0.6),
        y: flockY + (i % 2 ? 1 : -1) * i * this.h * 0.012,
        speed: this.w * 0.012,
        size: Math.min(this.w, this.h) * (0.008 + (i % 3) * 0.002),
        phase: i * 1.7,
      });
    }
  }

  private drawBirds(ctx: Ctx, t: number, dt: number): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(40, 60, 96, 0.55)';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const b of this.birds) {
      b.x += b.speed * dt;
      if (b.x > this.w + 40) b.x = -40 - Math.random() * this.w * 0.3;
      const flap = Math.sin(t * 7 + b.phase);
      const by = b.y + Math.sin(t * 0.7 + b.phase) * b.size * 1.5;
      // Filled gull silhouette: plump body, swept wings whose tips flap.
      const z = Math.max(b.size, 4);
      const tip = -flap * z * 0.7;
      ctx.fillStyle = 'rgba(52, 70, 104, 0.6)';
      ctx.beginPath();
      ctx.moveTo(b.x - z * 1.1, by + tip);
      ctx.quadraticCurveTo(b.x - z * 0.55, by - z * 0.35 + tip * 0.3, b.x - z * 0.1, by - z * 0.05);
      ctx.quadraticCurveTo(b.x, by - z * 0.2, b.x + z * 0.1, by - z * 0.05);
      ctx.quadraticCurveTo(b.x + z * 0.55, by - z * 0.35 + tip * 0.3, b.x + z * 1.1, by + tip);
      ctx.quadraticCurveTo(b.x + z * 0.5, by + z * 0.02 + tip * 0.2, b.x + z * 0.18, by + z * 0.16);
      ctx.quadraticCurveTo(b.x, by + z * 0.3, b.x - z * 0.18, by + z * 0.16);
      ctx.quadraticCurveTo(b.x - z * 0.5, by + z * 0.02 + tip * 0.2, b.x - z * 1.1, by + tip);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawMotes(ctx: Ctx, t: number, dt: number): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.motes) {
      m.y -= m.speed * dt * 0.4;
      m.x += Math.sin(t * 0.5 + m.phase) * dt * 8;
      if (m.y < -10) {
        m.y = this.horizonY * 0.8;
        m.x = Math.random() * this.w;
      }
      if (m.y > this.horizonY * 0.8) m.y = this.horizonY * 0.8 * Math.random();
      const tw = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.6 + m.phase));
      const r = m.r * 3;
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, r);
      g.addColorStop(0, `rgba(255, 250, 220, ${0.25 * tw})`);
      g.addColorStop(1, 'rgba(255, 250, 220, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(m.x - r, m.y - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  // ── Actor layer setup ──────────────────────────────────────────────────────

  private buildLayers(): void {
    const { w, h, dpr } = this;
    this.layer = makeCanvas(w * dpr, h * dpr);
    this.layerCtx = this.layer.getContext('2d');
    // Quarter-res shadow + box-blurred copy: cheap, and smooth once stretched.
    this.shadow = makeCanvas(w / 4, h / 4);
    this.shadowCtx = this.shadow.getContext('2d');
    this.blur = makeCanvas(w / 4, h / 4);
    this.blurCtx = this.blur.getContext('2d');
    // Lit-actor atlas is resolution-dependent: drop it (zeroing the buffers so
    // Safari releases their memory now rather than at GC) and rebuild lazily.
    if (this.litAtlas) {
      for (const b of [this.litAtlas.c, this.litAtlas.eo, this.litAtlas.e2, this.litAtlas.r]) {
        b.width = 0;
        b.height = 0;
      }
    }
    this.litAtlas = null;
    this.litCells.clear();

    const g = this.layerCtx!.createLinearGradient(w, 0, 0, h);
    g.addColorStop(0, 'rgba(255, 228, 170, 0.16)'); // warm key from the sun
    g.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
    g.addColorStop(1, 'rgba(40, 70, 150, 0.14)'); // cool sky fill in shade
    this.grade = g;
  }
}
