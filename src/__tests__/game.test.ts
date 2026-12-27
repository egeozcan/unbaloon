import { afterEach, describe, expect, it, vi } from 'vitest';
import { Game } from '../game';
import { Balloon } from '../balloon';
import type { GraderManager } from '../grader';
import type { SurpriseManager } from '../surprise';
import type { WheelLoaderManager } from '../wheelloader';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Game presentation callback', () => {
  it('notifies the app shell when the play-again screen should appear', () => {
    const canvas = {
      getContext: () => ({}),
    } as unknown as HTMLCanvasElement;
    const onPlayAgain = vi.fn();
    const cancelAnimationFrame = vi.fn();
    vi.stubGlobal('cancelAnimationFrame', cancelAnimationFrame);
    const game = new Game(canvas, onPlayAgain);
    const internalGame = game as unknown as {
      running: boolean;
      rafId: number;
      showPlayAgain(): void;
    };
    internalGame.running = true;
    internalGame.rafId = 42;

    internalGame.showPlayAgain();

    expect(internalGame.running).toBe(false);
    expect(cancelAnimationFrame).toHaveBeenCalledWith(42);
    expect(onPlayAgain).toHaveBeenCalledOnce();
  });
});

describe('Game grader integration', () => {
  function setup(sideInset = 0) {
    vi.stubGlobal('window', { innerWidth: 800, innerHeight: 600 });
    vi.stubGlobal('getComputedStyle', () => ({
      getPropertyValue: (key: string) => key === '--safe-right' ? sideInset + 'px' : '0px',
    }));
    vi.stubGlobal('navigator', { vibrate: vi.fn() });
    vi.stubGlobal('requestAnimationFrame', vi.fn());
    const audio = { playGraderSpawn: vi.fn(), playTap: vi.fn(), playPop: vi.fn() };
    const canvas = { getContext: () => ({}) } as unknown as HTMLCanvasElement;
    const game = new Game(canvas) as unknown as {
      grader: GraderManager;
      wheelLoader: WheelLoaderManager;
      surprise: SurpriseManager;
      audio: typeof audio;
      balloons: Balloon[];
      handleResize(): void;
      handlePointerDown(id: number, x: number, y: number): void;
      handlePointerMove(id: number, x: number, y: number): void;
      handlePointerUp(id: number): void;
      update(dt: number): void;
      enterFinale(): void;
      reset(): void;
    };
    game.audio = audio;
    game.handleResize();
    const g = game.grader;
    const summon = () => game.handlePointerDown(-1, g.buttonX, g.buttonY);
    const b = new Balloon(800, 600);
    b.x = b.baseX = 120;
    b.y = 550;
    b.number = 3;
    game.balloons = [b];
    return { game, g, b, audio, summon };
  }

  it('keeps the full hit circles clear of a display cutout and restores margins on rotation', () => {
    const { game, g } = setup(59);
    expect(g.buttonX - 1.25 * g.buttonRadius).toBeGreaterThanOrEqual(59);
    expect(game.wheelLoader.buttonX + 1.25 * g.buttonRadius).toBeLessThanOrEqual(800 - 59);
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '0px' }));
    game.handleResize();
    expect(g.buttonX - 1.25 * g.buttonRadius).toBeLessThan(59);
  });

  it('routes grading through ordinary tap/pop feedback, and clears on finale and replay', () => {
    const { game, g, b, audio, summon } = setup();
    const one = new Balloon(800, 600);
    one.x = one.baseX = 150;
    one.y = 550;
    game.balloons.push(one);
    const count = vi.spyOn(game.surprise, 'incrementCounter');
    const loader = vi.spyOn(game.wheelLoader, 'update');
    summon();
    expect(g.isActive).toBe(true);
    game.update(0.05);
    expect(loader.mock.calls[0][2]).toHaveLength(1);
    expect(b.number).toBe(2);
    expect(one.state).toBe('popping');
    expect(count.mock.calls).toEqual([[1], [1]]);
    expect(audio.playTap).toHaveBeenCalledOnce();
    expect(audio.playPop).toHaveBeenCalledOnce();
    game.enterFinale();
    summon();
    expect(g.isActive).toBe(false);
    expect(audio.playGraderSpawn).toHaveBeenCalledOnce();
    game.reset();
    expect(game.balloons).toHaveLength(0);
    summon();
    expect(audio.playGraderSpawn).toHaveBeenCalledTimes(2);
    expect(g.isActive).toBe(true);
  });

  it('protects remaining fingers and cancels a lift even for a drag between frames', () => {
    const { game, g, b, summon } = setup();
    game.handlePointerDown(1, b.x, b.y);
    game.handlePointerDown(2, b.x, b.y);
    summon();
    game.handlePointerMove(1, 135, 550);
    game.handlePointerUp(1);
    game.update(0.05);
    expect(b.number).toBe(3);
    game.handlePointerMove(2, 135, 550);
    game.handlePointerUp(2);
    game.update(0.05);
    expect(b.number).toBe(2);
    // With the grader itself already in hand, a press lands on the balloon.
    game.handlePointerDown(4, g.x - g.size * 0.4, g.y);
    game.handlePointerDown(3, b.x, b.y);
    game.handlePointerMove(3, 400, 570);
    game.handlePointerUp(3);
    game.update(0.1);
    expect(b.y).toBeGreaterThanOrEqual(560);
  });
});
