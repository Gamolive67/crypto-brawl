import '@fontsource/bungee/400.css';
import '@fontsource/rajdhani/600.css';
import '@fontsource/rajdhani/700.css';
import Phaser from 'phaser';
import { H, W } from './config';
import { app } from './core/App';
import { FullscreenManager } from './core/FullscreenManager';
import { controls } from './core/InputManager';
import { OrientationManager } from './core/OrientationManager';
import { WakeLock } from './core/WakeLock';
import { Boot } from './scenes/Boot';
import { Game } from './scenes/Game';
import { GameOver } from './scenes/GameOver';
import { HighScores } from './scenes/HighScores';
import { Loading } from './scenes/Loading';
import { Menu } from './scenes/Menu';
import { Modal } from './scenes/Modals';
import { Pause } from './scenes/Pause';
import { SettingsScene } from './scenes/Settings';
import { UIScene } from './scenes/UI';
import { audio } from './systems/Audio';
import { DPR } from './util';

async function start(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load('32px Bungee'),
      document.fonts.load('700 24px Rajdhani'),
      document.fonts.load('600 24px Rajdhani'),
    ]);
  } catch {
    /* fonts fall back */
  }
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: Math.round(W * DPR),
    height: Math.round(H * DPR),
    backgroundColor: '#0A0F2E',
    transparent: false,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true, powerPreference: 'high-performance' },
    input: { activePointers: 4, touch: { capture: true } },
    fps: { target: 60 },
    disableContextMenu: true,
    scene: [Boot, Loading, Menu, Modal, SettingsScene, Game, UIScene, Pause, GameOver, HighScores],
  });
  const init = () => {
    app.orient = new OrientationManager(game);
    app.wake = new WakeLock();
    app.fullscreen = new FullscreenManager(app.orient, app.wake, () => audio.unlock());
    controls.onFullscreen = () => app.fullscreen.toggle();
    controls.onMute = () => audio.toggleMute();
    (window as any).__game = game;
  };
  if (game.isBooted) init();
  else game.events.once(Phaser.Core.Events.READY, init);

  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  let last = 0;
  document.addEventListener(
    'touchend',
    (e) => {
      const n = Date.now();
      if (n - last < 320) e.preventDefault();
      last = n;
    },
    { passive: false },
  );
  if ('serviceWorker' in navigator && import.meta.env.PROD)
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}
void start();
