import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseList, listText, lessonHref, lessonFromQuery, resolveWords, lessonCards, MAX_WORDS } from '../../js/core/lesson.js';
import { loadData, practiceData, lessonCoverage } from '../../js/core/data.js';
import { buildLexicon } from '../../js/grammar/lexicon.js';
import { buildIndex } from '../../js/grammar/big-lexicon.js';
import { cardPages } from '../../js/print/cards.js';
import { vocabTests } from '../../js/print/vocab-test.js';

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
const data = await loadData(async (path) => JSON.parse(await read(path)));
const dictionary = JSON.parse(await read('data/dictionary/words.json'));
const lexicon = buildLexicon(data, dictionary);

test('Wörterliste lesen: Zeilen, Kommas, eigene Bedeutungen, keine Doppelten', () => {
  const items = parseList('porta, rex\nVia = der Weg, die Straße\n amāre;porta\n\n');
  assert.deepEqual(items.map((i) => i.word), ['porta', 'rex', 'via', 'amare']);
  assert.equal(items[2].de, 'der Weg, die Straße');
  assert.deepEqual(parseList(listText(items)), items);
  assert.equal(parseList(Array.from({ length: 300 }, (_, i) => `wort${i}`).join('\n')).length, MAX_WORDS);
});

test('Lektion steckt vollständig in der Adresse', () => {
  const lesson = { name: 'Lektion 3 & 4', items: parseList('porta\nvia = der Weg, die Straße; breit\nrex') };
  const href = lessonHref(lesson);
  assert.ok(href.startsWith('#/woerter/lektion?'));
  const back = lessonFromQuery(new URLSearchParams(href.split('?')[1]));
  assert.equal(back.name, lesson.name);
  assert.deepEqual(back.items.map((i) => i.word), ['porta', 'via', 'rex']);
  assert.match(back.items[1].de, /der Weg, die Straße/);
  assert.equal(lessonFromQuery(new URLSearchParams('n=leer')), null);
});

test('Wörter nachschlagen, auch im großen Verzeichnis', async () => {
  const items = parseList('porta\namare\nabominor\nquatschwort\nsilva = der große Wald');
  const big = buildIndex(await read('data/lexicon/lexicon.txt'));
  const [porta, amare, abominor, unknown, silva] = resolveWords(items, lexicon, big.entries);
  assert.match(porta.la, /^porta/);
  assert.equal(amare.head, 'amare');
  assert.ok(abominor.entry?.big);
  assert.equal(abominor.id, 'w:abominor');
  assert.equal(unknown.entry, null);
  assert.equal(silva.de, 'der große Wald');
  const { cards, unknown: missing } = lessonCards([porta, unknown]);
  assert.equal(cards.length, 1);
  assert.deepEqual(missing, ['quatschwort']);
});

test('eine aktive Lektion bestimmt die Übungswörter', () => {
  const words = resolveWords(parseList('porta\namica\nvia\namare\nmonere'), lexicon).map((w) => w.head);
  const result = practiceData(data, { lesson: { name: 'x', words } });
  assert.deepEqual(result.focus.verbs.map((v) => v.id).sort(), ['amare', 'monere']);
  assert.equal(result.focus.nouns.length, 3);
  assert.equal(result.focus.adjectives, null);
  assert.equal(lessonCoverage(data, words), 5);
  assert.equal(practiceData(data, { lesson: null }).focus, null);
});

test('Kärtchen: Rückseiten spiegelbildlich, leere Felder bleiben an ihrem Platz', () => {
  const cards = Array.from({ length: 11 }, (_, i) => ({ la: `l${i}`, de: `d${i}` }));
  const pages = cardPages(cards, { size: 'gross', mode: 'duplex' });
  assert.equal(pages.length, 4);
  assert.ok(pages.every((page) => page.length === 8));
  // Vorderseite l0 | l1, Rückseite d1 | d0: nach dem Wenden liegt d0 hinter l0.
  assert.deepEqual(pages[1].slice(0, 2).map((f) => f.card.de), ['d1', 'd0']);
  assert.deepEqual(pages[2].map((f) => f?.card.la ?? null), ['l8', 'l9', 'l10', null, null, null, null, null]);
  assert.deepEqual(pages[3].map((f) => f?.card.de ?? null), ['d9', 'd8', null, 'd10', null, null, null, null]);
});

test('Kärtchen zum Falten: Wort und Bedeutung nebeneinander', () => {
  const cards = Array.from({ length: 10 }, (_, i) => ({ la: `l${i}`, de: `d${i}` }));
  const pages = cardPages(cards, { size: 'klein', mode: 'falten' });
  assert.deepEqual(pages.map((page) => page.length), [16, 4]);
  assert.deepEqual(pages[0].slice(0, 2).map((f) => [f.side, f.card.la]), [['la', 'l0'], ['de', 'l0']]);
});

test('Vokabeltest: beide Gruppen mit denselben Wörtern in anderer Reihenfolge', () => {
  const cards = Array.from({ length: 30 }, (_, i) => ({ la: `l${i}`, de: `d${i}` }));
  for (let seed = 1; seed <= 20; seed += 1) {
    const [a, b] = vocabTests(cards, { direction: 'mix', count: 15, groups: 2, seed });
    assert.deepEqual([a.group, b.group], ['A', 'B']);
    assert.equal(a.items.length, 15);
    const key = (test) => test.items.map((i) => `${i.question}=${i.answer}`);
    assert.deepEqual(key(a).sort(), key(b).sort());
    assert.notDeepEqual(key(a), key(b));
    assert.equal(a.items.filter((i) => i.from === 'de').length, 7);
    for (const item of a.items) assert.match(item.question, item.from === 'la' ? /^l/ : /^d/);
  }
  const [only] = vocabTests(cards.slice(0, 4), { direction: 'de', count: 0, groups: 1 });
  assert.equal(only.group, '');
  assert.equal(only.items.length, 4);
});
