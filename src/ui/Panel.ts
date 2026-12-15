import Phaser from 'phaser';
import { COLORS, H, W } from '../config';
import { audio } from '../systems/Audio';
import { img, txt } from '../util';
import { Button } from './Button';

/** Dimmed backdrop that swallows clicks behind a modal. */
export function dimmer(scene: Phaser.Scene, alpha = 0.6): Phaser.GameObjects.Rectangle {
  const r = scene.add.rectangle(W / 2, H / 2, W, H, COLORS.navy, alpha).setInteractive();
  return r;
}
/** Panel image fitted to width `w` centred at (x,y). */
export function panel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  sheet: string,
  frame: string,
  w: number,
): Phaser.GameObjects.Image {
  const p = img(scene, x, y, sheet, frame);
  p.setScale(w / p.width);
  return p;
}
export function closeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size: number,
  onClick: () => void,
): Button {
  return new Button(scene, x, y, {
    sheet: 'ui_panels',
    frame: 'close_btn',
    w: size,
    h: size,
    onClick,
    sound: 'back',
    hit: [size * 1.6, size * 1.6],
  });
}
/** Dark inner plate drawn over the baked (blank) rows of an art panel so we can lay out our own content. */
export function blanker(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(0x121a52, 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, 18);
  g.lineStyle(3, 0x35d8ff, 0.5).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 18);
  return g;
}
export function comingSoon(scene: Phaser.Scene, x: number, y: number, sub = ''): Phaser.GameObjects.Text[] {
  const a = txt(scene, x, y, 'COMING SOON', { size: 40, color: '#ffd21f' });
  const b = txt(scene, x, y + 52, sub, { size: 24, font: 'label', color: '#cfe8ff' });
  return [a, b];
}
export const tapSound = (): void => audio.play('tap');
