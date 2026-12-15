import Phaser from 'phaser';
import { H, W } from '../config';
import { Save } from '../core/Storage';
import { audio } from '../systems/Audio';
import { Button } from '../ui/Button';
import { blanker, closeButton, dimmer, panel } from '../ui/Panel';
import { fmt, img, initCam, txt } from '../util';
import { actor } from '../systems/Anims';

const today = (): string => new Date().toISOString().slice(0, 10);
const yesterday = (): string => new Date(Date.now() - 864e5).toISOString().slice(0, 10);
export const dailyAvailable = (): boolean => Save.data.daily.last !== today();
const REWARDS: { coins: number; gems: number }[] = [
  { coins: 100, gems: 0 },
  { coins: 150, gems: 0 },
  { coins: 200, gems: 0 },
  { coins: 300, gems: 0 },
  { coins: 400, gems: 0 },
  { coins: 500, gems: 0 },
  { coins: 500, gems: 20 },
];
/** Which day (0-6) the next claim is. */
export function nextDay(): number {
  const d = Save.data.daily;
  if (d.last === yesterday()) return d.streak % 7;
  if (d.last === today()) return (d.streak - 1 + 7) % 7;
  return 0;
}

/** Generic modal: Game modes / Characters / Shop / Missions / Rewards. */
export class Modal extends Phaser.Scene {
  constructor() {
    super('Modal');
  }
  create(data: { kind: string }): void {
    initCam(this);
    dimmer(this, 0.65);
    const cx = W / 2,
      cy = H / 2,
      s = 1.75;
    panel(this, cx, cy, 'ui_panels', 'settings_panel', 464 * s);
    blanker(this, cx, cy + 22, 716, 468);
    const titles: Record<string, string> = {
      modes: 'GAME MODES',
      characters: 'CHARACTERS',
      shop: 'SHOP',
      missions: 'MISSIONS',
      rewards: 'DAILY REWARDS',
    };
    txt(this, cx, cy - 250, titles[data.kind] ?? '', { size: 34, color: '#ffd21f' });
    closeButton(this, cx + 364, cy - 240, 76, () => this.close());
    this.input.keyboard?.on('keydown-ESC', () => this.close());
    const k = data.kind;
    if (k === 'rewards') this.rewards(cx, cy);
    else if (k === 'characters') this.characters(cx, cy);
    else if (k === 'modes') this.modes(cx, cy);
    else
      this.soon(
        cx,
        cy,
        k === 'shop'
          ? 'Coin packs, skins and gloves are on their way.'
          : 'Daily and weekly missions are on their way.',
      );
  }
  private close(): void {
    audio.play('back');
    this.scene.stop();
    this.scene.resume('Menu');
  }
  private soon(cx: number, cy: number, sub: string): void {
    this.add.image(cx, cy - 40, 'pickups', 'piles_02').setScale(1.5);
    txt(this, cx, cy + 70, 'COMING SOON', { size: 44, color: '#ffd21f' });
    txt(this, cx, cy + 124, sub, { size: 24, font: 'label', color: '#cfe8ff' });
  }
  private modes(cx: number, cy: number): void {
    const cards = [
      ['ENDLESS RUN', 'Run, punch, fight a boss every 1,000 m', true],
      ['BOSS RUSH', 'COMING SOON', false],
      ['DAILY CHALLENGE', 'COMING SOON', false],
    ] as const;
    cards.forEach(([t, sub, on], i) => {
      const y = cy - 90 + i * 120;
      const g = this.add.graphics();
      g.fillStyle(on ? 0x1d3a8a : 0x1a1f55, 1)
        .fillRoundedRect(cx - 320, y - 46, 640, 92, 16)
        .lineStyle(3, on ? 0x6cff4d : 0x4a4f99, 1)
        .strokeRoundedRect(cx - 320, y - 46, 640, 92, 16);
      txt(this, cx - 290, y - 16, t, { size: 28, origin: [0, 0.5], color: on ? '#ffffff' : '#8c91c7' });
      txt(this, cx - 290, y + 20, sub, { size: 20, font: 'label', origin: [0, 0.5], color: '#cfe8ff' });
      if (on) txt(this, cx + 290, y, 'SELECTED', { size: 20, origin: [1, 0.5], color: '#6cff4d' });
      else img(this, cx + 280, y, 'icons', 'lock').setScale(0.3);
    });
  }
  private characters(cx: number, cy: number): void {
    const g = this.add.graphics();
    g.fillStyle(0x1d3a8a, 1)
      .fillRoundedRect(cx - 330, cy - 120, 300, 300, 18)
      .lineStyle(4, 0xffd21f, 1)
      .strokeRoundedRect(cx - 330, cy - 120, 300, 300, 18);
    actor(this, cx - 180, cy + 130, 'mascot.idle', 1.2);
    txt(this, cx + 130, cy - 70, 'DEFAULT BRAWLER', { size: 32 });
    txt(this, cx + 130, cy - 20, 'The yellow boxing mascot.\nJump, double jump, punch!', {
      size: 24,
      font: 'label',
      color: '#cfe8ff',
    });
    txt(this, cx + 130, cy + 50, 'EQUIPPED', { size: 28, color: '#6cff4d' });
    ['avatar_ghost', 'avatar_goblin', 'avatar_bear'].forEach((f, i) => {
      const a = img(this, cx + 20 + i * 120, cy + 140, 'avatars', f);
      a.setScale(86 / a.width).setTint(0x555577);
      img(this, a.x, a.y, 'icons', 'lock').setScale(0.22);
    });
  }
  private rewards(cx: number, cy: number): void {
    const avail = dailyAvailable();
    const day = nextDay();
    const claimedUpTo = avail ? day : day + 1;
    for (let i = 0; i < 7; i++) {
      const r = REWARDS[i];
      const col = i < 4 ? i : i - 4,
        row = i < 4 ? 0 : 1;
      const w = i === 6 ? 200 : 150;
      const x = i < 4 ? cx - 255 + col * 170 : cx - 170 + col * 170 + (i === 6 ? 40 : 0),
        y = cy - 70 + row * 170;
      const cur = avail && i === day;
      const g = this.add.graphics();
      g.fillStyle(cur ? 0x3a3a10 : 0x1d2470, 1)
        .fillRoundedRect(x - w / 2, y - 70, w, 140, 14)
        .lineStyle(cur ? 5 : 2, cur ? 0xffd21f : 0x4a4f99, 1)
        .strokeRoundedRect(x - w / 2, y - 70, w, 140, 14);
      txt(this, x, y - 52, 'DAY ' + (i + 1), { size: 18, font: 'label', color: '#cfe8ff' });
      const pile = r.gems ? 'piles_03' : i < 2 ? 'piles_00' : i < 5 ? 'piles_01' : 'piles_02';
      const p = this.add.image(x, y - 2, 'pickups', pile);
      p.setScale(58 / p.height);
      txt(this, x, y + 50, r.gems ? `${r.coins} + ${r.gems}G` : String(r.coins), { size: 20 });
      if (i < claimedUpTo && !(avail && i === day)) {
        this.add.rectangle(x, y, w, 140, 0x0a0f2e, 0.55);
        img(this, x, y, 'icons', 'check').setScale(0.3);
      }
    }
    const btn = new Button(this, cx, cy + 212, {
      sheet: 'ui_menu',
      frame: 'play',
      w: 300,
      h: 84,
      label: avail ? 'CLAIM' : 'COME BACK TOMORROW',
      labelSize: avail ? 34 : 15,
      labelDx: avail ? 30 : 20,
      onClick: () => claim(),
    });
    btn.setEnabled(avail);
    const claim = () => {
      if (!dailyAvailable()) return;
      const d = Save.data.daily;
      const dd = nextDay();
      d.streak = d.last === yesterday() ? d.streak + 1 : 1;
      d.last = today();
      Save.data.coins += REWARDS[dd].coins;
      Save.data.gems += REWARDS[dd].gems;
      Save.commit();
      audio.play('powerup');
      txt(
        this,
        cx,
        cy + 150,
        `+${fmt(REWARDS[dd].coins)} coins` + (REWARDS[dd].gems ? ` +${REWARDS[dd].gems} gems` : ''),
        { size: 30, color: '#ffd21f' },
      );
      btn.setEnabled(false);
    };
  }
}
