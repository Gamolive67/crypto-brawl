import Phaser from 'phaser';
import { audio } from '../systems/Audio';
import { img, setFrame, txt } from '../util';

export interface BtnOpts {
  sheet: string;
  frame: string;
  w: number;
  h: number;
  label?: string;
  labelSize?: number;
  labelColor?: string;
  labelDy?: number;
  labelDx?: number;
  onClick?: () => void;
  hit?: [number, number];
  sound?: 'tap' | 'back';
  pulse?: boolean;
  labelFont?: 'title' | 'label';
  scaleMode?: 'stretch' | 'uniform';
}
/** Atlas button: swaps to the "_pressed" frame + scale 0.96 while held, "_disabled" when disabled. Label is drawn in code. */
export class Button extends Phaser.GameObjects.Container {
  private pic: Phaser.GameObjects.Image;
  private text?: Phaser.GameObjects.Text;
  private has: { p: boolean; d: boolean };
  enabled = true;
  private baseScale = 1;
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private o: BtnOpts,
  ) {
    super(scene, x, y);
    const tm = scene.textures.exists(o.sheet) ? scene.textures.get(o.sheet) : null;
    const hasN = !!tm?.has(o.frame + '_normal');
    this.has = { p: !!tm?.has(o.frame + '_pressed'), d: !!tm?.has(o.frame + '_disabled') };
    this.pic = img(scene, 0, 0, o.sheet, hasN ? o.frame + '_normal' : o.frame);
    if (o.scaleMode === 'uniform') {
      const s = Math.min(o.w / this.pic.width, o.h / this.pic.height);
      this.pic.setScale(s);
    } else this.pic.setDisplaySize(o.w, o.h);
    this.add(this.pic);
    if (o.label) {
      this.text = txt(scene, o.labelDx ?? 0, o.labelDy ?? 0, o.label, {
        size: o.labelSize ?? 30,
        color: o.labelColor,
        font: o.labelFont ?? 'title',
      });
      this.add(this.text);
    }
    this.setSize(o.hit?.[0] ?? o.w, o.hit?.[1] ?? o.h);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerdown', () => {
      if (!this.enabled) return;
      this.look(true);
    });
    this.on('pointerout', () => this.look(false));
    this.on('pointerup', () => {
      if (!this.enabled) return;
      const was = this.isLook;
      this.look(false);
      if (!was) return;
      audio.play(o.sound ?? 'tap');
      o.onClick?.();
    });
    if (o.pulse)
      scene.tweens.add({
        targets: this,
        scaleX: 1.04,
        scaleY: 1.04,
        duration: 700,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    scene.add.existing(this);
  }
  private isLook = false;
  private look(pressed: boolean): void {
    this.isLook = pressed;
    const base = this.o.frame;
    const tm = this.scene.textures.get(this.o.sheet);
    const name =
      pressed && this.has.p ? base + '_pressed' : tm.has(base + '_normal') ? base + '_normal' : base;
    setFrame(this.pic, this.scene, this.o.sheet, name);
    this.baseScale = pressed ? 0.96 : 1;
    if (!this.o.pulse) this.setScale(this.baseScale);
  }
  setEnabled(v: boolean): this {
    this.enabled = v;
    const base = this.o.frame;
    const tm = this.scene.textures.get(this.o.sheet);
    if (this.has.d || tm.has(base + '_normal'))
      setFrame(
        this.pic,
        this.scene,
        this.o.sheet,
        v
          ? tm.has(base + '_normal')
            ? base + '_normal'
            : base
          : this.has.d
            ? base + '_disabled'
            : base + '_normal',
      );
    this.setAlpha(v ? 1 : 0.7);
    return this;
  }
  setLabel(s: string): this {
    this.text?.setText(s);
    return this;
  }
  setIcon(frame: string): this {
    this.o.frame = frame;
    setFrame(this.pic, this.scene, this.o.sheet, frame);
    return this;
  }
}
/** Square nav button (icon art + blank label strip at the bottom; the label is drawn in code). */
export function navButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  frame: string,
  label: string,
  size: number,
  onClick: () => void,
): Button {
  return new Button(scene, x, y, {
    sheet: 'ui_menu',
    frame,
    w: size,
    h: size * 1.03,
    label,
    labelSize: Math.round(size * 0.15),
    labelFont: 'label',
    labelDy: size * 0.33,
    onClick,
    scaleMode: 'uniform',
  });
}
