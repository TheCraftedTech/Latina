// Die ausgeschriebenen unregelmäßigen Formen (data/grammar/irregular.json).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTestData } from './helpers.js';
import { setMacrons } from '../../js/core/macrons.js';
import { lexemeForms } from '../../js/grammar/morph/index.js';
import { formSections } from '../../js/grammar/morph/tables.js';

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
