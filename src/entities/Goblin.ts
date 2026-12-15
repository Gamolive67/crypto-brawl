import { CFG, ROAD_Y } from '../config';
import { Enemy } from './Enemy';
import type { Ctx } from './Ctx';

export class Goblin extends Enemy {
  readonly kind = 'goblin' as const;
  protected readonly rows = { move: 'run', hit: 'hit', ko: 'ko' };
  constructor(s: Phaser.Scene, c: Ctx) {
    super(s, c, 'goblin.run');
  }
  protected onSpawn(): void {
    this.own = CFG.enemies.goblin.speed;
    this.hp = CFG.enemies.goblin.hp;
    this.y = ROAD_Y;
  }
  think(dt: number): void {
    const E = CFG.enemies.goblin;
    if (this.state === 'hit' && this.stateT > 0.2) this.resumeMove();
    if (this.state === 'move' && this.dxToMascot < E.attackRange && this.dxToMascot > -20) {
      this.state = 'attack';
      this.stateT = 0;
      this.anim('attack');
    }
    let own = this.own;
    if (this.state === 'attack') {
      own = 0;
      this.attackActive = this.stateT >= E.windup && this.stateT < E.windup + E.active; // smash window
      if (this.stateT >= E.windup + E.active + 0.15) {
        this.attackActive = false;
        this.resumeMove();
      }
    }
    this.x -= (this.c.speed + own) * dt;
  }
  protected updateRects(): void {
    super.updateRects();
    // smash zone: a block in front of him, active only during the window
    this.zone.x = this.r.x - 70;
    this.zone.y = this.r.y + this.r.h * 0.4;
    this.zone.w = 90;
    this.zone.h = this.r.h * 0.6;
  }
}
