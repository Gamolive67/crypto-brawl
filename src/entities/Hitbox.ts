import Phaser from 'phaser';
import type { Rect } from '../types';

type HB = Record<string, Record<string, { x: number; y: number; w: number; h: number }>>;
/** Hitboxes from hitboxes.json are fractions of the (untrimmed) frame. Falls back to 80% of the frame when missing. */
export class HitboxDB {
  constructor(private data: HB) {}
  rect(s: Phaser.GameObjects.Sprite, sheet: string, row: string, out: Rect, sx = 1, sy = 1): Rect {
    const hb = this.data?.[sheet]?.[row];
    const w = s.width * s.scaleX,
      h = s.height * s.scaleY;
    const left = s.x - s.originX * w,
      top = s.y - s.originY * h;
    const f = hb ?? { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
    const rx = left + f.x * w,
      ry = top + f.y * h,
      rw = f.w * w,
      rh = f.h * h;
    out.w = rw * sx;
    out.h = rh * sy;
    out.x = rx + (rw - out.w) / 2;
    out.y = ry + (rh - out.h);
    return out;
  }
}
