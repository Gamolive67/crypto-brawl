import Phaser from 'phaser';
import { DEPTH } from '../config';
import { placeholderTex, setFrame } from '../util';
import type { Rect } from '../types';

export type PKind = 'coin' | 'gem' | 'power' | 'mystery';
/** powerups_00..05 order (assumed): magnet, speed, shield, glove, life, star */
export const POWER_NAMES = ['magnet', 'speed', 'shield', 'glove', 'life', 'star'] as const;
export type PowerName = (typeof POWER_NAMES)[number];

export class Pickup {
  sprite: Phaser.GameObjects.Sprite;
  active = false;
  kind: PKind = 'coin';
  x = 0;
  y = 0;
  baseY = 0;
  t = 0;
  pu = 0;
  opened = false;
  openT = 0;
  pulled = false;
  readonly r: Rect = { x: 0, y: 0, w: 0, h: 0 };
  constructor(private scene: Phaser.Scene) {
    this.sprite = scene.add
      .sprite(0, 0, placeholderTex(scene))
      .setDepth(DEPTH.ent - 2)
      .setVisible(false)
      .setActive(false);
  }
  spawn(kind: PKind, x: number, y: number, pu = 0): this {
    this.kind = kind;
    this.x = x;
    this.y = this.baseY = y;
    this.pu = pu;
    this.active = true;
    this.t = Math.random() * 3;
    this.opened = false;
    this.openT = 0;
    this.pulled = false;
    const s = this.sprite
      .setActive(true)
      .setVisible(true)
      .setAlpha(1)
      .setScale(kind === 'coin' ? 0.8 : 1)
      .setOrigin(0.5, 0.5);
    s.anims.stop();
    if (kind === 'coin' || kind === 'gem') {
      const key = kind === 'coin' ? 'pickups.coin' : 'pickups.gem';
      if (this.scene.anims.exists(key)) s.play({ key, startFrame: Math.floor(Math.random() * 6) });
    } else if (kind === 'power') setFrame(s, this.scene, 'pickups', `powerups_0${pu}`);
    else setFrame(s, this.scene, 'pickups', 'mystery_00');
    s.setPosition(x, y);
    return this;
  }
  open(): void {
    this.opened = true;
    this.openT = 0;
    if (this.scene.anims.exists('pick.mystery.open')) this.sprite.play('pick.mystery.open');
  }
  update(dt: number, dx: number): void {
    if (!this.active) return;
    this.x -= dx;
    this.t += dt;
    if (this.kind === 'power') this.y = this.baseY + Math.sin(this.t * 4) * 8;
    if (this.kind === 'mystery' && this.opened) {
      this.openT += dt;
      if (this.openT > 0.6) this.sprite.setAlpha(Math.max(0, 1 - (this.openT - 0.6) / 0.3));
      if (this.openT > 0.9) this.kill();
    }
    this.sprite.setPosition(this.x, this.y);
    const w = this.kind === 'mystery' ? 64 : 56;
    this.r.x = this.x - w / 2;
    this.r.y = this.y - w / 2;
    this.r.w = w;
    this.r.h = w;
    if (this.x < -80) this.kill();
  }
  kill(): void {
    this.active = false;
    this.sprite.setActive(false).setVisible(false).anims.stop();
  }
}
