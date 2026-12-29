// Shoving balloons with a blade or bucket while the player does the driving. The blade
// is a vertical front edge at x facing `dir` (+1 right, -1 left).

const EASE_SPEED = 480; // CSS px/s a balloon the blade is standing in slides out in front

export interface Pushable {
  x: number;
  baseX: number;
  radiusX: number;
}

// Did a blade that moved from x = `from` to `to` run into this balloon? Only from the
// front: a balloon the blade has already passed stays behind it.
export function bladeMeets(b: Pushable, from: number, to: number, dir: number): boolean {
  return dir * (b.x - from) >= 0 && dir * (b.x - to) <= b.radiusX;
}

// Keep a balloon in front of the blade, up to the wall.
export function bladePush(
  b: Pushable, from: number, to: number, dir: number, screenWidth: number, dt: number,
): void {
  const overlap = b.radiusX - dir * (b.x - to);
  if (overlap <= 0) return;
  const step = Math.min(overlap, Math.max(0, dir * (to - from)) + EASE_SPEED * dt);
  b.x = Math.max(b.radiusX, Math.min(screenWidth - b.radiusX, b.x + dir * step));
  b.baseX = b.x;
}
