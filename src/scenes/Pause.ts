import Phaser from 'phaser';
import { H, W } from '../config';
import { app } from '../core/App';
import { controls } from '../core/InputManager';
import { Save } from '../core/Storage';
import { actor } from '../systems/Anims';
import { audio } from '../systems/Audio';
import { Button, navButton } from '../ui/Button';
import { fitW, img, initCam, txt } from '../util';

const ROW: Record<string, string> = {
  ghost: 'float',
  goblin: 'run',
  bear: 'run',
  phantom: 'run',
  mine: 'roll',
};

export class Pause extends Phaser.Scene {
  private ui!: Phaser.GameObjects.Container;
  private counting = false;
  constructor() {
    super('Pause');
  }
  create(d: { enemies?: string[] }): void {
    initCam(this);
    this.counting = false;
    this.add.rectangle(W / 2, H / 2, W, H, 0x0a0f2e, 0.45);
    const snap = !Save.settings.reduceFx;
    const build = () => this.buildUI(d?.enemies ?? ['goblin', 'bear']);
    if (snap) {
      // snapshot the game camera, blur it, put a navy overlay on top (HUD stays visible in the snapshot)
      try {
        this.game.renderer.snapshot((im) => {
          if (!this.scene.isActive('Pause') || !(im instanceof HTMLImageElement)) return;
          const key = 'pause_snap';
          if (this.textures.exists(key)) this.textures.remove(key);
          const t = this.textures.addImage(key, im);
          if (t) {
            const p = this.add
              .image(W / 2, H / 2, key)
              .setDisplaySize(W, H)
              .setDepth(-2);
            try {
              (p as any).postFX?.addBlur(0, 2, 2, 1.6, 0xffffff, 6);
            } catch {
              /* canvas renderer */
            }
            this.add.rectangle(W / 2, H / 2, W, H, 0x0a0f2e, 0.45).setDepth(-1);
          }
        });
      } catch {
        /* ignore */
      }
      this.time.delayedCall(60, build); // build UI after the snapshot frame so it is not baked into the blur
    } else build();
    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-P', () => this.resume());
    this.events.on('resume', () => this.ui?.setVisible(true));
    this.events.once('shutdown', () => {
      if (this.textures.exists('pause_snap')) this.textures.remove('pause_snap');
    });
  }
  private buildUI(enemies: string[]): void {
    const cx = W / 2,
      cy = 372;
    const c = this.add.container(0, 0);
    const pan = img(this, cx, cy, 'ui_panels', 'pause_panel');
    pan.setScale(680 / pan.width);
    const bn = fitW(img(this, cx, cy - 98, 'banners', 'game_paused'), 360);
    const mk = (y: number, frame: string, label: string, fn: () => void, w = 320, h = 66) =>
      new Button(this, cx, y, {
        sheet: 'ui_menu',
        frame,
        w,
        h,
        label,
        labelSize: 30,
        labelDx: 34,
        onClick: fn,
      });
    const b1 = mk(cy - 28, 'resume', 'RESUME', () => this.resume());
    const b2 = mk(cy + 44, 'restart', 'RESTART', () => this.restart());
    const b3 = mk(cy + 116, 'mainmenu', 'MAIN MENU', () => this.menu());
    const sz = 72,
      ry = cy + 188;
    const snd = navButton(
      this,
      cx - 100,
      ry,
      Save.settings.sound ? 'nav_sound_on' : 'nav_sound_off',
      'SOUND',
      sz,
      () => {
        Save.settings.sound = !Save.settings.sound;
        Save.commit();
        audio.applyVolumes();
        snd.setIcon(Save.settings.sound ? 'nav_sound_on' : 'nav_sound_off');
      },
    );
    const mus = navButton(
      this,
      cx,
      ry,
      Save.settings.music ? 'nav_music_on' : 'nav_music_off',
      'MUSIC',
      sz,
      () => {
        Save.settings.music = !Save.settings.music;
        Save.commit();
        audio.applyVolumes();
        mus.setIcon(Save.settings.music ? 'nav_music_on' : 'nav_music_off');
      },
    );
    const gear = navButton(this, cx + 100, ry, 'nav_gear', 'SETTINGS', sz, () => {
      this.scene.launch('Settings', { from: 'Pause' });
      this.scene.pause();
    });
    const fs = new Button(this, cx + 190, ry, { sheet: 'ui_menu', frame: 'back', w: 1, h: 1 });
    fs.destroy();
    const fsT = txt(this, cx + 195, ry, '⛶', { size: 40 }).setInteractive({ useHandCursor: true });
    fsT.on('pointerup', () => {
      audio.play('tap');
      app.fullscreen.toggle();
    });
    // frozen characters
    const m = actor(this, 200, 590, 'mascot.idle', 1.6);
    const es = enemies
      .slice(0, 2)
      .map((k, i) => actor(this, 1090 + i * 130, k === 'ghost' ? 430 : 580, `${k}.${ROW[k] ?? 'run'}`, 1.15));
    es.forEach((e) => e.anims.pause());
    c.add([pan, bn, b1, b2, b3, snd, mus, gear, fsT, m, ...es]);
    this.ui = c;
  }
  private resume(): void {
    if (this.counting || !this.ui) return;
    this.counting = true;
    audio.play('tap');
    this.ui.setVisible(false);
    let n = 3;
    const t = txt(this, W / 2, H / 2, '3', { size: 190, color: '#ffd21f', sw: 12 });
    const tick = () => {
      t.setText(String(n)).setScale(1.5).setAlpha(1);
      audio.play('ready');
      this.tweens.add({ targets: t, scale: 0.9, alpha: 0.5, duration: 900 });
      if (n-- === 0) return;
    };
    tick();
    this.time.addEvent({
      delay: 1000,
      repeat: 2,
      callback: () => {
        if (n === 0) {
          t.destroy();
          controls.reset();
          this.scene.stop();
          this.scene.resume('Game');
          return;
        }
        tick();
      },
    });
  }
  private restart(): void {
    audio.play('tap');
    this.scene.stop('UI');
    this.scene.stop('Game');
    this.scene.stop();
    this.scene.start('Game');
  }
  private menu(): void {
    audio.play('back');
    this.scene.stop('UI');
    this.scene.stop('Game');
    this.scene.start('Menu');
  }
}
