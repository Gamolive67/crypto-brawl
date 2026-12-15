import Phaser from 'phaser';
import { CFG, DEPTH, FLAGS, H, MASCOT_X, PLATFORM_Y, ROAD_Y, W } from '../config';
import { controls } from '../core/InputManager';
import { Save } from '../core/Storage';
import { Bear } from '../entities/Bear';
import { Boss } from '../entities/Boss';
import type { Ctx } from '../entities/Ctx';
import type { Enemy, EnemyKind } from '../entities/Enemy';
import { Ghost } from '../entities/Ghost';
import { Goblin } from '../entities/Goblin';
import { HitboxDB } from '../entities/Hitbox';
import { Mascot } from '../entities/Mascot';
import { Mine } from '../entities/Mine';
import { Obstacle, type ObsKind } from '../entities/Obstacle';
import { Phantom } from '../entities/Phantom';
import { Pickup, POWER_NAMES, type PowerName } from '../entities/Pickup';
import { Projectile, type PjKind } from '../entities/Projectile';
import { leaderboard } from '../services/LeaderboardService';
import { audio } from '../systems/Audio';
import { Combo } from '../systems/Combo';
import { overlap, punchBox } from '../systems/Combat';
import { bossDue, bossHp, rateMult, worldSpeed } from '../systems/Director';
import { Fx } from '../systems/Fx';
import { Parallax } from '../systems/Parallax';
import { SpritePool } from '../systems/Pool';
import { pickChunk, type Chunk, type ChunkItem } from '../systems/Chunks';
import { PowerUps } from '../systems/PowerUps';
import { PunchMeter } from '../systems/PunchMeter';
import { Rng } from '../systems/Rng';
import { Score } from '../systems/Score';
import type { Rect, RunState } from '../types';
import { initCam, placeholderTex } from '../util';

interface Plat {
  active: boolean;
  x: number;
  w: number;
  y: number;
  baseY: number;
  hover: boolean;
  t: number;
  parts: { s: Phaser.GameObjects.Sprite; dx: number; dy: number }[];
  pillar?: Phaser.GameObjects.Sprite;
}
interface Prop {
  s: Phaser.GameObjects.Sprite;
  x: number;
  f: number;
  bob: number;
}
const PROPS: [string, number, number][] = [
  ['palm_a', 330, 0.5],
  ['palm_b', 320, 0.5],
  ['lamp_gold', 250, 0.6],
  ['lamp_cyan', 250, 0.6],
  ['sign_crypto_district', 210, 0.5],
  ['sign_arrow', 90, 0.6],
  ['sign_brawl', 150, 0.6],
  ['billboard_chart', 230, 0.5],
  ['bench', 62, 0.7],
  ['trash_can', 66, 0.7],
  ['hydrant', 58, 0.7],
  ['spectators', 115, 0.7],
];
const PS = 0.4; // platform art scale

export class Game extends Phaser.Scene implements Ctx {
  // ---- Ctx
  fx!: Fx;
  hb!: HitboxDB;
  speed = 0;
  runT = 0;
  mascotRect: Rect = { x: 0, y: 0, w: 0, h: 0 };
  mascotFeet = ROAD_Y;
  mascotX = MASCOT_X;
  reduceFx = false;
  // ---- state
  private mascot!: Mascot;
  private par!: Parallax;
  private pool!: SpritePool;
  private boss!: Boss;
  private props: Prop[] = [];
  private plats: Plat[] = [];
  private enemies: Enemy[] = [];
  private obstacles: Obstacle[] = [];
  private pickups: Pickup[] = [];
  private projectiles: Projectile[] = [];
  private pu = new PowerUps();
  private meter = new PunchMeter();
  private combo = new Combo();
  private score = new Score();
  private rng = new Rng();
  private run!: RunState;
  private phase: 'ready' | 'run' | 'dead' = 'ready';
  private phaseT = 0;
  private rampT = 0;
  private deadSlow = 1;
  private scrollPx = 0;
  private distance = 0;
  private cursorX = W + 200;
  private hitStop = 0;
  private lastStep = 0;
  private lastComboMult = 1;
  private bossPhase: null | 'warn' | 'fight' | 'after' = null;
  private bossT = 0;
  private bossesDefeated = 0;
  private bossHurt = false;
  private bossRewarded = false;
  private oldHigh = 0;
  private highShown = false;
  private readySaid = 0;
  private debug = false;
  private god = false;
  private dbg!: Phaser.GameObjects.Graphics;
  private dbgTxt!: Phaser.GameObjects.Text;
  private auras!: Record<'magnet' | 'shield' | 'speed' | 'glove', Phaser.GameObjects.Sprite>;
  private dustT = 0;
  private endT = 0;
  private ending = false;
  private cleanup: (() => void)[] = [];

  constructor() {
    super('Game');
  }

  create(): void {
    initCam(this);
    this.cameras.main.fadeIn(200, 10, 15, 46);
    this.reduceFx = Save.settings.reduceFx;
    this.mkAssets();
    this.hb = new HitboxDB(this.registry.get('hitboxes'));
    this.par = new Parallax(this);
    this.fx = new Fx(this);
    this.pool = new SpritePool(this);
    this.mascot = new Mascot(this);
    this.mascotRect = this.mascot.r;
    this.boss = new Boss(this, this);
    this.auras = {
      magnet: this.aura('magnet'),
      shield: this.aura('shield'),
      speed: this.aura('speed'),
      glove: this.aura('glove_flame'),
    };
    this.dbg = this.add.graphics().setDepth(100).setVisible(false);
    this.dbgTxt = this.add
      .text(16, 100, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#9dff9d',
        backgroundColor: '#000a',
      })
      .setDepth(101)
      .setVisible(false)
      .setResolution(1.5);
    // fresh run
    this.oldHigh = Save.data.highScore;
    this.run = {
      coins: 0,
      gems: 0,
      distance: 0,
      score: 0,
      hearts: CFG.hearts,
      meter: 0,
      meterFull: false,
      jumpsLeft: 2,
      punchCd: 0,
      punchCdMax: CFG.punch.cooldown,
      glove: false,
      speed: 0,
      boss: false,
      bossHp: 0,
      bossMax: 1,
      timers: { magnet: 0, speed: 0, glove: 0, star: 0, shield: 0 },
      kos: 0,
      best: this.oldHigh,
    };
    this.registry.set('run', this.run);
    this.scene.stop('UI');
    this.scene.launch('UI');
    controls.reset();
    controls.onPause = () => this.pauseGame();
    audio.playMusic('game');
    this.seedProps();
    const hide = () => {
      if (document.hidden) this.pauseGame();
    };
    const blur = () => this.pauseGame();
    const ori = (b: boolean) => {
      if (b) this.pauseGame();
    };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('blur', blur);
    this.game.events.on('orientation-blocked', ori);
    this.input.keyboard?.on('keydown-F1', () => {
      this.debug = !this.debug;
      this.dbg.setVisible(this.debug);
      this.dbgTxt.setVisible(this.debug);
    });
    this.input.keyboard?.on('keydown-G', () => {
      if (this.debug) this.god = !this.god;
    });
    this.cleanup = [
      () => document.removeEventListener('visibilitychange', hide),
      () => window.removeEventListener('blur', blur),
      () => this.game.events.off('orientation-blocked', ori),
    ];
    this.events.once('shutdown', () => {
      this.cleanup.forEach((f) => f());
      this.fx.clear();
    });
  }

  // ------------------------------------------------------------------ setup helpers
  private mkAssets(): void {
    for (const k of ['barrier', 'crate', 'barrel']) {
      const key = `obs.${k}.break`;
      if (this.anims.exists(key)) continue;
      const frames = [1, 2, 3, 4, 5]
        .map((i) => `${k}_0${i}`)
        .filter((f) => this.textures.get('obstacles').has(f))
        .map((f) => ({ key: 'obstacles', frame: f }));
      if (frames.length) this.anims.create({ key, frames, frameRate: 16, repeat: 0 });
    }
    if (!this.anims.exists('pick.mystery.open')) {
      const fr = [4, 5, 6, 7]
        .map((i) => `mystery_0${i}`)
        .filter((f) => this.textures.get('pickups').has(f))
        .map((f) => ({ key: 'pickups', frame: f }));
      if (fr.length) this.anims.create({ key: 'pick.mystery.open', frames: fr, frameRate: 12, repeat: 0 });
    }
    if (!this.textures.exists('carpet')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x8b1a2b, 1)
        .fillRoundedRect(0, 0, 110, 34, 8)
        .fillStyle(0xffd21f, 1)
        .fillRect(12, 0, 6, 34)
        .fillRect(92, 0, 6, 34)
        .lineStyle(3, 0x3a0a12, 1)
        .strokeRoundedRect(1, 1, 108, 32, 8);
      g.generateTexture('carpet', 110, 34);
      g.destroy();
    }
  }
  private aura(name: string): Phaser.GameObjects.Sprite {
    const s = this.add
      .sprite(0, 0, placeholderTex(this))
      .setVisible(false)
      .setDepth(DEPTH.mascot + 1);
    if (this.anims.exists('fx_status.' + name)) s.play({ key: 'fx_status.' + name, repeat: -1 });
    return s;
  }
  private seedProps(): void {
    this.spawnProps(0);
  }

  // ------------------------------------------------------------------ Ctx implementation
  sfx(n: string): void {
    audio.play(n);
  }
  projectile(kind: PjKind, x: number, y: number): void {
    let p = this.projectiles.find((q) => !q.active);
    if (!p) {
      p = new Projectile(this);
      this.projectiles.push(p);
    }
    p.spawn(
      kind,
      x,
      y,
      kind === 'carpet'
        ? CFG.boss.carpetSpeed
        : kind === 'wave'
          ? CFG.boss.slamWave
          : CFG.enemies.bear.waveSpeed,
    );
  }
  summonGhost(): void {
    this.spawnEnemy('ghost', W + 80);
  }

  // ------------------------------------------------------------------ spawning
  spawnEnemy(kind: EnemyKind, x: number, stationary = false): Enemy {
    let e = this.enemies.find(
      (q) => !q.active && q.kind === kind && (kind !== 'mine' || (q as Mine).stationary === stationary),
    );
    if (!e) {
      e =
        kind === 'ghost'
          ? new Ghost(this, this)
          : kind === 'goblin'
            ? new Goblin(this, this)
            : kind === 'bear'
              ? new Bear(this, this)
              : kind === 'phantom'
                ? new Phantom(this, this)
                : new Mine(this, this);
      this.enemies.push(e);
    }
    if (kind === 'mine') (e as Mine).place(stationary);
    return e.spawn(x);
  }
  private spawnObstacle(kind: ObsKind, x: number): void {
    let o = this.obstacles.find((q) => !q.active);
    if (!o) {
      o = new Obstacle(this, this);
      this.obstacles.push(o);
    }
    o.spawn(kind, x);
  }
  private spawnPickup(kind: 'coin' | 'gem' | 'power' | 'mystery', x: number, y: number, pu = 0): Pickup {
    let p = this.pickups.find((q) => !q.active);
    if (!p) {
      p = new Pickup(this);
      this.pickups.push(p);
    }
    return p.spawn(kind, x, y, pu);
  }
  private spawnPlat(x: number, mid: number, hover = false): void {
    let pl = this.plats.find((q) => !q.active);
    if (!pl) {
      pl = { active: false, x: 0, w: 0, y: 0, baseY: 0, hover: false, t: 0, parts: [] };
      this.plats.push(pl);
    }
    pl.parts.forEach((p) => this.pool.release(p.s));
    pl.parts.length = 0;
    if (pl.pillar) {
      this.pool.release(pl.pillar);
      pl.pillar = undefined;
    }
    pl.active = true;
    pl.x = x;
    pl.hover = hover;
    pl.baseY = hover ? PLATFORM_Y + 30 : PLATFORM_Y;
    pl.y = pl.baseY;
    pl.t = Math.random() * 6;
    const g = this.textures.get('ground');
    const names = hover
      ? ['hover_platform']
      : ['platform_left', ...Array<string>(mid).fill('platform_mid'), 'platform_right'];
    const sc = hover ? 0.5 : PS;
    let cx = 0;
    for (const n of names) {
      const s = this.pool.get('ground', n).setOrigin(0, 0).setScale(sc).setDepth(DEPTH.plat);
      pl.parts.push({ s, dx: cx, dy: -12 });
      cx += g.has(n) ? g.get(n).width * sc : 100;
    }
    pl.w = cx;
    if (!hover) {
      const pi = this.pool
        .get('ground', 'support_pillar')
        .setOrigin(0.5, 0)
        .setDepth(DEPTH.plat - 0.5);
      pl.pillar = pi;
    }
  }
  private spawnChunk(c: Chunk, x0: number): void {
    for (const it of c.items) this.spawnItem(it, x0 + it.dx);
  }
  private spawnItem(it: ChunkItem, x: number): void {
    switch (it.t) {
      case 'barrier':
      case 'crate':
      case 'barrel':
      case 'sign':
      case 'spikes':
        this.spawnObstacle(it.t, x);
        break;
      case 'ghost':
      case 'goblin':
      case 'bear':
      case 'phantom':
      case 'mine':
        this.spawnEnemy(it.t, x);
        break;
      case 'mineStatic':
        this.spawnEnemy('mine', x, true);
        break;
      case 'coinLine':
        for (let i = 0; i < (it.n ?? 5); i++) this.spawnPickup('coin', x + i * (it.gap ?? 50), it.y ?? 500);
        break;
      case 'coinArc': {
        const n = it.n ?? 7;
        for (let i = 0; i < n; i++)
          this.spawnPickup(
            'coin',
            x + i * (it.gap ?? 36),
            (it.y ?? 500) - (it.peak ?? 150) * Math.sin((Math.PI * i) / Math.max(1, n - 1)),
          );
        break;
      }
      case 'gem':
        this.spawnPickup('gem', x, it.y ?? 330);
        break;
      case 'platform':
        this.spawnPlat(x, it.mid ?? 1);
        break;
      case 'hover':
        this.spawnPlat(x, 0, true);
        break;
      case 'mystery':
        this.spawnPickup('mystery', x, it.y ?? 190);
        break;
      case 'powerup':
        this.spawnPickup('power', x, it.y ?? 400, this.rng.int(0, 5));
        break;
      default:
        break;
    }
  }
  private spawnProps(dx: number): void {
    for (const p of this.props) p.x -= dx * p.f;
    // recycle
    for (let i = this.props.length - 1; i >= 0; i--)
      if (this.props[i].x < -300) {
        this.pool.release(this.props[i].s);
        this.props.splice(i, 1);
      }
    const rightmost = this.props.reduce((m, p) => Math.max(m, p.x), -1e9);
    if (rightmost < W + 100) {
      const [name, h, f] = this.rng.pick(PROPS);
      const x = Math.max(rightmost, W - 100) + this.rng.range(260, 560);
      const s = this.pool
        .get('props', name, x, ROAD_Y - 48)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.props);
      s.setScale(h / s.height);
      this.props.push({ s, x, f, bob: 0 });
      if (this.props.length < 8) this.spawnProps(0);
    }
    for (const p of this.props) p.s.x = p.x;
  }

  // ------------------------------------------------------------------ floors
  private floorAt = (x: number, prev: number, feet: number): number | null => {
    for (const p of this.plats) {
      if (!p.active) continue;
      if (x > p.x + 14 && x < p.x + p.w - 14 && prev <= p.y + 8 && feet >= p.y) return p.y;
    }
    return null;
  };

  // ------------------------------------------------------------------ main loop
  update(_t: number, ms: number): void {
    const dt = Math.min(ms / 1000, 1 / 30);
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return;
    }
    this.runT += dt;
    this.phaseT += dt;
    if (this.phase === 'ready') this.readySeq();
    if (this.phase === 'run') this.rampT += dt;
    if (this.phase === 'dead') this.deadSlow = Math.max(0, this.deadSlow - dt * 1.8);
    const ramp =
      this.phase === 'run'
        ? Math.min(1, this.rampT / CFG.world.accelIn)
        : this.phase === 'dead'
          ? this.deadSlow
          : 0;
    this.speed = worldSpeed(this.distance) * ramp * this.pu.speedMult;
    const dx = this.speed * dt;
    this.scrollPx += dx;
    this.distance = this.scrollPx / CFG.world.pxPerMeter;
    const m = this.mascot;
    this.pu.update(dt);

    // input: punch
    if (this.phase !== 'dead' && m.punchCd <= 0 && controls.consumePunch(CFG.physics.buffer)) {
      const power = this.meter.full;
      if (m.tryPunch(power, this.pu.glove > 0)) {
        if (power) {
          this.meter.consume();
          audio.play('power');
        } else audio.play('punch');
        this.game.events.emit('hud:input', 'punch');
      }
    }
    const out = m.update(dt, this, this.floorAt, this.phase !== 'dead');
    this.mascotFeet = m.feet;
    if (out.jumped) {
      audio.play('jump');
      this.fx.play('fx_status', 'jump_dust', MASCOT_X, m.feet - 8, { scale: 0.9 });
      this.game.events.emit('hud:input', 'jump');
    }
    if (out.landed) this.fx.play('fx_status', 'landing', MASCOT_X, m.feet - 6, { scale: 0.9 });

    this.par.scroll(this.scrollPx);
    this.spawnProps(dx);
    this.updateWorld(dt, dx);
    this.fx.scroll(dx);
    this.fx.update(dt);

    if (this.phase === 'run') {
      this.director(dt, dx);
      this.resolvePunch();
      this.resolveHazards();
      this.collect(dt);
      this.combo.tick(this.runT);
      this.milestones();
      this.dustT -= dt;
      if (this.dustT <= 0 && m.onGround) {
        this.dustT = 0.35;
        this.fx.play('fx_status', 'run_dust', MASCOT_X - 60, m.feet - 6, { scale: 0.8 });
      }
    } else this.collect(dt);
    this.updateAuras();
    this.syncRun();
    if (this.debug) this.drawDebug();
    if (this.phase === 'dead') this.deadSeq(dt);
  }

  private readySeq(): void {
    if (this.readySaid === 0) {
      this.readySaid = 1;
      this.game.events.emit('hud:banner', 'ready', 0.8);
      audio.play('ready');
    }
    if (this.readySaid === 1 && this.phaseT > 0.9) {
      this.readySaid = 2;
      this.game.events.emit('hud:banner', 'go', 0.6);
      audio.play('go');
    }
    if (this.readySaid === 2 && this.phaseT > 1.2) {
      this.phase = 'run';
      this.rampT = 0;
      if (!Save.data.tutorialSeen) this.game.events.emit('hud:tutorial');
    }
  }

  private updateWorld(dt: number, dx: number): void {
    for (const p of this.plats) {
      if (!p.active) continue;
      p.x -= dx;
      p.t += dt;
      if (p.hover) p.y = p.baseY + Math.sin(p.t * 1.6) * 42;
      for (const part of p.parts) part.s.setPosition(p.x + part.dx, p.y + part.dy);
      if (p.pillar) {
        p.pillar.setPosition(p.x + p.w / 2, p.y + 40);
        p.pillar.setDisplaySize(72, Math.max(10, ROAD_Y - (p.y + 40)));
      }
      if (p.x + p.w < -80) {
        p.active = false;
        p.parts.forEach((q) => this.pool.release(q.s));
        p.parts.length = 0;
        if (p.pillar) {
          this.pool.release(p.pillar);
          p.pillar = undefined;
        }
      }
    }
    for (const o of this.obstacles) o.update(dt, dx);
    for (const p of this.pickups) p.update(dt, dx);
    for (const p of this.projectiles) p.update(dt);
    for (const e of this.enemies) e.update(dt);
    if (this.boss.active) this.boss.update(dt);
  }

  // ------------------------------------------------------------------ director
  private director(dt: number, dx: number): void {
    // boss flow
    if (this.bossPhase === null && bossDue(this.distance, this.bossesDefeated)) {
      this.bossPhase = 'warn';
      this.bossT = 0;
      this.bossRewarded = false;
      this.bossHurt = false;
      this.game.events.emit('hud:banner', 'boss_incoming', 2.0, true);
      audio.play('siren');
      audio.playMusic('boss');
    }
    if (this.bossPhase === 'warn') {
      this.bossT += dt;
      if (this.bossT > 2.4) {
        this.boss.spawn(bossHp(this.bossesDefeated));
        this.bossPhase = 'fight';
        this.spawnPickup('power', W + 60, 430, 3);
      }
    } else if (this.bossPhase === 'fight') {
      if (this.boss.state === 'defeat' && !this.bossRewarded) this.bossDefeated();
      if (this.boss.dead) {
        this.boss.finish();
        this.bossPhase = 'after';
        this.bossT = 0;
      }
    } else if (this.bossPhase === 'after') {
      this.bossT += dt;
      if (this.bossT > 2.5) {
        this.bossPhase = null;
        this.bossesDefeated++;
        this.cursorX = W + 300;
        audio.playMusic('game');
      }
    }
    // chunks
    if (this.bossPhase === null) {
      this.cursorX -= dx;
      if (this.cursorX < W + 220) {
        const rate = rateMult(this.bossesDefeated);
        const c = pickChunk(this.rng, this.distance, this.speed * 1.05 + 20, rate);
        this.spawnChunk(c, this.cursorX);
        this.cursorX += c.length + this.speed * (0.55 + (0.3 * this.rng.next()) / rate) + 40;
      }
    }
  }
  private bossDefeated(): void {
    this.bossRewarded = true;
    this.score.bonus += CFG.score.bossBonus;
    this.fx.coinBurst(this.boss.x, ROAD_Y - 160, 28);
    for (let i = 0; i < 6; i++)
      this.fx.play('fx_status', 'confetti', 220 + i * 170, 190 + (i % 2) * 60, { scale: 1.3 });
    this.mascot.victory();
    audio.play('victory');
    this.hitStop = 0.12;
    this.shake(300, 0.012);
    this.game.events.emit('hud:toast', `+${CFG.score.bossBonus} BOSS DOWN!`);
    if (!this.bossHurt) {
      this.score.bonus += CFG.score.perfect;
      this.game.events.emit('hud:banner', 'perfect', 1.6);
    }
    // clear remaining hazards so the road is clean afterwards
    for (const e of this.enemies) if (e.alive && e.x < W + 100) this.koEnemy(e, true);
  }
  private milestones(): void {
    const step = Math.floor(this.distance / CFG.levelUpEvery);
    if (step > this.lastStep) {
      this.lastStep = step;
      if (this.bossPhase === null) {
        this.game.events.emit('hud:banner', 'level_up', 1.0);
        audio.play('levelup');
      }
    }
    if (!this.highShown && this.oldHigh > 0 && this.run.score > this.oldHigh) {
      this.highShown = true;
      this.game.events.emit('hud:banner', 'new_high_score', 1.4);
      audio.play('levelup');
    }
  }

  // ------------------------------------------------------------------ combat
  private shake(ms: number, i: number): void {
    if (!this.reduceFx) this.cameras.main.shake(ms, i);
  }
  private get glove(): boolean {
    return this.pu.glove > 0;
  }
  private resolvePunch(): void {
    const m = this.mascot;
    if (!m.punchActive) return;
    const power = m.punchPower;
    if (power && !m.punchFired) {
      m.punchFired = true;
      this.powerBlast();
    }
    const big = power || this.glove;
    const pb = punchBox(m.front, m.feet);
    let hit = false;
    for (const e of this.enemies) {
      if (!e.alive || e.punchId === m.punchId || !overlap(pb, e.r)) continue;
      e.punchId = m.punchId;
      hit = true;
      if (e instanceof Mine) {
        this.explodeMine(e, big);
        continue;
      }
      if (e.damage(big ? 3 : 1)) this.koEnemy(e, big);
      else {
        this.fx.play('fx_combat', 'hit_spark', e.x - 30, e.y - 80);
        audio.play('hit');
      }
    }
    for (const o of this.obstacles) {
      if (!o.active || o.broken || !o.breakable || o.punchId === m.punchId || !overlap(pb, o.r)) continue;
      o.punchId = m.punchId;
      hit = true;
      this.smashObstacle(o);
    }
    for (const p of this.projectiles) {
      if (!p.active || !p.punchable || !overlap(pb, p.r)) continue;
      p.kill();
      hit = true;
      this.score.smashes += 2;
      this.fx.play('fx_combat', 'impact', p.x, p.y, { scale: 0.7 });
      audio.play('hit');
    }
    for (const p of this.pickups) {
      if (p.active && p.kind === 'mystery' && !p.opened && overlap(pb, p.r)) {
        this.openMystery(p);
        hit = true;
      }
    }
    if (this.boss.alive && this.boss.punchId !== m.punchId && overlap(pb, this.boss.r)) {
      this.boss.punchId = m.punchId;
      hit = true;
      this.boss.damage(big ? 3 : 1);
      this.fx.play('fx_combat', 'impact', this.boss.r.x + 10, this.boss.r.y + this.boss.r.h * 0.5, {
        scale: 1.1,
      });
      audio.play('hit');
      this.hitStop = CFG.punch.hitStop;
      this.shake(90, 0.006);
    }
    if (hit) {
      this.fx.play('fx_combat', 'impact', m.front + 30, m.feet - 80, { scale: big ? 1.3 : 1 });
      this.hitStop = Math.max(this.hitStop, big ? CFG.punch.powerHitStop : CFG.punch.hitStop);
      this.shake(80, big ? 0.008 : 0.004);
    }
  }
  private powerBlast(): void {
    const m = this.mascot;
    this.fx.play('fx_combat', 'shockwave', m.front + 260, m.feet - 110, { scale: 1.7, add: true });
    this.hitStop = CFG.punch.powerHitStop;
    this.shake(260, 0.014);
    for (const e of this.enemies)
      if (e.alive && e.x < W + 60) {
        if (e instanceof Mine) e.detonate();
        else {
          e.hp = 0;
          e.knockOut();
          this.koEnemy(e, true);
        }
      }
    for (const o of this.obstacles)
      if (o.active && !o.broken && o.breakable && Math.abs(o.x - m.sprite.x) < CFG.meter.powerRadius)
        this.smashObstacle(o);
    for (const p of this.projectiles)
      if (p.active) {
        p.kill();
      }
    if (this.boss.alive && this.boss.x < W + 100) this.boss.damage(3);
  }
  private koEnemy(e: Enemy, power: boolean): void {
    const mult = this.combo.onKO(this.runT);
    this.score.koScore += Combo.koScore(mult);
    this.score.kos++;
    if (this.meter.add(CFG.meter.perKO)) this.game.events.emit('hud:toast', 'POWER PUNCH READY!');
    this.fx.play('fx_combat', 'ko_popup', e.x, e.y - 130, { scale: 0.9 });
    audio.play('ko');
    if (mult >= 2) {
      this.game.events.emit('hud:combo', this.combo.badge(), this.mascot.feet - 100);
      this.game.events.emit('hud:toast', `+${Combo.koScore(mult)}`);
    }
    this.hitStop = Math.max(this.hitStop, power ? CFG.punch.powerHitStop : CFG.punch.hitStop);
  }
  private explodeMine(e: Mine, safe: boolean): void {
    e.detonate();
    this.fx.play('fx_combat', 'explosion', e.x, e.y - 40, { scale: 0.8 });
    audio.play('explode');
    this.shake(180, 0.01);
    if (!safe) this.hurtMascot();
  }
  private smashObstacle(o: Obstacle): void {
    if (!o.smash()) return;
    this.score.smashes++;
    this.fx.debris(o.x, ROAD_Y - 40, 6);
    this.game.events.emit('hud:toast', '+25');
    if (o.kind === 'barrel') {
      this.fx.play('fx_combat', 'explosion', o.x, ROAD_Y - 60, { scale: 0.9 });
      audio.play('explode');
      this.shake(200, 0.01);
      this.hitStop = 0.06;
      for (const e of this.enemies)
        if (e.alive && Math.abs(e.x - o.x) < 220) {
          if (e instanceof Mine) e.detonate();
          else {
            e.hp = 0;
            e.knockOut();
            this.koEnemy(e, false);
          }
        }
      if (this.boss.alive && Math.abs(this.boss.r.x - o.x) < 200) this.boss.damage(1);
    } else audio.play('hit');
  }
  private hurtMascot(): void {
    const m = this.mascot;
    if (this.god || this.phase !== 'run' || m.inv > 0 || this.pu.star > 0) return;
    if (this.pu.shield > 0) {
      this.pu.shield = 0;
      m.inv = 1.0;
      this.fx.play('fx_status', 'shield_break', MASCOT_X, m.feet - 80, { scale: 1.1 });
      audio.play('shield');
      this.game.events.emit('hud:toast', 'SHIELD BROKEN', '#35d8ff');
      return;
    }
    this.run.hearts--;
    this.combo.reset();
    this.bossHurt = true;
    m.hurt();
    audio.play('hurt');
    this.game.events.emit('hud:red', 1);
    this.shake(200, 0.012);
    if (Save.settings.vibration) navigator.vibrate?.(60);
    if (this.run.hearts <= 0) this.die();
  }
  private resolveHazards(): void {
    const m = this.mascot;
    if (m.inv > 0 || this.pu.star > 0 || this.god) return;
    const r = m.r;
    for (const e of this.enemies) {
      if (!e.harmful) continue;
      if (overlap(r, e.r) || (e.attackActive && overlap(r, e.zone))) {
        this.hurtMascot();
        return;
      }
    }
    for (const o of this.obstacles) {
      if (!o.harmful || !overlap(r, o.r)) continue;
      if (o.breakable) {
        this.smashObstacle(o);
      }
      this.hurtMascot();
      return;
    }
    for (const p of this.projectiles) {
      if (!p.active || !overlap(r, p.r)) continue;
      p.kill();
      this.hurtMascot();
      return;
    }
    if (this.boss.harmful && overlap(r, this.boss.r)) this.hurtMascot();
  }

  // ------------------------------------------------------------------ pickups
  private collect(dt: number): void {
    const m = this.mascot,
      cx = m.r.x + m.r.w / 2,
      cy = m.r.y + m.r.h / 2;
    for (const p of this.pickups) {
      if (!p.active) continue;
      if ((p.kind === 'coin' || p.kind === 'gem') && this.pu.magnet > 0) {
        const dx = cx - p.x,
          dy = cy - p.y,
          d = Math.hypot(dx, dy);
        if (d < CFG.powerups.magnetRadius || p.pulled) {
          p.pulled = true;
          const k = Math.min(d, 950 * dt) / Math.max(d, 1);
          p.x += dx * k;
          p.y += dy * k;
        }
      }
      if (p.kind === 'mystery') {
        if (!p.opened && m.vy < 0 && overlap(m.r, p.r)) this.openMystery(p);
        continue;
      }
      const hit = Math.abs(p.x - cx) < m.r.w / 2 + 30 && Math.abs(p.y - cy) < m.r.h / 2 + 30;
      if (!hit) continue;
      if (p.kind === 'coin') {
        this.score.coins++;
        this.run.coins = this.score.coins;
        if (this.meter.add(CFG.meter.perCoin)) this.game.events.emit('hud:toast', 'POWER PUNCH READY!');
        audio.play('coin');
      } else if (p.kind === 'gem') {
        this.score.gems++;
        this.run.gems = this.score.gems;
        this.meter.add(2);
        audio.play('powerup');
        this.game.events.emit('hud:toast', '+50 GEM');
        this.fx.play('fx_status', 'sparkle', p.x, p.y);
      } else this.applyPower(POWER_NAMES[p.pu] ?? 'star');
      p.kill();
    }
  }
  private applyPower(n: PowerName): void {
    audio.play('powerup');
    const life = this.pu.activate(n);
    if (life) {
      if (this.run.hearts < CFG.hearts) this.run.hearts++;
      else this.score.bonus += 100;
      this.fx.play('fx_status', 'life_burst', MASCOT_X, this.mascot.feet - 90, { scale: 1.1 });
    }
    if (n === 'star') this.mascot.star = true;
    this.game.events.emit('hud:toast', n === 'life' ? '+1 HEART' : n.toUpperCase() + '!', '#6cff4d');
  }
  private openMystery(p: Pickup): void {
    p.open();
    audio.play('powerup');
    this.fx.play('fx_status', 'sparkle', p.x, p.y);
    if (this.rng.chance(0.4))
      for (let i = 0; i < 5; i++)
        this.spawnPickup('coin', p.x - 80 + i * 40, p.y + 110 - Math.sin((Math.PI * i) / 4) * 40);
    else this.spawnPickup('power', p.x, p.y + 115, this.rng.int(0, 5));
  }

  // ------------------------------------------------------------------ run end / state sync
  private die(): void {
    this.phase = 'dead';
    this.phaseT = 0;
    this.deadSlow = 1;
    this.endT = 0;
    this.mascot.defeat();
    audio.stopMusic();
    audio.play('gameover');
    this.boss.marker.setVisible(false);
  }
  private deadSeq(dt: number): void {
    this.endT += dt;
    if (this.endT > 1.7 && !this.ending) {
      this.ending = true;
      const rec = {
        score: this.run.score,
        distance: Math.floor(this.distance),
        coins: this.score.coins,
        date: Date.now(),
      };
      Save.data.gems += this.score.gems;
      const { rank, newHigh } = Save.addRun(rec);
      void leaderboard.submit(rec);
      this.scene.stop('UI');
      this.scene.start('GameOver', {
        score: rec.score,
        distance: rec.distance,
        coins: rec.coins,
        newHigh,
        rank,
      });
    }
  }
  private syncRun(): void {
    const r = this.run,
      m = this.mascot;
    r.distance = this.distance;
    r.score = this.score.total(this.distance);
    r.coins = this.score.coins;
    r.gems = this.score.gems;
    r.kos = this.score.kos;
    r.meter = this.meter.value;
    r.meterFull = this.meter.full;
    r.jumpsLeft = m.onGround ? 2 : m.jumpsLeft;
    r.punchCd = m.punchCd;
    r.punchCdMax = this.glove ? CFG.punch.glovCooldown : CFG.punch.cooldown;
    r.speed = this.speed;
    this.pu.sync(r);
    m.star = this.pu.star > 0;
    r.boss = this.boss.active && this.bossPhase === 'fight';
    r.bossHp = this.boss.hp;
    r.bossMax = this.boss.max;
    const c = this.combo.mult;
    if (c !== this.lastComboMult) this.lastComboMult = c;
  }
  private updateAuras(): void {
    const m = this.mascot,
      a = this.auras,
      y = m.feet - 80;
    a.magnet.setVisible(this.pu.magnet > 0).setPosition(MASCOT_X, y);
    a.shield.setVisible(this.pu.shield > 0).setPosition(MASCOT_X, y);
    a.speed.setVisible(this.pu.speed > 0).setPosition(MASCOT_X - 90, y);
    a.glove.setVisible(this.pu.glove > 0).setPosition(m.front + 10, y);
  }

  // ------------------------------------------------------------------ pause + debug
  pauseGame(): void {
    if (this.phase === 'dead' || this.scene.isPaused() || !this.scene.isActive() || this.ending) return;
    const near = this.enemies
      .filter((e) => e.alive && e.x > MASCOT_X && e.x < W + 200)
      .sort((a, b) => a.x - b.x)
      .slice(0, 2)
      .map((e) => e.kind);
    controls.reset();
    this.scene.pause();
    this.scene.launch('Pause', { enemies: near.length ? near : ['goblin', 'bear'] });
  }
  private drawDebug(): void {
    const g = this.dbg;
    g.clear();
    const box = (r: Rect, c: number) => g.lineStyle(2, c, 1).strokeRect(r.x, r.y, r.w, r.h);
    box(this.mascot.r, 0x00ff00);
    const pb = punchBox(this.mascot.front, this.mascot.feet);
    if (this.mascot.punchActive) box(pb, 0xffff00);
    for (const e of this.enemies)
      if (e.active) {
        box(e.r, 0xff0000);
        if (e.attackActive) box(e.zone, 0xff8800);
      }
    for (const o of this.obstacles) if (o.active) box(o.r, 0xff00ff);
    for (const p of this.projectiles) if (p.active) box(p.r, 0xff6600);
    for (const p of this.pickups) if (p.active) box(p.r, 0x00ffff);
    if (this.boss.active) box(this.boss.r, 0xff0000);
    const st = this.enemies
      .filter((e) => e.active)
      .slice(0, 6)
      .map((e) => `${e.kind}:${e.state}`)
      .join(' ');
    this.dbgTxt.setText(
      `FPS ${Math.round(this.game.loop.actualFps)}  speed ${Math.round(this.speed)}  dist ${Math.floor(this.distance)}m  god ${this.god ? 'ON (G)' : 'off (G)'}\nboss ${this.bossPhase ?? '-'} ${this.boss.active ? this.boss.state + ' hp ' + this.boss.hp : ''}\n${st}`,
    );
  }
}
void FLAGS;
void H;
