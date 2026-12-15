import Phaser from 'phaser';
import { H, W } from '../config';
import { app } from '../core/App';
import { Save } from '../core/Storage';
import { audio } from '../systems/Audio';
import { blanker, closeButton, dimmer, panel } from '../ui/Panel';
import { img, initCam, setFrame, txt } from '../util';
import type { Settings as S } from '../types';

type BoolKey = 'sound' | 'music' | 'vibration' | 'fullscreen' | 'reduceFx' | 'swapButtons';
const ROWS: [BoolKey, string][] = [
  ['sound', 'SOUND'],
  ['music', 'MUSIC'],
  ['vibration', 'VIBRATION'],
  ['fullscreen', 'FULLSCREEN'],
  ['reduceFx', 'REDUCE EFFECTS'],
  ['swapButtons', 'SWAP BUTTON SIDES'],
];

export class SettingsScene extends Phaser.Scene {
  private from = 'Menu';
  constructor() {
    super('Settings');
  }
  create(d: { from?: string }): void {
    this.from = d?.from ?? 'Menu';
    initCam(this);
    dimmer(this, 0.7);
    const cx = W / 2,
      cy = H / 2,
      s = 2.0;
    panel(this, cx, cy, 'ui_panels', 'settings_panel', 464 * s);
    blanker(this, cx, cy + 26, 828, 540);
    txt(this, cx, cy - 292 + 10, 'SETTINGS', { size: 34, color: '#ffd21f' });
    closeButton(this, cx + 416, cy - 276, 80, () => this.close());
    this.input.keyboard?.on('keydown-ESC', () => this.close());
    const y0 = cy - 215,
      dy = 55;
    // player name
    txt(this, cx - 370, y0, 'PLAYER NAME', { size: 28, font: 'label', origin: [0, 0.5] });
    const nm = txt(this, cx + 20, y0, Save.data.name, { size: 26, color: '#35d8ff' });
    const edit = txt(this, cx + 330, y0, 'EDIT', {
      size: 22,
      color: '#ffd21f',
      origin: [1, 0.5],
    }).setInteractive({ useHandCursor: true });
    edit.on('pointerup', () => {
      audio.play('tap');
      try {
        const v = window.prompt('Player name (max 14 chars)', Save.data.name);
        if (v && v.trim()) {
          Save.data.name = v.trim().slice(0, 14);
          Save.commit();
          nm.setText(Save.data.name);
        }
      } catch {
        /* prompt blocked */
      }
    });
    ROWS.forEach(([k, label], i) => {
      const y = y0 + (i + 1) * dy;
      txt(this, cx - 370, y, label, { size: 28, font: 'label', origin: [0, 0.5] });
      const t = img(this, cx + 320, y, 'ui_panels', Save.settings[k] ? 'toggle_on' : 'toggle_off');
      t.setScale(0.75);
      const z = this.add.zone(cx + 320, y, 150, 56).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => {
        const st = Save.settings;
        st[k] = !st[k];
        Save.commit();
        audio.applyVolumes();
        audio.play('tap');
        setFrame(t, this, 'ui_panels', st[k] ? 'toggle_on' : 'toggle_off');
        if (k === 'fullscreen') {
          if (st[k]) void app.fullscreen.enter();
          else void app.fullscreen.exit();
        }
        if (k === 'vibration' && st[k]) navigator.vibrate?.(40);
      });
    });
    this.slider(cx, y0 + 7 * dy, 'SOUND VOLUME', 'sfxVol');
    this.slider(cx, y0 + 8 * dy, 'MUSIC VOLUME', 'musicVol');
    txt(this, cx, cy + 300 - 12, 'F = fullscreen   M = mute   P / Esc = pause', {
      size: 18,
      font: 'label',
      color: '#8fa0ff',
    });
  }
  private slider(cx: number, y: number, label: string, key: 'sfxVol' | 'musicVol'): void {
    txt(this, cx - 370, y, label, { size: 28, font: 'label', origin: [0, 0.5] });
    const x0 = cx - 40,
      w = 380;
    const g = this.add.graphics();
    const knob = this.add.circle(0, y, 17, 0xffd21f).setStrokeStyle(4, 0xffffff);
    const val = txt(this, cx + 380, y, '', { size: 20, font: 'label', origin: [1, 0.5] });
    const draw = () => {
      const v = (Save.settings as S)[key];
      g.clear()
        .fillStyle(0x0a0f2e, 1)
        .fillRoundedRect(x0, y - 8, w, 16, 8)
        .fillStyle(0x35d8ff, 1)
        .fillRoundedRect(x0, y - 8, Math.max(8, w * v), 16, 8);
      knob.x = x0 + w * v;
      val.setText(Math.round(v * 100) + '%');
    };
    draw();
    const set = (px: number) => {
      (Save.settings as S)[key] = Math.min(1, Math.max(0, (px - x0) / w));
      audio.applyVolumes();
      draw();
    };
    const z = this.add
      .zone(x0 + w / 2, y, w + 50, 56)
      .setInteractive({ useHandCursor: true, draggable: false });
    z.on('pointerdown', (p: Phaser.Input.Pointer) => set(p.worldX));
    z.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.isDown) set(p.worldX);
    });
    z.on('pointerup', () => {
      Save.commit();
      audio.play('tap');
    });
  }
  private close(): void {
    audio.play('back');
    Save.commit();
    this.scene.stop();
    if (this.scene.isPaused(this.from)) this.scene.resume(this.from);
  }
}
