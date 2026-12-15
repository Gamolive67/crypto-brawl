import Phaser from 'phaser';
import { DEPTH, ROAD_Y } from '../config';
import { placeholderTex, setFrame } from '../util';
import type { Rect } from '../types';

export type PjKind = 'wave' | 'bearwave' | 'carpet';
export class Projectile {
  sprite: Phaser.GameObjects.Sprite;
  active = false;
  kind: PjKind = 'wave';
  x = 0;
  y = 0;
  speed = 500;
  punchId = -1;
  readonly r: Rect = { x: 0, y: 0, w: 0, h: 0 };
  constructor(private scene: Phaser.Scene) {
    this.sprite = scene.add
      .sprite(0, 0, placeholderTex(scene))
      .setDepth(DEPTH.ent + 1)
      .setVisible(false)
      .setActive(false);
  }
  get punchable(): boolean {
    return this.kind === 'carpet';
  }
  spawn(kind: PjKind, x: number, y: number, speed: number): this {
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.speed = speed;
    this.active = true;
    this.punchId = -1;
    const s = this.sprite.setActive(true).setVisible(true).setAlpha(1).setRotation(0).clearTint();
    s.anims.stop();
    if (kind === 'carpet') {
      s.setTexture('carpet').setScale(1).setOrigin(0.5, 0.5);
    } else {
      setFrame(s, this.scene, 'fx_combat', 'shockwave_02');
      s.setScale(kind === 'wave' ? 0.34 : 0.26)
        .setOrigin(0.5, 0.85)
        .setTint(kind === 'wave' ? 0xff7a2a : 0xff3b3b);
      s.y = ROAD_Y;
    }
    s.setPosition(x, kind === 'carpet' ? y : ROAD_Y);
    return this;
  }
  update(dt: number): void {
    if (!this.active) return;
    this.x -= this.speed * dt;
    const s = this.sprite;
    s.x = this.x;
    if (this.kind === 'carpet') {
      s.rotation -= 14 * dt;
      this.r.x = this.x - 40;
      this.r.y = this.y - 28;
      this.r.w = 80;
      this.r.h = 56;
    } else {
      const w = this.kind === 'wave' ? 70 : 50,
        h = this.kind === 'wave' ? 62 : 46;
      this.r.x = this.x - w / 2;
      this.r.y = ROAD_Y - h;
      this.r.w = w;
      this.r.h = h;
    }
    if (this.x < -200) this.kill();
  }
  kill(): void {
    this.active = false;
    this.sprite.setActive(false).setVisible(false);
  }
}
