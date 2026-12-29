import { afterEach, describe, expect, it, vi } from 'vitest';
import { BackhoeManager } from '../backhoe';
import { Balloon } from '../balloon';
import { BulldozerManager } from '../bulldozer';
import { ExcavatorManager } from '../excavator';
import { FiretruckManager } from '../firetruck';
import { Game } from '../game';
import { GraderManager } from '../grader';
import { HelicopterManager } from '../helicopter';
import { JeepManager } from '../jeep';
import { PlaneManager } from '../plane';
import { PurplePlaneManager } from '../purpleplane';
import { RainCloudManager } from '../raincloud';
import type { Toy } from '../toy';
import { TractorManager } from '../tractor';
import { WheeledExcavatorManager } from '../wheeledexcavator';
import { WheelLoaderManager } from '../wheelloader';

const W = 1000;
const H = 700;
const DT = 1 / 60;

afterEach(() => {
  vi.unstubAllGlobals();
});

function summon<T extends Toy>(toy: T): T {
  toy.setScreenSize(W, H);
  toy.spawn();
  return toy;
}

function balloon(x: number, y: number, number = 1): Balloon {
  const b = new Balloon(W, H);
  b.x = b.baseX = x;
  b.y = y;
  b.number = number;
  return b;
}

// A finger that presses, moves in even steps (one per frame) and lets go.
function finger(toy: Toy, x: number, y: number, frame: () => void) {
  expect(toy.tryGrab(1, x, y)).toBe(true);
  let [fx, fy] = [x, y];
  return {
    to(nx: number, ny: number, frames = 20) {
      const [sx, sy] = [fx, fy];
      for (let i = 1; i <= frames; i++) {
        fx = sx + ((nx - sx) * i) / frames;
        fy = sy + ((ny - sy) * i) / frames;
        toy.drag(1, fx, fy);
        frame();
      }
    },
    wait(seconds: number) {
      for (let t = 0; t < seconds; t += DT) frame();
    },
    up() {
      toy.release(1);
    },
  };
}

function frames(seconds: number, frame: () => void): void {
  for (let t = 0; t < seconds; t += DT) frame();
}

const noop = () => {};

describe('driving any toy', () => {
  const toys: [string, () => { toy: Toy; frame: () => void }, 'ground' | 'air'][] = [
    ['helicopter', () => { const t = summon(new HelicopterManager()); return { toy: t, frame: () => t.update(DT, [], noop) }; }, 'air'],
    ['plane', () => { const t = summon(new PlaneManager()); return { toy: t, frame: () => t.update(DT, 500, 300, [], noop) }; }, 'air'],
    ['purple plane', () => { const t = summon(new PurplePlaneManager()); return { toy: t, frame: () => t.update(DT, 500, 300, [], noop) }; }, 'air'],
    ['bulldozer', () => { const t = summon(new BulldozerManager()); return { toy: t, frame: () => t.update(DT, [], noop) }; }, 'air'],
    ['rain cloud', () => { const t = summon(new RainCloudManager()); return { toy: t, frame: () => t.update(DT, []) }; }, 'air'],
    ['tractor', () => { const t = summon(new TractorManager()); return { toy: t, frame: () => t.update(DT, [], noop) }; }, 'ground'],
    ['excavator', () => { const t = summon(new ExcavatorManager()); return { toy: t, frame: () => t.update(DT, [], noop) }; }, 'ground'],
    ['fire truck', () => { const t = summon(new FiretruckManager()); return { toy: t, frame: () => t.update(DT, []) }; }, 'ground'],
    ['wheel loader', () => { const t = summon(new WheelLoaderManager()); return { toy: t, frame: () => t.update(DT, [], []) }; }, 'ground'],
    ['grader', () => { const t = summon(new GraderManager()); return { toy: t, frame: () => t.update(DT, [], noop) }; }, 'ground'],
    ['jeep', () => { const t = summon(new JeepManager()); return { toy: t, frame: () => t.update(DT, [], noop) }; }, 'ground'],
    ['backhoe', () => { const t = summon(new BackhoeManager()); return { toy: t, frame: () => t.update(DT, 500, 300, []) }; }, 'ground'],
    ['wheeled excavator', () => { const t = summon(new WheeledExcavatorManager()); return { toy: t, frame: () => t.update(DT, [], noop) }; }, 'ground'],
  ];

  it.each(toys)('%s stays under the finger, held where it was grabbed', (_name, make, moves) => {
    const { toy, frame } = make();
    frame();
    const grabX = toy.x + 12;
    const f = finger(toy, grabX, toy.y + 8, frame);
    f.to(480, 200);
    expect(toy.x).toBeCloseTo(480 - 12, 5);
    if (moves === 'air') expect(Math.abs(toy.y - (200 - 8))).toBeLessThan(12); // some of them bob
    const { x } = toy;
    f.wait(0.5);
    expect(toy.x).toBeCloseTo(x, 5); // it waits for the player rather than wandering off
  });

  it.each(toys)('%s cannot be taken off the screen', (_name, make) => {
    const { toy, frame } = make();
    const f = finger(toy, toy.x, toy.y + 4, frame);
    for (const [x, y] of [[-400, -400], [W + 400, H + 400], [-400, H + 400]]) {
      f.to(x, y, 3);
      expect(toy.x).toBeGreaterThan(0);
      expect(toy.x).toBeLessThan(W);
      expect(toy.y).toBeGreaterThan(0);
      expect(toy.y).toBeLessThan(H);
    }
  });

  it.each(toys)('%s answers to one finger at a time', (_name, make) => {
    const { toy, frame } = make();
    finger(toy, toy.x, toy.y + 4, frame).to(500, 300);
    expect(toy.tryGrab(2, toy.x, toy.y + 4)).toBe(false);
    const { x } = toy;
    expect(toy.drag(2, 100, 100)).toBe(false);
    expect(toy.release(2)).toBe(false);
    expect(toy.x).toBe(x);
    expect(toy.isGrabbed).toBe(true);
  });

  it.each(toys)('%s still leaves when its time is up, and lets go', (_name, make) => {
    const { toy, frame } = make();
    finger(toy, toy.x, toy.y + 4, frame).wait(31);
    expect(toy.isActive).toBe(false);
    expect(toy.isGrabbed).toBe(false);
    expect(toy.drag(1, 300, 300)).toBe(false);
  });
});

describe('driving the bulldozer', () => {
  function setup(targets: Balloon[]) {
    const dozer = summon(new BulldozerManager());
    dozer.x = 300;
    dozer.y = 400;
    const crush = vi.fn((b: Balloon) => { b.tap(); });
    return { dozer, crush, frame: () => dozer.update(DT, targets, crush) };
  }

  it('shoves balloons ahead of the blade and crushes them on the wall', () => {
    const b = balloon(520, 400);
    const { dozer, crush, frame } = setup([b]);
    const f = finger(dozer, 300, 400, frame);
    f.to(600, 400);
    expect(b.dragged).toBe(true);
    expect(b.x).toBeCloseTo(600 + dozer.bladeReach + b.radiusX, 0);
    expect(crush).not.toHaveBeenCalled();
    f.to(W, 400);
    f.wait(0.5);
    expect(crush).toHaveBeenCalledWith(b);
    expect(b.dragged).toBe(false);
  });

  it('catches a balloon it jumps right across in a single frame', () => {
    const b = balloon(560, 400);
    const { dozer, frame } = setup([b]);
    finger(dozer, 300, 400, frame).to(850, 400, 1);
    expect(b.dragged).toBe(true);
    expect(b.x).toBeGreaterThan(560);
  });

  it('leaves the balloon behind when it is driven back the other way', () => {
    const b = balloon(520, 400);
    const { dozer, frame } = setup([b]);
    const f = finger(dozer, 300, 400, frame);
    f.to(600, 400);
    const { x } = b;
    f.to(450, 400);
    expect(b.dragged).toBe(false);
    expect(b.x).toBe(x);
  });

  it('finishes the push by itself when let go', () => {
    const b = balloon(520, 400);
    const { dozer, crush, frame } = setup([b]);
    const f = finger(dozer, 300, 400, frame);
    f.to(600, 400);
    f.up();
    frames(5, frame);
    expect(crush).toHaveBeenCalledWith(b);
  });
});

describe('driving the wheel loader', () => {
  function setup(at: number) {
    const loader = summon(new WheelLoaderManager());
    const b = balloon(at, loader.bucketY);
    return { loader, b, frame: () => loader.update(DT, [b], []) };
  }

  it('pushes a balloon to wherever it is driven and leaves it there on turning round', () => {
    const { loader, b, frame } = setup(700);
    const f = finger(loader, loader.x, loader.y, frame);
    f.to(700, loader.y);
    expect(b.dragged).toBe(true);
    expect(b.x).toBeCloseTo(loader.bucketX + b.radiusX, 0);
    const { x } = b;
    f.to(500, loader.y);
    expect(loader.facing).toBe(-1);
    expect(b.dragged).toBe(false);
    expect(b.x).toBe(x);
  });

  it('faces the way it is driven, whatever its own plans were', () => {
    const { loader, frame } = setup(50);
    const f = finger(loader, loader.x, loader.y, frame);
    f.to(loader.x - 60, loader.y);
    expect(loader.facing).toBe(-1);
    f.to(loader.x + 60, loader.y);
    expect(loader.facing).toBe(1);
  });
});

describe('driving the grader', () => {
  it('scrapes each balloon once per pass, however fast it goes', () => {
    const grader = summon(new GraderManager());
    const row = [300, 470, 600].map(x => balloon(x, H - 30, 9)); // one near where it lands mid-turn
    const tap = vi.fn();
    const frame = () => grader.update(DT, row, tap);
    const f = finger(grader, grader.x, grader.y + 20, frame);
    f.to(800, grader.y, 2);
    expect(tap).toHaveBeenCalledTimes(3);
    f.wait(0.5); // lifted clear of the blade by now
    for (const b of row) b.y = H - 30;
    f.to(150, grader.y, 2);
    expect(tap).toHaveBeenCalledTimes(6);
  });
});

describe('driving the tractor', () => {
  it('collects a balloon on the trailer as it passes, and carries it along', () => {
    const tractor = summon(new TractorManager());
    const b = balloon(480, tractor.bedSurfaceY - 40, 9);
    const load = vi.fn();
    const frame = () => tractor.update(DT, [b], noop, load);
    const f = finger(tractor, tractor.x, tractor.y, frame);
    f.to(900, tractor.y, 2);
    expect(load).toHaveBeenCalledOnce();
    f.to(700, tractor.y);
    expect(b.loaded).toBe(true);
    expect(b.x).toBeCloseTo(tractor.trailerCenterX, 5);
  });

  it('can be pulled by its trailer', () => {
    const tractor = summon(new TractorManager());
    expect(tractor.tryGrab(1, tractor.trailerCenterX, tractor.bedSurfaceY + 5)).toBe(true);
  });
});

describe('working the excavator bucket', () => {
  function setup(targets: Balloon[]) {
    const digger = summon(new ExcavatorManager());
    const chomp = vi.fn((b: Balloon) => { b.number = 1; b.tap(); });
    const frame = () => digger.update(DT, targets, chomp);
    frame();
    return { digger, chomp, frame };
  }

  it('goes where the finger goes, with the machine rolling after it', () => {
    const { digger, frame } = setup([]);
    const f = finger(digger, digger.bucketX, digger.bucketY, frame);
    f.to(digger.x + 40, digger.y - digger.size, 30);
    f.wait(0.3);
    expect(digger.bucketX).toBeCloseTo(digger.x + 40, -1);
    f.to(850, 400);
    f.wait(2);
    expect(digger.bucketX).toBeCloseTo(850, -1);
    expect(digger.bucketY).toBeCloseTo(400, -1);
  });

  it('bites into a balloon it is swept across and eats it in the hand', () => {
    const b = balloon(640, 420, 5);
    const { digger, chomp, frame } = setup([b]);
    const f = finger(digger, digger.bucketX, digger.bucketY, frame);
    f.to(660, 400, 12);
    expect(b.loaded).toBe(true);
    f.wait(1);
    expect(chomp).toHaveBeenCalledOnce();
    expect(b.loaded).toBe(false);
    expect(digger.gripping).toBe(false);
  });
});

describe('aiming the fire truck', () => {
  function setup() {
    const truck = summon(new FiretruckManager());
    const frame = () => truck.update(DT, []);
    return { truck, frame, f: finger(truck, truck.nozzleX, truck.nozzleY, frame) };
  }

  it('points the cannon at the finger', () => {
    const { truck, f } = setup();
    const { x, nozzleX, nozzleY } = truck;
    f.to(nozzleX + 100, nozzleY - 150);
    f.wait(0.5);
    expect(truck.aimAngle).toBeCloseTo(Math.atan2(-150, 100), 2);
    expect(truck.x).toBeCloseTo(x, 5); // near enough to stay put
  });

  it.each([[-1], [1]])('leans to the side the finger is on, even low down (%i)', (side) => {
    const { truck, f } = setup();
    f.to(truck.nozzleX + side * 60, truck.nozzleY + 40);
    f.wait(0.5);
    expect(Math.sign(Math.cos(truck.aimAngle))).toBe(side);
    expect(Math.sin(truck.aimAngle)).toBeLessThan(0); // but never sprays the floor
  });

  it('drives after a finger it cannot swivel to', () => {
    const { truck, f } = setup();
    f.to(950, truck.nozzleY);
    f.wait(2);
    expect(truck.x).toBeGreaterThan(700);
  });
});

describe('driving the backhoe', () => {
  function setup(targets: Balloon[], focusX = 500, focusY = 250) {
    const digger = summon(new BackhoeManager());
    const drop = vi.fn();
    const frame = () => digger.update(DT, focusX, focusY, targets, noop, drop);
    return { digger, drop, frame };
  }

  it('scoops up a balloon it is driven into and still hands it over', () => {
    const b = balloon(750, 0);
    const { digger, drop, frame } = setup([b], 700);
    b.y = digger.frontBucketY;
    const f = finger(digger, digger.x, digger.y, frame);
    f.to(680, digger.y);
    expect(digger.carrying).toBe(true);
    f.wait(4);
    expect(drop).toHaveBeenCalledOnce();
    expect(b.loaded).toBe(false);
  });

  it('puts a balloon down where the player lets go of the bucket', () => {
    const b = balloon(460, 330);
    const { digger, drop, frame } = setup([b]);
    const f = finger(digger, digger.bucketX, digger.bucketY, frame);
    f.to(b.x, b.y);
    expect(digger.carrying).toBe(true);
    f.to(560, 380, 30);
    f.wait(0.5);
    const { x, y } = b;
    expect(Math.hypot(x - 560, y - 380)).toBeLessThan(5);
    f.up();
    frames(0.5, frame);
    expect(drop).toHaveBeenCalledOnce();
    expect(b.loaded).toBe(false);
    expect(Math.hypot(b.x - x, b.y - y)).toBeLessThan(1);
  });

  // What the arm can reach depends on where the machine stands. Aim it at a spot that is
  // out of reach by the time it swings, and it would hold on to the balloon for good.
  describe('always finds somewhere to put the balloon', () => {
    function scooped(x = 300, focusX = 300, focusY = 100) {
      const targets: Balloon[] = [];
      const { digger, frame } = setup(targets, focusX, focusY);
      digger.x = x;
      const b = balloon(0, digger.frontBucketY);
      b.x = b.baseX = digger.frontBucketX + b.radiusX;
      targets.push(b);
      for (let i = 0; i < 60 && !digger.carrying; i++) frame();
      expect(digger.workPhase).toBe('scooping');
      return { digger, b, frame };
    }

    function expectPutDown(b: Balloon, frame: () => void) {
      for (let t = 0; t < 4 && b.loaded; t += DT) frame();
      expect(b.loaded).toBe(false);
    }

    it('after being pulled away by its digger bucket mid-scoop', () => {
      const { digger, b, frame } = scooped();
      const f = finger(digger, digger.bucketX, digger.bucketY, frame);
      f.to(W, 200, 10);
      f.wait(1.5);
      f.up();
      expect(digger.x).toBeGreaterThan(700);
      expect(digger.workPhase).toBe('scooping');
      expectPutDown(b, frame);
    });

    it('after rolling on past the place where it scooped', () => {
      // Asked to reach as far back as it can, while still rolling forward at full speed.
      const { digger, b, frame } = scooped(600, 0, H);
      digger.vel = 190;
      expectPutDown(b, frame);
    });

    it('after the screen is turned mid-swing', () => {
      const { digger, b, frame } = scooped();
      for (let i = 0; i < 200 && digger.workPhase !== 'swinging'; i++) frame();
      digger.setScreenSize(400, 900);
      expectPutDown(b, frame);
    });
  });
});

describe('swinging the wheeled excavator', () => {
  function setup(targets: Balloon[]) {
    const digger = summon(new WheeledExcavatorManager());
    const bonk = vi.fn();
    const frame = () => digger.update(DT, targets, bonk);
    frame();
    return { digger, bonk, frame };
  }

  it('uses the balloon in the bucket as a wrecking ball', () => {
    const ball = balloon(420, 330, 9);
    const others = [560, 680].map(x => balloon(x, 330, 9));
    const { digger, bonk, frame } = setup([ball, ...others]);
    const f = finger(digger, digger.bucketX, digger.bucketY, frame);
    f.to(420, 330, 1); // straight there, so it is the first thing it meets
    f.wait(0.4);
    expect(digger.gripping).toBe(true);
    const inBucket = [ball, ...others].find(b => b.loaded)!;
    f.to(760, 330, 15);
    f.wait(0.5);
    f.to(420, 330, 15);
    f.wait(0.5);
    const hit = new Set(bonk.mock.calls.map(([b]) => b));
    expect(hit.size).toBe(2);
    expect(hit.has(inBucket)).toBe(false);
  });

  it('swings the balloon on by itself when let go', () => {
    const ball = balloon(520, 330, 9);
    const { digger, bonk, frame } = setup([ball]);
    const f = finger(digger, digger.bucketX, digger.bucketY, frame);
    f.to(520, 330);
    expect(digger.gripping).toBe(true);
    f.up();
    for (let i = 0; i < 180 && bonk.mock.calls.length === 0; i++) frame();
    expect(bonk).toHaveBeenCalledWith(ball); // the parting bonk
    expect(ball.loaded).toBe(false);
  });
});

describe('flying by hand', () => {
  it('turns the plane to face the way it is carried, and flies on from there', () => {
    const plane = summon(new PlaneManager());
    const frame = () => plane.update(DT, 500, 350, [], noop);
    const f = finger(plane, plane.x, plane.y, frame);
    f.to(500, 350);
    f.to(300, 350);
    expect(Math.cos(plane.heading)).toBeLessThan(-0.95);
    const { x } = plane;
    f.up();
    frames(0.1, frame);
    expect(plane.x).toBeLessThan(x);
  });

  it('sets off everything the purple plane was drawn across when it is let go', () => {
    const plane = summon(new PurplePlaneManager());
    const row = [400, 550].map(x => balloon(x, 300));
    const hit = vi.fn();
    const frame = () => plane.update(DT, 500, 300, row, hit);
    const f = finger(plane, plane.x, plane.y, frame);
    f.to(250, 300);
    f.to(700, 300, 3);
    expect(hit).not.toHaveBeenCalled();
    f.up();
    frame();
    expect(hit.mock.calls.map(([b]) => b)).toEqual(row);
  });
});

describe('pulling the rain cloud', () => {
  it('comes down with the finger and floats back up afterwards', () => {
    const cloud = summon(new RainCloudManager());
    const frame = () => cloud.update(DT, []);
    const { y } = cloud;
    const f = finger(cloud, cloud.x, cloud.y, frame);
    f.to(cloud.x, y + 150);
    expect(cloud.y).toBeGreaterThan(y + 100);
    f.up();
    frames(6, frame);
    expect(Math.abs(cloud.y - y)).toBeLessThan(20);
  });
});

describe('fingers in the game', () => {
  function setup() {
    vi.stubGlobal('window', { innerWidth: W, innerHeight: H });
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '0px' }));
    vi.stubGlobal('navigator', { vibrate: vi.fn() });
    vi.stubGlobal('requestAnimationFrame', vi.fn());
    const game = new Game({ getContext: () => ({}) } as unknown as HTMLCanvasElement) as unknown as {
      audio: unknown;
      balloons: Balloon[];
      bulldozer: BulldozerManager;
      firetruck: FiretruckManager;
      helicopter: HelicopterManager;
      focusX: number;
      focusY: number;
      handleResize(): void;
      handlePointerDown(id: number, x: number, y: number): void;
      handlePointerMove(id: number, x: number, y: number): void;
      handlePointerUp(id: number): void;
      enterFinale(): void;
      update(dt: number): void;
    };
    game.audio = new Proxy({}, { get: () => noop });
    game.handleResize();
    const truck = game.firetruck;
    truck.spawn();
    const b = balloon(truck.x + 30, truck.y, 3);
    game.balloons = [b];
    return { game, truck, b };
  }

  it('taps the balloon behind a vehicle when the finger only taps', () => {
    const { game, truck, b } = setup();
    game.handlePointerDown(1, b.x, b.y);
    expect(truck.isGrabbed).toBe(true);
    game.handlePointerMove(1, b.x + 3, b.y - 2);
    game.handlePointerUp(1);
    expect(b.number).toBe(2);
    expect([game.focusX, game.focusY]).toEqual([b.x, b.y]);
    expect(truck.isGrabbed).toBe(false);
  });

  it('drives the vehicle, and spares the balloon, when the finger moves', () => {
    const { game, truck, b } = setup();
    const { x } = truck;
    const [bx, by] = [b.x, b.y];
    game.handlePointerDown(1, bx, by);
    game.handlePointerMove(1, bx - 120, by);
    game.handlePointerMove(1, bx, by); // back where it began still counts as a drive
    game.handlePointerMove(1, bx - 100, by);
    game.handlePointerUp(1);
    expect(truck.x).toBeCloseTo(x - 100, 5);
    expect(b.number).toBe(3);
  });

  it('gives the finger the toy drawn on top', () => {
    const { game, truck } = setup();
    game.helicopter.spawn();
    game.helicopter.x = truck.x;
    game.helicopter.y = truck.y;
    game.handlePointerDown(1, truck.x, truck.y);
    expect(game.helicopter.isGrabbed).toBe(true);
    expect(truck.isGrabbed).toBe(false);
  });

  it('drives several vehicles at once, one per finger', () => {
    const { game, truck } = setup();
    game.balloons = [];
    const dozer = game.bulldozer;
    dozer.spawn();
    game.handlePointerDown(1, truck.x, truck.y);
    game.handlePointerDown(2, dozer.x, dozer.y);
    const [tx, dx] = [truck.x, dozer.x];
    game.handlePointerMove(1, tx + 80, truck.y);
    game.handlePointerMove(2, dx + 200, dozer.y);
    expect(truck.x).toBeCloseTo(tx + 80, 5);
    expect(dozer.x).toBeCloseTo(dx + 200, 5);
  });

  it('recovers from a release it was never told about', () => {
    const { game, truck } = setup();
    game.balloons = [];
    game.handlePointerDown(-1, truck.x, truck.y);
    game.handlePointerDown(-1, 500, 100); // the button came up outside the window
    expect(truck.isGrabbed).toBe(false);
  });

  it('takes the toys out of every hand when the finale begins', () => {
    const { game, truck, b } = setup();
    game.handlePointerDown(1, b.x, b.y);
    game.enterFinale();
    expect(truck.isGrabbed).toBe(false);
    game.handlePointerUp(1);
    expect(b.number).toBe(3);
  });
});
