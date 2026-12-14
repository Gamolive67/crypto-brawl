import Phaser from 'phaser';
type Anim = { frames: { key: string; frame: string }[]; fps: number; loop: boolean; pivot: { x: number; y: number }; frameSize: [number, number] };
const W = 1280, CELL = 160;

class Preview extends Phaser.Scene {
  preload() {
    this.load.json('manifest', 'atlases/manifest.json');
    this.load.json('anims', 'animations.json');
    this.load.image('bg_menu', 'backgrounds/bg_menu.webp');
    this.load.image('bg_loading', 'backgrounds/bg_loading.webp');
    this.load.on('loaderror', (f: Phaser.Loader.File) => console.error('LOAD FAILED', f.key));
    this.load.once('filecomplete-json-manifest', (_k: string, _t: string, m: Record<string, string[]>) => {
      Object.values(m).flat().forEach(k => this.load.atlas(k, `atlases/${k}.webp`, `atlases/${k}.json`));
    });
  }
  create() {
    let y = 0;
    const label = (t: string, x: number, yy: number) => this.add.text(x, yy, t, { fontSize: '11px', color: '#fff' });
    for (const bg of ['bg_menu', 'bg_loading']) { this.add.image(0, y, bg).setOrigin(0).setDisplaySize(W, 720); y += 730; }
    const data = this.cache.json.get('anims') as Record<string, { anims: Record<string, Anim> }>;
    let i = 0;
    for (const { anims } of Object.values(data)) for (const [key, a] of Object.entries(anims)) {
      this.anims.create({ key, frames: a.frames, frameRate: a.fps, repeat: -1 });
      const x = (i % 8) * CELL, cy = y + Math.floor(i / 8) * CELL;
      const s = this.add.sprite(x + CELL / 2, cy + CELL / 2, a.frames[0].key, a.frames[0].frame).play(key);
      s.setOrigin(0.5).setScale(Math.min(1, (CELL - 16) / Math.max(...a.frameSize)));
      label(key, x + 2, cy + 2); i++;
    }
    y += Math.ceil(i / 8) * CELL + 20;
    const manifest = this.cache.json.get('manifest') as Record<string, string[]>;
    let x = 0, rowH = 0;
    for (const keys of Object.values(manifest)) for (const k of keys)
      for (const f of this.textures.get(k).getFrameNames()) {
        if (x + 130 > W) { x = 0; y += rowH + 24; rowH = 0; }
        const img = this.add.image(x + 65, y + 50, k, f).setOrigin(0.5);
        img.setScale(Math.min(1, 120 / img.width, 90 / img.height));
        label(f.slice(0, 18), x + 2, y + 98); x += 130; rowH = 96;
      }
    const height = y + 140;
    this.cameras.main.setBounds(0, 0, W, height);
    const scroll = (d: number) => { this.cameras.main.scrollY = Phaser.Math.Clamp(this.cameras.main.scrollY + d, 0, height - 720); };
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => scroll(dy));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (p.isDown) scroll(p.prevPosition.y - p.y); });
    document.body.dataset.ready = '1';
  }
}
new Phaser.Game({ type: Phaser.AUTO, width: W, height: 720, backgroundColor: '#0A0F2E', scene: Preview,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH } });
