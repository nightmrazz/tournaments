import { describe, expect, it } from 'vitest';
import { project, rubberband, springStep, type SpringState } from '@/lib/spring';

const run = (damping: number) => {
  let s: SpringState = { value: 0, velocity: 0 };
  let peak = 0;
  for (let i = 0; i < 120; i++) {
    s = springStep(s, 100, 1 / 60, damping);
    peak = Math.max(peak, s.value);
  }
  return { ...s, peak };
};

describe('spring maths', () => {
  it('critically damped settles without overshoot', () => {
    const r = run(1);
    expect(r.value).toBeCloseTo(100, 0);
    expect(r.peak).toBeLessThanOrEqual(100.01);
  });
  it('under-damped overshoots, then settles', () => {
    const r = run(0.6);
    expect(r.peak).toBeGreaterThan(101);
    expect(r.value).toBeCloseTo(100, 0);
  });
  it('projects a flick in its direction of travel', () => {
    expect(project(1000)).toBeCloseTo(499, 0);
    expect(project(-1000, 0.99)).toBeCloseTo(-99, 0);
  });
  it('rubber-bands with progressive resistance', () => {
    expect(rubberband(100, 400)).toBeLessThan(100);
    expect(rubberband(200, 400) - rubberband(100, 400)).toBeLessThan(rubberband(100, 400));
    expect(rubberband(-100, 400)).toBeCloseTo(-rubberband(100, 400));
  });
});
