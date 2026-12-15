import Phaser from 'phaser';
import { W } from '../config';
import { img, txt } from '../util';

/** Small stack of "toast_frame" pills ("+100", "SHIELD!") that slide in, hold, and fade. */
export class Toast {
  private slots: { c: Phaser.GameObjects.Container; t: Phaser.GameObjects.Text; busy: boolean }[] = [];
  constructor(
    scene: Phaser.Scene,
    private baseY = 190,
    depth = 60,
  ) {
    for (let i = 0; i < 3; i++) {
      const bg = img(scene, 0, 0, 'ui_hud', 'toast_frame');
      bg.setDisplaySize(250, 76);
      const t = txt(scene, 0, 0, '', { size: 28, color: '#ffd21f' });
      const c = scene.add
        .container(W / 2, baseY, [bg, t])
        .setDepth(depth)
        .setVisible(false);
      this.slots.push({ c, t, busy: false });
    }
  }
  show(scene: Phaser.Scene, text: string, color = '#ffd21f'): void {
    const s = this.slots.find((x) => !x.busy) ?? this.slots[0];
    s.busy = true;
    s.t.setText(text).setColor(color);
    const idx = this.slots.indexOf(s);
    s.c
      .setVisible(true)
      .setAlpha(0)
      .setScale(0.7)
      .setPosition(W / 2, this.baseY + idx * 6);
    scene.tweens.killTweensOf(s.c);
    scene.tweens.add({
      targets: s.c,
      alpha: 1,
      scale: 1,
      y: this.baseY,
      duration: 160,
      ease: 'Back.easeOut',
    });
    scene.tweens.add({
      targets: s.c,
      alpha: 0,
      y: this.baseY - 30,
      delay: 900,
      duration: 300,
      onComplete: () => {
        s.busy = false;
        s.c.setVisible(false);
      },
    });
  }
}
