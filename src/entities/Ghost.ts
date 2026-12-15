import { CFG } from '../config';
import { Enemy } from './Enemy';
import type { Ctx } from './Ctx';

export class Ghost extends Enemy {
  readonly kind = 'ghost' as const;
  protected readonly rows = { move: 'float', hit: 'hit', ko: 'ko' };
  private baseY = 0;
  constructor(s: Phaser.Scene, c: Ctx) {
    super(s, c, 'ghost.float');
  }
  protected onSpawn(): void {
    this.own = CFG.enemies.ghost.speed;
    this.hp = CFG.enemies.ghost.hp;
    this.baseY = CFG.enemies.ghost.floatY;
    this.y = this.baseY;
  }
  think(dt: number): void {
    const E = CFG.enemies.ghost;
    if (this.state === 'hit') {
      if (this.stateT > 0.2) this.resumeMove();
    }
    if (this.state === 'move') {
      this.y = this.baseY + Math.sin(this.t * 3) * 26;
      if (this.x - this.c.mascotX < E.swoopRange && this.x > this.c.mascotX + 120) {
        this.state = 'swoop';
        this.stateT = 0;
        this.anim('swoop');
      }
    } else if (this.state === 'swoop') {
      const ty = this.c.mascotFeet - 70;
      this.y += Math.sign(ty - this.y) * Math.min(Math.abs(ty - this.y), E.swoopSpeed * dt);
    }
    this.x -= (this.c.speed + (this.state === 'swoop' ? E.swoopSpeed * 0.5 : this.own)) * dt;
  }
}
