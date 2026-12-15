import { CFG, ROAD_Y } from '../config';
import { Enemy } from './Enemy';
import type { Ctx } from './Ctx';

export class Bear extends Enemy {
  readonly kind = 'bear' as const;
  protected readonly rows = { move: 'run', hit: 'hit', ko: 'ko' };
  private waved = false;
  constructor(s: Phaser.Scene, c: Ctx) {
    super(s, c, 'bear.run');
  }
  protected onSpawn(): void {
    this.own = CFG.enemies.bear.speed;
    this.hp = CFG.enemies.bear.hp;
    this.y = ROAD_Y;
    this.waved = false;
  }
  think(dt: number): void {
    const E = CFG.enemies.bear;
    if (this.state === 'hit' && this.stateT > 0.25) this.resumeMove();
    if (this.state === 'move' && this.dxToMascot < E.attackRange && this.dxToMascot > 0) {
      this.state = 'attack';
      this.stateT = 0;
      this.waved = false;
      this.anim('attack');
    }
    let own = this.own;
    if (this.state === 'attack') {
      own = 0;
      if (!this.waved && this.stateT > 0.35) {
        this.waved = true;
        this.c.projectile('bearwave', this.r.x - 10, ROAD_Y);
      }
      if (this.stateT > 0.8) this.resumeMove();
    }
    this.x -= (this.c.speed + own) * dt;
  }
}
