import { describe, expect, it } from 'vitest';
import { arrive1D, arrive2D, arriveAngle, smoothToward } from '../motion';

const DT = 1 / 60;

describe('arrive1D', () => {
  it('ramps up speed instead of starting at full speed', () => {
    const m = arrive1D(0, 0, 1000, 200, 400, DT);
    expect(m.vel).toBeGreaterThan(0);
    expect(m.vel).toBeLessThan(200);
  });

  it('never exceeds the top speed and settles exactly on the goal', () => {
    let m = { pos: 0, vel: 0 };
    let top = 0;
    for (let i = 0; i < 600; i++) {
      m = arrive1D(m.pos, m.vel, 300, 200, 400, DT);
      top = Math.max(top, Math.abs(m.vel));
    }
    expect(top).toBeLessThanOrEqual(200 + 1e-9);
    expect(m.pos).toBe(300);
    expect(m.vel).toBe(0);
  });

  it('brakes before the goal rather than overshooting it', () => {
    let m = { pos: 0, vel: 0 };
    let maxPos = 0;
    for (let i = 0; i < 600; i++) {
      m = arrive1D(m.pos, m.vel, 100, 500, 300, DT);
      maxPos = Math.max(maxPos, m.pos);
    }
    expect(maxPos).toBeLessThanOrEqual(100);
  });

  it('slows, stops and reverses when the goal flips behind it', () => {
    let m = { pos: 0, vel: 200 };
    m = arrive1D(m.pos, m.vel, -500, 200, 400, DT);
    expect(m.vel).toBeGreaterThan(0); // can't reverse instantly
    expect(m.vel).toBeLessThan(200);
    for (let i = 0; i < 120; i++) m = arrive1D(m.pos, m.vel, -500, 200, 400, DT);
    expect(m.vel).toBeLessThan(0);
  });

  it('is a no-op for a zero timestep', () => {
    expect(arrive1D(5, 3, 100, 200, 400, 0)).toEqual({ pos: 5, vel: 3 });
  });
});

describe('arrive2D', () => {
  it('eases a point onto its goal along the straight line', () => {
    let m = { x: 0, y: 0, vx: 0, vy: 0 };
    for (let i = 0; i < 600; i++) m = arrive2D(m.x, m.y, m.vx, m.vy, 300, 400, 700, 2000, DT);
    expect(m.x).toBe(300);
    expect(m.y).toBe(400);
    expect(Math.hypot(m.vx, m.vy)).toBe(0);
  });

  it('starts slowly', () => {
    const m = arrive2D(0, 0, 0, 0, 1000, 0, 700, 2000, DT);
    expect(Math.hypot(m.vx, m.vy)).toBeLessThan(100);
  });
});

describe('arriveAngle', () => {
  it('turns the short way round the circle', () => {
    let m = { pos: 3, vel: 0 };
    for (let i = 0; i < 300; i++) m = arriveAngle(m.pos, m.vel, -3, 4, 10, DT);
    // -3 is ~0.28 rad away going up through π, not 6 rad going down.
    expect(m.pos).toBeCloseTo(-3 + Math.PI * 2, 6);
  });
});

describe('smoothToward', () => {
  it('approaches the target without overshooting', () => {
    let v = 0;
    for (let i = 0; i < 30; i++) v = smoothToward(v, 1, 0.2, DT);
    expect(v).toBeGreaterThan(0.9);
    expect(v).toBeLessThan(1);
  });
});
