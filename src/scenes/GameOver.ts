import Phaser from 'phaser';
import { BRAND } from '../branding';
import { COLORS, H, W } from '../config';
import { Save } from '../core/Storage';
import { actor } from '../systems/Anims';
import { audio } from '../systems/Audio';
import { Button } from '../ui/Button';
import { countUp } from '../ui/Counter';
import { cover, fitW, fmt, img, initCam, spr, txt } from '../util';

export interface RunResult {
  score: number;
  distance: number;
  coins: number;
  newHigh: boolean;
  rank: number;
}

export class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }
  create(r: RunResult): void {
    initCam(this);
    this.cameras.main.fadeIn(300, 10, 15, 46);
    cover(this, 'bg_menu');
    this.add.rectangle(W / 2, H / 2, W, H, COLORS.navy, 0.35);
    fitW(img(this, W / 2, 62, 'logos', 'logo_compact'), 330);
    const cx = W / 2,
      cy = 388;
    const p = img(this, cx, cy, 'ui_panels', 'gameover_panel');
    p.setScale(700 / p.width);
    fitW(img(this, cx, cy - 232, 'banners', 'game_over'), 520);
    // stat box with 3 rows (icons are baked into the art)
    const sb = img(this, cx, 300, 'ui_panels', 'stat_box');
    sb.setDisplaySize(450, 200);
    const rows = [
      ['DISTANCE', r.distance, ' m'],
      ['COINS COLLECTED', r.coins, ''],
      ['SCORE', r.score, ''],
    ] as const;
    rows.forEach(([label, v, suf], i) => {
      const y = 300 - 66 + i * 66;
      txt(this, cx - 110, y, label, { size: 24, font: 'label', origin: [0, 0.5], sw: 3 });
      const t = txt(this, cx + 205, y, '0' + suf, { size: 30, color: '#ffd21f', origin: [1, 0.5] });
      countUp(this, t, v, 900, suf, 250 + i * 250);
    });
    const rb = img(this, cx, 474, 'ui_panels', 'highscore_ribbon');
    rb.setScale(290 / rb.width);
    txt(this, cx, 462, 'HIGH SCORE', { size: 22, font: 'label', sw: 3 });
    txt(this, cx, 494, fmt(Save.data.highScore), { size: 34, color: '#ffd21f' });
    // buttons
    const by = 584;
    new Button(this, cx - 235, by, {
      sheet: 'ui_menu',
      frame: 'mainmenu',
      w: 210,
      h: 70,
      label: 'MAIN MENU',
      labelSize: 20,
      labelDx: 18,
      onClick: () => this.menu(),
    });
    new Button(this, cx, by, {
      sheet: 'ui_menu',
      frame: 'resume',
      w: 240,
      h: 78,
      label: 'RESTART',
      labelSize: 26,
      labelDx: 26,
      onClick: () => this.restart(),
    });
    const hs = new Button(this, cx + 235, by, {
      sheet: 'ui_menu',
      frame: 'shop',
      w: 210,
      h: 70,
      label: 'HIGHSCORES',
      labelSize: 18,
      labelDx: 24,
      onClick: () => this.scene.start('HighScores'),
    });
    const disc = this.add.circle(cx + 235 - 78, by, 17, 0xf3a712);
    const tr = img(this, disc.x, by, 'icons', 'trophy');
    tr.setScale(30 / tr.width);
    void hs;
    // share on X
    const sh = this.add.graphics();
    sh.fillStyle(0x0a0f2e, 0.85)
      .fillRoundedRect(cx - 110, 636, 220, 40, 20)
      .lineStyle(2, COLORS.cyan, 1)
      .strokeRoundedRect(cx - 110, 636, 220, 40, 20);
    const shT = txt(this, cx, 656, 'SHARE ON X', { size: 20, font: 'label' });
    const zone = this.add.zone(cx, 656, 220, 44).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.share(r));
    void shT;
    // characters
    const d = actor(this, 185, 612, 'mascot.defeated', 2.0);
    d.once('animationcomplete', () => {
      d.anims.stop();
    });
    spr(this, 185, 395, 'fx_combat', 'dizzy').setScale(1.1).setOrigin(0.5, 0.5);
    actor(this, 1040, 600, 'goblin.taunt', 1.35);
    actor(this, 1170, 604, 'bear.taunt', 1.35);
    img(this, 1150, 618, 'pickups', 'piles_02').setScale(1.25).setDepth(5);
    if (r.newHigh) {
      const nb = fitW(img(this, cx, 118, 'banners', 'new_high_score'), 400).setDepth(10);
      this.tweens.add({ targets: nb, scale: nb.scale * 1.08, yoyo: true, repeat: -1, duration: 500 });
      audio.play('victory');
      for (let i = 0; i < 7; i++)
        this.time.delayedCall(i * 260, () => {
          const c = spr(
            this,
            140 + Math.random() * 1000,
            200 + Math.random() * 120,
            'fx_status',
            'confetti',
          ).setScale(1.3);
          c.once('animationcomplete', () => c.destroy());
        });
    } else audio.play('gameover');
    audio.stopMusic();
    this.input.keyboard?.on('keydown-ENTER', () => this.restart());
    this.input.keyboard?.on('keydown-SPACE', () => this.restart());
    this.input.keyboard?.on('keydown-ESC', () => this.menu());
  }
  private restart(): void {
    audio.play('tap');
    this.scene.start('Game');
  }
  private menu(): void {
    audio.play('back');
    this.scene.start('Menu');
  }
  private share(r: RunResult): void {
    const text = `I just ran ${fmt(r.distance)} m and scored ${fmt(r.score)} in ${BRAND.title}! Can you beat me?`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&hashtags=${encodeURIComponent(BRAND.shareHashtags)}${BRAND.shareUrl ? '&url=' + encodeURIComponent(BRAND.shareUrl) : ''}`;
    try {
      window.open(url, '_blank', 'noopener');
    } catch {
      /* popup blocked */
    }
  }
}
