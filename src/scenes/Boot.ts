import Phaser from 'phaser';
import { app } from '../core/App';
import { AudioSystem, audio } from '../systems/Audio';
import { createBootAnims } from '../systems/Anims';

/** Loads ONLY the loading-screen essentials, then starts Loading. */
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  preload(): void {
    this.load.image('bg_loading', 'assets/backgrounds/bg_loading.webp');
    this.load.image('bg_page_blur', 'assets/backgrounds/bg_page_blur.webp');
    this.load.atlas('pack_boot', 'assets/atlases/pack_boot.webp', 'assets/atlases/pack_boot.json');
  }
  create(): void {
    createBootAnims(this);
    const heroP = fetch('assets/hero/mascot_hero.webp', { method: 'HEAD' })
      .then((r) => r.ok && /image/.test(r.headers.get('content-type') ?? ''))
      .catch(() => false);
    const race = <T>(p: Promise<T>, d: T) =>
      Promise.race([p, new Promise<T>((r) => setTimeout(() => r(d), 2500))]);
    void Promise.all([race(AudioSystem.probe(), [] as string[]), race(heroP, false)]).then(
      ([files, hero]) => {
        app.audioFiles = files;
        app.hasHero = hero;
        audio.bind(this, files);
        this.scene.start('Loading');
      },
    );
  }
}
