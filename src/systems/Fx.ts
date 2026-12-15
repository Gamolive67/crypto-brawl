import Phaser from 'phaser';
import { DEPTH } from '../config';
import { Save } from '../core/Storage';
import { SpritePool } from './Pool';
import { animDur } from './Anims';

interface Live {
  s: Phaser.GameObjects.Sprite;
  t: number;
  follow?: { x: number; y: number } | null;
  vx: number;
  vy: number;
  g: number;
  spin: number;
  fade: boolean;
}
export interface FxOpts {
  scale?: number;
  depth?: number;
  add?: boolean;
  alpha?: number;
  flip?: boolean;
  rot?: number;
  vx?: number;
  vy?: number;
  hold?: number;
}

/** One-shot animated FX + ballistic bits (coins, debris, confetti pieces). All pooled; update() allocates nothing. */
export class Fx {
  private live: Live[] = [];
  private livePool: Live[] = [];
  readonly pool: SpritePool;
  constructor(private scene: Phaser.Scene) {
    this.pool = new SpritePool(scene);
  }

  private take(s: Phaser.GameObjects.Sprite, t: number): Live {
    const l = this.livePool.pop() ?? { s, t, follow: null, vx: 0, vy: 0, g: 0, spin: 0, fade: false };
    l.s = s;
    l.t = t;
    l.follow = null;
    l.vx = l.vy = l.g = l.spin = 0;
    l.fade = false;
    this.live.push(l);
    return l;
  }
  /** Play an fx_* animation row once at x,y. Returns the sprite. */
  play(sheet: string, row: string, x: number, y: number, o: FxOpts = {}): Phaser.GameObjects.Sprite | null {
    const key = `${sheet}.${row}`;
    if (!this.scene.anims.exists(key)) return null;
    const frameName = (this.scene.anims.get(key).frames[0].frame as Phaser.Textures.Frame).name;
    const s = this.pool.get(sheet, frameName, x, y);
    s.setDepth(o.depth ?? DEPTH.fx)
      .setScale(o.scale ?? 1)
      .setAlpha(o.alpha ?? 1)
      .setRotation(o.rot ?? 0)
      .setFlipX(!!o.flip);
    if (o.add) s.setBlendMode(Phaser.BlendModes.ADD);
    s.play(key);
    const l = this.take(s, (animDur[key] ?? 0.5) + (o.hold ?? 0));
    l.vx = o.vx ?? 0;
    l.vy = o.vy ?? 0;
    return s;
  }
  /** Ballistic sprite (coin burst, debris, confetti). */
  bit(
    sheet: string,
    frame: string,
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    o: { scale?: number; g?: number; spin?: number; depth?: number; fade?: boolean } = {},
  ): void {
    const s = this.pool.get(sheet, frame, x, y);
    s.setDepth(o.depth ?? DEPTH.fx).setScale(o.scale ?? 1);
    const l = this.take(s, life);
    l.vx = vx;
    l.vy = vy;
    l.g = o.g ?? 1500;
    l.spin = o.spin ?? 0;
    l.fade = o.fade ?? true;
  }
  /** Spray of coins (boss defeat, rewards). Respects "Reduce effects". */
  coinBurst(x: number, y: number, n: number): void {
    const k = Save.settings.reduceFx ? Math.ceil(n / 3) : n;
    for (let i = 0; i < k; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const v = 350 + Math.random() * 450;
      this.bit(
        'pickups',
        `coin_0${i % 8}`,
        x,
        y,
        Math.cos(a) * v,
        Math.sin(a) * v,
        1.1 + Math.random() * 0.4,
        { scale: 0.9, spin: 8, fade: false },
      );
    }
  }
  debris(x: number, y: number, n: number): void {
    const k = Save.settings.reduceFx ? 2 : n;
    for (let i = 0; i < k; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
      const v = 250 + Math.random() * 400;
      this.bit('obstacles', `debris_0${i % 6}`, x, y, Math.cos(a) * v, Math.sin(a) * v, 0.8, {
        scale: 0.7,
        spin: 10,
      });
    }
  }
  update(dt: number): void {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const l = this.live[i];
      l.t -= dt;
      if (l.t <= 0) {
        this.pool.release(l.s);
        this.livePool.push(l);
        this.live[i] = this.live[this.live.length - 1];
        this.live.pop();
        continue;
      }
      if (l.vx || l.vy || l.g) {
        l.vy += l.g * dt;
        l.s.x += l.vx * dt;
        l.s.y += l.vy * dt;
      }
      if (l.spin) l.s.rotation += l.spin * dt;
      if (l.fade && l.t < 0.3) l.s.setAlpha(l.t / 0.3);
    }
  }
  /** Scroll world-anchored FX (they should move with the world). */
  scroll(dx: number): void {
    for (const l of this.live) if (!l.g) l.s.x -= dx;
  }
  clear(): void {
    for (const l of this.live) {
      this.pool.release(l.s);
      this.livePool.push(l);
    }
    this.live.length = 0;
  }
}
