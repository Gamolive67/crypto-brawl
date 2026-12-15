import type { RunRecord, SaveData, Settings } from '../types';

const KEY = 'cpb.save.v1';
export const defaultSettings = (): Settings => ({
  sound: true,
  music: true,
  vibration: true,
  fullscreen: true,
  reduceFx: false,
  swapButtons: false,
  sfxVol: 0.8,
  musicVol: 0.6,
});
const defaults = (): SaveData => ({
  highScore: 0,
  runs: [],
  coins: 0,
  gems: 0,
  settings: defaultSettings(),
  name: 'Player001',
  xp: 0,
  daily: { last: '', streak: 0 },
  tutorialSeen: false,
  iosTipDismissed: false,
  missions: {},
});

/** XP -> level (pure, tested). Each level needs 25% more XP than the previous one, starting at 100. */
export function levelFromXp(xp: number): { level: number; cur: number; need: number } {
  let level = 1;
  let need = 100;
  let cur = Math.max(0, xp);
  while (cur >= need && level < 999) {
    cur -= need;
    level++;
    need = Math.round(need * 1.25);
  }
  return { level, cur, need };
}

type Listener = () => void;
class SaveStore {
  data: SaveData = defaults();
  private listeners: Listener[] = [];
  constructor() {
    this.load();
  }
  load(): void {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<SaveData>;
        const d = defaults();
        this.data = {
          ...d,
          ...p,
          settings: { ...d.settings, ...(p.settings ?? {}) },
          daily: { ...d.daily, ...(p.daily ?? {}) },
        };
      }
    } catch {
      /* private mode / corrupt: keep defaults */
    }
  }
  commit(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* ignore */
    }
    this.listeners.forEach((l) => l());
  }
  onChange(l: Listener): () => void {
    this.listeners.push(l);
    return () => {
      this.listeners = this.listeners.filter((x) => x !== l);
    };
  }
  get settings(): Settings {
    return this.data.settings;
  }
  addRun(r: RunRecord): { rank: number; newHigh: boolean } {
    const newHigh = r.score > this.data.highScore;
    if (newHigh) this.data.highScore = r.score;
    this.data.runs.unshift(r);
    this.data.runs = this.data.runs.slice(0, 20);
    this.data.coins += r.coins;
    this.data.xp += Math.floor(r.score / 50);
    this.commit();
    const rank = [...this.data.runs].sort((a, b) => b.score - a.score).findIndex((x) => x === r) + 1;
    return { rank, newHigh };
  }
}
export const Save = new SaveStore();
