import Phaser from 'phaser';
import { CFG, DEPTH, ROAD_Y } from '../config';
import { Enemy } from './Enemy';
import type { Ctx } from './Ctx';

export class Phantom extends Enemy {
  readonly kind = 'phantom' as const;
  protected readonly rows = { move: 'run', hit: 'hit', ko: 'ko' };
  private tpTimer = 0;
  private tx = 0;
  private marker: Phaser.GameObjects.Rectangle;
  constructor(s: Phaser.Scene, c: Ctx) {
    super(s, c, 'phantom.run');
    this.marker = s.add
      .rectangle(0, ROAD_Y - 6, 120, 14, 0xff3b3b, 0.8)
      .setDepth(DEPTH.ent - 1)
      .setVisible(false);
  }
  protected onSpawn(): void {
    this.own = CFG.enemies.phantom.speed;
    this.hp = CFG.enemies.phantom.hp;
    this.y = ROAD_Y;
    this.tpTimer = CFG.enemies.phantom.tpEvery * (0.6 + Math.random() * 0.5);
    this.touchHarm = true;
  }
  kill(): void {
    super.kill();
    this.marker.setVisible(false);
  }
  think(dt: number): void {
    const E = CFG.enemies.phantom;
    if (this.state === 'hit' && this.stateT > 0.2) this.resumeMove();
    if (this.state === 'move') {
      this.tpTimer -= dt;
      if (this.dxToMascot < E.attackRange && this.dxToMascot > 0) {
        this.state = 'attack';
        this.stateT = 0;
        this.anim('attack');
      } else if (this.tpTimer <= 0 && this.x > this.c.mascotX + 360) {
        this.state = 'tpout';
        this.stateT = 0;
        this.anim('teleport_out');
        this.c.fx.play('fx_status', 'glitch', this.x, this.y - 70, { scale: 0.9 });
      }
    } else if (this.state === 'attack') {
      this.attackActive = this.stateT > 0.2 && this.stateT < 0.45;
      if (this.stateT > 0.6) {
        this.attackActive = false;
        this.resumeMove();
      }
    } else if (this.state === 'tpout') {
      if (this.stateT > 0.35) {
        this.state = 'gone';
        this.stateT = 0;
        this.sprite.setVisible(false);
        this.touchHarm = false;
        this.tx = this.c.mascotX + E.tpAhead + 60;
        this.marker.setVisible(true);
      }
    } else if (this.state === 'gone') {
      this.marker.setPosition(this.tx, ROAD_Y - 6).setAlpha(Math.sin(this.t * 30) > 0 ? 0.85 : 0.25);
      this.tx -= this.c.speed * dt; // marker is world anchored
      if (this.stateT >= E.telegraph) {
        this.marker.setVisible(false);
        this.x = this.tx;
        this.state = 'tpin';
        this.stateT = 0;
        this.sprite.setVisible(true);
        this.anim('teleport_in');
        this.c.fx.play('fx_status', 'glitch', this.x, this.y - 70, { scale: 0.9 });
      }
    } else if (this.state === 'tpin') {
      this.touchHarm = true;
      if (this.stateT > 0.35) {
        this.tpTimer = E.tpEvery;
        this.resumeMove();
      }
    }
    if (this.state !== 'gone')
      this.x -= (this.c.speed + (this.state === 'move' ? this.own : this.state === 'tpin' ? 0 : 0)) * dt;
    else this.x = this.tx;
  }
  get harmfulNow(): boolean {
    return this.state !== 'gone';
  }
  damage(n: number): boolean {
    if (this.state === 'gone') return false;
    return super.damage(n);
  }
  get alive(): boolean {
    return this.active && this.state !== 'ko' && this.state !== 'gone';
  }
  protected updateRects(): void {
    super.updateRects();
    this.zone.x = this.r.x - 60;
    this.zone.y = this.r.y + this.r.h * 0.3;
    this.zone.w = 80;
    this.zone.h = this.r.h * 0.7;
  }
}
void ROAD_Y;
