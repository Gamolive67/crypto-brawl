import { Save } from './Storage';
import type { OrientationManager } from './OrientationManager';
import type { WakeLock } from './WakeLock';

/**
 * Fullscreen is requested on <html> (not #game-root): UA `:fullscreen` styles would override the CSS rotation
 * used by the forced-landscape fallback if the rotated element itself were the fullscreen element.
 */
export class FullscreenManager {
  private started = false;
  constructor(
    private orient: OrientationManager,
    private wake: WakeLock,
    private unlockAudio: () => void,
  ) {
    const onChange = () => {
      if (!this.isFullscreen() && this.started && Save.settings.fullscreen) this.armReenter();
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
  }
  isFullscreen(): boolean {
    const d = document as any;
    return !!(document.fullscreenElement || d.webkitFullscreenElement);
  }
  async enter(): Promise<void> {
    const el = document.documentElement as any;
    try {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
    } catch {
      /* blocked (iPhone, in-app browsers) */
    }
  }
  async exit(): Promise<void> {
    const d = document as any;
    try {
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (d.webkitExitFullscreen) d.webkitExitFullscreen();
    } catch {
      /* ignore */
    }
  }
  toggle(): void {
    if (this.isFullscreen()) void this.exit();
    else void this.enter();
  }
  private armReenter(): void {
    const once = () => {
      window.removeEventListener('pointerdown', once, true);
      if (!this.isFullscreen()) void this.enter();
    };
    window.addEventListener('pointerdown', once, true);
  }
  /** Called from the first user gesture: audio, fullscreen, orientation lock, wake lock (each guarded). */
  async firstGesture(): Promise<void> {
    this.started = true;
    try {
      this.unlockAudio();
    } catch {
      /* ignore */
    }
    if (Save.settings.fullscreen) {
      try {
        await this.enter();
      } catch {
        /* ignore */
      }
      try {
        const o = (screen as any).orientation;
        if (o?.lock) {
          await o.lock('landscape');
          this.orient.setLockActive(true);
        }
      } catch {
        this.orient.setLockActive(false);
      }
    }
    try {
      await this.wake.request();
    } catch {
      /* ignore */
    }
  }
}
