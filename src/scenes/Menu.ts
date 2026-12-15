import Phaser from 'phaser';
import { CFG, H, LAYOUT, W } from '../config';
import { app } from '../core/App';
import { controls } from '../core/InputManager';
import { showInAppBanner, showIosTip } from '../core/InAppBrowser';
import { levelFromXp, Save } from '../core/Storage';
import { actor } from '../systems/Anims';
import { audio } from '../systems/Audio';
import { Button, navButton } from '../ui/Button';
import { cover, fitW, fmt, img, initCam, safeInsets, spr, txt, vignette } from '../util';
import { dailyAvailable } from './Modals';

export class Menu extends Phaser.Scene {
  private coinTxt!: Phaser.GameObjects.Text;
  private gemTxt!: Phaser.GameObjects.Text;
  private navSound!: Button;
  private navMusic!: Button;
  private navGift!: Button;
  private hero!: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
  private ring!: Phaser.GameObjects.Graphics;
  private ringT = 0;
  private busy = false;
  constructor() {
    super('Menu');
  }

  create(): void {
    initCam(this);
    this.cameras.main.fadeIn(250, 10, 15, 46);
    this.busy = false;
    cover(this, 'bg_menu');
    vignette(this, 'vig_dark', 'rgba(4,6,28,%A)', 0.7);
    const ins = safeInsets(this.game, app.orient.rotated);
    const L = Math.max(CFG.hud.safeMin, ins.l),
      R = Math.max(CFG.hud.safeMin, ins.r),
      T = Math.max(CFG.hud.safeMin - 8, ins.t),
      B = Math.max(CFG.hud.safeMin, ins.b);

    // floating coins
    for (let i = 0; i < 6; i++) {
      const c = spr(this, 0, 0, 'pickups', 'coin').setScale(0.5).setAlpha(0.9);
      const x = i < 3 ? 380 + i * 70 + Math.random() * 40 : 860 + (i - 3) * 90,
        y = 210 + Math.random() * 360;
      c.setPosition(x, y);
      this.tweens.add({
        targets: c,
        y: y - 30 - Math.random() * 30,
        x: x + (Math.random() * 40 - 20),
        duration: 2200 + Math.random() * 1500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    // logo
    const lg = fitW(img(this, LAYOUT.logo.x, LAYOUT.logo.y, 'logos', 'logo_full'), 640 * LAYOUT.logo.scale);
    this.tweens.add({
      targets: lg,
      y: lg.y + 6,
      yoyo: true,
      repeat: -1,
      duration: 1800,
      ease: 'Sine.easeInOut',
    });

    this.buildHero();
    this.buildEnemies();

    const b = LAYOUT.buttons;
    new Button(this, 640, b.play.y, {
      sheet: 'ui_menu',
      frame: 'play',
      w: b.play.w,
      h: b.play.h,
      label: 'PLAY',
      labelSize: 46,
      labelDx: 36,
      pulse: true,
      onClick: () => this.play(),
    });
    new Button(this, 640, b.modes.y, {
      sheet: 'ui_menu',
      frame: 'modes',
      w: b.modes.w,
      h: b.modes.h,
      label: 'GAME MODES',
      labelSize: 25,
      labelDx: 34,
      onClick: () => this.modal('modes'),
    });
    new Button(this, 640, b.chars.y, {
      sheet: 'ui_menu',
      frame: 'characters',
      w: b.chars.w,
      h: b.chars.h,
      label: 'CHARACTERS',
      labelSize: 25,
      labelDx: 34,
      onClick: () => this.modal('characters'),
    });
    new Button(this, 640, b.shop.y, {
      sheet: 'ui_menu',
      frame: 'shop',
      w: b.shop.w,
      h: b.shop.h,
      label: 'SHOP',
      labelSize: 28,
      labelDx: 34,
      onClick: () => this.modal('shop'),
    });

    // nav row of 6
    const n = LAYOUT.nav;
    const total = 6 * n.size + 5 * n.gap;
    const x0 = W / 2 - total / 2 + n.size / 2;
    const nx = (i: number) => x0 + i * (n.size + n.gap);
    const ny = Math.min(n.y, H - B - n.size / 2);
    navButton(this, nx(0), ny, 'nav_trophy', 'HIGHSCORES', n.size, () => this.go('HighScores'));
    navButton(this, nx(1), ny, 'nav_target', 'MISSIONS', n.size, () => this.modal('missions'));
    this.navGift = navButton(
      this,
      nx(2),
      ny,
      dailyAvailable() ? 'nav_gift_notify' : 'nav_gift',
      'REWARDS',
      n.size,
      () => this.modal('rewards'),
    );
    navButton(this, nx(3), ny, 'nav_gear', 'SETTINGS', n.size, () => this.modal('settings'));
    this.navSound = navButton(
      this,
      nx(4),
      ny,
      Save.settings.sound ? 'nav_sound_on' : 'nav_sound_off',
      'SOUND',
      n.size,
      () => {
        Save.settings.sound = !Save.settings.sound;
        Save.commit();
        audio.applyVolumes();
        this.sync();
      },
    );
    this.navMusic = navButton(
      this,
      nx(5),
      ny,
      Save.settings.music ? 'nav_music_on' : 'nav_music_off',
      'MUSIC',
      n.size,
      () => {
        Save.settings.music = !Save.settings.music;
        Save.commit();
        audio.applyVolumes();
        this.sync();
      },
    );

    this.buildProfile(L, T);
    this.buildCurrency(W - R, T);

    this.input.keyboard?.on('keydown-ENTER', () => this.play());
    this.input.keyboard?.on('keydown-SPACE', () => this.play());
    controls.onPause = () => undefined;
    audio.playMusic('menu');
    this.events.on('resume', () => this.sync());
    this.scale.on('resize', () => undefined);
    showInAppBanner();
    showIosTip();
    void this.tweens;
    void CFG;
  }

  private sync(): void {
    this.navSound.setIcon(Save.settings.sound ? 'nav_sound_on' : 'nav_sound_off');
    this.navMusic.setIcon(Save.settings.music ? 'nav_music_on' : 'nav_music_off');
    this.navGift.setIcon(dailyAvailable() ? 'nav_gift_notify' : 'nav_gift');
    this.coinTxt.setText(fmt(Save.data.coins));
    this.gemTxt.setText(fmt(Save.data.gems));
  }
  private play(): void {
    if (this.busy) return;
    this.busy = true;
    audio.play('go');
    this.cameras.main.fadeOut(200, 10, 15, 46);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      audio.stopMusic();
      this.scene.start('Game');
    });
  }
  private go(key: string): void {
    this.scene.start(key);
  }
  private modal(kind: string): void {
    if (kind === 'settings') this.scene.launch('Settings', { from: 'Menu' });
    else this.scene.launch('Modal', { kind });
    this.scene.pause();
  }

  private buildHero(): void {
    const fx = 255,
      fy = 585;
    this.ring = this.add.graphics();
    if (app.hasHero && this.textures.exists('mascot_hero')) {
      const h = this.add.image(fx, fy, 'mascot_hero').setOrigin(0.5, 1);
      h.setScale(Math.min(430 / h.width, 470 / h.height));
      this.hero = h;
    } else {
      this.hero = actor(this, fx, fy, 'mascot.idle', 2.4);
    }
    this.tweens.add({
      targets: this.hero,
      y: fy - 8,
      yoyo: true,
      repeat: -1,
      duration: 1100,
      ease: 'Sine.easeInOut',
    });
    this.hero.setInteractive({ useHandCursor: true });
    this.hero.on('pointerup', () => {
      audio.play('punch');
      if (this.hero instanceof Phaser.GameObjects.Sprite && this.anims.exists('mascot.punch')) {
        const hs = this.hero;
        hs.play('mascot.punch');
        hs.once('animationcomplete', () => hs.play('mascot.idle'));
      }
      const f = spr(this, fx + 190, fy - 190, 'fx_combat', 'impact')
        .setScale(1.2)
        .setDepth(20);
      f.once('animationcomplete', () => f.destroy());
    });
  }
  update(_t: number, dtMs: number): void {
    this.ringT += dtMs / 1000;
    const g = this.ring;
    const p = 0.5 + 0.5 * Math.sin(this.ringT * 2.4);
    g.clear();
    g.fillStyle(0x35d8ff, 0.1 + 0.1 * p).fillEllipse(255, 592, 430, 62);
    g.lineStyle(10, 0x35d8ff, 0.25 + 0.2 * p).strokeEllipse(255, 592, 430 + 8 * p, 62 + 4 * p);
    g.lineStyle(4, 0xbff6ff, 0.9).strokeEllipse(255, 592, 430, 62);
  }
  private buildEnemies(): void {
    actor(this, 868, 428, 'ghost.float', 1.1);
    const gb = actor(this, 968, 536, 'goblin.taunt', 1.2);
    const br = actor(this, 1168, 540, 'bear.taunt', 1.15);
    this.add.image(1128, 566, 'pickups', 'piles_01').setScale(1.1);
    this.time.addEvent({
      delay: 3200,
      loop: true,
      callback: () => {
        for (const s of [gb, br]) {
          const p = spr(this, s.x - 30 + Math.random() * 60, s.y - 20, 'fx_combat', 'poof')
            .setScale(0.9)
            .setDepth(s.depth + 1);
          p.once('animationcomplete', () => p.destroy());
        }
      },
    });
  }
  private buildProfile(L: number, T: number): void {
    const P = LAYOUT.profile;
    const c = this.add.container(L, T + 4).setScale(P.scale);
    const av = img(this, P.avatar.x, P.avatar.y, 'avatars', 'avatar_player');
    av.setScale(P.avatar.size / av.width);
    const fr = img(this, 0, 0, 'ui_menu', 'profile_frame').setOrigin(0, 0);
    const lv = levelFromXp(Save.data.xp);
    const name = txt(this, P.name.x, P.name.y, Save.data.name, {
      size: 52,
      font: 'label',
      origin: [0, 0.5],
      sw: 4,
    });
    const lvl = txt(this, P.lvl.x, P.lvl.y, 'Lv. ' + lv.level, {
      size: 44,
      font: 'label',
      color: '#ffd21f',
      origin: [0, 0.5],
      sw: 4,
    });
    const g = this.add.graphics();
    g.fillStyle(0x1a1450, 1).fillRoundedRect(P.bar.x, P.bar.y, P.bar.w, P.bar.h, 14);
    g.fillStyle(0xb04bff, 1).fillRoundedRect(
      P.bar.x + 2,
      P.bar.y + 2,
      Math.max(8, (P.bar.w - 4) * (lv.cur / lv.need)),
      P.bar.h - 4,
      12,
    );
    c.add([av, fr, g, name, lvl]);
  }
  private buildCurrency(R: number, T: number): void {
    const C = LAYOUT.currency;
    const w = 196;
    const mk = (xRight: number, frame: string, v: number) => {
      const im = img(this, xRight, T + 6, 'ui_menu', frame).setOrigin(1, 0);
      im.setScale(w / im.width);
      const t = txt(this, xRight - w * 0.5, T + 6 + im.displayHeight * 0.5, fmt(v), {
        size: 26,
        font: 'title',
      });
      const z = this.add
        .zone(xRight - w * 0.1, T + 6 + im.displayHeight / 2, 70, 70)
        .setInteractive({ useHandCursor: true });
      z.on('pointerup', () => {
        audio.play('tap');
        this.modal('shop');
      }); // baked "+" button -> Shop placeholder
      return t;
    };
    this.gemTxt = mk(R, 'currency_gem', Save.data.gems);
    this.coinTxt = mk(R - w - 14, 'currency_coin', Save.data.coins);
    void C;
  }
}
