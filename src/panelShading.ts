// Automatic per-panel lighting for procedurally drawn vehicles.
//
// The vehicle art is thousands of lines of flat `fillStyle = '#hex'; fill()`
// calls. Rather than hand-shade every panel, this wraps a 2D context in a Proxy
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

export function createPanelShadedContext(ctx: Ctx): Ctx {
  let box: Box | null = null;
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

  const shadeFor = (y0: number, y1: number): CanvasGradient | null => {
    const style = ctx.fillStyle;
    if (typeof style !== 'string') return null;
    const rgba = parseColor(style);
    if (!rgba || rgba[3] < 0.5) return null; // leave glass / glows alone
    const h = y1 - y0;
    if (!(h > 1.5)) return null;
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, mix(rgba, 0.3));
    g.addColorStop(0.18, mix(rgba, 0.1));
    g.addColorStop(0.55, mix(rgba, 0));
    g.addColorStop(1, mix(rgba, -0.28));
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
        (ctx.fill as (...a: unknown[]) => void)(...args);
        return;
      }
      const b = box as Box | null;
      if (!b) {
        (ctx.fill as (...a: unknown[]) => void)(...args);
        return;
      }
      withShade(b.y0, b.y1, () => (ctx.fill as (...a: unknown[]) => void)(...args));
    },
    fillRect(x: number, y: number, w: number, h: number) {
      const y0 = Math.min(y, y + h);
      withShade(y0, y0 + Math.abs(h), () => ctx.fillRect(x, y, w, h));
    },
  };
  for (const m of PATH_POINT_METHODS) {
    overrides[m] = (x: number, y: number) => {
      add(x, y);
      (ctx as unknown as Record<string, (x: number, y: number) => void>)[m](x, y);
    };
  }

  const bound = new Map<PropertyKey, unknown>();
  return new Proxy(ctx, {
    get(target, prop) {
      if (typeof prop === 'string' && prop in overrides) return overrides[prop];
      const v = (target as unknown as Record<PropertyKey, unknown>)[prop];
      if (typeof v === 'function') {
        let f = bound.get(prop);
        if (!f) {
          f = (v as (...a: unknown[]) => unknown).bind(target);
          bound.set(prop, f);
        }
        return f;
      }
      return v;
    },
    set(target, prop, value) {
      (target as unknown as Record<PropertyKey, unknown>)[prop] = value;
      return true;
    },
  });
}
