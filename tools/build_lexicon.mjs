// Prüft alle ausgezogenen Wörter gegen die Quelle und schreibt das große Formenverzeichnis.
//
// Aufruf:  node tools/build_lexicon.mjs <zwischenordner> [--report]
//   <zwischenordner> wie bei tools/extract_lexicon.py (enthält candidates.jsonl)
//
// Weicht eine gebildete Form ab, wird sie als Ausnahme zum Wort gespeichert. Wörter, die sich auch
// so nicht fehlerfrei bilden lassen, kommen nicht ins Verzeichnis.
import { createReadStream, mkdirSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { compareEntry } from './morph_reference.mjs';
import { packEntry } from '../js/grammar/big-lexicon.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const [cache, ...flags] = process.argv.slice(2);
if (!cache) throw new Error('Zwischenordner fehlt.');

const MAX_EXCEPTIONS = 40;
const lines = [];
const stats = {};
const dropped = [];

for await (const line of createInterface({ input: createReadStream(`${cache}/candidates.jsonl`), crlfDelay: Infinity })) {
  const { entry, source } = JSON.parse(line);
  const total = (stats[entry.k] ??= { words: 0, byRule: 0, withExceptions: 0, dropped: 0, forms: 0, exceptions: 0 });
  let result = compareEntry(entry, source);
  if (result.wrong.length) {
    const broken = result.wrong[0].startsWith('Fehler');
    const count = broken ? Infinity : Object.keys(result.fixes).length;
    if (count <= MAX_EXCEPTIONS) {
      entry.x = result.fixes;
      result = compareEntry(entry, source);
    }
    if (result.wrong.length) {
      total.dropped += 1;
      dropped.push(`${entry.k} ${entry.pp.join(', ')}: ${result.wrong[0]}`);
      continue;
    }
    total.withExceptions += 1;
    total.exceptions += count;
  } else {
    total.byRule += 1;
  }
  total.words += 1;
  total.forms += result.checked;
  lines.push(packEntry(entry));
}

// Nach Stichwort sortiert: lässt sich gut vergleichen und packt besser.
lines.sort();
mkdirSync(`${root}data/lexicon`, { recursive: true });
writeFileSync(`${root}data/lexicon/lexicon.txt`, `${lines.join('\n')}\n`);
console.log(stats);
console.log(`${lines.length} Wörter -> data/lexicon/lexicon.txt`);
if (flags.includes('--report')) writeFileSync(`${cache}/dropped.txt`, dropped.join('\n'));
