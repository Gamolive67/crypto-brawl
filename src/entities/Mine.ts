import { CFG, PLATFORM_Y, ROAD_Y } from '../config';
import { Enemy } from './Enemy';
import type { Ctx } from './Ctx';

/** Spiked mine: rolls along the road, or sits ("warning") on a platform when `stationary`. Punching it detonates it. */
export class Mine extends Enemy {
  readonly kind = 'mine' as const;
  protected readonly rows = { move: 'roll', hit: 'roll', ko: 'destroyed' };
  stationary = false;
  constructor(s: Phaser.Scene, c: Ctx) {
    super(s, c, 'mine.roll');
  }
  protected onSpawn(): void {
    this.own = CFG.enemies.mine.speed;
    this.hp = CFG.enemies.mine.hp;
    this.y = this.stationary ? PLATFORM_Y : ROAD_Y;
  }
  place(stationary: boolean): this {
    this.stationary = stationary;
    return this;
  }
  spawn(x: number, y?: number): this {
    super.spawn(x, y ?? (this.stationary ? PLATFORM_Y : ROAD_Y));
    if (this.stationary) {
      this.own = 0;
      this.anim('warning');
    }
    return this;
  }
  think(dt: number): void {
    this.x -= (this.c.speed + this.own) * dt;
  }
  /** Mines never "get hit": any punch detonates. */
  detonate(): void {
    this.state = 'ko';
    this.stateT = 0;
    this.vx = 0;
    this.vy = 0;
    this.anim('destroyed');
    this.touchHarm = false;
  }
  damage(): boolean {
    this.detonate();
    return true;
  }
  update(dt: number): void {
    if (this.state === 'ko') {
      this.stateT += dt;
      this.x -= this.c.speed * dt;
      this.sprite.setPosition(this.x, this.y);
      if (this.stateT > 0.6) this.kill();
      this.r.w = 0;
      return;
    }
    super.update(dt);
  }
}
void CFG;
