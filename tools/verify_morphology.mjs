// Prüft jede von der App gebildete Form gegen die Tabellen der Quelle.
//
// Aufruf:  node tools/verify_morphology.mjs <zwischenordner> [--list] [--fixture]
//   <zwischenordner>  derselbe wie bei tools/import_vocabulary.py (enthält reference.json)
//   --list            alle Abweichungen ausgeben
//   --fixture         Stichprobe für die Unit-Tests nach tests/unit/fixtures schreiben
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compareEntry } from './morph_reference.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const [cache, ...flags] = process.argv.slice(2);
if (!cache) throw new Error('Zwischenordner fehlt.');

const words = JSON.parse(readFileSync(`${root}data/dictionary/words.json`, 'utf8')).entries;
const reference = JSON.parse(readFileSync(`${cache}/reference.json`, 'utf8'));

const totals = {};
const failures = [];
for (const entry of words) {
  if (!entry.pp || !reference[entry.id]) continue;
  const total = (totals[entry.k] ??= { words: 0, clean: 0, forms: 0, wrong: 0 });
  const result = compareEntry(entry, reference[entry.id]);
  total.words += 1;
  total.forms += result.checked;
  total.wrong += result.wrong.length;
  if (result.wrong.length) failures.push({ entry, wrong: result.wrong });
  else total.clean += 1;
}

console.table(totals);
console.log(`${failures.length} Wörter mit Abweichungen`);
if (flags.includes('--list')) {
  for (const { entry, wrong } of failures) {
    console.log(`${entry.id} [${entry.k}] ${entry.pp.join(', ')}: ${wrong.length}  ${wrong.slice(0, 3).join(' | ')}`);
  }
}

if (flags.includes('--fixture')) {
  // Eine Auswahl quer durch alle Muster; die Unit-Tests laufen damit ohne Netz.
  const ids = [
    'amo', 'moneo', 'rego', 'audio', 'capio', 'dico', 'facio', 'hortor', 'sequor', 'patior', 'audeo', 'gaudeo', 'sum', 'possum',
    'absum', 'prosum', 'eo', 'adeo', 'redeo', 'fero', 'affero', 'volo', 'nolo', 'malo', 'fio', 'memini', 'odi', 'licet', 'do',
    'puella', 'dominus', 'puer', 'ager', 'vir', 'templum', 'rex', 'nomen', 'corpus', 'civis', 'urbs', 'mare', 'animal', 'manus',
    'res', 'dies', 'domus', 'deus', 'vis', 'turris', 'filius', 'arma',
    'bonus', 'pulcher', 'miser', 'acer', 'fortis', 'felix', 'vetus', 'facilis', 'solus', 'alius'
  ];
  const fixture = ids
    .map((id) => words.find((w) => w.id === id))
    .filter((w) => w && reference[w.id])
    .map((w) => ({ entry: w, source: reference[w.id] }));
  mkdirSync(`${root}tests/unit/fixtures`, { recursive: true });
  writeFileSync(
    `${root}tests/unit/fixtures/morph-reference.json`,
    `${JSON.stringify({ license: 'Formen aus dem englischen Wiktionary, CC BY-SA 4.0', words: fixture })}\n`
  );
  console.log(`Stichprobe: ${fixture.length} Wörter`);
}
