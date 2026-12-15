import Phaser from 'phaser';
import { Hud } from '../ui/Hud';
import { initCam } from '../util';

/** HUD scene: runs on top of Game. Game talks to it through game.events ("hud:*"). */
export class UIScene extends Phaser.Scene {
  private hud!: Hud;
  constructor() {
    super('UI');
  }
  create(): void {
    initCam(this);
    this.input.addPointer(3); // multitouch: jump + punch together
    this.hud = new Hud(this, this.game);
    const ev = this.game.events;
    ev.on('hud:banner', this.hud.setBanner, this.hud);
    ev.on('hud:combo', this.hud.showCombo, this.hud);
    ev.on('hud:toast', this.hud.showToast, this.hud);
    ev.on('hud:red', this.hud.pulseRed, this.hud);
    ev.on('hud:tutorial', this.hud.showTutorial, this.hud);
    ev.on('hud:input', this.hud.noteInput, this.hud);
    this.events.once('shutdown', () =>
      ['hud:banner', 'hud:combo', 'hud:toast', 'hud:red', 'hud:tutorial', 'hud:input'].forEach((e) =>
        ev.off(e),
      ),
    );
  }
  update(): void {
    this.hud.update();
  }
}
