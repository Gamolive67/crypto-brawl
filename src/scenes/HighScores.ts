import Phaser from 'phaser';
import { COLORS, H, W } from '../config';
import { Save } from '../core/Storage';
import { actor } from '../systems/Anims';
import { audio } from '../systems/Audio';
import { leaderboard, type LbEntry, type Scope } from '../services/LeaderboardService';
import { Button } from '../ui/Button';
import { comingSoon } from '../ui/Panel';
import { cover, fitW, fmt, img, initCam, txt } from '../util';

const PER = 5;
const TABS: [Scope, string, string, string][] = [
  ['global', 'tab_global_selected', 'tab_global_selected', 'GLOBAL'],
  ['friends', 'tab_friends', 'tab_friends', 'FRIENDS'],
  ['me', 'tab_me', 'tab_me', 'MY SCORE'],
];
const FR = { cx: 560, cy: 468, w: 640, top: 0 };

export class HighScores extends Phaser.Scene {
  private scope: Scope = 'me';
  private rows!: Phaser.GameObjects.Container;
  private page = 0;
  private entries: LbEntry[] = [];
  private tabImgs: Phaser.GameObjects.Image[] = [];
  constructor() {
    super('HighScores');
  }
  create(): void {
    initCam(this);
    cover(this, 'bg_menu');
    this.add.rectangle(W / 2, H / 2, W, H, COLORS.navy, 0.25);
    fitW(img(this, 110, 50, 'logos', 'logo_compact'), 190);
    actor(this, 150, 665, 'mascot.idle', 1.7);
    fitW(img(this, 600, 52, 'banners', 'high_scores'), 400);
    fitW(img(this, 600, 118, 'banners', 'leaderboard'), 260);
    // tabs
    TABS.forEach(([sc, frame, , label], i) => {
      const x = 360 + i * 200,
        y = 176;
      const t = img(this, x, y, 'ui_menu', frame);
      t.setDisplaySize(190, 52);
      txt(this, x + 22, y, label, { size: 18, font: 'title' });
      this.tabImgs.push(t);
      this.add
        .zone(x, y, 190, 56)
        .setInteractive({ useHandCursor: true })
        .on('pointerup', () => {
          audio.play('tap');
          this.setScope(sc);
        });
    });
    const fr = img(this, FR.cx, FR.cy, 'ui_panels', 'leaderboard_frame');
    fr.setScale(FR.w / fr.width);
    FR.top = FR.cy - fr.displayHeight / 2;
    ['#', 'PLAYER', 'DISTANCE', 'COINS', 'SCORE'].forEach((h, i) =>
      txt(this, [412, 500, 620, 705, 790][i], FR.top + 40, h, {
        size: 15,
        font: 'label',
        color: '#2a2a6a',
        sw: 0,
        origin: [i === 1 ? 0 : 0.5, 0.5],
      }),
    );
    this.rows = this.add.container(0, 0);
    // top rewards
    const rp = img(this, 1085, 450, 'ui_panels', 'rewards_panel');
    rp.setScale(300 / rp.width);
    fitW(img(this, 1085, 232, 'banners', 'top_rewards'), 300);
    // paging + buttons
    const pg = (x: number, s: string, d: number) =>
      txt(this, x, 690, s, { size: 34, color: '#ffd21f' })
        .setInteractive({ useHandCursor: true })
        .on('pointerup', () => {
          audio.play('tap');
          this.turn(d);
        });
    pg(500, '◀', -1);
    pg(620, '▶', 1);
    new Button(this, 130, 690, {
      sheet: 'ui_menu',
      frame: 'back',
      w: 190,
      h: 64,
      label: 'BACK',
      labelSize: 24,
      labelDx: 22,
      sound: 'back',
      onClick: () => this.scene.start('Menu'),
    });
    new Button(this, 1130, 690, {
      sheet: 'ui_menu',
      frame: 'play',
      w: 220,
      h: 70,
      label: 'PLAY',
      labelSize: 28,
      labelDx: 24,
      onClick: () => this.scene.start('Game'),
    });
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('Menu'));
    this.setScope('me');
  }
  private setScope(s: Scope): void {
    this.scope = s;
    this.page = 0;
    this.tabImgs.forEach((t, i) => t.setAlpha(TABS[i][0] === s ? 1 : 0.6));
    void leaderboard.getTop(20, s).then((d) => {
      this.entries = d;
      this.render();
    });
  }
  private turn(d: number): void {
    const max = Math.max(0, Math.ceil(this.entries.length / PER) - 1);
    this.page = Math.min(max, Math.max(0, this.page + d));
    this.render();
  }
  private render(): void {
    this.rows.removeAll(true);
    const start = FR.top + 62,
      dy = 52;
    if (!this.entries.length) {
      const msg = this.scope === 'me' ? ['NO RUNS YET', 'Play a run to set your first score!'] : null;
      if (msg) {
        this.rows.add(txt(this, FR.cx, FR.cy, msg[0], { size: 34, color: '#ffd21f' }));
        this.rows.add(txt(this, FR.cx, FR.cy + 46, msg[1], { size: 22, font: 'label' }));
      } else this.rows.add(comingSoon(this, FR.cx, FR.cy - 10, 'Online rankings arrive with the backend'));
      return;
    }
    const latest = Save.data.runs[0];
    this.entries.slice(this.page * PER, this.page * PER + PER).forEach((e, i) => {
      const rank = this.page * PER + i + 1,
        y = start + i * dy + dy / 2;
      const mine = e.isPlayer && latest && e.score === latest.score && e.date === latest.date;
      const frame = mine
        ? 'row_player'
        : rank === 1
          ? 'row_gold'
          : rank === 2
            ? 'row_silver'
            : rank === 3
              ? 'row_bronze'
              : 'row_normal';
      const strip = img(this, FR.cx, y, 'ui_panels', frame);
      strip.setDisplaySize(590, 46);
      this.rows.add(strip);
      if (rank <= 3 && frame !== 'row_player') {
        /* medal is baked into the strip */
      } else this.rows.add(txt(this, 412, y, String(rank), { size: 20 }));
      this.rows.add(this.avatar(e, 470, y));
      this.rows.add(txt(this, 496, y, e.name, { size: 18, font: 'label', origin: [0, 0.5] }));
      this.rows.add(txt(this, 620, y, fmt(e.distance) + ' m', { size: 17 }));
      this.rows.add(txt(this, 705, y, fmt(e.coins), { size: 17 }));
      this.rows.add(txt(this, 790, y, fmt(e.score), { size: 17, color: '#ffd21f' }));
    });
    this.rows.add(
      txt(this, 560, 690, `${this.page + 1} / ${Math.max(1, Math.ceil(this.entries.length / PER))}`, {
        size: 18,
        font: 'label',
      }),
    );
  }
  private avatar(e: LbEntry, x: number, y: number): Phaser.GameObjects.GameObject {
    if (e.avatar !== 'initials' && this.textures.get('avatars').has(e.avatar)) {
      const a = img(this, x, y, 'avatars', e.avatar);
      a.setScale(34 / a.width);
      return a;
    }
    const c = this.add.container(x, y);
    c.add([
      this.add.circle(0, 0, 17, 0x6a3fd0).setStrokeStyle(2, 0xffffff),
      txt(this, 0, 0, e.name.slice(0, 2).toUpperCase(), { size: 13, sw: 0 }),
    ]);
    return c;
  }
}
