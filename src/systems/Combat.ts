import { CFG } from '../config';
import type { Rect } from '../types';

export const overlap = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Punch hitbox: `reach` px ahead of the mascot's front edge, `height` px tall, centred on the chest. */
export function punchBox(frontX: number, feetY: number): Rect {
  return { x: frontX, y: feetY - CFG.punch.height - 30, w: CFG.punch.reach, h: CFG.punch.height };
}
export type PunchPhase = 'windup' | 'active' | 'recovery' | 'done';
export function punchPhase(t: number): PunchPhase {
  const p = CFG.punch;
  if (t < p.windup) return 'windup';
  if (t < p.windup + p.active) return 'active';
  if (t < p.cooldown) return 'recovery';
  return 'done';
}
export const hitsNeeded = (kind: string): number => (kind === 'bear' ? CFG.enemies.bear.hp : 1);
/** Normal punch = 1 damage, power punch = 3 (a bear dies from one power punch). */
export const punchDamage = (power: boolean): number => (power ? 3 : 1);
export function shrink(r: Rect, sx: number, sy: number): Rect {
  const w = r.w * sx,
    h = r.h * sy;
  return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h), w, h };
}
