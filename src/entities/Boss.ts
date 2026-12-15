import Phaser from 'phaser';
import { CFG, DEPTH, ROAD_Y, W } from '../config';
import { pivotOf } from '../systems/Anims';
import { placeholderTex, play } from '../util';
import type { Rect } from '../types';
import type { Ctx } from './Ctx';

type BState =
  'enter' | 'idle' | 'approach' | 'slam' | 'retreat' | 'carpet' | 'warn' | 'charge' | 'defeat' | 'gone';
const PATTERN: BState[] = ['approach', 'carpet', 'warn', 'approach', 'carpet', 'warn'];

/** Rug Pull King. He is only punchable when within punch reach (the punch box is 120 px), so `approach` brings him close. */
export class Boss {
  sprite: Phaser.GameObjects.Sprite;
  marker: Phaser.GameObjects.Rectangle;
  hp = 10;
  max = 10;
  x = W + 300;
  state: BState = 'gone';
  stateT = 0;
  t = 0;
  summonT = 0;
  idleFor = 1;
  pi = 0;
  fired = 0;
  punchId = -1;
  flash = 0;
  readonly r: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private row = 'walk';
  constructor(
    private scene: Phaser.Scene,
    private c: Ctx,
  ) {
    const p = pivotOf(scene, 'boss_king.idle');
    this.sprite = scene.add
      .sprite(0, ROAD_Y, placeholderTex(scene))
      .setOrigin(p.x, p.y)
      .setDepth(DEPTH.ent)
      .setVisible(false);
    this.marker = scene.add
      .rectangle(0, ROAD_Y - 8, 10, 16, 0xff2a2a, 0.7)
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.ent - 1)
      .setVisible(false);
  }
  get active(): boolean {
    return this.state !== 'gone';
  }
  get alive(): boolean {
    return this.active && this.state !== 'defeat';
  }
  get dead(): boolean {
    return this.state === 'defeat' && this.stateT > 1.5;
  }
  get harmful(): boolean {
    return this.alive && this.state !== 'enter';
  }
  spawn(hp: number): void {
    this.hp = this.max = hp;
    this.x = W + 320;
    this.go('enter');
    this.summonT = 0;
    this.pi = 0;
    this.sprite.setVisible(true).setAlpha(1).clearTint();
  }
  private go(s: BState): void {
    this.state = s;
    this.stateT = 0;
    this.fired = 0;
    const rows: Partial<Record<BState, string>> = {
      enter: 'walk',
      idle: 'idle',
      approach: 'walk',
      slam: 'slam',
      retreat: 'walk',
      carpet: 'carpet_throw',
      warn: 'idle',
      charge: 'charge',
      defeat: 'defeat',
    };
    this.row = rows[s] ?? 'idle';
    play(this.sprite, `boss_king.${this.row}`, true);
    this.marker.setVisible(s === 'warn');
  }
  damage(n: number): boolean {
    if (!this.alive) return false;
    this.hp -= n;
    this.flash = 0.08;
    this.sprite.setTintFill(0xffffff);
    this.x += 14; // little knockback
    if (this.hp <= 0) {
      this.go('defeat');
      return true;
    }
    if (this.state === 'idle' && Math.random() < 0.5) {
      this.row = 'hit';
      play(this.sprite, 'boss_king.hit');
      this.idleFor = Math.max(this.idleFor, 0.5);
    }
    return false;
  }
  update(dt: number): void {
    if (!this.active) return;
    this.t += dt;
    this.stateT += dt;
    this.summonT += dt;
    if (this.flash > 0) {
      this.flash -= dt;
      if (this.flash <= 0) this.sprite.clearTint();
    }
    const B = CFG.boss,
      mr = this.c.mascotRect;
    if (this.alive && this.summonT >= B.summonEvery) {
      this.summonT = 0;
      this.c.summonGhost();
    }
    switch (this.state) {
      case 'enter':
        this.x -= 330 * dt;
        if (this.x <= B.farX) {
          this.idleFor = 0.8;
          this.go('idle');
        }
        break;
      case 'idle':
        if (this.stateT > this.idleFor) {
          const nxt = PATTERN[this.pi++ % PATTERN.length];
          this.idleFor = 0.9;
          this.go(nxt);
        }
        break;
      case 'approach': {
        this.x -= B.walkSpeed * 1.5 * dt;
        if (this.r.x - (mr.x + mr.w) <= 95 || this.stateT > 2.5) this.go('slam');
        break;
      }
      case 'slam':
        if (this.fired === 0 && this.stateT > 0.3) {
          this.fired = 1;
          this.c.projectile('wave', this.r.x, ROAD_Y);
          this.c.sfx('explode');
          this.scene.cameras.main.shake(120, 0.004);
        }
        if (this.stateT > 0.7) this.go('retreat');
        break;
      case 'retreat':
        this.x += B.walkSpeed * 2 * dt;
        if (this.x >= B.farX) {
          this.idleFor = 0.7;
          this.go('idle');
        }
        break;
      case 'carpet':
        if (this.fired === 0 && this.stateT > 0.35) {
          this.fired = 1;
          this.c.projectile('carpet', this.r.x, ROAD_Y - 95);
          this.c.sfx('punch');
        }
        if (this.fired === 1 && this.stateT > 0.8 && this.max > 12) {
          this.fired = 2;
          this.c.projectile('carpet', this.r.x, ROAD_Y - 55);
        }
        if (this.stateT > 1.1) {
          this.idleFor = 0.7;
          this.go('idle');
        }
        break;
      case 'warn': {
        // red warning marker on the road for 0.7 s, then dash
        const w = Math.max(10, this.x - 120);
        this.marker
          .setPosition(0, ROAD_Y - 8)
          .setSize(w, 16)
          .setAlpha(Math.sin(this.t * 40) > 0 ? 0.75 : 0.3);
        this.marker.displayWidth = w;
        if (this.stateT >= B.chargeWarn) {
          this.c.sfx('siren');
          this.go('charge');
        }
        break;
      }
      case 'charge':
        this.x -= B.chargeSpeed * dt;
        if (this.x < -420) {
          this.x = W + 320;
          this.go('enter');
        }
        break;
      case 'defeat':
        if (this.stateT > 1.5) {
          this.sprite.setVisible(false);
          this.marker.setVisible(false);
        }
        break;
      default:
        break;
    }
    this.sprite.setPosition(this.x, ROAD_Y);
    if (this.state === 'defeat') this.sprite.setAlpha(Math.max(0, 1 - Math.max(0, this.stateT - 0.9) / 0.6));
    this.c.hb.rect(this.sprite, 'boss_king', this.row === 'defeat' ? 'defeat' : this.row, this.r, 0.85, 0.95);
  }
  finish(): void {
    this.state = 'gone';
    this.sprite.setVisible(false);
    this.marker.setVisible(false);
  }
}
