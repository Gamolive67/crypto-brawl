import type { Dir } from '../types';

/** Unified input: keyboard + on-screen buttons (multitouch safe: each button tracks its own pointer ids). */
class InputManager {
  jumpHeld = false;
  punchHeld = false;
  private jumpAt = -1e9;
  private punchAt = -1e9;
  private pointerIds: Record<Dir, Set<number>> = { jump: new Set(), punch: new Set() };
  private keys = new Set<string>();
  onPause: () => void = () => undefined;
  onFullscreen: () => void = () => undefined;
  onMute: () => void = () => undefined;
  hint = false;

  constructor() {
    window.addEventListener('keydown', (e) => this.key(e, true));
    window.addEventListener('keyup', (e) => this.key(e, false));
  }
  private key(e: KeyboardEvent, down: boolean): void {
    const c = e.code;
    const jump = c === 'Space' || c === 'KeyW' || c === 'ArrowUp';
    const punch = c === 'KeyX' || c === 'KeyJ' || c === 'KeyZ' || c === 'ArrowRight';
    if (jump || punch || c === 'KeyP' || c === 'Escape' || c === 'KeyF' || c === 'KeyM' || c === 'F1')
      e.preventDefault();
    if (down && e.repeat) return;
    if (jump) {
      if (down) this.press('jump', -1001);
      else this.release('jump', -1001);
    }
    if (punch) {
      if (down) this.press('punch', -1002);
      else this.release('punch', -1002);
    }
    if (!down) {
      this.keys.delete(c);
      return;
    }
    this.keys.add(c);
    if (c === 'KeyP' || c === 'Escape') this.onPause();
    else if (c === 'KeyF') this.onFullscreen();
    else if (c === 'KeyM') this.onMute();
    else if (c !== 'F1' && !jump && !punch) this.hint = true;
  }
  press(d: Dir, id: number): void {
    this.pointerIds[d].add(id);
    if (d === 'jump') {
      this.jumpHeld = true;
      this.jumpAt = performance.now();
    } else {
      this.punchHeld = true;
      this.punchAt = performance.now();
    }
  }
  release(d: Dir, id: number): void {
    this.pointerIds[d].delete(id);
    if (this.pointerIds[d].size === 0) {
      if (d === 'jump') this.jumpHeld = false;
      else this.punchHeld = false;
    }
  }
  /** True once if a jump press happened within `bufferSec` (buffering). */
  consumeJump(bufferSec: number): boolean {
    if (performance.now() - this.jumpAt <= bufferSec * 1000) {
      this.jumpAt = -1e9;
      return true;
    }
    return false;
  }
  consumePunch(bufferSec: number): boolean {
    if (performance.now() - this.punchAt <= bufferSec * 1000) {
      this.punchAt = -1e9;
      return true;
    }
    return false;
  }
  peekJump(bufferSec: number): boolean {
    return performance.now() - this.jumpAt <= bufferSec * 1000;
  }
  clearJump(): void {
    this.jumpAt = -1e9;
  }
  reset(): void {
    this.jumpHeld = this.punchHeld = false;
    this.jumpAt = this.punchAt = -1e9;
    this.pointerIds.jump.clear();
    this.pointerIds.punch.clear();
  }
}
export const controls = new InputManager();
