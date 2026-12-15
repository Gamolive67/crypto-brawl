import { CFG } from '../config';
import { Rng } from './Rng';
import raw from '../data/chunks.json';

export interface ChunkItem {
  t: string;
  dx: number;
  y?: number;
  n?: number;
  gap?: number;
  peak?: number;
  mid?: number;
}
export interface Chunk {
  id: string;
  minDist: number;
  maxDist?: number;
  weight: number;
  length: number;
  items: ChunkItem[];
}
export const CHUNKS: Chunk[] = raw as Chunk[];

/** Ground hazards that need a response. (mineStatic sits on a platform and is not a ground hazard.) */
export const HAZARDS = new Set([
  'barrier',
  'crate',
  'barrel',
  'sign',
  'spikes',
  'ghost',
  'goblin',
  'bear',
  'phantom',
  'mine',
]);

export function minHazardGap(c: Chunk): number {
  const xs = c.items
    .filter((i) => HAZARDS.has(i.t))
    .map((i) => i.dx)
    .sort((a, b) => a - b);
  let g = Infinity;
  for (let i = 1; i < xs.length; i++) g = Math.min(g, xs[i] - xs[i - 1]);
  return g;
}
export const requiredGap = (speed: number): number => speed * CFG.difficulty.minGapSeconds;

/** Fairness: consecutive hazards must be >= speed * 0.55 s apart (no two unavoidable hazards in a row). */
export function isFair(c: Chunk, speed: number): boolean {
  return minHazardGap(c) >= requiredGap(speed);
}

/** Stretch spacing (up to 2.2x) so an authored chunk stays fair at high speed; null if it cannot be made fair. */
export function layoutChunk(c: Chunk, speed: number): Chunk | null {
  const g = minHazardGap(c);
  const need = requiredGap(speed);
  if (g >= need) return c;
  const f = need / g;
  if (f > 2.2) return null;
  return { ...c, length: c.length * f, items: c.items.map((i) => ({ ...i, dx: i.dx * f })) };
}

export function pickChunk(
  rng: Rng,
  meters: number,
  speed: number,
  rateMultiplier = 1,
  chunks: Chunk[] = CHUNKS,
): Chunk {
  const pool: { c: Chunk; w: number }[] = [];
  for (const c of chunks) {
    if (meters < c.minDist || (c.maxDist !== undefined && meters >= c.maxDist)) continue;
    const l = layoutChunk(c, speed);
    if (!l) continue;
    const hazards = c.items.filter((i) => HAZARDS.has(i.t)).length;
    // later rate bumps favour chunks with hazards
    pool.push({ c: l, w: c.weight * (hazards > 0 ? rateMultiplier : 1) });
  }
  if (!pool.length) return chunks[0];
  const total = pool.reduce((s, p) => s + p.w, 0);
  let r = rng.next() * total;
  for (const p of pool) {
    r -= p.w;
    if (r <= 0) return p.c;
  }
  return pool[pool.length - 1].c;
}
