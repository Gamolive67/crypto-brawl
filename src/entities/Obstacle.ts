import Phaser from 'phaser';
import { CFG, DEPTH, ROAD_Y } from '../config';
import { pivotOf } from '../systems/Anims';
import { placeholderTex, setFrame } from '../util';
import type { Rect } from '../types';
import type { Ctx } from './Ctx';

export type ObsKind = 'barrier' | 'crate' | 'barrel' | 'sign' | 'spikes';
const SIGN_BOTTOM = ROAD_Y - 140; // hangs at head height: run under it, jump into it and it hurts

export class Obstacle {
  sprite: Phaser.GameObjects.Sprite;
  rope: Phaser.GameObjects.Rectangle;
  active = false;
  kind: ObsKind = 'barrier';
  x = 0;
  t = 0;
  broken = false;
  punchId = -1;
  readonly r: Rect = { x: 0, y: 0, w: 0, h: 0 };
  constructor(
    private scene: Phaser.Scene,
    private c: Ctx,
  ) {
    this.sprite = scene.add
      .sprite(0, 0, placeholderTex(scene))
      .setDepth(DEPTH.ent - 1)
      .setVisible(false)
      .setActive(false);
    this.rope = scene.add
      .rectangle(0, 0, 6, 10, 0x8fa0c8)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.ent - 2)
      .setVisible(false);
  }
  get breakable(): boolean {
    return this.kind === 'barrier' || this.kind === 'crate' || this.kind === 'barrel';
  }
  get harmful(): boolean {
    if (!this.active || this.broken) return false;
    if (this.kind === 'spikes') {
      const i = this.sprite.anims.currentFrame?.index ?? 1;
      return i >= 3 && i <= 5;
    }
    return true;
  }
  spawn(kind: ObsKind, x: number): this {
    this.kind = kind;
    this.x = x;
    this.active = true;
    this.broken = false;
    this.t = 0;
    this.punchId = -1;
    const p = pivotOf(this.scene, `obstacles.${kind}`);
    const s = this.sprite
      .setActive(true)
      .setVisible(true)
      .setAlpha(1)
      .setOrigin(p.x, kind === 'sign' ? 1 : p.y);
    s.anims.stop();
    setFrame(s, this.scene, 'obstacles', `${kind}_00`);
    s.setPosition(x, kind === 'sign' ? SIGN_BOTTOM : ROAD_Y + 4);
    if (kind === 'spikes' && this.scene.anims.exists('obstacles.spikes'))
      s.play({ key: 'obstacles.spikes', startFrame: Math.floor(Math.random() * 6) });
    this.rope.setVisible(kind === 'sign');
    return this;
  }
  /** Returns true when it was smashed. */
  smash(): boolean {
    if (!this.breakable || this.broken) return false;
    this.broken = true;
    this.t = 0;
    const key = `obs.${this.kind}.break`;
    if (this.scene.anims.exists(key)) this.sprite.play(key);
    return true;
  }
  update(dt: number, dx: number): void {
    if (!this.active) return;
    this.x -= dx;
    this.t += dt;
    const s = this.sprite;
    s.x = this.x;
    if (this.kind === 'sign') {
      const top = s.y - s.displayHeight;
      this.rope.setPosition(this.x, top + 4).setSize(6, Math.max(0, top + 4));
      this.rope.displayHeight = Math.max(0, top + 4);
    }
    if (this.broken) {
      s.setAlpha(Math.max(0, 1 - Math.max(0, this.t - 0.25) / 0.25));
      if (this.t > 0.5) this.kill();
    }
    if (this.x < -260) this.kill();
    this.c.hb.rect(s, 'obstacles', this.kind, this.r, 0.85, 0.9);
  }
  kill(): void {
    this.active = false;
    this.sprite.setActive(false).setVisible(false).anims.stop();
    this.rope.setVisible(false);
  }
}
void CFG;
