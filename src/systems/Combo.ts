import { CFG } from '../config';

export class Combo {
  mult = 1;
  maxed = false;
  private last = -1e9;
  private active = false;
  /** Register a KO at time `t` (s). Returns the multiplier applying to THIS KO. */
  onKO(t: number): number {
    if (this.active && t - this.last <= CFG.combo.window) {
      if (this.mult >= CFG.combo.cap) this.maxed = true;
      this.mult = Math.min(CFG.combo.cap, this.mult + 1);
    } else {
      this.mult = 1;
      this.maxed = false;
    }
    this.last = t;
    this.active = true;
    return this.mult;
  }
  /** Decay: chain breaks if the window passes. */
  tick(t: number): void {
    if (this.active && t - this.last > CFG.combo.window) this.reset();
  }
  reset(): void {
    this.mult = 1;
    this.maxed = false;
    this.active = false;
  }
  /** fx_combat combo_00..05 = x2..x6, MAX. -1 when no badge. */
  badge(): number {
    return this.mult < 2 ? -1 : this.maxed ? 5 : this.mult - 2;
  }
  static koScore(mult: number): number {
    return CFG.combo.koBase * mult;
  }
}
