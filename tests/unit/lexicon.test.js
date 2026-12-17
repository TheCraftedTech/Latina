import { fullHeadword } from '../../js/grammar/headword.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildIndex, findForm, packEntry, unpackEntry } from '../../js/grammar/big-lexicon.js';
import { guessFromForm, parseStemForms } from '../../js/grammar/guess.js';
import { lexemeForms } from '../../js/grammar/morph/index.js';

const index = buildIndex(await readFile(new URL('../../data/lexicon/lexicon.txt', import.meta.url), 'utf8'));
const heads = (form) => findForm(index, form).map((hit) => hit.entry.lexeme.pp[0].toLowerCase());

test('das große Verzeichnis enthält über 40 000 Wörter, die sich alle beugen lassen', () => {
  assert.ok(index.entries.length > 40000);
  for (const entry of index.entries) lexemeForms(entry.lexeme);
});

test('gebeugte Formen führen zum Wort', () => {
  assert.deepEqual(heads('tulerunt'), ['fero']);
  assert.deepEqual(heads('regum'), ['rex']);
  assert.deepEqual(heads('corporibus'), ['corpus']);
  assert.ok(heads('ero').includes('sum'));
});

test('Ausnahmen eines Wortes werden eingesetzt und überstehen das Speichern', () => {
  const entry = { k: 'Nomen', pp: ['lens', 'lendis'], gender: 'f.', x: { 'pl.1': 'lendum', 'sg.3': '-' } };
  const read = unpackEntry(packEntry(entry));
  assert.deepEqual(read.x, entry.x);
  const { table } = lexemeForms(read);
  assert.equal(table.pl[1].join(''), 'lendum');
  assert.equal(table.sg[3], null);
});

test('unbekannte Wörter: Vermutungen nach den Endungen', () => {
  assert.deepEqual(guessFromForm('blubare')[0].lexeme.pp, ['blubo', 'blubare', 'blubavi', 'blubatum']);
  assert.deepEqual(guessFromForm('flimitas')[0].lexeme.pp, ['flimitas', 'flimitatis']);
  assert.ok(guessFromForm('quorbus').length > 1);
  assert.deepEqual(guessFromForm('xy'), []);
});

test('Stammformen mit Komma', () => {
  assert.equal(parseStemForms('rex, regis m').type, 'noun');
  assert.equal(parseStemForms('amo, amare, amavi, amatum').type, 'verb');
  assert.equal(parseStemForms('acer, acris, acre').type, 'adjective');
  assert.equal(parseStemForms('fortis, forte').type, 'adjective');
  assert.equal(parseStemForms('nur ein Satz'), null);
});

test('Grundformen ausgeschrieben, Verben mit Infinitiv zuerst', () => {
  const full = (k, la, pp) => fullHeadword({ k, la, pp });
  assert.equal(full('Verb', 'abeo -ire -ii -itum', ['abeo', 'abire', 'abii', 'abitum']), 'abire, abeo, abii, abitum');
  assert.equal(full('Nomen', 'porta -ae f.', ['porta', 'portae']), 'porta, portae f.');
  assert.equal(full('Adjektiv', 'altus -a -um', ['altus', 'alta', 'altum']), 'altus, alta, altum');
  // Zusätze, die nicht in den Stammformen stehen, gehen nicht verloren.
  assert.equal(full('Nomen', 'deus -i m.; dea -ae f.', ['deus', 'dei']), 'deus -i m.; dea -ae f.');
  assert.equal(full('Nomen', 'porta, portae f.', ['porta', 'portae']), 'porta, portae f.');
});
