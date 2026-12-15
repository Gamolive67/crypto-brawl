import type { Fx } from '../systems/Fx';
import type { HitboxDB } from './Hitbox';
import type { Rect } from '../types';

/** What entities may ask of the Game scene (keeps entities decoupled from it). */
export interface Ctx {
  fx: Fx;
  hb: HitboxDB;
  speed: number; // current effective world speed (px/s)
  runT: number; // run time (s)
  mascotRect: Rect;
  mascotFeet: number;
  mascotX: number;
  reduceFx: boolean;
  projectile(kind: 'wave' | 'carpet' | 'bearwave', x: number, y: number): void;
  sfx(name: string): void;
  summonGhost(): void;
}
