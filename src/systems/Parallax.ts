import Phaser from 'phaser';
import { DEPTH, H, ROAD_ART_OFFSET, ROAD_Y, W } from '../config';
import { warnOnce } from '../util';

/** Tiled parallax layers + tiled road. scroll(px) is the world scroll in pixels. */
export class Parallax {
  private layers: { t: Phaser.GameObjects.TileSprite; f: number }[] = [];
  private road?: Phaser.GameObjects.TileSprite;
  private refl?: Phaser.GameObjects.TileSprite;
  private under?: Phaser.GameObjects.TileSprite;
  constructor(scene: Phaser.Scene) {
    scene.add.rectangle(W / 2, H / 2, W, H, 0x0a0f2e).setDepth(DEPTH.bg - 1);
    if (scene.textures.exists('sky_grad')) scene.add.image(W / 2, H / 2, 'sky_grad');
    const add = (key: string, f: number, depth: number, anchorBottom: number) => {
      if (!scene.textures.exists(key)) {
        warnOnce('missing parallax ' + key);
        return;
      }
      const src = scene.textures.get(key).getSourceImage() as HTMLImageElement;
      const scale = H / src.height; // cover height; tile horizontally
      const t = scene.add
        .tileSprite(0, anchorBottom, W / scale, src.height, key)
        .setOrigin(0, 1)
        .setScale(scale)
        .setDepth(depth);
      this.layers.push({ t, f });
    };
    add('par_far', 0.08, DEPTH.far, H);
    if (scene.textures.exists('props') && scene.textures.get('props').has('moon'))
      scene.add
        .image(300, 120, 'props', 'moon')
        .setDepth(DEPTH.far + 0.5)
        .setScrollFactor(0);
    add('par_mid', 0.22, DEPTH.mid, H);
    add('par_near', 0.45, DEPTH.near, H);
    const g = scene.textures.exists('ground') ? scene.textures.get('ground') : null;
    if (g?.has('neon_road')) {
      const top = ROAD_Y - ROAD_ART_OFFSET;
      if (g.has('road_underside'))
        this.under = scene.add
          .tileSprite(0, top + 150, W, 159, 'ground', 'road_underside')
          .setOrigin(0, 0)
          .setDepth(DEPTH.road - 0.1);
      this.road = scene.add
        .tileSprite(0, top, W, 194, 'ground', 'neon_road')
        .setOrigin(0, 0)
        .setDepth(DEPTH.road);
      if (g.has('reflection_overlay'))
        this.refl = scene.add
          .tileSprite(0, top + 60, W, 113, 'ground', 'reflection_overlay')
          .setOrigin(0, 0)
          .setDepth(DEPTH.road + 0.1)
          .setAlpha(0.4)
          .setBlendMode(Phaser.BlendModes.ADD);
    } else {
      warnOnce('missing ground/neon_road: using flat road');
      scene.add.rectangle(W / 2, ROAD_Y + (H - ROAD_Y) / 2, W, H - ROAD_Y, 0x1b1b4a).setDepth(DEPTH.road);
    }
  }
  scroll(px: number): void {
    for (const l of this.layers) l.t.tilePositionX = (px * l.f) / l.t.scaleX;
    if (this.road) this.road.tilePositionX = px;
    if (this.under) this.under.tilePositionX = px;
    if (this.refl) this.refl.tilePositionX = px * 1.0;
  }
}
