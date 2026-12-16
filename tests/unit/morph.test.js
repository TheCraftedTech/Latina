import test from 'node:test';
import assert from 'node:assert/strict';
import { readProjectJson } from './helpers.js';
import { compareEntry } from '../../tools/morph_reference.mjs';
import { lexemeForms } from '../../js/grammar/morph/index.js';
import { formSections, classification } from '../../js/grammar/morph/tables.js';
import { rate, pickCards, boxCounts } from '../../js/games/leitner.js';
import { ownLexeme } from '../../js/views/words.js';

const fixture = await readProjectJson('tests/unit/fixtures/morph-reference.json');
const dictionary = (await readProjectJson('data/dictionary/words.json')).entries;

// Seltene Infinitive, die die App bewusst weglässt.
const KNOWN = { licet: 1, odi: 1 };

test('gebildete Formen stimmen mit den Tabellen der Quelle überein', () => {
  let checked = 0;
  for (const { entry, source } of fixture.words) {
    const result = compareEntry(entry, source);
    checked += result.checked;
    assert.ok(result.wrong.length <= (KNOWN[entry.id] ?? 0), `${entry.id}: ${result.wrong.slice(0, 5).join(' | ')}`);
  }
  assert.ok(checked > 2500, `nur ${checked} Formen geprüft`);
});

test('jedes Wort mit Stammformen ergibt Tabellen', () => {
  for (const entry of dictionary.filter((e) => e.pp)) {
    const result = lexemeForms(entry);
    const sections = formSections(result);
    assert.ok(sections.length && sections.every((s) => s.tables.length), entry.id);
    assert.ok(classification(result), entry.id);
    for (const section of sections) {
      for (const table of section.tables) {
        for (const row of table.rows) assert.equal(row.cells.length, table.columns.length, `${entry.id} ${table.title}`);
      }
    }
  }
});

test('eigene Stammformen aus dem Lehrbuch werden gebeugt', () => {
  const verb = lexemeForms(ownLexeme('verb', { p1: 'portō', inf: 'portāre', perf: 'portāvī', sup: 'portātum' }));
  assert.equal(verb.forms['sub.pass.imperfekt'][3].join(''), 'portaremur');
  assert.equal(verb.forms.inf[5].join(''), 'portatum iri');
  const noun = lexemeForms(ownLexeme('noun', { nom: 'tempestas', gen: 'tempestatis' }, 'f'));
  assert.equal(noun.table.pl[1].join(''), 'tempestatum');
  const adjective = lexemeForms(ownLexeme('adjective', { m: 'celer', f: 'celeris', n: 'celere' }));
  assert.equal(adjective.comparison.superlative, 'celerrimus');
  assert.throws(() => ownLexeme('verb', { p1: 'laudo' }), /Infinitiv/);
  assert.throws(() => ownLexeme('noun', { nom: 'rex1', gen: 'regis' }, 'm'), /Buchstaben/);
});

test('Karteikasten: Gewusstes wandert weiter, Vergessenes zurück', () => {
  const first = rate(undefined, true, 100);
  assert.deepEqual(first, { box: 1, due: 100 });
  const second = rate(first, true, 100);
  assert.deepEqual(second, { box: 2, due: 101 });
  assert.deepEqual(rate({ box: 5, due: 0 }, true, 100), { box: 5, due: 116 });
  assert.deepEqual(rate(second, false, 101), { box: 1, due: 101 });
  const state = { a: { box: 3, due: 90 }, b: { box: 1, due: 100 }, c: { box: 2, due: 200 } };
  assert.deepEqual(pickCards(['a', 'b', 'c', 'd'], state, { limit: 3, today: 100 }), ['b', 'a', 'd']);
  assert.deepEqual(boxCounts(['a', 'b', 'c', 'd'], state), [1, 1, 1, 1, 0, 0]);
});
