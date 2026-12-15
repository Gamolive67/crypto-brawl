import { CFG } from '../config';
import type { PowerName } from '../entities/Pickup';
import type { RunState } from '../types';

export class PowerUps {
  magnet = 0;
  speed = 0;
  glove = 0;
  star = 0;
  shield = 0;
  reset(): void {
    this.magnet = this.speed = this.glove = this.star = this.shield = 0;
  }
  /** Returns true if a heart should be granted (life). */
  activate(n: PowerName): boolean {
    const P = CFG.powerups;
    switch (n) {
      case 'magnet':
        this.magnet = P.magnet;
        break;
      case 'speed':
        this.speed = P.speed;
        break;
      case 'glove':
        this.glove = P.glove;
        break;
      case 'star':
        this.star = P.star;
        break;
      case 'shield':
        this.shield = 1;
        break;
      case 'life':
        return true;
    }
    return false;
  }
  update(dt: number): void {
    this.magnet = Math.max(0, this.magnet - dt);
    this.speed = Math.max(0, this.speed - dt);
    this.glove = Math.max(0, this.glove - dt);
    this.star = Math.max(0, this.star - dt);
  }
  get speedMult(): number {
    return this.speed > 0 ? CFG.powerups.speedBoost : 1;
  }
  sync(r: RunState): void {
    r.timers.magnet = this.magnet;
    r.timers.speed = this.speed;
    r.timers.glove = this.glove;
    r.timers.star = this.star;
    r.timers.shield = this.shield;
    r.glove = this.glove > 0;
  }
}
