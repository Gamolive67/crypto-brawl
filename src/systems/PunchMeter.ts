import { CFG } from '../config';

export class PunchMeter {
  value = 0;
  get full(): boolean {
    return this.value >= CFG.meter.segments;
  }
  add(n: number): boolean {
    const was = this.full;
    this.value = Math.min(CFG.meter.segments, this.value + n);
    return !was && this.full; // true when it just filled
  }
  /** Uses the stored power punch. Returns false if not full. */
  consume(): boolean {
    if (!this.full) return false;
    this.value = 0;
    return true;
  }
  reset(): void {
    this.value = 0;
  }
}
