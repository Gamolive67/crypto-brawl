import { describe, expect, it } from 'vitest';
import { Combo } from '../src/systems/Combo';
import { PunchMeter } from '../src/systems/PunchMeter';
import { Score } from '../src/systems/Score';
import { overlap, punchBox, punchPhase, hitsNeeded, punchDamage } from '../src/systems/Combat';
import { bossDue, bossHp, rateMult, unlocks, worldSpeed } from '../src/systems/Director';
import {
  CHUNKS,
  HAZARDS,
  isFair,
  layoutChunk,
  minHazardGap,
  pickChunk,
  requiredGap,
} from '../src/systems/Chunks';
import { Rng } from '../src/systems/Rng';

describe('combo', () => {
  it('raises x2..x6 within 2.5s, then MAX; resets after the window', () => {
    const c = new Combo();
    expect(c.onKO(0)).toBe(1);
    expect(c.onKO(1)).toBe(2);
    expect(c.badge()).toBe(0);
    c.onKO(2);
    c.onKO(3);
    c.onKO(4);
    c.onKO(5);
    expect(c.mult).toBe(6);
    expect(c.badge()).toBe(4);
    c.onKO(6);
    expect(c.maxed).toBe(true);
    expect(c.badge()).toBe(5);
    expect(c.onKO(12)).toBe(1);
    expect(Combo.koScore(3)).toBe(300);
  });
  it('tick breaks the chain', () => {
    const c = new Combo();
    c.onKO(0);
    c.onKO(1);
    c.tick(4);
    expect(c.mult).toBe(1);
  });
});
describe('score', () => {
  it('adds all sources', () => {
    const s = new Score();
    s.coins = 10;
    s.gems = 2;
    s.koScore = 300;
    s.smashes = 2;
    s.bonus = 5000;
    expect(s.total(1250.9)).toBe(1250 + 100 + 100 + 300 + 50 + 5000);
  });
});
describe('punch meter', () => {
  it('fills at 10 and consumes once', () => {
    const m = new PunchMeter();
    expect(m.add(9)).toBe(false);
    expect(m.add(2)).toBe(true);
    expect(m.value).toBe(10);
    expect(m.consume()).toBe(true);
    expect(m.value).toBe(0);
    expect(m.consume()).toBe(false);
  });
});
describe('punch hitbox', () => {
  it('reaches 120px ahead of the front edge and 90px tall', () => {
    const b = punchBox(330, 560);
    expect(b).toEqual({ x: 330, y: 440, w: 120, h: 90 });
    expect(overlap(b, { x: 440, y: 450, w: 60, h: 80 })).toBe(true);
    expect(overlap(b, { x: 460, y: 450, w: 60, h: 80 })).toBe(false); // out of reach
    expect(overlap(b, { x: 400, y: 300, w: 60, h: 80 })).toBe(false); // too high
  });
  it('has windup 80ms / active 180ms / cooldown 350ms', () => {
    expect(punchPhase(0.05)).toBe('windup');
    expect(punchPhase(0.1)).toBe('active');
    expect(punchPhase(0.3)).toBe('recovery');
    expect(punchPhase(0.36)).toBe('done');
  });
  it('bear needs 2 hits or 1 power punch', () => {
    expect(hitsNeeded('bear')).toBe(2);
    expect(hitsNeeded('ghost')).toBe(1);
    expect(punchDamage(true)).toBeGreaterThanOrEqual(hitsNeeded('bear'));
  });
});
describe('director', () => {
  it('speed 420 -> 760 at 3000 m, capped', () => {
    expect(worldSpeed(0)).toBe(420);
    expect(worldSpeed(1500)).toBeCloseTo(590);
    expect(worldSpeed(3000)).toBe(760);
    expect(worldSpeed(9000)).toBe(760);
  });
  it('unlock thresholds', () => {
    expect(unlocks(299).goblin).toBe(false);
    expect(unlocks(300).goblin).toBe(true);
    expect(unlocks(599).bear).toBe(false);
    expect(unlocks(600).bear && unlocks(600).spikes && unlocks(600).barrels && unlocks(600).mystery).toBe(
      true,
    );
    expect(unlocks(799).mine).toBe(false);
    expect(unlocks(800).mine).toBe(true);
    expect(unlocks(1499).phantom).toBe(false);
    expect(unlocks(1500).phantom).toBe(true);
  });
  it('boss every 1000 m, hp grows, rates +10% per boss', () => {
    expect(bossDue(999, 0)).toBe(false);
    expect(bossDue(1000, 0)).toBe(true);
    expect(bossDue(1500, 1)).toBe(false);
    expect(bossDue(2000, 1)).toBe(true);
    expect(bossHp(0)).toBe(10);
    expect(bossHp(2)).toBe(14);
    expect(rateMult(2)).toBeCloseTo(1.2);
  });
});
describe('chunks', () => {
  it('has 20+ chunks', () => expect(CHUNKS.length).toBeGreaterThanOrEqual(20));
  it('layoutChunk output is always fair, at every speed', () => {
    for (const speed of [420, 600, 760]) {
      for (const c of CHUNKS) {
        const l = layoutChunk(c, speed);
        if (l) expect(isFair(l, speed)).toBe(true);
      }
    }
  });
  it('rejects hopeless chunks and stretches tight ones', () => {
    const tight = {
      id: 't',
      minDist: 0,
      weight: 1,
      length: 500,
      items: [
        { t: 'barrier', dx: 100 },
        { t: 'crate', dx: 150 },
      ],
    };
    expect(layoutChunk(tight, 420)).toBeNull();
    const ok = {
      ...tight,
      items: [
        { t: 'barrier', dx: 100 },
        { t: 'crate', dx: 300 },
      ],
    };
    const l = layoutChunk(ok, 760)!;
    expect(minHazardGap(l)).toBeGreaterThanOrEqual(requiredGap(760));
  });
  it('respects distance gating and is deterministic with a seed', () => {
    const a = new Rng(42),
      b = new Rng(42);
    for (let i = 0; i < 20; i++) {
      const ca = pickChunk(a, 100, 420),
        cb = pickChunk(b, 100, 420);
      expect(ca.id).toBe(cb.id);
      expect(ca.minDist).toBeLessThanOrEqual(100);
      expect(
        ca.items.every((it) => !['goblin', 'bear', 'mine', 'phantom', 'spikes', 'barrel'].includes(it.t)),
      ).toBe(true);
    }
  });
  it('only hazards count toward gaps', () => expect(HAZARDS.has('coinArc')).toBe(false));
});
