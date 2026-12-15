/** Every tunable number lives here. Units: px, seconds, px/s unless noted. */
export const W = 1280; // design width
export const H = 720; // design height
export const ROAD_Y = 560; // feet line of the road
export const PLATFORM_Y = 380; // elevated platform surface
export const MASCOT_X = 280; // mascot is fixed on screen
export const ROAD_ART_OFFSET = 70; // neon_road art top = ROAD_Y - this (kerb is above the walking line)

export const FLAGS = {
  useEmblemSigns: false, // sign_coin / sign_diamond props (emblems are meant to stay blurred)
  SEED_DEMO_LEADERBOARD: false, // fills the leaderboard with fake rows
  orientationMode: 'css-rotate' as 'css-rotate' | 'overlay', // forced landscape strategy (?orient=overlay overrides)
};

export const CFG = {
  world: { startSpeed: 420, maxSpeed: 760, maxAtMeters: 3000, pxPerMeter: 40, accelIn: 1.6 /* s after GO */ },
  physics: {
    gravity: 2400,
    jumpV: 880,
    doubleJumpV: 780,
    jumpCut: 0.45 /* vy multiplier when released early */,
    coyote: 0.09,
    buffer: 0.12,
    crouch: 0.06,
  },
  punch: {
    windup: 0.08,
    active: 0.18,
    cooldown: 0.35,
    reach: 120,
    height: 90,
    hitStop: 0.06,
    powerHitStop: 0.12,
    glovCooldown: 0.16,
  },
  meter: { segments: 10, perCoin: 1, perKO: 2, powerRadius: 700 },
  hearts: 3,
  invuln: 1.5,
  combo: { window: 2.5, cap: 6, koBase: 100 },
  score: { coin: 10, gem: 50, smash: 25, bossBonus: 5000, perfect: 2500 },
  hit: { mascotShrinkX: 0.7, mascotShrinkY: 0.9, enemyShrink: 0.8 },
  enemies: {
    ghost: { speed: 60, swoopRange: 360, swoopSpeed: 520, hp: 1, floatY: 460 },
    goblin: { speed: 130, attackRange: 140, windup: 0.2, active: 0.25, hp: 1 },
    bear: { speed: 70, attackRange: 190, hp: 2, waveSpeed: 480 },
    phantom: { speed: 110, tpEvery: 2.6, tpAhead: 260, telegraph: 0.5, hp: 1, attackRange: 140 },
    mine: { speed: 160, hp: 1, blastRadius: 160 },
  },
  boss: {
    baseHp: 10,
    hpPerBoss: 2,
    everyMeters: 1000,
    summonEvery: 12,
    farX: 960,
    slamWave: 520,
    carpetSpeed: 600,
    chargeWarn: 0.7,
    chargeSpeed: 980,
    walkSpeed: 150,
  },
  powerups: { magnet: 8, speed: 6, glove: 8, star: 5, magnetRadius: 260, speedBoost: 1.3 },
  difficulty: { rateBumpPerBoss: 0.1, minGapSeconds: 0.55 },
  stages: {
    goblin: 300,
    bear: 600,
    spikes: 600,
    barrels: 600,
    mystery: 600,
    mine: 800,
    boss: 1000,
    phantom: 1500,
  },
  hud: { safeMin: 24, touchBtn: 120, touchHit: 150, hintSeconds: 10 },
  levelUpEvery: 500, // meters
};

export const DEPTH = {
  bg: 0,
  far: 1,
  mid: 2,
  near: 3,
  props: 5,
  road: 6,
  plat: 7,
  ent: 10,
  mascot: 15,
  fx: 30,
  flash: 40,
};
export const COLORS = {
  navy: 0x0a0f2e,
  cyan: 0x35d8ff,
  gold: 0xffd21f,
  red: 0xff3b3b,
  green: 0x6cff4d,
  purple: 0xb04bff,
};

/** Menu / screen layout (design units, derived from the reference screens). */
export const LAYOUT = {
  // native (unscaled 580x201) coordinates inside ui_menu/profile_frame
  profile: {
    x: 24,
    y: 16,
    scale: 0.5,
    avatar: { x: 79, y: 85, size: 138 },
    name: { x: 186, y: 50 },
    lvl: { x: 186, y: 92 },
    bar: { x: 166, y: 122, w: 384, h: 38 },
  },
  currency: { y: 36, coinX: 1010, gemX: 1150 },
  logo: { x: 640, y: 128, scale: 0.66 },
  buttons: {
    play: { y: 296, w: 400, h: 112 },
    modes: { y: 380, w: 300, h: 80 },
    chars: { y: 456, w: 300, h: 80 },
    shop: { y: 532, w: 300, h: 80 },
  },
  nav: { y: 650, size: 92, gap: 16 },
};
