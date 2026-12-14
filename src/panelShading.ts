// Automatic per-panel lighting for procedurally drawn vehicles.
//
// The vehicle art is thousands of lines of flat `fillStyle = '#hex'; fill()`
// calls. Rather than hand-shade every panel, this wraps a 2D context in a forwarding object
// that tracks the bounding box of the path being built and, whenever a path (or
// rect) is filled with a solid colour, swaps in a vertical gradient derived from
// that colour: a lit top, the true colour through the middle, a shaded base.
// Gradients and Path2D fills pass through untouched.

type Ctx = CanvasRenderingContext2D;

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const PATH_POINT_METHODS = new Set(['moveTo', 'lineTo']);

function parseColor(c: string): [number, number, number, number] | null {
  if (c[0] === '#') {
    if (c.length === 7) {
      const n = parseInt(c.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
    }
    return null;
  }
  const m = /^rgba?\(([^)]+)\)$/.exec(c);
  if (!m) return null;
  const p = m[1].split(',').map(v => parseFloat(v));
  if (p.length < 3) return null;
  return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
}

function mix([r, g, b, a]: [number, number, number, number], k: number): string {
  const f = (v: number) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
  return `rgba(${f(r)}, ${f(g)}, ${f(b)}, ${a})`;
}

/**
 * Union of everything painted through a shaded context, in canvas (device)
 * pixels. `full` is set when a draw had no knowable extent (e.g. a Path2D fill),
 * meaning callers must treat the whole canvas as touched.
 */
export class PaintBounds {
  x0 = Infinity;
  y0 = Infinity;
  x1 = -Infinity;
  y1 = -Infinity;
  full = false;

  reset(): void {
    this.x0 = this.y0 = Infinity;
    this.x1 = this.y1 = -Infinity;
    this.full = false;
  }

  get empty(): boolean {
    return !this.full && !(this.x1 >= this.x0 && this.y1 >= this.y0);
  }
}

export function createPanelShadedContext(ctx: Ctx, bounds?: PaintBounds): Ctx {
  let box: Box | null = null;

  // Record a local-space rect (grown by `pad` local units) into `bounds`,
  // mapped through the context's current transform.
  const mark = (x0: number, y0: number, x1: number, y1: number, pad: number): void => {
    if (!bounds || bounds.full) return;
    if (!Number.isFinite(x0 + y0 + x1 + y1)) {
      bounds.full = true;
      return;
    }
    // Shadows spill outside the shape.
    const blur = ctx.shadowBlur;
    if (blur > 0 && ctx.shadowColor !== 'rgba(0, 0, 0, 0)') {
      bounds.full = true;
      return;
    }
    x0 -= pad;
    y0 -= pad;
    x1 += pad;
    y1 += pad;
    const m = ctx.getTransform();
    const xs = [m.a * x0 + m.c * y0, m.a * x1 + m.c * y0, m.a * x0 + m.c * y1, m.a * x1 + m.c * y1];
    const ys = [m.b * x0 + m.d * y0, m.b * x1 + m.d * y0, m.b * x0 + m.d * y1, m.b * x1 + m.d * y1];
    for (let i = 0; i < 4; i++) {
      const X = xs[i] + m.e;
      const Y = ys[i] + m.f;
      if (X < bounds.x0) bounds.x0 = X;
      if (X > bounds.x1) bounds.x1 = X;
      if (Y < bounds.y0) bounds.y0 = Y;
      if (Y > bounds.y1) bounds.y1 = Y;
    }
  };
  const markPath = (pad: number): void => {
    const b = box as Box | null;
    if (b) mark(b.x0, b.y0, b.x1, b.y1, pad);
  };
  const markUnknown = (): void => {
    if (bounds) bounds.full = true;
  };
  const add = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (!box) box = { x0: x, y0: y, x1: x, y1: y };
    else {
      if (x < box.x0) box.x0 = x;
      if (x > box.x1) box.x1 = x;
      if (y < box.y0) box.y0 = y;
      if (y > box.y1) box.y1 = y;
    }
  };

  // Gradients are reused across fills and frames: a gradient's coordinates are
  // resolved against the transform at fill time, so one built for a given
  // colour and local y-span is valid wherever that panel is drawn. Spans are
  // quantised to 1/4 px so bobbing parts still hit the cache.
  const cache = new Map<string, CanvasGradient | null>();
  const shadeFor = (y0: number, y1: number): CanvasGradient | null => {
    const style = ctx.fillStyle;
    if (typeof style !== 'string') return null;
    if (!(y1 - y0 > 1.5)) return null;
    const qy0 = Math.round(y0 * 4) / 4;
    const qy1 = Math.round(y1 * 4) / 4;
    const key = `${style}|${qy0}|${qy1}`;
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    let g: CanvasGradient | null = null;
    const rgba = parseColor(style);
    if (rgba && rgba[3] >= 0.5) {
      // leave glass / glows (translucent fills) alone
      g = ctx.createLinearGradient(0, qy0, 0, qy1);
      g.addColorStop(0, mix(rgba, 0.3));
      g.addColorStop(0.18, mix(rgba, 0.1));
      g.addColorStop(0.55, mix(rgba, 0));
      g.addColorStop(1, mix(rgba, -0.28));
    }
    if (cache.size > 4000) cache.clear();
    cache.set(key, g);
    return g;
  };

  const withShade = (y0: number, y1: number, run: () => void) => {
    const g = shadeFor(y0, y1);
    if (!g) {
      run();
      return;
    }
    const prev = ctx.fillStyle;
    ctx.fillStyle = g;
    run();
    ctx.fillStyle = prev;
  };

  const overrides: Record<string, (...args: any[]) => unknown> = {
    beginPath() {
      box = null;
      ctx.beginPath();
    },
    arc(x: number, y: number, r: number, a0: number, a1: number, ccw?: boolean) {
      add(x - r, y - r);
      add(x + r, y + r);
      ctx.arc(x, y, r, a0, a1, ccw);
    },
    ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw?: boolean) {
      const R = Math.max(rx, ry);
      add(x - R, y - R);
      add(x + R, y + R);
      ctx.ellipse(x, y, rx, ry, rot, a0, a1, ccw);
    },
    rect(x: number, y: number, w: number, h: number) {
      add(x, y);
      add(x + w, y + h);
      ctx.rect(x, y, w, h);
    },
    roundRect(x: number, y: number, w: number, h: number, r?: number | DOMPointInit | (number | DOMPointInit)[]) {
      add(x, y);
      add(x + w, y + h);
      ctx.roundRect(x, y, w, h, r);
    },
    quadraticCurveTo(cx: number, cy: number, x: number, y: number) {
      add(cx, cy);
      add(x, y);
      ctx.quadraticCurveTo(cx, cy, x, y);
    },
    bezierCurveTo(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number) {
      add(c1x, c1y);
      add(c2x, c2y);
      add(x, y);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x, y);
    },
    arcTo(x1: number, y1: number, x2: number, y2: number, r: number) {
      add(x1, y1);
      add(x2, y2);
      ctx.arcTo(x1, y1, x2, y2, r);
    },
    fill(...args: unknown[]) {
      if (args.length > 0 && typeof args[0] !== 'string') {
        // fill(Path2D[, rule]) — no bbox available; pass through.
        markUnknown();
        (ctx.fill as (...a: unknown[]) => void)(...args);
        return;
      }
      const b = box as Box | null;
      if (!b) {
        (ctx.fill as (...a: unknown[]) => void)(...args);
        return;
      }
      markPath(1);
      withShade(b.y0, b.y1, () => (ctx.fill as (...a: unknown[]) => void)(...args));
    },
    stroke(...args: unknown[]) {
      if (args.length > 0) markUnknown();
      else markPath(ctx.lineWidth * (ctx.lineJoin === 'miter' ? ctx.miterLimit : 1) * 0.5 + 1);
      (ctx.stroke as (...a: unknown[]) => void)(...args);
    },
    fillRect(x: number, y: number, w: number, h: number) {
      const y0 = Math.min(y, y + h);
      const x0 = Math.min(x, x + w);
      mark(x0, y0, x0 + Math.abs(w), y0 + Math.abs(h), 1);
      withShade(y0, y0 + Math.abs(h), () => ctx.fillRect(x, y, w, h));
    },
    strokeRect(x: number, y: number, w: number, h: number) {
      const x0 = Math.min(x, x + w);
      const y0 = Math.min(y, y + h);
      mark(x0, y0, x0 + Math.abs(w), y0 + Math.abs(h), ctx.lineWidth + 1);
      ctx.strokeRect(x, y, w, h);
    },
    fillText(text: string, x: number, y: number, maxWidth?: number) {
      markText(text, x, y, 1);
      if (maxWidth === undefined) ctx.fillText(text, x, y);
      else ctx.fillText(text, x, y, maxWidth);
    },
    strokeText(text: string, x: number, y: number, maxWidth?: number) {
      markText(text, x, y, ctx.lineWidth + 1);
      if (maxWidth === undefined) ctx.strokeText(text, x, y);
      else ctx.strokeText(text, x, y, maxWidth);
    },
    drawImage(...args: unknown[]) {
      const img = args[0] as { width: number; height: number };
      if (args.length >= 9) {
        mark(args[5] as number, args[6] as number, (args[5] as number) + (args[7] as number), (args[6] as number) + (args[8] as number), 1);
      } else if (args.length >= 5) {
        mark(args[1] as number, args[2] as number, (args[1] as number) + (args[3] as number), (args[2] as number) + (args[4] as number), 1);
      } else {
        mark(args[1] as number, args[2] as number, (args[1] as number) + img.width, (args[2] as number) + img.height, 1);
      }
      (ctx.drawImage as (...a: unknown[]) => void)(...args);
    },
    putImageData(...args: unknown[]) {
      markUnknown();
      (ctx.putImageData as (...a: unknown[]) => void)(...args);
    },
  };
  function markText(text: string, x: number, y: number, pad: number): void {
    if (!bounds || bounds.full) return;
    const tm = ctx.measureText(text);
    const l = tm.actualBoundingBoxLeft ?? tm.width;
    const r = tm.actualBoundingBoxRight ?? tm.width;
    const a = tm.actualBoundingBoxAscent ?? tm.width;
    const d = tm.actualBoundingBoxDescent ?? tm.width;
    mark(x - l, y - a, x + r, y + d, pad);
  }

  for (const m of PATH_POINT_METHODS) {
    overrides[m] = (x: number, y: number) => {
      add(x, y);
      (ctx as unknown as Record<string, (x: number, y: number) => void>)[m](x, y);
    };
  }

  // A plain forwarding object rather than a Proxy: every draw call and style
  // write goes through this, and engines optimise ordinary accessors far better
  // than Proxy traps.
  const wrapper = {} as Record<string, unknown>;
  const seen = new Set<string>();
  for (let proto: object | null = Object.getPrototypeOf(ctx); proto && proto !== Object.prototype; proto = Object.getPrototypeOf(proto)) {
    for (const name of Object.getOwnPropertyNames(proto)) {
      if (name === 'constructor' || seen.has(name)) continue;
      seen.add(name);
      const desc = Object.getOwnPropertyDescriptor(proto, name)!;
      if (name in overrides) {
        wrapper[name] = overrides[name];
      } else if (typeof desc.value === 'function') {
        wrapper[name] = (desc.value as (...a: unknown[]) => unknown).bind(ctx);
      } else if (desc.get || desc.set) {
        Object.defineProperty(wrapper, name, {
          get: desc.get ? () => desc.get!.call(ctx) : undefined,
          set: desc.set ? (v: unknown) => desc.set!.call(ctx, v) : undefined,
          enumerable: true,
        });
      }
    }
  }
  return wrapper as unknown as Ctx;
}
