import { FLAGS } from '../config';
import { Save } from '../core/Storage';
import type { RunRecord } from '../types';

export type Scope = 'global' | 'friends' | 'me';
export interface LbEntry {
  name: string;
  distance: number;
  coins: number;
  score: number;
  date: number;
  isPlayer: boolean;
  avatar: string;
}
export interface LeaderboardService {
  submit(run: RunRecord): Promise<{ rank: number }>;
  getTop(n: number, scope: Scope): Promise<LbEntry[]>;
  readonly remote: boolean;
}
const FAKE = [
  'Satoshi_N',
  'HODLer',
  'MoonBoi',
  'DiamondH',
  'PunchKing',
  'RugSurvivor',
  'GigaBrain',
  'Whale42',
];
const AVATARS = ['avatar_ghost', 'avatar_goblin', 'avatar_bear', 'avatar_phantom'];

export class LocalLeaderboard implements LeaderboardService {
  readonly remote = false;
  async submit(run: RunRecord): Promise<{ rank: number }> {
    // TODO(backend): POST the run (+ wallet signature) to the leaderboard API; local save is done by Save.addRun().
    const sorted = [...Save.data.runs].sort((a, b) => b.score - a.score);
    return { rank: sorted.findIndex((r) => r.date === run.date && r.score === run.score) + 1 };
  }
  async getTop(n: number, scope: Scope): Promise<LbEntry[]> {
    // TODO(backend): global / friends scopes call the remote API here.
    if (FLAGS.SEED_DEMO_LEADERBOARD && scope !== 'me') return this.fake(n);
    if (scope !== 'me') return [];
    const mine = [...Save.data.runs].sort((a, b) => b.score - a.score).slice(0, n);
    const out: LbEntry[] = mine.map((r) => ({
      name: Save.data.name,
      distance: r.distance,
      coins: r.coins,
      score: r.score,
      date: r.date,
      isPlayer: true,
      avatar: 'avatar_player',
    }));
    if (FLAGS.SEED_DEMO_LEADERBOARD) out.push(...this.fake(n - out.length));
    return out.sort((a, b) => b.score - a.score).slice(0, n);
  }
  private fake(n: number): LbEntry[] {
    return Array.from({ length: Math.max(0, n) }, (_, i) => ({
      name: FAKE[i % FAKE.length] + (i >= FAKE.length ? i : ''),
      distance: 4200 - i * 180,
      coins: 900 - i * 31,
      score: 98000 - i * 4100,
      date: 0,
      isPlayer: false,
      avatar: i < 4 ? AVATARS[i] : 'initials',
    }));
  }
}
export const leaderboard: LeaderboardService = new LocalLeaderboard();
