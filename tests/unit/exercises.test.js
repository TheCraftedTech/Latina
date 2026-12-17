import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTestData } from './helpers.js';
import { TOPICS, TYPES } from '../../js/exercises/catalog.js';
import { buildSession, resolveSelection, solutionText, spreadSolutions, GENERATORS } from '../../js/exercises/session.js';
import { createRandom } from '../../js/core/random.js';
import { pronounForms } from '../../js/exercises/generators/pronouns.js';
import { vocabularyCards, sameMeaning } from '../../js/exercises/generators/vocabulary.js';
import { participlesOf, participleMeaning } from '../../js/exercises/generators/participles.js';
import { createStore, STORAGE_KEY } from '../../js/core/storage.js';
import { analyzeNounForm } from '../../js/grammar/nouns.js';

const data = await loadTestData();
const SETTINGS = [
  { tenses: ['praesens'], declensions: ['a', 'o', 'kons'] },
  { tenses: ['praesens', 'imperfekt', 'perfekt'], declensions: ['a', 'o', 'kons', 'u', 'e'] },
  { tenses: ['perfekt'], declensions: ['a'] },
  { tenses: ['imperfekt'], declensions: ['e'] },
  { tenses: ['futur1', 'plusquamperfekt', 'futur2'], declensions: ['a'] },
  { tenses: ['praesens', 'imperfekt'], declensions: ['o'], voices: ['pass'], moods: ['ind'] },
  { tenses: ['praesens', 'imperfekt', 'perfekt', 'plusquamperfekt'], declensions: ['a'], voices: ['act', 'pass'], moods: ['sub'] },
  { tenses: ['praesens', 'imperfekt', 'perfekt', 'plusquamperfekt', 'futur1', 'futur2'], declensions: ['kons'], voices: ['act', 'pass'], moods: ['ind', 'sub'], wordset: 'gross' }
];

function check(q, where) {
  assert.ok(q.prompt, where);
  const text = JSON.stringify(q);
  assert.ok(!text.includes('undefined') && !text.includes('NaN'), `${where}: ${text}`);
  if (q.type === 'mc') {
    assert.ok(q.options.length >= 2, `${where}: ${text}`);
    assert.equal(new Set(q.options).size, q.options.length, `${where}: doppelte Antwort ${text}`);
    assert.ok(q.answer >= 0 && q.answer < q.options.length, `${where}: ${text}`);
  } else if (q.type === 'cloze') {
    assert.ok(q.answer, `${where}: ${text}`);
    assert.ok(q.options.includes(q.answer) && q.options.length >= 2, `${where}: ${text}`);
    assert.equal(new Set(q.options).size, q.options.length, where);
  } else if (q.type === 'assign') {
    assert.ok(q.slots.length >= 3, where);
    assert.deepEqual([...q.tiles].sort(), q.slots.map((s) => s.answer).sort(), where);
    assert.equal(new Set(q.slots.map((s) => s.label)).size, q.slots.length, `${where}: doppeltes Feld ${text}`);
  } else if (q.type === 'connect') {
    assert.ok(q.pairs.length >= 3, `${where}: ${text}`);
    assert.equal(new Set(q.left).size, q.pairs.length, where);
    assert.equal(new Set(q.right).size, q.pairs.length, where);
  } else if (q.type === 'errors') {
    assert.ok(q.errors.length >= 2, `${where}: ${text}`);
    for (const error of q.errors) assert.notEqual(error.shown, error.correct, where);
  } else {
    assert.ok(q.blanks.length >= 3, `${where}: ${text}`);
    assert.equal(q.tiles.length, q.blanks.length, where);
  }
}

test('jede Kombination aus Thema und Übungsart erzeugt gültige Aufgaben', () => {
  for (const settings of SETTINGS) {
    for (const topic of TOPICS) {
      for (const type of [...topic.types, 'mixed']) {
        for (let seed = 1; seed <= 25; seed += 1) {
          const questions = buildSession({ topic: topic.id, type, count: 10 }, data, settings, createRandom(seed));
          const where = `${topic.id}/${type}/${seed}/${settings.tenses}`;
          assert.equal(questions.length, 10, where);
          for (const q of questions) check(q, where);
        }
      }
    }
  }
});

test('jedes Thema hat für jede angebotene Art einen Generator', () => {
  for (const topic of TOPICS.filter((t) => t.id !== 'alles')) {
    for (const type of topic.types) {
      const needed = ['table', 'errors', 'build'].includes(type) ? 'table' : type;
      assert.equal(typeof GENERATORS[topic.id][needed], 'function', `${topic.id}/${type}`);
      assert.ok(TYPES[type]);
    }
  }
});

test('bei Formbestimmungen ist genau eine Antwort richtig', () => {
  const names = Object.fromEntries(data.declensions.cases.map((c) => [c.name, c.id]));
  let checked = 0;
  for (let seed = 1; seed <= 200; seed += 1) {
    const questions = buildSession({ topic: 'deklinationen', type: 'mc', count: 10 }, data, SETTINGS[1], createRandom(seed));
    for (const q of questions) {
      if (!q.context?.startsWith('von ')) continue;
      const nom = q.context.slice(4).split(',')[0];
      const noun = data.nouns.find((n) => n.nom === nom);
      const valid = analyzeNounForm(q.latin, noun, data.declensions).map((a) => `${a.case} ${a.number}`);
      const offered = q.options.map((option) => {
        const [caseName, number] = option.split(' ');
        return `${names[caseName]} ${number === 'Singular' ? 'sg' : 'pl'}`;
      });
      assert.equal(offered.filter((o) => valid.includes(o)).length, 1, `${q.latin}: ${q.options}`);
      checked += 1;
    }
  }
  assert.ok(checked > 200);
});

test('nicht passende Übungsart fällt auf „Gemischt“ zurück', () => {
  assert.equal(resolveSelection('wortarten', 'build').type, 'mixed');
  assert.equal(resolveSelection('gibtesnicht', 'mc').topic.id, 'personalendungen');
});

const memory = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), map };
};

test('Fortschritt wird gespeichert und wiederhergestellt', () => {
  const storage = memory();
  const store = createStore(storage);
  store.recordAnswer('kasus', true);
  store.recordAnswer('kasus', false);
  store.recordSession({ topic: 'kasus', type: 'mc', total: 2, correct: 1 });
  store.updateSettings({ tenses: ['praesens', 'perfekt'] });
  store.markRead('kasus');
  store.saveLesson({ name: 'Lektion 1', items: [] });

  const restored = createStore(storage).snapshot();
  assert.deepEqual(restored.totals, { answered: 2, correct: 1, sessions: 1 });
  assert.equal(restored.topics.kasus.correct, 1);
  assert.equal(restored.history.length, 1);
  assert.deepEqual(restored.settings.tenses, ['praesens', 'perfekt']);
  assert.deepEqual(restored.read, ['kasus']);

  createStore(storage).reset();
  const cleared = createStore(storage).snapshot();
  assert.equal(cleared.totals.answered, 0);
  assert.deepEqual(cleared.settings.tenses, ['praesens', 'perfekt'], 'Einstellungen bleiben');
  assert.equal(cleared.lessons.length, 1, 'Lektionen bleiben');
});

test('kaputter oder gesperrter Speicher stört nicht', () => {
  const storage = memory();
  storage.setItem(STORAGE_KEY, '{kaputt');
  assert.equal(createStore(storage).snapshot().totals.answered, 0);
  const locked = { getItem() { throw new Error('gesperrt'); }, setItem() { throw new Error('gesperrt'); } };
  const store = createStore(locked);
  store.recordAnswer('kasus', true);
  assert.equal(store.snapshot().totals.correct, 1);
  createStore(null).recordAnswer('kasus', true);
});

test('dieselbe Lösung kommt nicht dreimal direkt nacheinander', () => {
  const q = (answer) => ({ type: 'cloze', answer });
  const spread = spreadSolutions(['a', 'a', 'a', 'a', 'b', 'c'].map(q)).map(solutionText);
  assert.deepEqual(spread, ['a', 'a', 'b', 'c', 'a', 'a']);

  for (let seed = 1; seed <= 200; seed += 1) {
    const round = buildSession({ topic: 'personalendungen', type: 'cloze', count: 8 }, data, {}, createRandom(seed));
    const answers = round.map(solutionText);
    assert.equal(answers.length, 8);
    answers.forEach((answer, i) => {
      assert.ok(!(i > 1 && answers[i - 1] === answer && answers[i - 2] === answer), `Startwert ${seed}`);
    });
  }
});

test('nach dem Nominativ Singular wird nicht gefragt, weil er in der Frage steht', () => {
  for (const type of ['mc', 'cloze']) {
    for (let seed = 1; seed <= 100; seed += 1) {
      const round = buildSession({ topic: 'deklinationen', type, count: 10 }, data, {}, createRandom(seed));
      for (const q of round) assert.ok(!q.prompt.includes('Nominativ Singular von „'), q.prompt);
    }
  }
});

test('mit dem großen Wortschatz entstehen für jedes Thema gültige Aufgaben', () => {
  const settings = { tenses: ['praesens', 'imperfekt', 'perfekt'], declensions: ['a', 'o', 'kons', 'u', 'e'], wordset: 'gross' };
  const extra = new Set(data.nounsExtra.map((n) => n.id));
  assert.ok(data.nounsExtra.length > 300 && data.verbsExtra.length > 100 && data.adjectivesExtra.length > 100);
  let fromExtra = 0;
  for (const topic of TOPICS) {
    for (const type of ['mixed', ...topic.types]) {
      for (let seed = 1; seed <= 25; seed += 1) {
        const questions = buildSession({ topic: topic.id, type, count: 10 }, data, settings, createRandom(seed));
        assert.ok(questions.length >= 5, `${topic.id}/${type}`);
        for (const q of questions) {
          if (q.type === 'mc') {
            assert.ok(q.answer >= 0 && q.answer < q.options.length);
            assert.equal(new Set(q.options).size, q.options.length, `${topic.id}: ${q.options.join(', ')}`);
          }
          const shown = JSON.stringify(q);
          assert.ok(!shown.includes('undefined') && !shown.includes('NaN'), `${topic.id}/${type} ${shown.slice(0, 200)}`);
          if ([...extra].some((id) => shown.includes(`"${id}`))) fromExtra += 1;
        }
      }
    }
  }
  assert.ok(fromExtra > 0, 'keine Zusatzwörter verwendet');
});

test('Partizipien: Formen und Bedeutungen, PPA-Ablativ auf -e', () => {
  const amare = participlesOf(data, data.verbs.find((v) => v.id === 'amare'));
  assert.equal(amare.ppa.forms.m.sg[4], 'amante');
  assert.equal(amare.ppp.forms.f.sg[3], 'amatam');
  assert.equal(amare.pfa.nom, 'amaturus');
  const venire = data.verbs.find((v) => v.id === 'venire');
  assert.equal(participlesOf(data, venire).ppp, undefined);
  assert.equal(participleMeaning(venire, 'ppa'), 'kommend');
});

test('AcI-Sätze: jeder hat Subjektsakkusativ, Infinitiv und falsche Antworten', () => {
  for (const sentence of data.aci.sentences) {
    const roles = sentence.parts.map((p) => p.role);
    for (const role of ['akk', 'inf', 'praed']) assert.equal(roles.filter((r) => r === role).length, 1, sentence.de);
    assert.ok(!sentence.wrong.includes(sentence.de), sentence.de);
    for (const role of ['akk', 'inf']) {
      assert.ok(!sentence[role].includes(sentence.parts.find((p) => p.role === role).text), sentence.de);
    }
    // Die Form des Infinitivs verrät das Zeitverhältnis: -urum esse, -isse, sonst Präsens.
    const inf = sentence.parts.find((p) => p.role === 'inf').text;
    const akk = sentence.parts.find((p) => p.role === 'akk').text;
    const time = / esse$/.test(inf) ? 'nach' : /isse$/.test(inf) ? 'vor' : 'gleich';
    assert.equal(sentence.time, time, sentence.de);
    // Das PFA richtet sich nach dem Akkusativ.
    if (time === 'nach') assert.equal(inf.split(' ')[0].slice(-2), akk.endsWith('es') ? 'os' : akk.slice(-2), sentence.de);
  }
});

test('„Alles gemischt“ bleibt ohne Partizipien und AcI', () => {
  for (let seed = 1; seed <= 40; seed += 1) {
    const questions = buildSession({ topic: 'alles', type: 'mixed', count: 20 }, data, SETTINGS[1], createRandom(seed));
    assert.ok(questions.every((q) => q.topic !== 'partizipien' && q.topic !== 'aci'));
  }
});

test('Vokabeln: Wörter der Lektion mit eigenen Bedeutungen, sonst Übungswortschatz', () => {
  const cards = [
    { la: 'porta, portae f.', de: 'die Tür' },
    { la: 'ianua, ianuae f.', de: 'die Tür, das Tor' },
    { la: 'rex, regis m.', de: 'der König' },
    { la: 'via, viae f.', de: 'der Weg' },
    { la: 'bellum, belli n.', de: 'der Krieg' }
  ];
  const settings = { ...SETTINGS[0], lesson: { name: 'x', words: [], cards } };
  const own = new Set(cards.flatMap((c) => [c.la, c.de]));
  for (let seed = 1; seed <= 60; seed += 1) {
    for (const q of buildSession({ topic: 'vokabeln', type: 'mc', count: 8 }, data, settings, createRandom(seed))) {
      for (const option of q.options) assert.ok(own.has(option), option);
      // porta und ianua bedeuten beide „die Tür“: Keine falsche Antwort darf auch richtig sein.
      const meaning = (option) => cards.find((c) => c.la === option)?.de ?? option;
      const right = q.options[q.answer];
      for (const option of q.options.filter((o) => o !== right)) {
        assert.ok(!sameMeaning(meaning(option), meaning(right)), q.options.join(' / '));
      }
    }
  }
  assert.ok(sameMeaning('der Herr', 'Herr, Besitzer'));
  assert.ok(!sameMeaning('der König', 'der Krieg'));
  const few = vocabularyCards(data, { lesson: { cards: cards.slice(0, 3) } });
  assert.ok(few.length > 50);
});

test('Relativsätze: jede Lösung steht genau so in der Tabelle von qui, quae, quod', () => {
  const forms = pronounForms(data, 'qui');
  const seen = new Set();
  for (const s of data.relative.sentences) {
    const entry = forms.find((e) => e.case === s.case && e.number === s.number && e.gender === s.gender);
    assert.equal(s.answer, entry.form, `${s.before} ${s.answer} ${s.after}`);
    assert.ok(s.before.includes(s.noun), s.noun);
    seen.add(`${s.case} ${s.number}`);
  }
  // Jeder Fall kommt in Singular und Plural vor.
  assert.equal(seen.size, 10);
});

test('Pronomenbestimmung: falsche Antworten passen nicht zur Form', () => {
  for (let seed = 1; seed <= 100; seed += 1) {
    for (const q of buildSession({ topic: 'demonstrativ', type: 'mc', count: 8 }, data, SETTINGS[0], createRandom(seed))) {
      if (!q.latin) continue;
      const id = q.context.replace('von ', '').split(',')[0];
      const possible = pronounForms(data, id).filter((e) => e.form === q.latin).map((e) => e.label);
      assert.deepEqual(q.options.filter((o) => possible.includes(o)), [q.options[q.answer]], `${q.latin} ${id}`);
    }
  }
});
