import { CFG } from '../config';

export const metersToPx = (m: number): number => m * CFG.world.pxPerMeter;
/** World speed vs distance: linear 420 -> 760 px/s at 3,000 m, then capped. */
export function worldSpeed(meters: number): number {
  const t = Math.min(1, Math.max(0, meters / CFG.world.maxAtMeters));
  return CFG.world.startSpeed + (CFG.world.maxSpeed - CFG.world.startSpeed) * t;
}
export interface Unlocks {
  goblin: boolean;
  bear: boolean;
  spikes: boolean;
  barrels: boolean;
  mystery: boolean;
  mine: boolean;
  phantom: boolean;
  platforms: boolean;
  signs: boolean;
}
export function unlocks(m: number): Unlocks {
  const s = CFG.stages;
  return {
    goblin: m >= s.goblin,
    signs: m >= s.goblin,
    platforms: m >= s.goblin,
    bear: m >= s.bear,
    spikes: m >= s.spikes,
    barrels: m >= s.barrels,
    mystery: m >= s.mystery,
    mine: m >= s.mine,
    phantom: m >= s.phantom,
  };
}
/** Boss `n` (0-based count of bosses already defeated) is due at (n+1) * 1000 m. */
export const bossDue = (meters: number, defeated: number): boolean =>
  meters >= (defeated + 1) * CFG.boss.everyMeters;
/** All spawn rates rise 10% after each boss. */
export const rateMult = (defeated: number): number => 1 + CFG.difficulty.rateBumpPerBoss * defeated;
export const bossHp = (defeated: number): number => CFG.boss.baseHp + CFG.boss.hpPerBoss * defeated;
