import {
  HELI_BUTTON_MARGIN,
  HELI_BUTTON_RADIUS_RATIO,
  HELI_BUTTON_MIN_RADIUS,
  HELI_BUTTON_MAX_RADIUS,
} from './constants';

// Size both columns for the taller left side, from helicopter to grader.
// The six paired rows stay aligned even when the height limits their radius.
export const VEHICLE_BUTTON_COUNT = 7;

const TOUCH_SCALE = 1.25; // buttons use a 1.25× touch radius (see buttonHitTest)
// Centre-to-centre spacing is 2×TOUCH_SCALE×r plus a small constant gap, so
// neighbouring touch targets never overlap for any radius (the gap also keeps the
// margin comfortably clear of floating-point round-off). Non-overlap therefore
// holds by construction, leaving the radius free to shrink to fit the height.
const BTN_GAP = 2;        // CSS px clear space between adjacent touch targets
const MARGIN_Y = 6;       // CSS px breathing room above the top / below the bottom button

// Both columns share one canvas. Read its cutout insets on resize, never while
// drawing a frame or hit-testing. Mirror the deeper inset to keep both sides even.
let sideInset = 0;
export function updateButtonInsets(canvas: HTMLCanvasElement): void {
  const style = getComputedStyle(canvas);
  sideInset = Math.max(
    parseFloat(style.getPropertyValue('--safe-left')) || 0,
    parseFloat(style.getPropertyValue('--safe-right')) || 0,
  );
}

function slotFor(r: number): number {
  return 2 * TOUCH_SCALE * r + BTN_GAP;
}

export function vehicleButtonRadius(width: number, height: number): number {
  const byViewport = Math.min(width, height) * HELI_BUTTON_RADIUS_RATIO;
  // Largest radius that still lets the whole column (touch targets included) fit
  // the viewport height — this keeps every button on-screen even on short
  // landscape phones. Column height = (COUNT−1)·slot + 2·TOUCH_SCALE·r + 2·MARGIN_Y.
  const n = VEHICLE_BUTTON_COUNT;
  const byHeight = (height - (n - 1) * BTN_GAP - 2 * MARGIN_Y) / (2 * TOUCH_SCALE * n);
  const r = Math.min(byViewport, byHeight);
  const clamped = Math.max(HELI_BUTTON_MIN_RADIUS, Math.min(HELI_BUTTON_MAX_RADIUS, r));
  // Never let the min-radius floor push the column past what the height can hold:
  // on an extremely short viewport the buttons shrink below the floor rather than
  // clip off the bottom edge (keeps every touch target on-screen — see header).
  return Math.min(clamped, byHeight);
}

export function vehicleButtonX(width: number, height: number): number {
  const r = vehicleButtonRadius(width, height);
  return Math.max(HELI_BUTTON_MARGIN + r, sideInset + TOUCH_SCALE * r);
}

export function vehicleButtonY(index: number, width: number, height: number): number {
  const r = vehicleButtonRadius(width, height);
  const slot = slotFor(r);                     // centre-to-centre spacing
  const edge = TOUCH_SCALE * r + MARGIN_Y;     // keep the touch target on-screen
  const ideal = height / 2;                    // top button at centre (original)
  // Highest the top button may sit so the bottom button's touch target still fits.
  const maxTop = height - edge - slot * (VEHICLE_BUTTON_COUNT - 1);
  const top = Math.max(edge, Math.min(ideal, maxTop));
  return top + index * slot;
}

// A second summon column runs down the RIGHT edge, mirroring the original vehicle
// column. It contains the rain cloud, wheel loader, jeep, backhoe, wheeled excavator,
// and purple plane. Both sides deliberately reuse the same radius and vertical rhythm
// so all six rows align and the controls carry equal visual weight.
// Mirrored x = the vehicle x reflected across the screen's vertical centre.
export function effectButtonX(width: number, height: number): number {
  return width - vehicleButtonX(width, height);
}

export function effectButtonY(index: number, width: number, height: number): number {
  return vehicleButtonY(index, width, height);
}
