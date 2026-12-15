import Phaser from 'phaser';
import { fmt } from '../util';

/** Count a text object up to `to` over `ms`. */
export function countUp(
  scene: Phaser.Scene,
  t: Phaser.GameObjects.Text,
  to: number,
  ms = 900,
  suffix = '',
  delay = 0,
): void {
  scene.tweens.addCounter({
    from: 0,
    to,
    duration: ms,
    delay,
    ease: 'Cubic.easeOut',
    onUpdate: (tw) => t.setText(fmt(tw.getValue() ?? 0) + suffix),
    onComplete: () => t.setText(fmt(to) + suffix),
  });
}
