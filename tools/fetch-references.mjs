#!/usr/bin/env node
// tools/fetch-references.mjs — downloads the Currency Wars (Honkai: Star Rail) screenshots the Astral look is drawn from
// into reference/currency-wars/ (gitignored: (c) HoYoverse, for local comparison only, NEVER committed; docs/UI-STYLE.md §1).
//
//   node tools/fetch-references.mjs          # fetch what is missing
//   node tools/fetch-references.mjs --force  # fetch everything again
//
// Sources: Prydwen's Currency Wars guide (curr_N.webp; there is no curr_6). The HSR fandom wiki's tutorial images
// (Tutorial/Currency_Wars) sit behind a bot check: capture those from a browser into reference/currency-wars/wiki/.
import { mkdir, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'reference', 'currency-wars', 'prydwen');
const FORCE = process.argv.includes('--force');
const IDS = Array.from({ length: 22 }, (_, i) => i + 1).filter((i) => i !== 6);

const exists = (p) => access(p).then(() => true, () => false);
await mkdir(OUT, { recursive: true });
let got = 0;
for (const id of IDS) {
  const file = join(OUT, `curr_${id}.webp`);
  if (!FORCE && await exists(file)) continue;
  const res = await fetch(`https://cdn.prydwen.gg/images/honkai-star-rail/generic/curr_${id}.webp`);
  if (!res.ok) { console.warn(`curr_${id}: HTTP ${res.status}`); continue; }
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
  got += 1;
}
console.log(`reference/currency-wars/prydwen: ${got} fetched, ${IDS.length - got} already there or missing`);
