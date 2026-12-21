# Crypto Pacman Brawl: Run and Punch

Phaser 3 + TypeScript (strict) + Vite. 2D endless runner with combat, 1280x720 design resolution, forced landscape, PWA.

## Setup
```
npm install
npm run assets:sync   # copies assets/processed -> public/assets (also runs before dev/build)
npm run dev           # dev server (LAN accessible, for phone tests)
npm run build         # tsc + static site in dist/
npm run preview
npm test              # vitest (pointer math, chunk fairness, punch box, combo/score/meter, director)
```
Deploy: upload `dist/` anywhere (Netlify: drag-and-drop the folder). Must be served over HTTPS for fullscreen / wake lock / service worker.

## Where to tune
- `src/config.ts`: every gameplay number, layout constants and flags (`useEmblemSigns`, `SEED_DEMO_LEADERBOARD`, `orientationMode`; `?orient=overlay` forces the rotate-overlay fallback).
- `src/branding.ts`: game title strings.
- `src/data/chunks.json`: 30 hand-authored chunks. Fairness (gap >= speed x 0.55 s) is enforced in `src/systems/Chunks.ts`.

## Audio
Procedural SFX + chiptune by default. Drop mp3 files into `public/assets/audio/` named: menu_music, background_music, boss_music, jump, punch, enemy_hit, enemy_ko, coin_collect, powerup, shield_break, player_hit, barrel_explode, boss_intro, game_over, victory, ui_tap, ui_back. They are detected at boot.
Optional hero art: `assets/processed/hero/mascot_hero.webp`.

## Leaderboard / wallet
`src/services/LeaderboardService.ts` (interface + LocalLeaderboard, TODO hooks) and `WalletService.ts` (interface + stub).

## Full screen / rotation on real devices
- Android Chrome: TAP TO START -> fullscreen + orientation lock.
- iPhone Safari: CSS rotation fallback (`force-landscape`) with remapped pointer input (`mapRotatedPointer`, unit tested); Add to Home Screen tip shown once.
- In-app browsers: "open in browser" banner.
- Test plan: portrait + start + jump/punch together; rotate to landscape (class removed, taps still hit); exit fullscreen then tap (re-enters); background the tab mid-run (Pause appears).
- Fullscreen is requested on `<html>` so UA :fullscreen styles cannot override the CSS rotation.

## Status / assumptions
- Only the Loading screen was viewed in a headless browser. Other screens' layouts and the gameplay are UNTESTED visually and in play; expect to nudge coordinates (`LAYOUT` in config.ts and constants in each scene).
- Assumed pickups powerups_00..05 = magnet, speed, shield, glove, life, star; mystery open frames 4-7; spikes dangerous on frames 3-5; break frames = frames 1-5.
- Not drawn separately: meter_empty, slider, plus_normal, pause_badge, boss_bar_60/30, obstacles.hover. Boss carpet is a generated texture.
- Missions / shop / modes are placeholders. Extra avatars are initials circles. Name edit uses window.prompt.

---
_Commit history was imported on 2026-12-21; commit dates follow file last-modified dates._
