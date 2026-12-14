import { describe, it, expect } from 'vitest';
import { QualityGovernor, MAX_RENDER_DPR } from '../quality';

const run = (q: QualityGovernor, dt: number, seconds: number): number => {
  let changes = 0;
  for (let t = 0; t < seconds; t += dt) if (q.sample(dt)) changes++;
  return changes;
};

describe('QualityGovernor', () => {
  it('caps the starting scale at MAX_RENDER_DPR', () => {
    expect(new QualityGovernor(3).dpr).toBe(MAX_RENDER_DPR);
    expect(new QualityGovernor(1).dpr).toBe(1);
    expect(new QualityGovernor(1).levels).toEqual([1]);
  });

  it('holds quality while frames are fast', () => {
    const q = new QualityGovernor(2);
    expect(run(q, 1 / 60, 20)).toBe(0);
    expect(q.dpr).toBe(2);
  });

  it('steps down under sustained slow frames, one level at a time', () => {
    const q = new QualityGovernor(2);
    run(q, 1 / 30, 3.6);
    expect(q.dpr).toBe(1.5);
    run(q, 1 / 30, 30);
    expect(q.dpr).toBe(1);
  });

  it('ignores pauses and brief hitches', () => {
    const q = new QualityGovernor(2);
    run(q, 1 / 60, 3);
    q.sample(5); // backgrounded tab
    for (let i = 0; i < 5; i++) q.sample(0.08); // a short hitch
    run(q, 1 / 60, 5);
    expect(q.dpr).toBe(2);
  });
});
