import { describe, expect, it, vi } from 'vitest';
import { Balloon } from '../balloon';
import { GRADER_COOLDOWN, GRADER_LIFETIME, GRADER_TURN_DURATION } from '../constants';
import { GraderManager } from '../grader';

function driving(width = 800, height = 600): GraderManager {
  const grader = new GraderManager();
  grader.setScreenSize(width, height);
  grader.spawn();
  return grader;
}

function low(x: number, y = 560, number = 3): Balloon {
  const b = new Balloon(800, 600);
  b.x = b.baseX = x;
  b.y = y;
  b.number = number;
  return b;
}

const tap = (b: Balloon) => b.tap();

describe('grader passes', () => {
  it('only summons once, fades and recharges before the next summon', () => {
    const g = new GraderManager();
    g.setScreenSize(800, 600);
    const summon = () => g.trySpawn(g.buttonX, g.buttonY);
    expect(g.trySpawn(400, 300)).toBe(false);
    expect(summon()).toBe(true);
    expect(summon()).toBe(false);
    expect(g.alpha).toBe(0);
    g.update(0.5, [], tap);
    expect(g.alpha).toBe(1);
    g.update(GRADER_LIFETIME - 1, [], tap);
    expect(g.alpha).toBeLessThan(1);
    g.update(0.5, [], tap);
    expect(g.state).toBe('cooldown');
    expect(g.cooldownProgress).toBe(0);
    g.update(GRADER_COOLDOWN / 2, [], tap);
    expect(summon()).toBe(false);
    expect(g.cooldownProgress).toBe(0.5);
    g.update(GRADER_COOLDOWN / 2, [], tap);
    expect(summon()).toBe(true);
  });

  it('accelerates, brakes, turns the blade at rest and rolls back by signed distance', () => {
    const g = driving();
    const start = g.x;
    g.update(0.05, [], tap);
    const first = g.x - start;
    g.update(0.05, [], tap);
    expect(g.x - start).toBeGreaterThan(2 * first);
    let lastStep = 0;
    for (let i = 0; i < 80 && g.x < 700; i++) {
      const prev = g.x;
      g.update(0.05, [], tap);
      lastStep = g.x - prev;
    }
    expect(g.x).toBe(700);
    expect(lastStep).toBeLessThan(5);
    expect(g.bladeTilt).toBe(1);
    g.update(GRADER_TURN_DURATION / 2, [], tap);
    expect(g.bladeTilt).toBeCloseTo(0);
    g.update(GRADER_TURN_DURATION / 2, [], tap);
    expect(g.x).toBe(700);
    expect(g.bladeTilt).toBe(-1);
    g.update(0.05, [], tap);
    expect(g.x).toBeLessThan(700);
    expect(g.wheelPhase).toBeCloseTo(g.x - start);
  });

  it('reaches fully visible balloons at both walls of a narrow phone', () => {
    const g = driving(320, 568);
    const pair = [new Balloon(320, 568), new Balloon(320, 568)];
    pair[0].x = pair[0].radiusX;
    pair[1].x = 320 - pair[1].radiusX;
    for (const b of pair) b.y = 550;
    for (let i = 0; i < 30; i++) g.update(0.1, pair, tap);
    expect(pair.map(b => b.state)).toEqual(['popping', 'popping']);
  });

  it('sweeps the whole step, skips re-entry on the same pass and grades again on return', () => {
    const g = driving();
    for (let i = 0; i < 7; i++) g.update(0.1, [], tap);
    // On the trailing edge at the start of this frame, outside by the end.
    const b = low(g.bladeX - 77);
    g.update(0.1, [b], tap);
    expect(b.number).toBe(2);
    b.x = 400;
    g.cancelLift(b);
    for (let i = 0; i < 20; i++) g.update(0.1, [b], tap);
    expect(b.number).toBe(2);
    for (let i = 0; i < 20; i++) g.update(0.1, [b], tap);
    expect(b.number).toBe(1);
  });

  it('does not re-tap a balloon lingering at a turnaround', () => {
    const g = driving();
    const b = low(740);
    const hit = vi.fn(tap);
    for (let i = 0; i < 42; i++) {
      g.update(0.1, [b], hit);
      g.cancelLift(b); // a player interrupts the lift, leaving it low
    }
    expect(hit).toHaveBeenCalledOnce();
  });

  it('can grade a balloon that separated and came back during the turn', () => {
    const g = driving();
    const b = low(740);
    for (let i = 0; i < 40 && g.x < 700; i++) {
      g.update(0.1, [b], tap);
      g.cancelLift(b);
    }
    expect(b.number).toBe(2);
    b.y = 300;
    g.update(0.1, [b], tap);
    b.y = 560;
    for (let i = 0; i < 5; i++) g.update(0.1, [b], tap);
    expect(b.number).toBe(1);
  });

  it('keeps contact when a swaying balloon moves with the reversing blade', () => {
    const g = driving();
    const b = low(633);
    for (let i = 0; i < 40 && g.x < 700; i++) {
      g.update(0.1, [b], tap);
      g.cancelLift(b);
    }
    g.update(GRADER_TURN_DURATION, [b], tap);
    expect(g.bladeX - b.x).toBe(77);
    expect(b.number).toBe(2);
    // Both frames overlap the 80px reach, although the old blade position
    // is 83px away from the balloon's new position.
    b.x -= 6;
    g.update(0.1, [b], tap);
    expect(g.bladeX - b.x).toBeLessThan(80);
    expect(b.number).toBe(2);
  });

  it('does not sweep fresh balloons while stopped or across a resize jump', () => {
    const g = driving();
    for (let i = 0; i < 40 && g.x < 700; i++) g.update(0.1, [], tap);
    const atWall = low(g.bladeX);
    g.update(GRADER_TURN_DURATION, [atWall], tap);
    expect(atWall.number).toBe(3);
    g.setScreenSize(480, 600);
    const between = low(530);
    g.update(0.1, [between], tap);
    expect(between.number).toBe(3);
    expect(g.x).toBeLessThanOrEqual(480 - g.size / 2);
  });

  it('skips high, below-screen, carried, dragged, special, finale and bursting balloons', () => {
    const g = driving();
    const balloons = [low(110, 440), low(110, 601), low(110), low(110), low(110), low(110), low(110, 560, 1)];
    balloons[2].loaded = true;
    balloons[3].dragged = true;
    balloons[4].specialType = 'star';
    balloons[5].isFinale = true;
    balloons[6].tap();
    const hit = vi.fn();
    g.update(0.1, balloons, hit);
    expect(hit).not.toHaveBeenCalled();
  });
});

describe('grader lift', () => {
  it('taps a whole group once, pops ones and levels the survivors without claiming them', () => {
    const g = driving();
    const group = [low(70, 590), low(120, 520), low(180, 555, 1)];
    const hit = vi.fn(tap);
    g.update(0.05, group, hit);
    expect(group.map(b => b.number)).toEqual([2, 2, 1]);
    expect(group[2].state).toBe('popping');
    for (let i = 0; i < 8; i++) {
      for (const b of group) b.update(0.05);
      g.update(0.05, group, hit);
      if (i === 6) {
        expect(group[0].y).toBe(g.levelY);
        expect(group[1].y).toBe(g.levelY);
      }
    }
    expect(group[0].y).toBeLessThan(g.levelY);
    expect(group[2].y).toBe(555);
    expect(group.every(b => !b.dragged && !b.loaded)).toBe(true);
    expect(hit).toHaveBeenCalledTimes(3);
  });

  it.each([10, 60])('lands fast and oversized balloons exactly on the line at %i fps', fps => {
    const dt = 1 / fps;
    for (const size of [1, 1.2]) {
      const g = driving();
      const b = new Balloon(800, 600, 1, size);
      Object.assign(b, { x: 110, baseX: 110, number: 4, speed: 100, y: 520 - b.radiusY });
      g.update(dt, [b], tap);
      expect(b.number).toBe(3);
      for (let i = 0; i < fps && b.y > g.levelY; i++) {
        const previous = b.y;
        b.update(dt);
        g.update(dt, [b], tap);
        expect(b.y).toBeLessThan(previous);
      }
      expect(b.y).toBe(g.levelY);
      b.update(dt);
      g.update(dt, [b], tap);
      expect(b.y).toBeCloseTo(g.levelY - 100 * dt);
    }
  });

  it.each(['drag', 'carry', 'pop', 'remove', 'clear', 'reset', 'resize'])('abandons a lift on %s', reason => {
    const g = driving();
    const b = low(110);
    g.update(0.05, [b], tap);
    expect(b.number).toBe(2);
    if (reason === 'drag') b.dragged = true;
    if (reason === 'carry') b.loaded = true;
    if (reason === 'pop') { b.tap(); b.tap(); }
    if (reason === 'clear') g.clear();
    if (reason === 'reset') g.reset();
    if (reason === 'resize') g.setScreenSize(320, 568);
    g.update(0.1, reason === 'remove' ? [] : [b], tap);
    b.dragged = b.loaded = false;
    g.update(0.1, [b], tap);
    expect(b.y).toBe(560);
    expect(b.baseX).toBe(110);
  });

  it('preserves a lift across a resolution-only resize and lets a faster hose jet take over', () => {
    const g = driving();
    const b = low(110, 462);
    g.update(0.1, [b], tap);
    g.setScreenSize(800, 600);
    g.update(0.1, [b], tap);
    expect(b.y).toBeLessThan(462);
    b.applyWaterLift();
    b.y = g.levelY - 8;
    g.update(0.1, [b], tap);
    expect(b.y).toBe(g.levelY - 8);
    expect(b.waterLift).toBeGreaterThan(0);
  });

  it('finishes a late lift during cooldown but stops looking for new contacts', () => {
    const g = driving();
    for (let i = 0; i < 298; i++) g.update(0.1, [], tap);
    const b = low(g.bladeX);
    g.update(0.1, [b], tap);
    const late = low(g.bladeX);
    for (let i = 0; i < 4; i++) g.update(0.1, [b, late], tap);
    expect(g.state).toBe('cooldown');
    expect(b.y).toBe(g.levelY);
    expect(late.number).toBe(3);
  });
});
