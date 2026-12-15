import Phaser from 'phaser';
import { texFor, warnOnce } from '../util';

/** Sprite pool: nothing is created or destroyed at runtime after warm-up. */
export class SpritePool {
  private free: Phaser.GameObjects.Sprite[] = [];
  constructor(private scene: Phaser.Scene) {}
  get(sheet: string, frame: string, x = 0, y = 0): Phaser.GameObjects.Sprite {
    const k = texFor(this.scene, sheet, frame) ?? '__ph';
    if (k === '__ph') warnOnce(`pool: missing ${sheet}/${frame}`);
    let s = this.free.pop();
    if (!s) s = this.scene.add.sprite(x, y, k, k === '__ph' ? undefined : frame);
    else {
      s.anims.stop();
      s.setTexture(k, k === '__ph' ? undefined : frame);
    }
    s.setPosition(x, y)
      .setActive(true)
      .setVisible(true)
      .setAlpha(1)
      .setScale(1)
      .setRotation(0)
      .setOrigin(0.5, 0.5)
      .clearTint()
      .setFlip(false, false)
      .setBlendMode(Phaser.BlendModes.NORMAL);
    return s;
  }
  release(s: Phaser.GameObjects.Sprite): void {
    if (!s.active && !s.visible) return;
    s.anims.stop();
    s.setActive(false).setVisible(false);
    this.free.push(s);
  }
}
