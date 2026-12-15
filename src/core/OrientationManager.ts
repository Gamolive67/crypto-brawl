import Phaser from 'phaser';
import { FLAGS } from '../config';

export interface RectLike {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}
/**
 * Pointer mapping for a canvas that is CSS-rotated 90deg clockwise.
 * `r` is the canvas' axis-aligned bounding rect on screen. gw/gh are the canvas' own pixel dimensions.
 * Game X grows downward on screen, game Y grows toward the screen's left.
 */
export function mapRotatedPointer(
  pageX: number,
  pageY: number,
  r: RectLike,
  gw: number,
  gh: number,
): { x: number; y: number } {
  return { x: ((pageY - r.top) / r.height) * gw, y: ((r.right - pageX) / r.width) * gh };
}
export const isPortrait = (w: number, h: number, mqPortrait: boolean): boolean => mqPortrait && h > w;

export class OrientationManager {
  rotated = false;
  lockActive = false;
  paused = false;
  readonly overlayMode: boolean;
  private root: HTMLElement;
  private overlay: HTMLElement | null;
  private stash = { x: 0, y: 0 };
  private lockTimer = 0;

  constructor(private game: Phaser.Game) {
    this.root = document.getElementById('game-root') as HTMLElement;
    this.overlay = document.getElementById('rotate-overlay');
    const q = new URLSearchParams(location.search).get('orient');
    this.overlayMode = q ? q === 'overlay' : FLAGS.orientationMode === 'overlay';
    this.patchScale();
    this.patchInput();
    const re = () => this.update();
    window.addEventListener('resize', re);
    window.addEventListener('orientationchange', () => setTimeout(re, 120));
    window.visualViewport?.addEventListener('resize', re);
    this.update();
  }

  /** FIT must use the LAYOUT size of the parent (offsetWidth/Height), because getBoundingClientRect() of a rotated box is swapped. */
  private patchScale(): void {
    const sm = this.game.scale as any;
    sm.getParentBounds = function (this: any): boolean {
      if (!this.parent) return false;
      const w = this.parent.offsetWidth || window.innerWidth;
      const h = this.parent.offsetHeight || window.innerHeight;
      const ps = this.parentSize;
      if (ps.width !== w || ps.height !== h) {
        ps.setSize(w, h);
        return true;
      }
      return false;
    };
    const ox = sm.transformX.bind(sm);
    const oy = sm.transformY.bind(sm);
    sm.transformX = (px: number): number => (this.rotated ? this.mapped().x : ox(px));
    sm.transformY = (py: number): number => (this.rotated ? this.mapped().y : oy(py));
  }
  private mapped(): { x: number; y: number } {
    const c = this.game.canvas;
    return mapRotatedPointer(this.stash.x, this.stash.y, c.getBoundingClientRect(), c.width, c.height);
  }
  private patchInput(): void {
    const im = this.game.input as any;
    const orig = im.transformPointer.bind(im);
    im.transformPointer = (p: unknown, pageX: number, pageY: number, wasMove: boolean) => {
      this.stash.x = pageX;
      this.stash.y = pageY;
      return orig(p, pageX, pageY, wasMove);
    };
  }

  setLockActive(v: boolean): void {
    this.lockActive = v;
    window.clearTimeout(this.lockTimer);
    // If the browser claims the lock worked but the viewport stays portrait, fall back to CSS rotation.
    this.stale = false;
    if (v)
      this.lockTimer = window.setTimeout(() => {
        this.stale = window.innerHeight > window.innerWidth;
        this.update();
      }, 700);
    this.update();
  }

  update(): void {
    const portrait = isPortrait(
      window.innerWidth,
      window.innerHeight,
      window.matchMedia('(orientation: portrait)').matches,
    );
    const needRotate = portrait && !this.overlayMode && (!this.lockActive || this.lockStale());
    if (needRotate !== this.rotated) {
      this.rotated = needRotate;
      this.root.classList.toggle('force-landscape', needRotate);
      setTimeout(() => this.game.scale.refresh(), 30);
    }
    const blocked = portrait && this.overlayMode;
    this.overlay?.classList.toggle('show', blocked);
    if (blocked !== this.paused) {
      this.paused = blocked;
      this.game.events.emit('orientation-blocked', blocked);
    }
  }
  private stale = false;
  private lockStale(): boolean {
    return this.stale;
  }
}
