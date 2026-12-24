// Generates public/data/index.json (slim index for all cards) and public/data/cards/<issuer>.json
// (full CardDoc records per issuer, fetched on demand by /cards/card/?id=...). Runs before next build.
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { toIndexCard } from '../lib/cards/engine.ts';
import { loadAllCards } from '../lib/cards/loader.ts';
import type { CardDoc, CardIndexFile } from '../lib/cards/types.ts';

const outRoot = resolve(process.cwd(), 'public', 'data');
const all = loadAllCards();
const index: CardIndexFile = {
  version: 1,
  count: all.length,
  cards: all.map(toIndexCard),
};
const byIssuer = new Map<string, CardDoc[]>();
for (const card of all) {
  const list = byIssuer.get(card.issuerId) ?? [];
  list.push(card);
  byIssuer.set(card.issuerId, list);
}
const indexJson = JSON.stringify(index);
mkdirSync(dirname(outRoot), { recursive: true });
const staging = mkdtempSync(join(dirname(outRoot), '.data-'));
const next = join(staging, 'next');
const previous = join(staging, 'previous');
let published = false;
try {
  const issuerDir = join(next, 'cards');
  mkdirSync(issuerDir, { recursive: true });
  writeFileSync(join(next, 'index.json'), indexJson);
  for (const [issuer, cards] of byIssuer) {
    writeFileSync(join(issuerDir, `${issuer}.json`), JSON.stringify(cards));
  }
  if (existsSync(outRoot)) renameSync(outRoot, previous);
  try {
    renameSync(next, outRoot);
    published = true;
  } catch (error) {
    if (existsSync(previous)) renameSync(previous, outRoot);
    throw error;
  }
} finally {
  // Retain the backup if restoration itself fails, rather than deleting the last complete output.
  if (published || !existsSync(previous)) rmSync(staging, { recursive: true, force: true });
}

const indexKb = (Buffer.byteLength(indexJson) / 1024).toFixed(1);
console.log(`build-data: wrote ${all.length} cards (${indexKb} KB index) across ${byIssuer.size} issuers.`);
