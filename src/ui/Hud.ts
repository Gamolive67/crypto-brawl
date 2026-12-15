import Phaser from 'phaser';
import { CFG, COLORS, H, MASCOT_X, W } from '../config';
import { app } from '../core/App';
import { controls } from '../core/InputManager';
import { Save } from '../core/Storage';
import type { RunState } from '../types';
import { fmt, img, safeInsets, setFrame, txt, vignette, DPR } from '../util';
import { Toast } from './Toast';

const ICON: Record<string, string> = {
  magnet: 'magnet',
  speed: 'bolt',
  glove: 'glove',
  star: 'star',
  shield: 'shield',
};

/** In-run HUD (lives in the UI scene). Anchored to the edges with safe-area insets. */
export class Hud {
  private run: RunState;
  private coinTxt!: Phaser.GameObjects.Text;
  private distTxt!: Phaser.GameObjects.Text;
  private hearts: Phaser.GameObjects.Image[] = [];
  private meterFill!: Phaser.GameObjects.Image;
  private meterC!: Phaser.GameObjects.Container;
  private meterLbl!: Phaser.GameObjects.Text;
  private jumpImg!: Phaser.GameObjects.Image;
  private punchImg!: Phaser.GameObjects.Image;
  private sweep!: Phaser.GameObjects.Graphics;
  private timers: { ring: Phaser.GameObjects.Image; icon: Phaser.GameObjects.Image; key: string }[] = [];
  private bossC!: Phaser.GameObjects.Container;
  private bossCover!: Phaser.GameObjects.Graphics;
  private banner!: Phaser.GameObjects.Image;
  private combo!: Phaser.GameObjects.Image;
  private toast!: Toast;
  private redEdge!: Phaser.GameObjects.Image;
  private hints: Phaser.GameObjects.GameObject[] = [];
  private tut: Phaser.GameObjects.GameObject[] = [];
  private lastHearts = -1;
  private lastCoins = -1;
  private lastDist = -1;
  private lastFull = false;
  private lastMeter = -1;
  private lastCd = -2;
  private tutDone = { jump: false, punch: false };
  readonly touch: boolean;

  constructor(
    private scene: Phaser.Scene,
    private game: Phaser.Game,
  ) {
    this.run = scene.registry.get('run') as RunState;
    this.touch = !game.device.os.desktop;
    this.build();
  }

  private build(): void {
    const s = this.scene;
    const ins = safeInsets(this.game, app.orient?.rotated ?? false);
    const L = Math.max(CFG.hud.safeMin, ins.l),
      T = Math.max(CFG.hud.safeMin, ins.t),
      R = Math.max(CFG.hud.safeMin, ins.r),
      B = Math.max(CFG.hud.safeMin, ins.b);
    this.redEdge = vignette(s, 'vig_red', 'rgba(255,30,30,%A)', 0.9).setAlpha(0).setDepth(80);

    // top-left pills
    const cp = img(s, L, T - 6, 'ui_hud', 'coin_pill').setOrigin(0, 0);
    cp.setScale(250 / cp.width);
    this.coinTxt = txt(s, L + 250 * 0.6, T - 6 + cp.displayHeight / 2, '0', { size: 30, color: '#ffffff' });
    const dp = img(s, L + 262, T - 6, 'ui_hud', 'distance_pill').setOrigin(0, 0);
    dp.setScale(260 / dp.width);
    this.distTxt = txt(s, L + 262 + 260 * 0.6, T - 6 + dp.displayHeight / 2, '0 m', {
      size: 28,
      color: '#ffd21f',
    });

    // top-right: pause + hearts
    const pb = img(s, W - R - 40, T + 34, 'ui_hud', 'pause_btn');
    pb.setScale(78 / pb.width);
    const pz = s.add.zone(pb.x, pb.y, 110, 110).setInteractive();
    pz.on('pointerdown', () => setFrame(pb, s, 'ui_hud', 'pause_btn_pressed'));
    pz.on('pointerout', () => setFrame(pb, s, 'ui_hud', 'pause_btn'));
    pz.on('pointerup', () => {
      setFrame(pb, s, 'ui_hud', 'pause_btn');
      controls.onPause();
    });
    for (let i = 0; i < CFG.hearts; i++)
      this.hearts.push(
        img(s, W - R - 100 - (CFG.hearts - 1 - i) * 54 - 20, T + 30, 'ui_hud', 'heart_full').setScale(
          50 / 146,
        ),
      );
    // power-up timers under the hearts
    ['magnet', 'speed', 'glove', 'star', 'shield'].forEach((k, i) => {
      const ring = img(s, W - R - 40, T + 130 + i * 70, 'ui_hud', 'timer_ring_full')
        .setScale(60 / 233)
        .setVisible(false);
      const icon = img(s, ring.x, ring.y, 'icons', ICON[k])
        .setScale(30 / 181)
        .setVisible(false);
      this.timers.push({ ring, icon, key: k });
    });

    // punch meter (bottom centre). Native frame 513x169; inner 10-slot track at x39..468, y75..118
    const ms = 0.86;
    const frame = img(s, 0, 0, 'ui_hud', 'meter_frame');
    this.meterFill = img(s, 39 - 256.5, 96.5 - 84.5, 'ui_hud', 'meter_full').setOrigin(0, 0.5);
    this.meterFill.setScale(440 / this.meterFill.width, 64 / this.meterFill.height);
    this.meterLbl = txt(s, 0, 30 - 84.5, 'PUNCH METER', { size: 25, font: 'label', color: '#ffffff', sw: 3 });
    this.meterC = s.add
      .container(W / 2, H - B - 84.5 * ms + 18, [frame, this.meterFill, this.meterLbl])
      .setScale(ms);

    // touch buttons (bottom corners) + invisible bigger hit zones
    const swap = Save.settings.swapButtons;
    const bs = CFG.hud.touchBtn,
      hit = CFG.hud.touchHit;
    const jx = swap ? W - R - bs / 2 - 8 : L + bs / 2 + 8,
      px = swap ? L + bs / 2 + 8 : W - R - bs / 2 - 8,
      by = H - B - bs / 2 - 6;
    this.jumpImg = img(s, jx, by, 'ui_hud', 'jump_btn')
      .setScale(bs / 212)
      .setVisible(this.touch);
    this.punchImg = img(s, px, by, 'ui_hud', 'punch_btn')
      .setScale(bs / 206)
      .setVisible(this.touch);
    this.sweep = s.add.graphics().setDepth(30);
    const mk = (x: number, dir: 'jump' | 'punch', label: string) => {
      const lb = txt(s, x, by + bs * 0.3, label, { size: 22, sw: 4 }).setVisible(this.touch);
      const z = s.add.zone(x, by, hit, hit).setInteractive();
      z.on('pointerdown', (p: Phaser.Input.Pointer) => controls.press(dir, p.id));
      z.on('pointerup', (p: Phaser.Input.Pointer) => controls.release(dir, p.id));
      z.on('pointerupoutside', (p: Phaser.Input.Pointer) => controls.release(dir, p.id));
      z.setVisible(this.touch);
      if (!this.touch) z.disableInteractive();
      return lb;
    };
    mk(jx, 'jump', 'JUMP');
    mk(px, 'punch', 'PUNCH');
    s.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      controls.release('jump', p.id);
      controls.release('punch', p.id);
    });
    // keyboard hints on desktop
    if (!this.touch) {
      const cap = (x: number, label: string) => {
        const g = s.add.graphics();
        g.fillStyle(0x0a0f2e, 0.8).fillRoundedRect(x - 60, by + 10, 120, 54, 10);
        g.lineStyle(3, COLORS.cyan, 1).strokeRoundedRect(x - 60, by + 10, 120, 54, 10);
        return [g, txt(s, x, by + 37, label, { size: 24, font: 'label' })];
      };
      this.hints.push(...cap(jx + 30, 'SPACE'), ...cap(px - 30, 'X'));
      s.time.delayedCall(CFG.hud.hintSeconds * 1000, () => this.hints.forEach((h) => (h as any).destroy()));
    }

    // boss bar (top centre)
    const bf = img(s, 0, 0, 'ui_hud', 'boss_bar_100');
    this.bossCover = s.add.graphics();
    const bt = txt(s, 30, -34, 'RUG PULL KING', { size: 22, font: 'label', color: '#ff9bd0' });
    this.bossC = s.add
      .container(W / 2, T + 96, [bf, this.bossCover, bt])
      .setScale(0.82)
      .setVisible(false);

    this.banner = img(s, W / 2, 250, 'banners', 'ready')
      .setVisible(false)
      .setDepth(70);
    this.combo = img(s, MASCOT_X + 30, 300, 'fx_combat', 'combo_00')
      .setVisible(false)
      .setDepth(70);
    this.toast = new Toast(s, 180);
    this.sweep.setDepth(31);
  }

  setBanner(name: string, hold = 1.0, siren = false): void {
    const s = this.scene;
    setFrame(this.banner, s, 'banners', name);
    this.banner
      .setVisible(true)
      .setAlpha(0)
      .setScale((0.6 * 700) / 640);
    s.tweens.killTweensOf(this.banner);
    s.tweens.add({ targets: this.banner, alpha: 1, scale: 700 / 640, duration: 220, ease: 'Back.easeOut' });
    s.tweens.add({
      targets: this.banner,
      alpha: 0,
      delay: hold * 1000,
      duration: 260,
      onComplete: () => this.banner.setVisible(false),
    });
    if (siren) this.pulseRed(3);
  }
  pulseRed(times = 1): void {
    this.scene.tweens.killTweensOf(this.redEdge);
    this.scene.tweens.add({
      targets: this.redEdge,
      alpha: { from: 0.9, to: 0 },
      duration: 380,
      repeat: times - 1,
    });
  }
  showCombo(idx: number, y: number): void {
    const s = this.scene;
    setFrame(this.combo, s, 'fx_combat', 'combo_0' + idx);
    this.combo
      .setPosition(MASCOT_X + 20, y - 60)
      .setVisible(true)
      .setAlpha(1)
      .setScale(0.45);
    s.tweens.killTweensOf(this.combo);
    s.tweens.add({ targets: this.combo, scale: 0.9, duration: 160, ease: 'Back.easeOut' });
    s.tweens.add({
      targets: this.combo,
      alpha: 0,
      delay: 650,
      duration: 150,
      onComplete: () => this.combo.setVisible(false),
    });
  }
  showToast(t: string, color?: string): void {
    this.toast.show(this.scene, t, color);
  }

  showTutorial(): void {
    if (Save.data.tutorialSeen || this.tut.length) return;
    const s = this.scene;
    const jx = this.jumpImg.x,
      px = this.punchImg.x,
      by = this.jumpImg.y;
    const mkTip = (x: number, label: string) => {
      const g = s.add.graphics().setDepth(75);
      g.fillStyle(0x0a0f2e, 0.88)
        .fillRoundedRect(x - 130, by - 150, 260, 60, 14)
        .lineStyle(3, COLORS.gold, 1)
        .strokeRoundedRect(x - 130, by - 150, 260, 60, 14);
      const t = txt(s, x, by - 120, label, { size: 24, depth: 76 });
      const a = txt(s, x, by - 80, '▼', { size: 28, color: '#ffd21f', depth: 76 });
      s.tweens.add({ targets: [a], y: by - 70, yoyo: true, repeat: -1, duration: 350 });
      return [g, t, a];
    };
    this.tut.push(
      ...mkTip(jx + (this.touch ? 0 : 60), this.touch ? 'TAP to JUMP' : 'Press SPACE to JUMP'),
      ...mkTip(px - (this.touch ? 0 : 60), this.touch ? 'TAP to PUNCH' : 'Press X to PUNCH'),
    );
    s.time.delayedCall(9000, () => this.endTutorial());
  }
  noteInput(kind: 'jump' | 'punch'): void {
    if (!this.tut.length) return;
    this.tutDone[kind] = true;
    if (this.tutDone.jump && this.tutDone.punch) this.endTutorial();
  }
  private endTutorial(): void {
    if (!this.tut.length) return;
    this.tut.forEach((o) => (o as any).destroy());
    this.tut = [];
    Save.data.tutorialSeen = true;
    Save.commit();
  }

  update(): void {
    const r = this.run;
    if (r.coins !== this.lastCoins) {
      this.lastCoins = r.coins;
      this.coinTxt.setText(fmt(r.coins));
    }
    const d = Math.floor(r.distance);
    if (d !== this.lastDist) {
      this.lastDist = d;
      this.distTxt.setText(fmt(d) + ' m');
    }
    if (r.hearts !== this.lastHearts) {
      this.lastHearts = r.hearts;
      this.hearts.forEach((h, i) =>
        setFrame(h, this.scene, 'ui_hud', i < r.hearts ? 'heart_full' : 'heart_empty'),
      );
    }
    if (r.meter !== this.lastMeter) {
      this.lastMeter = r.meter;
      const fw = this.meterFill.frame.width,
        fh = this.meterFill.frame.height;
      this.meterFill
        .setCrop(0, 0, Math.max(0.01, (fw * r.meter) / CFG.meter.segments), fh)
        .setVisible(r.meter > 0);
    }
    if (r.meterFull !== this.lastFull) {
      this.lastFull = r.meterFull;
      this.scene.tweens.killTweensOf(this.meterC);
      this.meterC.setScale(0.86);
      this.meterLbl
        .setText(r.meterFull ? 'POWER PUNCH READY!' : 'PUNCH METER')
        .setColor(r.meterFull ? '#ffd21f' : '#ffffff');
      if (r.meterFull)
        this.scene.tweens.add({ targets: this.meterC, scale: 0.92, yoyo: true, repeat: -1, duration: 260 });
    }
    // buttons
    const power = r.meterFull || r.glove;
    const cdFrac = r.punchCdMax > 0 ? Math.max(0, r.punchCd / r.punchCdMax) : 0;
    const pState = controls.punchHeld
      ? 'punch_btn_pressed'
      : power
        ? 'punch_btn_power'
        : cdFrac > 0
          ? 'punch_btn_cooldown'
          : 'punch_btn';
    if (this.touch) {
      const jState =
        r.jumpsLeft <= 0 ? 'jump_btn_disabled' : controls.jumpHeld ? 'jump_btn_pressed' : 'jump_btn';
      if (this.jumpImg.frame.name !== jState) setFrame(this.jumpImg, this.scene, 'ui_hud', jState);
      if (this.punchImg.frame.name !== pState) setFrame(this.punchImg, this.scene, 'ui_hud', pState);
      const q = Math.round(cdFrac * 40);
      if (q !== this.lastCd) {
        this.lastCd = q;
        this.sweep.clear();
        if (cdFrac > 0 && !power) {
          const rad = (CFG.hud.touchBtn / 2) * 0.95;
          this.sweep
            .fillStyle(0x0a0f2e, 0.55)
            .slice(
              this.punchImg.x,
              this.punchImg.y,
              rad,
              -Math.PI / 2,
              -Math.PI / 2 + Math.PI * 2 * cdFrac,
              false,
            )
            .fillPath();
        }
      }
    }
    // timers
    let slot = 0;
    for (const t of this.timers) {
      const v = (r.timers as Record<string, number>)[t.key];
      const max = t.key === 'shield' ? 1 : ((CFG.powerups as unknown as Record<string, number>)[t.key] ?? 1);
      const on = v > 0;
      t.ring.setVisible(on);
      t.icon.setVisible(on);
      if (!on) continue;
      const frac = t.key === 'shield' ? 1 : v / max;
      setFrame(
        t.ring,
        this.scene,
        'ui_hud',
        frac > 0.5 ? 'timer_ring_full' : frac > 0.1 ? 'timer_ring_50' : 'timer_ring_10',
      );
      const y = this.hearts[0].y + 100 + slot * 70;
      t.ring.y = y;
      t.icon.y = y;
      slot++;
    }
    // boss bar
    this.bossC.setVisible(r.boss);
    if (r.boss) {
      const ratio = Math.max(0, r.bossHp / Math.max(1, r.bossMax));
      this.bossCover
        .clear()
        .fillStyle(0x2a2060, 1)
        .fillRect(-249.5 + 138 + 340 * ratio, -71 + 48, 340 * (1 - ratio), 46);
    }
  }
  get dpr(): number {
    return DPR;
  }
}
