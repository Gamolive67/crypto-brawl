import Phaser from 'phaser';
import { CFG, DEPTH, ROAD_Y } from '../config';
import { pivotOf } from '../systems/Anims';
import { placeholderTex, play } from '../util';
import type { Rect } from '../types';
import type { Ctx } from './Ctx';

export type EnemyKind = 'ghost' | 'goblin' | 'bear' | 'phantom' | 'mine';

export abstract class Enemy {
  abstract readonly kind: EnemyKind;
  sprite: Phaser.GameObjects.Sprite;
  active = false;
  hp = 1;
  x = 0;
  y = ROAD_Y;
  own = 0;
  t = 0;
  state = 'move';
  stateT = 0;
  row = 'run';
  punchId = -1;
  flash = 0;
  vx = 0;
  vy = 0;
  attackActive = false;
  touchHarm = true;
  readonly r: Rect = { x: 0, y: 0, w: 0, h: 0 };
  readonly zone: Rect = { x: 0, y: 0, w: 0, h: 0 }; // extra attack hurt zone
  protected abstract readonly rows: { move: string; hit: string; ko: string };

  constructor(
    protected scene: Phaser.Scene,
    protected c: Ctx,
    pivotKey: string,
  ) {
    const p = pivotOf(scene, pivotKey);
    this.sprite = scene.add
      .sprite(0, 0, placeholderTex(scene))
      .setOrigin(p.x, p.y)
      .setDepth(DEPTH.ent)
      .setVisible(false)
      .setActive(false);
  }
  protected get sheet(): string {
    return this.kind;
  }
  protected anim(row: string): void {
    this.row = row;
    play(this.sprite, `${this.sheet}.${row}`, true);
  }
  spawn(x: number, y = ROAD_Y): this {
    this.active = true;
    this.x = x;
    this.y = y;
    this.t = 0;
    this.state = 'move';
    this.stateT = 0;
    this.vx = this.vy = 0;
    this.flash = 0;
    this.punchId = -1;
    this.attackActive = false;
    this.touchHarm = true;
    this.sprite.setActive(true).setVisible(true).setAlpha(1).clearTint().setDepth(DEPTH.ent);
    this.onSpawn();
    this.anim(this.rows.move);
    this.sprite.setPosition(x, y);
    return this;
  }
  protected onSpawn(): void {
    /* override */
  }
  abstract think(dt: number): void;
  get alive(): boolean {
    return this.active && this.state !== 'ko';
  }
  update(dt: number): void {
    if (!this.active) return;
    this.t += dt;
    this.stateT += dt;
    if (this.flash > 0) {
      this.flash -= dt;
      if (this.flash <= 0) this.sprite.clearTint();
    }
    if (this.state === 'ko') {
      this.vy += 2200 * dt;
      this.x += (this.vx - this.c.speed) * dt;
      this.y += this.vy * dt;
      this.sprite.setAlpha(Math.max(0, 1 - this.stateT / 0.8));
      if (this.stateT > 0.8) this.kill();
    } else this.think(dt);
    this.sprite.setPosition(this.x, this.y);
    if (this.x < -320) this.kill();
    this.updateRects();
  }
  protected updateRects(): void {
    this.c.hb.rect(this.sprite, this.sheet, this.row, this.r, CFG.hit.enemyShrink, CFG.hit.enemyShrink);
  }
  kill(): void {
    this.active = false;
    this.sprite.setActive(false).setVisible(false);
    this.sprite.anims.stop();
  }
  /** Apply punch damage. Returns true if this killed it. */
  damage(n: number): boolean {
    if (this.state === 'ko') return false;
    this.hp -= n;
    this.sprite.setTintFill(0xffffff);
    this.flash = 0.08;
    if (this.hp <= 0) {
      this.knockOut();
      return true;
    }
    this.state = 'hit';
    this.stateT = 0;
    this.anim(this.rows.hit);
    this.x += 30;
    return false;
  }
  knockOut(): void {
    this.state = 'ko';
    this.stateT = 0;
    this.attackActive = false;
    this.vx = 260;
    this.vy = -520;
    this.anim(this.rows.ko);
  }
  protected resumeMove(): void {
    this.state = 'move';
    this.stateT = 0;
    this.anim(this.rows.move);
  }
  /** True when this enemy can hurt the mascot by touch right now. */
  get harmful(): boolean {
    return this.active && this.state !== 'ko' && this.touchHarm;
  }
  protected get dxToMascot(): number {
    return this.r.x - (this.c.mascotRect.x + this.c.mascotRect.w);
  }
}
