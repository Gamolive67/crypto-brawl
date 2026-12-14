import { describe, expect, it } from 'vitest';
import { isPortrait, mapRotatedPointer } from '../src/core/OrientationManager';
import { levelFromXp } from '../src/core/Storage';

// Phone held in portrait 400x800 (CSS px). Game box is rotated 90deg cw: occupies the whole screen.
const r = { left: 0, top: 0, right: 400, bottom: 800, width: 400, height: 800 };
describe('rotated pointer math', () => {
  it('maps screen top-left -> game (0, H)', () => {
    const p = mapRotatedPointer(0, 0, r, 1280, 720);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(720);
  });
  it('maps screen top-right -> game (0,0) (game top-left corner)', () => {
    const p = mapRotatedPointer(400, 0, r, 1280, 720);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(0);
  });
  it('maps screen bottom-left -> game (W,H) (game bottom-right corner)', () => {
    const p = mapRotatedPointer(0, 800, r, 1280, 720);
    expect(p.x).toBeCloseTo(1280);
    expect(p.y).toBeCloseTo(720);
  });
  it('maps the centre to the centre and honours letterboxing offsets', () => {
    const c = mapRotatedPointer(200, 400, r, 1280, 720);
    expect(c.x).toBeCloseTo(640);
    expect(c.y).toBeCloseTo(360);
    const lb = { left: 50, top: 100, right: 350, bottom: 700, width: 300, height: 600 };
    const q = mapRotatedPointer(350, 100, lb, 1280, 720);
    expect(q.x).toBeCloseTo(0);
    expect(q.y).toBeCloseTo(0);
  });
  it('detects portrait only when both signals agree', () => {
    expect(isPortrait(400, 800, true)).toBe(true);
    expect(isPortrait(800, 400, true)).toBe(false);
    expect(isPortrait(400, 800, false)).toBe(false);
  });
});
describe('xp levels', () => {
  it('starts at level 1 and grows', () => {
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(100).level).toBe(2);
    expect(levelFromXp(100 + 125).level).toBe(3);
  });
});
