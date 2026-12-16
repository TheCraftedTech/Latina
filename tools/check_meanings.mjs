// Gegenprobe der deutschen Bedeutungen mit dem deutschen Wiktionary (unabhängige Quelle).
//
// Aufruf:  node tools/check_meanings.mjs <dewikt-latein.jsonl> [--list]
//   Die Datei ist der Latein-Auszug des deutschen Wiktionary von kaikki.org / wiktextract.
//
// „bestätigt“ heißt: mindestens ein Bedeutungswort steht auch dort. Alles andere ist nicht
// unbedingt falsch (andere Wortwahl), sollte aber von Hand angesehen werden.
import { createReadStream, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const [dump, ...flags] = process.argv.slice(2);
if (!dump) throw new Error('Datei des deutschen Wiktionary fehlt.');

const words = JSON.parse(readFileSync(new URL('../data/dictionary/words.json', import.meta.url), 'utf8')).entries;
const plain = (text) => text.normalize('NFD').replace(/[̄̆]/g, '').normalize('NFC').toLowerCase();
// Verben führt das deutsche Wiktionary unter dem Infinitiv.
const headOf = (word) => plain((word.k === 'Verb' && word.pp?.[1]) || word.id).replace(/-\d+$/, '');

const glosses = new Map();
for await (const line of createInterface({ input: createReadStream(dump), crlfDelay: Infinity })) {
  if (!line) continue;
  const entry = JSON.parse(line);
  const texts = [
    ...(entry.senses ?? []).flatMap((s) => s.glosses ?? []).filter((g) => !/(Person|Singular|Plural|Partizip) .*(des|von) |^Nebenform|^alternative/i.test(g)),
    ...(entry.translations ?? []).filter((t) => t.lang_code === 'de').map((t) => t.word)
  ];
  if (!texts.length) continue;
  const key = plain(entry.word);
  glosses.set(key, `${glosses.get(key) ?? ''} ${texts.join(' ')}`.toLowerCase());
}

const STOP = new Set(['der', 'die', 'das', 'und', 'oder', 'sich', 'mit', 'zum', 'zur', 'von', 'auf', 'ein', 'eine', 'etwas', 'sein', 'werden', 'nicht']);
/** Wortstämme, damit „Sklaven“ auch „Sklave“ findet. */
const stems = (text) =>
  text
    .toLowerCase()
    .split(/[^a-zäöüß]+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => (w.length > 5 ? w.slice(0, 5) : w));

let confirmed = 0;
let missing = 0;
const open = [];
for (const word of words) {
  const other = glosses.get(headOf(word));
  if (!other) {
    missing += 1;
    continue;
  }
  if (stems(word.de).some((stem) => other.includes(stem))) confirmed += 1;
  else open.push(`${headOf(word)} | ${word.de} | ${other.trim().slice(0, 110)}`);
}
console.log(`${words.length} Wörter: ${confirmed} bestätigt, ${open.length} ansehen, ${missing} dort nicht vorhanden`);
if (flags.includes('--list')) console.log(open.join('\n'));
