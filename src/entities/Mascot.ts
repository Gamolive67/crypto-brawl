import Phaser from 'phaser';
import { CFG, DEPTH, MASCOT_X, ROAD_Y } from '../config';
import { controls } from '../core/InputManager';
import { pivotOf } from '../systems/Anims';
import { punchPhase } from '../systems/Combat';
import { placeholderTex, play, setFrame } from '../util';
import type { Rect } from '../types';
import type { Ctx } from './Ctx';

export type MState = 'run' | 'crouch' | 'air' | 'land' | 'punch' | 'hit' | 'dead' | 'victory';
export interface FloorQuery {
  (x: number, prevFeet: number, feet: number): number | null;
}

export class Mascot {
  sprite: Phaser.GameObjects.Sprite;
  feet = ROAD_Y;
  vy = 0;
  onGround = true;
  coyote = 0;
  jumpsLeft = 1;
  cut = false;
  state: MState = 'run';
  stateT = 0;
  crouchT = 0;
  punchT = 0;
  punchCd = 0;
  punchId = 0;
  punchPower = false;
  punchFired = false;
  punchDur = CFG.punch.cooldown;
  inv = 0;
  star = false;
  row = 'run';
  readonly r: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private airFrame = '';
  private landT = 0;

  constructor(private scene: Phaser.Scene) {
    const p = pivotOf(scene, 'mascot.run');
    this.sprite = scene.add
      .sprite(MASCOT_X, ROAD_Y, placeholderTex(scene))
      .setOrigin(p.x, p.y)
      .setDepth(DEPTH.mascot);
    play(this.sprite, 'mascot.run');
  }
  get airborne(): boolean {
    return !this.onGround;
  }
  get punchActive(): boolean {
    return this.state === 'punch' && punchPhase(this.punchT) === 'active';
  }
  /** Front edge of the mascot's body (punch reach starts here). */
  get front(): number {
    return this.r.x + this.r.w;
  }

  reset(): void {
    this.feet = ROAD_Y;
    this.vy = 0;
    this.onGround = true;
    this.state = 'run';
    this.inv = 0;
    this.punchCd = 0;
    this.jumpsLeft = 1;
    this.star = false;
    this.sprite.setAlpha(1);
    play(this.sprite, 'mascot.run');
  }

  /** Request a punch. Returns true if it started. */
  tryPunch(power: boolean, glove: boolean): boolean {
    if (this.punchCd > 0 || this.state === 'dead' || this.state === 'victory') return false;
    this.state = 'punch';
    this.punchT = 0;
    this.punchId++;
    this.punchPower = power;
    this.punchFired = false;
    this.punchDur = glove ? CFG.punch.glovCooldown + 0.2 : CFG.punch.cooldown;
    this.punchCd = glove ? CFG.punch.glovCooldown : CFG.punch.cooldown;
    play(this.sprite, power || glove ? 'mascot.power_punch' : 'mascot.punch');
    return true;
  }
  hurt(): void {
    this.inv = CFG.invuln;
    this.state = 'hit';
    this.stateT = 0.32;
    play(this.sprite, 'mascot.hit');
  }
  defeat(): void {
    this.state = 'dead';
    play(this.sprite, 'mascot.defeated');
  }
  victory(): void {
    if (this.state !== 'dead') {
      this.state = 'victory';
      this.stateT = 1.4;
      play(this.sprite, 'mascot.victory');
    }
  }

  update(dt: number, c: Ctx, floorAt: FloorQuery, canAct: boolean): { jumped: 0 | 1 | 2; landed: boolean } {
    const out = { jumped: 0 as 0 | 1 | 2, landed: false };
    const P = CFG.physics;
    this.punchCd = Math.max(0, this.punchCd - dt);
    if (this.inv > 0) this.inv -= dt;
    // ---- state timers
    if (this.state === 'hit') {
      this.stateT -= dt;
      if (this.stateT <= 0) this.state = this.onGround ? 'run' : 'air';
    }
    if (this.state === 'victory') {
      this.stateT -= dt;
      if (this.stateT <= 0) this.state = 'run';
    }
    if (this.state === 'punch') {
      this.punchT += dt;
      if (this.punchT >= this.punchDur) this.state = this.onGround ? 'run' : 'air';
    }
    if (this.state === 'land') {
      this.landT -= dt;
      if (this.landT <= 0) this.state = 'run';
    }
    const dead = this.state === 'dead';
    // ---- input (jump)
    if (canAct && !dead) {
      if (this.onGround) this.coyote = P.coyote;
      else this.coyote -= dt;
      if (this.state === 'crouch') {
        this.crouchT -= dt;
        if (this.crouchT <= 0) {
          this.vy = -P.jumpV;
          this.onGround = false;
          this.coyote = 0;
          this.jumpsLeft = 1;
          this.cut = false;
          this.state = 'air';
          out.jumped = 1;
        }
      } else if (controls.peekJump(P.buffer)) {
        if ((this.onGround || this.coyote > 0) && this.state !== 'hit') {
          controls.clearJump();
          this.state = 'crouch';
          this.crouchT = P.crouch;
          this.vy = 0;
        } else if (!this.onGround && this.jumpsLeft > 0) {
          controls.clearJump();
          this.jumpsLeft = 0;
          this.vy = -P.doubleJumpV;
          this.cut = false;
          out.jumped = 2;
          if (this.state !== 'punch') this.state = 'air';
        }
      }
      if (!controls.jumpHeld && this.vy < -300 && !this.cut && !this.onGround) {
        this.vy *= P.jumpCut;
        this.cut = true;
      }
    }
    // ---- physics
    if (this.state !== 'crouch') {
      const prev = this.feet;
      if (!this.onGround || dead) {
        this.vy += P.gravity * dt;
        this.feet += this.vy * dt;
      }
      const floor = floorAt(MASCOT_X, prev, this.feet) ?? (this.feet >= ROAD_Y ? ROAD_Y : null);
      if (floor !== null && this.vy >= 0 && this.feet >= floor - 0.01) {
        const was = this.onGround;
        this.feet = floor;
        this.vy = 0;
        this.onGround = true;
        this.jumpsLeft = 1;
        if (!was) {
          out.landed = true;
          if (this.state === 'air') {
            this.state = 'land';
            this.landT = 0.09;
          }
        }
      } else if (this.onGround) {
        // walked off a platform edge
        const f = floorAt(MASCOT_X, this.feet - 2, this.feet + 2);
        if (this.feet < ROAD_Y && f === null) {
          this.onGround = false;
          this.vy = 0;
          if (this.state === 'run') this.state = 'air';
        }
      }
    }
    this.sprite.y = this.feet;
    this.animate(dead);
    // blink while invulnerable
    if (!dead) {
      if (this.star) this.sprite.setAlpha(0.55 + 0.45 * Math.sin(c.runT * 30));
      else if (this.inv > 0) this.sprite.setAlpha(Math.sin(c.runT * 40) > 0 ? 1 : 0.35);
      else this.sprite.setAlpha(1);
    }
    c.hb.rect(this.sprite, 'mascot', this.row, this.r, CFG.hit.mascotShrinkX, CFG.hit.mascotShrinkY);
    return out;
  }
  private animate(dead: boolean): void {
    const s = this.sprite;
    if (dead) {
      this.row = 'defeated';
      return;
    }
    switch (this.state) {
      case 'hit':
        this.row = 'hit';
        return;
      case 'victory':
        this.row = 'victory';
        return;
      case 'punch':
        this.row = this.punchPower ? 'power_punch' : 'punch';
        return;
      case 'crouch':
        this.row = 'jump';
        this.setAir('jump_00');
        return;
      case 'land':
        this.row = 'jump';
        this.setAir('jump_05');
        return;
      case 'air': {
        this.row = 'jump';
        const f =
          this.vy < -380
            ? this.airFrame === 'jump_01' && this.vy > -800
              ? 'jump_02'
              : 'jump_01'
            : Math.abs(this.vy) <= 380
              ? 'jump_03'
              : 'jump_04';
        this.setAir(this.vy < -700 ? 'jump_01' : f);
        return;
      }
      default:
        this.row = 'run';
        this.airFrame = '';
        if (s.anims.currentAnim?.key !== 'mascot.run') play(s, 'mascot.run');
    }
  }
  private setAir(frame: string): void {
    if (this.airFrame === frame) return;
    this.airFrame = frame;
    this.sprite.anims.stop();
    setFrame(this.sprite, this.scene, 'mascot', frame);
  }
}
