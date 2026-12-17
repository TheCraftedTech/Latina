// Die ausgeschriebenen unregelmäßigen Formen (data/grammar/irregular.json).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTestData } from './helpers.js';
import { setMacrons } from '../../js/core/macrons.js';
import { lexemeForms } from '../../js/grammar/morph/index.js';
import { formSections } from '../../js/grammar/morph/tables.js';
import { buildSession } from '../../js/exercises/session.js';
import { createRandom } from '../../js/core/random.js';
import { pronounTables } from '../../js/grammar/tables.js';

setMacrons(true);
const data = await loadTestData();
const word = (id) => data.irregular.find((w) => w.id === id);
const forms = (id, title, column) => {
  const table = word(id).tables.find((t) => t.title === title);
  const at = table.columns.indexOf(column) + 1;
  return table.rows.map((row) => row[at].replace('|', '')).join(' ');
};
const PRESENT = 'Indikativ · Aktiv · Präsensstamm';

test('feste Formen der wichtigsten Verben', () => {
  assert.equal(forms('esse', PRESENT, 'Präsens'), 'sum es est sumus estis sunt');
  assert.equal(forms('posse', PRESENT, 'Imperfekt'), 'poteram poterās poterat poterāmus poterātis poterant');
  assert.equal(forms('ire', PRESENT, 'Futur I'), 'ībō ībis ībit ībimus ībitis ībunt');
  assert.equal(forms('ferre', PRESENT, 'Präsens'), 'ferō fers fert ferimus fertis ferunt');
  assert.equal(forms('velle', 'Konjunktiv · Aktiv', 'Präsens'), 'velim velīs velit velīmus velītis velint');
  assert.equal(forms('nolle', PRESENT, 'Präsens'), 'nōlō nōn vīs nōn vult nōlumus nōn vultis nōlunt');
  assert.equal(forms('malle', PRESENT, 'Präsens'), 'mālō māvīs māvult mālumus māvultis mālunt');
  assert.equal(forms('fieri', PRESENT, 'Präsens'), 'fīō fīs fit fīmus fītis fīunt');
  assert.equal(forms('dare', PRESENT, 'Präsens'), 'dō dās dat damus datis dant');
  assert.equal(forms('prodesse', PRESENT, 'Präsens'), 'prōsum prōdes prōdest prōsumus prōdestis prōsunt');
  assert.equal(forms('inquit', 'Indikativ', 'Präsens'), 'inquam inquis inquit inquimus inquitis inquiunt');
  // īre hat kein persönliches Passiv.
  assert.ok(!word('ire').tables.some((t) => t.title.includes('Passiv ·')));
});

test('die ausgeschriebenen Tabellen stimmen mit der Formenbildung überein', () => {
  let compared = 0;
  for (const entry of data.irregular.filter((w) => w.check)) {
    const cells = new Set();
    for (const section of formSections(lexemeForms(entry.check, { marks: true }))) {
      for (const table of section.tables) {
        for (const row of table.rows) {
          row.cells.forEach((cell, c) => cells.add(`${table.columns[c]}|${row.label}|${cell.text}`));
        }
      }
    }
    for (const table of entry.tables) {
      if (table.title.startsWith('Zusammensetzungen')) continue;
      for (const [label, ...values] of table.rows) {
        values.forEach((value, c) => {
          const key = `${table.columns[c]}|${label}|${value.replace('|', '')}`;
          assert.ok(cells.has(key), `${entry.id} ${table.title}: ${key}`);
          compared += 1;
        });
      }
    }
  }
  assert.ok(compared > 1200, `nur ${compared} Formen verglichen`);
});

test('jeder Eintrag hat Tabellen und vollständige Zeilen', () => {
  const ids = new Set();
  for (const entry of data.irregular) {
    assert.ok(!ids.has(entry.id), entry.id);
    ids.add(entry.id);
    assert.ok(entry.head && entry.de && entry.note, entry.id);
    if (entry.pronoun) {
      assert.ok(data.pronouns.some((p) => p.id === entry.pronoun), entry.id);
      continue;
    }
    assert.ok(entry.tables.length, entry.id);
    for (const table of entry.tables) {
      for (const row of table.rows) assert.equal(row.length, table.columns.length + 1, `${entry.id}: ${row}`);
    }
  }
});

test('velle, nōlle und mālle haben kein Gerundium', () => {
  for (const id of ['velle', 'nolle', 'malle']) {
    assert.ok(!word(id).tables.some((t) => t.title.startsWith('Gerundium')), id);
    assert.equal(lexemeForms(word(id).check).forms.gerund, undefined, id);
  }
});

test('jedes Wort lässt sich einzeln in jeder Übungsart abfragen', () => {
  const settings = { tenses: ['praesens'], declensions: ['a'] };
  const ids = data.irregular.filter((w) => w.group !== 'stammformen').map((w) => w.id);
  for (const id of [...ids, 'verben', 'pronomen', 'nomen', 'adjektive']) {
    for (const type of ['mc', 'connect', 'table', 'errors', 'build']) {
      for (let seed = 1; seed <= 10; seed += 1) {
        const where = `${id}/${type}/${seed}`;
        const questions = buildSession({ topic: 'formen', type, count: 5, word: id }, data, settings, createRandom(seed));
        assert.equal(questions.length, 5, where);
        for (const q of questions) {
          assert.ok(!JSON.stringify(q).includes('undefined'), where);
          if (q.type === 'mc') assert.ok(q.options.length >= 2 && new Set(q.options).size === q.options.length, `${where}: ${q.options}`);
          if (q.type === 'connect') assert.ok(q.pairs.length >= 3, where);
          if (q.type === 'errors') assert.ok(q.errors.length >= 2, `${where}: ${q.table.title}`);
          if (q.type === 'table' || q.type === 'build') assert.ok(q.blanks.length >= 3, `${where}: ${q.table.title}`);
        }
      }
    }
  }
});

test('Formfragen: nur eine Antwort passt zur Form', () => {
  const settings = { tenses: ['praesens', 'imperfekt', 'perfekt'] };
  let checked = 0;
  for (let seed = 1; seed <= 300; seed += 1) {
    for (const q of buildSession({ topic: 'formen', type: 'mc', count: 10, word: 'ille' }, data, settings, createRandom(seed))) {
      if (q.prompt !== 'Bestimme die Form.') continue;
      // Alle Bestimmungen, die laut Tabelle zu dieser Form gehören.
      const valid = new Set();
      for (const table of pronounTables(data, 'ille')) {
        const number = /(Singular|Plural)$/.exec(table.title)[1];
        for (const row of table.rows) {
          row.cells.forEach((cell, c) => {
            if (cell.text === q.latin) valid.add(`${row.label.slice(0, 3)} ${number} ${table.columns[c]}`);
          });
        }
      }
      const fits = q.options.filter((option) => valid.has(`${option.slice(0, 3)} ${option.split(' ').slice(1).join(' ')}`));
      assert.equal(fits.length, 1, `${q.latin}: ${q.options}`);
      checked += 1;
    }
  }
  assert.ok(checked > 100);
});
