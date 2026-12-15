export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface RunRecord {
  score: number;
  distance: number;
  coins: number;
  date: number;
}
export interface Settings {
  sound: boolean;
  music: boolean;
  vibration: boolean;
  fullscreen: boolean;
  reduceFx: boolean;
  swapButtons: boolean;
  sfxVol: number;
  musicVol: number;
}
export interface SaveData {
  highScore: number;
  runs: RunRecord[];
  coins: number;
  gems: number;
  settings: Settings;
  name: string;
  xp: number;
  daily: { last: string; streak: number };
  tutorialSeen: boolean;
  iosTipDismissed: boolean;
  missions: Record<string, number>;
}
/** Live run info shared between Game and UI scenes (mutated in place, no allocations). */
export interface RunState {
  coins: number;
  gems: number;
  distance: number;
  score: number;
  hearts: number;
  meter: number;
  meterFull: boolean;
  jumpsLeft: number;
  punchCd: number;
  punchCdMax: number;
  glove: boolean;
  speed: number;
  boss: boolean;
  bossHp: number;
  bossMax: number;
  timers: { magnet: number; speed: number; glove: number; star: number; shield: number };
  kos: number;
  best: number;
}
export type Dir = 'jump' | 'punch';
