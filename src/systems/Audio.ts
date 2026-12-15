import Phaser from 'phaser';
import { Save } from '../core/Storage';

export const AUDIO_FILES = [
  'menu_music',
  'background_music',
  'boss_music',
  'jump',
  'punch',
  'enemy_hit',
  'enemy_ko',
  'coin_collect',
  'powerup',
  'shield_break',
  'player_hit',
  'barrel_explode',
  'boss_intro',
  'game_over',
  'victory',
  'ui_tap',
  'ui_back',
];
/** logical sfx name -> real file key (used automatically if public/assets/audio/<key>.mp3 exists). */
const FILE_OF: Record<string, string> = {
  jump: 'jump',
  punch: 'punch',
  hit: 'enemy_hit',
  ko: 'enemy_ko',
  coin: 'coin_collect',
  powerup: 'powerup',
  shield: 'shield_break',
  hurt: 'player_hit',
  explode: 'barrel_explode',
  siren: 'boss_intro',
  gameover: 'game_over',
  victory: 'victory',
  tap: 'ui_tap',
  back: 'ui_back',
};
type Track = 'menu' | 'game' | 'boss';
const N = (s: string) =>
  (
    ({
      C2: 65.4,
      D2: 73.4,
      E2: 82.4,
      F2: 87.3,
      G2: 98,
      A2: 110,
      B2: 123.5,
      C3: 130.8,
      D3: 146.8,
      E3: 164.8,
      G3: 196,
      A3: 220,
      C4: 261.6,
      D4: 293.7,
      E4: 329.6,
      F4: 349.2,
      G4: 392,
      A4: 440,
      B4: 493.9,
      C5: 523.3,
      D5: 587.3,
      E5: 659.3,
    }) as Record<string, number>
  )[s] ?? 0;
const SONGS: Record<Track, { bpm: number; lead: string[]; bass: string[] }> = {
  menu: {
    bpm: 100,
    lead: 'E4 - G4 - A4 - G4 - E4 - D4 - C4 - D4 - E4 - G4 - A4 B4 A4 - G4 -'.split(' '),
    bass: 'C2 - - - G2 - - - A2 - - - E2 - - -'.split(' '),
  },
  game: {
    bpm: 142,
    lead: 'A4 - C5 A4 E5 - C5 A4 G4 - B4 G4 D5 - B4 G4 F4 - A4 F4 C5 - A4 F4 E4 G4 B4 G4 D5 B4 G4 -'.split(
      ' ',
    ),
    bass: 'A2 A2 A3 A2 G2 G2 G3 G2 F2 F2 F3 F2 E2 E2 E3 E2'.split(' '),
  },
  boss: {
    bpm: 168,
    lead: 'E4 E4 - E5 D5 - C5 - B4 B4 - B5 A4 - G4 - E4 E4 - E5 D5 - C5 B4 A4 - G4 - E4 - - -'.split(' '),
    bass: 'E2 E2 E2 E2 E2 E2 G2 G2 A2 A2 A2 A2 B2 B2 B2 B2'.split(' '),
  },
};

export class AudioSystem {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private mus!: GainNode;
  private scene: Phaser.Scene | null = null;
  private files = new Set<string>();
  private track: Track | null = null;
  private fileMusic: Phaser.Sound.BaseSound | null = null;
  private timer = 0;
  private step = 0;
  private nextT = 0;
  private lastCoin = 0;
  private coinStep = 0;
  muted = false;

  /** Probe which optional audio files exist (HEAD requests; 404s are fine). */
  static async probe(): Promise<string[]> {
    const found: string[] = [];
    await Promise.all(
      AUDIO_FILES.map(async (k) => {
        try {
          const r = await fetch(`assets/audio/${k}.mp3`, { method: 'HEAD' });
          const ct = r.headers.get('content-type') ?? '';
          if (r.ok && /audio|mpeg|octet/.test(ct)) found.push(k);
        } catch {
          /* offline: no files */
        }
      }),
    );
    return found;
  }
  bind(scene: Phaser.Scene, files: string[]): void {
    this.scene = scene;
    this.files = new Set(files);
  }
  unlock(): void {
    if (!this.ctx) {
      const C = (window.AudioContext || (window as any).webkitAudioContext) as
        typeof AudioContext | undefined;
      if (!C) return;
      this.ctx = new C();
      this.master = this.ctx.createGain();
      this.sfx = this.ctx.createGain();
      this.mus = this.ctx.createGain();
      this.sfx.connect(this.master);
      this.mus.connect(this.master);
      this.master.connect(this.ctx.destination);
      Save.onChange(() => this.applyVolumes());
      this.applyVolumes();
    }
    void this.ctx.resume();
    const sm = this.scene?.sound as any;
    if (sm?.unlock) sm.unlock?.();
  }
  applyVolumes(): void {
    if (!this.ctx) return;
    const s = Save.settings;
    this.sfx.gain.value = s.sound && !this.muted ? s.sfxVol : 0;
    this.mus.gain.value = s.music && !this.muted ? s.musicVol * 0.5 : 0;
    if (this.fileMusic && 'setVolume' in this.fileMusic)
      (this.fileMusic as any).setVolume(s.music && !this.muted ? s.musicVol : 0);
  }
  toggleMute(): void {
    this.muted = !this.muted;
    this.applyVolumes();
  }

  private tone(
    f: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    slide = 0,
    delay = 0,
    dest?: AudioNode,
  ): void {
    if (!this.ctx || f <= 0) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(),
      g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest ?? this.sfx);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  private noise(dur: number, vol: number, hp = 800, delay = 0, dest?: AudioNode): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay,
      n = Math.floor(this.ctx.sampleRate * dur);
    const b = this.ctx.createBuffer(1, n, this.ctx.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = hp;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(dest ?? this.sfx);
    s.start(t);
  }

  play(name: string): void {
    const file = FILE_OF[name];
    if (file && this.files.has(file) && this.scene) {
      const s = Save.settings;
      if (s.sound && !this.muted) this.scene.sound.play(file, { volume: s.sfxVol });
      return;
    }
    if (!this.ctx) return;
    switch (name) {
      case 'jump':
        this.tone(300, 0.16, 'square', 0.22, 420);
        break;
      case 'punch':
        this.noise(0.12, 0.35, 1500);
        this.tone(180, 0.1, 'sawtooth', 0.15, -80);
        break;
      case 'hit':
        this.tone(220, 0.1, 'square', 0.3, -140);
        this.noise(0.06, 0.3, 2000);
        break;
      case 'ko':
        this.tone(520, 0.18, 'square', 0.28, -380);
        this.tone(300, 0.2, 'triangle', 0.25, -200, 0.06);
        break;
      case 'coin': {
        const now = performance.now();
        this.coinStep = now - this.lastCoin < 450 ? Math.min(this.coinStep + 1, 8) : 0;
        this.lastCoin = now;
        const f = 880 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12, 14][this.coinStep] / 12);
        this.tone(f, 0.09, 'square', 0.16);
        this.tone(f * 1.5, 0.12, 'square', 0.12, 0, 0.06);
        break;
      }
      case 'powerup':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, 'square', 0.2, 0, i * 0.07));
        break;
      case 'shield':
        this.noise(0.3, 0.3, 3000);
        this.tone(900, 0.3, 'sawtooth', 0.15, -700);
        break;
      case 'hurt':
        this.tone(200, 0.3, 'sawtooth', 0.32, -150);
        this.noise(0.15, 0.25, 400);
        break;
      case 'explode':
        this.noise(0.5, 0.55, 80);
        this.tone(90, 0.4, 'sawtooth', 0.35, -60);
        break;
      case 'siren':
        for (let i = 0; i < 4; i++) {
          this.tone(600, 0.25, 'square', 0.2, 300, i * 0.3);
        }
        break;
      case 'ready':
        this.tone(440, 0.15, 'square', 0.2);
        break;
      case 'go':
        this.tone(880, 0.3, 'square', 0.25);
        this.tone(1320, 0.3, 'square', 0.15, 0, 0.05);
        break;
      case 'gameover':
        [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.3, 0, i * 0.22));
        break;
      case 'victory':
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.16, 'square', 0.22, 0, i * 0.1));
        break;
      case 'tap':
        this.tone(660, 0.05, 'square', 0.14);
        break;
      case 'back':
        this.tone(440, 0.07, 'square', 0.14, -120);
        break;
      case 'levelup':
        [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.25, 0, i * 0.08));
        break;
      case 'power':
        this.noise(0.4, 0.5, 200);
        this.tone(120, 0.45, 'sawtooth', 0.35, 300);
        break;
    }
  }

  playMusic(t: Track): void {
    if (this.track === t) return;
    this.stopMusic();
    this.track = t;
    const key = t === 'menu' ? 'menu_music' : t === 'boss' ? 'boss_music' : 'background_music';
    if (this.files.has(key) && this.scene) {
      this.fileMusic = this.scene.sound.add(key, { loop: true, volume: Save.settings.musicVol });
      this.fileMusic.play();
      this.applyVolumes();
      return;
    }
    if (!this.ctx) return;
    this.step = 0;
    this.nextT = this.ctx.currentTime + 0.05;
    this.timer = window.setInterval(() => this.sched(), 40);
  }
  stopMusic(): void {
    this.track = null;
    window.clearInterval(this.timer);
    this.fileMusic?.stop();
    this.fileMusic?.destroy();
    this.fileMusic = null;
  }
  private sched(): void {
    if (!this.ctx || !this.track) return;
    const song = SONGS[this.track];
    const stepDur = 60 / song.bpm / 2;
    while (this.nextT < this.ctx.currentTime + 0.15) {
      const d = this.nextT - this.ctx.currentTime;
      const l = song.lead[this.step % song.lead.length],
        b = song.bass[this.step % song.bass.length];
      this.tone(N(l), stepDur * 0.9, 'square', 0.09, 0, Math.max(0, d), this.mus);
      this.tone(N(b), stepDur * 1.8, 'triangle', 0.16, 0, Math.max(0, d), this.mus);
      if (this.step % 2 === 1) this.noise(0.03, 0.05, 6000, Math.max(0, d), this.mus);
      this.step++;
      this.nextT += stepDur;
    }
  }
}
export const audio = new AudioSystem();
