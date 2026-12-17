import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTestData } from './helpers.js';
import { quizBoard, quizMove, quizTopics, leaders, sortRound, SORT_KINDS, parseNames, drawName } from '../../js/games/board.js';
import { createRandom } from '../../js/core/random.js';
import { rollForm } from '../../js/games/logic.js';
import { verbTable } from '../../js/grammar/tables.js';

const data = await loadTestData();
const settings = { tenses: ['praesens', 'imperfekt', 'perfekt'], declensions: ['a', 'o', 'kons'] };

test('Quizwand: jedes Thema füllt vier Felder, unten die schwereren Aufgaben', () => {
  for (const { id } of quizTopics()) {
    const [column] = quizBoard([id], data, settings, 7);
    assert.deepEqual(column.tiles.map((t) => t.points), [100, 200, 300, 400]);
    for (const tile of column.tiles) assert.ok(tile.question, `${id} ${tile.points}`);
    assert.equal(column.tiles[0].question.type, 'mc');
  }
});

test('Quizwand: Punkte nur für richtige Antworten, dann das nächste Team', () => {
  let state = { scores: [0, 0, 0], turn: 0 };
  state = quizMove(state, true, 300);
  state = quizMove(state, false, 400);
  state = quizMove(state, true, 300);
  assert.deepEqual(state, { scores: [300, 0, 300], turn: 0 });
  assert.deepEqual(leaders(state.scores), [0, 2]);
});

test('Sortierkisten: jede Karte hat genau eine passende Kiste', () => {
  for (const { value } of SORT_KINDS) {
    for (let seed = 1; seed <= 30; seed += 1) {
      const { boxes, items } = sortRound(value, data, settings, createRandom(seed));
      assert.ok(boxes.length >= 3, value);
      assert.ok(items.length >= 6, value);
      assert.equal(new Set(items.map((i) => i.text)).size, items.length, value);
      for (const item of items) assert.ok(boxes.some((b) => b.id === item.box), `${value} ${item.text}`);
    }
  }
});

test('Sortierkisten Zeitformen: mehrdeutige Formen kommen nicht vor', () => {
  for (let seed = 1; seed <= 200; seed += 1) {
    const { items } = sortRound('zeit', data, settings, createRandom(seed));
    for (const item of items) assert.ok(!['venit', 'venimus', 'legit', 'legimus'].includes(item.text), item.text);
  }
});

test('Auslosen: jeder kommt einmal dran, dann beginnt es von vorn', () => {
  const names = parseNames('Anna\nBen, Cem;Anna\n\n');
  assert.deepEqual(names, ['Anna', 'Ben', 'Cem']);
  const rng = createRandom(3);
  let drawn = [];
  const seen = [];
  for (let i = 0; i < 3; i += 1) {
    const result = drawName(names, drawn, rng);
    drawn = result.drawn;
    seen.push(result.name);
  }
  assert.deepEqual([...seen].sort(), names);
  assert.equal(drawName(names, drawn, rng).drawn.length, 1);
  assert.equal(drawName([], [], rng).name, null);
});

test('Formenwürfel und Tabellen kennen Passiv und Konjunktiv', () => {
  const options = { tenses: ['praesens', 'perfekt'], moods: ['ind', 'sub'], voices: ['act', 'pass'], declensions: ['a'], wordset: 'klein' };
  const rng = createRandom(3);
  const seen = new Set();
  for (let i = 0; i < 200; i += 1) {
    const roll = rollForm('verben', data, options, rng);
    assert.ok(roll.form.text);
    assert.equal(roll.dice.length, 4);
    seen.add(roll.dice.slice(2).join(' '));
    if (roll.dice[2] === 'Konjunktiv') assert.equal(roll.german, null);
  }
  assert.ok(seen.has('Konjunktiv Passiv') && seen.has('Indikativ Aktiv'));
  const table = verbTable(data, 'ferre', ['praesens'], { mood: 'sub', voice: 'pass' });
  assert.match(table.title, /Konjunktiv Passiv/);
  assert.equal(table.rows[0].cells[0].text, 'ferar');
  assert.equal(verbTable(data, 'hortari', ['praesens']).rows[2].cells[0].text, 'hortatur');
});
