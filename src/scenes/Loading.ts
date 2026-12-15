import Phaser from 'phaser';
import { COLORS, H, MASCOT_X, W } from '../config';
import { app } from '../core/App';
import { Save } from '../core/Storage';
import { audio } from '../systems/Audio';
import { createAnims, type AnimData } from '../systems/Anims';
import { cover, DPR, fitW, img, initCam, texFor, txt } from '../util';
import { AUDIO_FILES } from '../systems/Audio';

const ATLASES = [
  'mascot',
  'ghost',
  'goblin',
  'bear',
  'phantom',
  'mine',
  'boss_king',
  'boss_king__1',
  'obstacles',
  'pickups',
  'fx_combat',
  'fx_status',
  'fx_status__1',
  'fx_status__2',
  'ground',
  'props',
  'ui_hud',
  'ui_menu',
  'ui_panels',
  'icons',
  'banners',
  'logos',
  'avatars',
];

export class Loading extends Phaser.Scene {
  private pct = 0;
  private shown = 0;
  private fill!: Phaser.GameObjects.Image;
  private pctTxt!: Phaser.GameObjects.Text;
  private ready = false;
  private barC!: Phaser.GameObjects.Container;
  private barS = 1;
  private dust = 0;
  private barriers: Phaser.GameObjects.Image[] = [];
  private logo!: Phaser.GameObjects.Image;
  private tap?: Phaser.GameObjects.Text;
  private loadBanner!: Phaser.GameObjects.Image;
  private chasers: Phaser.GameObjects.Sprite[] = [];

  constructor() {
    super('Loading');
  }

  preload(): void {
    initCam(this);
    this.buildScreen();
    this.load.on('progress', (v: number) => (this.pct = v));
    for (const k of ATLASES) this.load.atlas(k, `assets/atlases/${k}.webp`, `assets/atlases/${k}.json`);
    this.load.image('bg_menu', 'assets/backgrounds/bg_menu.webp');
    this.load.image('par_far', 'assets/parallax/far.webp');
    this.load.image('par_mid', 'assets/parallax/mid.webp');
    this.load.image('par_near', 'assets/parallax/near.webp');
    this.load.json('animations', 'assets/animations.json');
    this.load.json('hitboxes', 'assets/hitboxes.json');
    if (app.hasHero) this.load.image('mascot_hero', 'assets/hero/mascot_hero.webp');
    for (const k of AUDIO_FILES) if (app.audioFiles.includes(k)) this.load.audio(k, `assets/audio/${k}.mp3`);
    this.load.on('loaderror', (f: Phaser.Loader.File) => console.warn('[assets] failed to load', f.key));
  }

  private buildScreen(): void {
    cover(this, 'bg_loading');
    this.add.rectangle(W / 2, H / 2, W, H, COLORS.navy, 0.12);
    this.logo = fitW(img(this, W / 2, 118, 'pack_boot', 'logo_full'), W * 0.34);
    this.tweens.add({
      targets: this.logo,
      y: 126,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({ targets: this.logo, alpha: 0.88, duration: 900, yoyo: true, repeat: -1 });
    // characters (layout from the reference)
    const FEET = 520;
    const m = this.add.sprite(300, FEET, 'pack_boot', 'mascot.run_00').setOrigin(0.5, 0.913).setScale(1.6);
    m.play('boot.mascot.run');
    const g = this.add.sprite(830, 372, 'pack_boot', 'ghost.float_00').setScale(1.0);
    g.play('boot.ghost.float');
    const gb = this.add.sprite(960, FEET, 'pack_boot', 'goblin.run_00').setOrigin(0.5, 0.96).setScale(1.15);
    gb.play('boot.goblin.run');
    const br = this.add.sprite(1160, FEET, 'pack_boot', 'bear.run_00').setOrigin(0.5, 0.96).setScale(1.1);
    br.play('boot.bear.run');
    this.chasers = [g, gb, br];
    this.tweens.add({ targets: g, y: 360, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    for (const x of [560, 800, 1090])
      this.barriers.push(
        this.add.image(x, FEET + 4, 'pack_boot', 'obstacles.barrier_00').setOrigin(0.5, 0.95),
      );
    [
      [575, 392],
      [635, 356],
      [697, 374],
      [752, 404],
    ].forEach(([x, y], i) => {
      const c = this.add.sprite(x, y, 'pack_boot', 'pickups.coin_00').setScale(1.1);
      c.play({ key: 'boot.coin', startFrame: i * 2 });
    });
    // progress bar built from meter_frame / meter_full (10 segments, revealed by crop)
    this.barS = 1.2;
    const frame = img(this, 0, 0, 'pack_boot', 'meter_frame');
    frame.setCrop(0, 58, 513, 100);
    this.fill = img(this, 39 - 256.5, 96.5 - 84.5, 'pack_boot', 'meter_full').setOrigin(0, 0.5);
    this.fill.setScale(440 / this.fill.width, 64 / this.fill.height).setCrop(0, 0, 0.01, this.fill.height);
    this.barC = this.add.container(W / 2 - 40, 590 - 25 * this.barS, [frame, this.fill]).setScale(this.barS);
    this.pctTxt = txt(this, W / 2 - 40 + 256.5 * this.barS + 52, 592, '0%', { size: 34, color: '#ffffff' });
    this.loadBanner = fitW(img(this, W / 2, 506, 'pack_boot', 'loading'), 330);
    fitW(img(this, W / 2, 668, 'pack_boot', 'tagline'), 780);
  }

  update(_t: number, dtMs: number): void {
    const dt = dtMs / 1000;
    this.shown += (this.pct - this.shown) * Math.min(1, dt * 8);
    const v = this.ready ? 1 : this.shown;
    const seg = Math.floor(v * 10 + 0.001);
    const frac = Math.min(1, (seg + (v >= 0.999 ? 0 : (v * 10) % 1)) / 10);
    this.fill.setCrop(0, 0, Math.max(0.01, this.fill.frame.width * frac), this.fill.frame.height);
    this.pctTxt.setText(Math.round(v * 100) + '%');
    this.dust -= dt;
    if (this.dust <= 0) {
      this.dust = 0.35;
      this.puff();
    }
    for (const b of this.barriers) {
      b.x -= 70 * dt;
      if (b.x < -100) b.x += 1500;
    }
    if (!this.ready && this.pct >= 1 && this.shown > 0.985) this.finish();
  }
  private puff(): void {
    const k = texFor(this, 'fx_status', 'run_dust_00');
    const x = MASCOT_X - 130,
      y = 500;
    let o: Phaser.GameObjects.Image;
    if (k) o = this.add.image(x, y, k, 'run_dust_00').setScale(1.4);
    else o = this.add.circle(x, y, 18, 0xe8dcc8, 0.8) as unknown as Phaser.GameObjects.Image;
    this.tweens.add({
      targets: o,
      x: x - 160,
      alpha: 0,
      scale: k ? 2.2 : 2.4,
      duration: 700,
      onComplete: () => o.destroy(),
    });
  }

  private finish(): void {
    this.ready = true;
    createAnims(this, this.cache.json.get('animations') as AnimData);
    this.registry.set('hitboxes', this.cache.json.get('hitboxes'));
    audio.bind(this, app.audioFiles);
    this.tweens.add({ targets: this.barC, scale: this.barS * 1.04, yoyo: true, repeat: -1, duration: 420 });
    this.loadBanner.setVisible(false);
    const desktop = this.sys.game.device.os.desktop;
    this.tap = txt(this, W / 2, 506, desktop ? 'CLICK OR PRESS ANY KEY' : 'TAP TO START', {
      size: 40,
      color: '#ffd21f',
      sw: 6,
    });
    this.tweens.add({
      targets: this.tap,
      alpha: 0.35,
      scale: 1.08,
      yoyo: true,
      repeat: -1,
      duration: 600,
      ease: 'Sine.easeInOut',
    });
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      app.started = true;
      void app.fullscreen.firstGesture(); // audio unlock -> fullscreen -> orientation lock -> wake lock (each guarded)
      audio.unlock();
      this.cameras.main.fadeOut(220, 10, 15, 46);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Menu'));
    };
    // pointerup (not down): touchend counts as a user activation for fullscreen on mobile browsers
    this.input.once('pointerup', go);
    this.input.keyboard?.once('keydown', go);
    void Save;
    void DPR;
    void this.chasers;
  }
}
