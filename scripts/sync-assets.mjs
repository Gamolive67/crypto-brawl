// Copies the processed art pack into public/assets (only what the game loads).
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const SRC = 'assets/processed';
const DST = 'public/assets';
if (!existsSync(SRC)) {
  console.warn('[assets:sync] ' + SRC + ' not found, skipping');
  process.exit(0);
}
mkdirSync(DST, { recursive: true });
const copy = (rel, filter) => {
  const from = join(SRC, rel);
  if (!existsSync(from)) return console.warn('[assets:sync] missing ' + rel);
  cpSync(from, join(DST, rel), { recursive: true, filter });
};
copy('atlases', (p) => !/avatar_.*\.png$/.test(p));
copy('backgrounds');
copy('parallax', (p) => !/_screen\.webp$/.test(p));
copy('hero');
for (const f of ['animations.json', 'hitboxes.json', 'ui_names.json']) copy(f);
console.log('[assets:sync] done: ' + readdirSync(DST).join(', '));
