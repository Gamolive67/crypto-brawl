import Phaser from 'phaser';
import { placeholderTex, texFor, warnOnce } from '../util';

interface AnimDef {
  frames: { key: string; frame: string }[];
  fps: number;
  loop: boolean;
  pivot?: { x: number; y: number };
  frameSize?: [number, number];
}
export interface SheetDef {
  anims: Record<string, AnimDef>;
  targetHeight?: number | Record<string, number>;
}
export type AnimData = Record<string, SheetDef>;
// placeholder texture is created lazily by util.img/spr; ensure it exists for actor()
export const animDur: Record<string, number> = {};

/** Builds every Phaser animation from animations.json (frames are never hard-coded). Missing frames are skipped with a warning. */
export function createAnims(scene: Phaser.Scene, data: AnimData): void {
  for (const [sheet, def] of Object.entries(data)) {
    for (const [key, a] of Object.entries(def.anims)) {
      if (scene.anims.exists(key)) continue;
      const frames: Phaser.Types.Animations.AnimationFrame[] = [];
      for (const f of a.frames) {
        const k = texFor(scene, sheet, f.frame);
        if (k) frames.push({ key: k, frame: f.frame });
        else warnOnce(`anim ${key}: missing frame ${f.frame}`);
      }
      if (!frames.length) continue;
      scene.anims.create({ key, frames, frameRate: a.fps, repeat: a.loop ? -1 : 0 });
      animDur[key] = frames.length / a.fps;
    }
  }
}
/** Boot-time animations from the small pack_boot atlas (frames named "mascot.run_00"). */
export function createBootAnims(scene: Phaser.Scene): void {
  const mk = (key: string, prefix: string, n: number, fps: number) => {
    if (scene.anims.exists('boot.' + key)) return;
    const frames = Array.from({ length: n }, (_, i) => ({
      key: 'pack_boot',
      frame: `${prefix}_${String(i).padStart(2, '0')}`,
    }));
    scene.anims.create({ key: 'boot.' + key, frames, frameRate: fps, repeat: -1 });
  };
  mk('mascot.run', 'mascot.run', 6, 14);
  mk('ghost.float', 'ghost.float', 6, 8);
  mk('goblin.run', 'goblin.run', 6, 12);
  mk('bear.run', 'bear.run', 6, 10);
  mk('coin', 'pickups.coin', 8, 14);
}

/** Pivot (origin) for an animation key such as "goblin.run", from animations.json. Defaults to centre. */
export function pivotOf(scene: Phaser.Scene, key: string): { x: number; y: number } {
  const data = scene.cache.json.get('animations') as AnimData | undefined;
  const [sheet] = key.split('.');
  const p = (data?.[sheet]?.anims[key] as AnimDef | undefined)?.pivot;
  return p ?? { x: 0.5, y: 0.5 };
}
/** Sprite from an animation key, origin = pivot (so (x,y) is the feet for ground characters). */
export function actor(
  scene: Phaser.Scene,
  x: number,
  y: number,
  key: string,
  scale = 1,
): Phaser.GameObjects.Sprite {
  const s = scene.add.sprite(x, y, placeholderTex(scene));
  const p = pivotOf(scene, key);
  s.setOrigin(p.x, p.y).setScale(scale);
  if (scene.anims.exists(key)) s.play(key);
  else warnOnce('missing anim ' + key);
  return s;
}
