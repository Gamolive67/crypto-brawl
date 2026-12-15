import Phaser from 'phaser';
import { H, W } from './config';

export const FONT_TITLE = "Bungee, 'Arial Black', Impact, sans-serif";
export const FONT_LABEL = "Rajdhani, 'Arial Narrow', sans-serif";
/** Render resolution multiplier (capped at 1.5x for performance). */
export const DPR = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 1.5);

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const fmt = (n: number): string => Math.floor(n).toLocaleString('en-US');

/** Scene camera: render at DPR but keep 1280x720 world units. Call first thing in every scene.create(). */
export function initCam(scene: Phaser.Scene): void {
  const c = scene.cameras.main;
  c.setZoom(DPR);
  c.centerOn(W / 2, H / 2);
}

export interface TxtOpts {
  font?: 'title' | 'label';
  size?: number;
  color?: string;
  stroke?: string;
  sw?: number;
  origin?: [number, number];
  align?: string;
  depth?: number;
}
export function txt(
  scene: Phaser.Scene,
  x: number,
  y: number,
  s: string,
  o: TxtOpts = {},
): Phaser.GameObjects.Text {
  const size = o.size ?? 28;
  const t = scene.add.text(x, y, s, {
    fontFamily: o.font === 'label' ? FONT_LABEL : FONT_TITLE,
    fontSize: size + 'px',
    color: o.color ?? '#ffffff',
    align: o.align ?? 'center',
    fontStyle: o.font === 'label' ? 'bold' : 'normal',
    stroke: o.stroke ?? '#0a0f2e',
    strokeThickness: o.sw ?? Math.max(2, Math.round(size / 9)),
  });
  t.setResolution(DPR).setOrigin(...(o.origin ?? [0.5, 0.5]));
  if (o.depth !== undefined) t.setDepth(o.depth);
  return t;
}

/** Atlas pages: sheets can span several textures (boss_king, fx_status). */
export function texFor(scene: Phaser.Scene, sheet: string, frame: string): string | null {
  const tm = scene.textures;
  for (const k of [sheet, sheet + '__1', sheet + '__2']) if (tm.exists(k) && tm.get(k).has(frame)) return k;
  return null;
}
const warned = new Set<string>();
export function warnOnce(msg: string): void {
  if (!warned.has(msg)) {
    warned.add(msg);
    console.warn('[assets] ' + msg);
  }
}
export function placeholderTex(scene: Phaser.Scene): string {
  if (!scene.textures.exists('__ph')) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xff00ff, 1)
      .fillRect(0, 0, 64, 64)
      .fillStyle(0x000000, 1)
      .fillRect(0, 0, 32, 32)
      .fillRect(32, 32, 32, 32);
    g.generateTexture('__ph', 64, 64);
    g.destroy();
  }
  return '__ph';
}
/** Image from an atlas frame. Missing -> colored placeholder + warning (never throws). */
export function img(
  scene: Phaser.Scene,
  x: number,
  y: number,
  sheet: string,
  frame: string,
): Phaser.GameObjects.Image {
  const k = texFor(scene, sheet, frame);
  if (!k) {
    warnOnce(`missing frame ${sheet}/${frame}`);
    return scene.add.image(x, y, placeholderTex(scene));
  }
  return scene.add.image(x, y, k, frame);
}
export function setFrame(
  i: Phaser.GameObjects.Image,
  scene: Phaser.Scene,
  sheet: string,
  frame: string,
): void {
  const k = texFor(scene, sheet, frame);
  if (k) i.setTexture(k, frame);
  else warnOnce(`missing frame ${sheet}/${frame}`);
}
export function spr(
  scene: Phaser.Scene,
  x: number,
  y: number,
  sheet: string,
  anim: string,
): Phaser.GameObjects.Sprite {
  const key = `${sheet}.${anim}`;
  const s = scene.add.sprite(x, y, placeholderTex(scene));
  if (scene.anims.exists(key)) s.play(key);
  else warnOnce(`missing anim ${key}`);
  return s;
}
export function play(s: Phaser.GameObjects.Sprite, key: string, ignoreIfPlaying = false): void {
  if (s.scene.anims.exists(key)) s.play(key, ignoreIfPlaying);
}
/** Cover-scale a full-bleed background (design 1280x720). */
export function cover(scene: Phaser.Scene, key: string, depth = 0): Phaser.GameObjects.Image {
  if (!scene.textures.exists(key)) {
    warnOnce('missing background ' + key);
    scene.add.rectangle(W / 2, H / 2, W, H, 0x0a0f2e).setDepth(depth);
    return scene.add.image(W / 2, H / 2, placeholderTex(scene)).setVisible(false);
  }
  const i = scene.add.image(W / 2, H / 2, key).setDepth(depth);
  i.setScale(Math.max(W / i.width, H / i.height));
  return i;
}
/** Scale image so it is `w` wide. */
export const fitW = <T extends Phaser.GameObjects.Image>(i: T, w: number): T => {
  i.setScale(w / i.width);
  return i;
};

/** Browser safe-area insets expressed in game units. Rotated mode maps device edges onto game edges. */
let probe: HTMLDivElement | null = null;
export function safeInsets(
  game: Phaser.Game,
  rotated: boolean,
): { l: number; t: number; r: number; b: number } {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.appendChild(probe);
  }
  const cs = getComputedStyle(probe);
  const d = {
    t: parseFloat(cs.paddingTop) || 0,
    r: parseFloat(cs.paddingRight) || 0,
    b: parseFloat(cs.paddingBottom) || 0,
    l: parseFloat(cs.paddingLeft) || 0,
  };
  const rect = game.canvas.getBoundingClientRect();
  const cssW = rotated ? rect.height : rect.width;
  const u = cssW > 0 ? W / cssW : 1;
  const m = rotated ? { l: d.t, t: d.r, r: d.b, b: d.l } : d;
  return { l: m.l * u, t: m.t * u, r: m.r * u, b: m.b * u };
}

/** Radial vignette texture (transparent centre, coloured edges). Cached by key. */
export function vignette(
  scene: Phaser.Scene,
  key: string,
  color: string,
  strength = 0.85,
): Phaser.GameObjects.Image {
  if (!scene.textures.exists(key)) {
    const c = scene.textures.createCanvas(key, 256, 144);
    if (c) {
      const ctx = c.getContext();
      const g = ctx.createRadialGradient(128, 72, 40, 128, 72, 150);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, color.replace('%A', String(strength)));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 144);
      c.refresh();
    }
  }
  return scene.add.image(W / 2, H / 2, key).setDisplaySize(W, H);
}
