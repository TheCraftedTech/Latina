// Längenzeichen: eingeschaltet. (Jede Testdatei läuft für sich, die anderen sehen den Standard „aus“.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTestData, readProjectJson, ROOT } from './helpers.js';
import { setMacrons, bare, bareDeep, hasMarks } from '../../js/core/macrons.js';
import { unpackEntry } from '../../js/grammar/big-lexicon.js';
import { lexemeForms } from '../../js/grammar/morph/index.js';
import { markedHeadword } from '../../js/grammar/dictionary.js';
import { conjugate, imperative, infinitive, isIrregular } from '../../js/grammar/verbs.js';
import { decline, declineAdjective } from '../../js/grammar/nouns.js';
import { TOPICS } from '../../js/exercises/catalog.js';
import { buildSession } from '../../js/exercises/session.js';
import { memoryPairs, rollForm, PAIR_KINDS } from '../../js/games/logic.js';
import { createRandom } from '../../js/core/random.js';
import { DEFAULT_SETTINGS } from '../../js/core/storage.js';

setMacrons(true);
const data = await loadTestData();

const lexicon = (await readFile(ROOT + 'data/lexicon/lexicon.txt', 'utf8')).split('\n').filter(Boolean).map(unpackEntry);
const verified = new Map();
for (const entry of lexicon) {
  if (entry.nm) continue;
  const key = `${entry.k}|${entry.pp.slice(0, entry.k === 'Verb' ? 3 : entry.pp.length).join(',')}`;
  verified.set(key, [...(verified.get(key) ?? []), entry]);
}
/** Das geprüfte Wort zu diesen Stammformen; null, wenn das Verzeichnis es nicht so führt. */
const find = (kind, pp, gender) => {
  const found = verified.get(`${kind}|${pp.map(bare).join(',')}`) ?? [];
  return (gender ? found.find((e) => e.gender?.startsWith(gender)) : null) ?? found[0] ?? null;
};
const join = (cell) => cell?.join('');

test('Kürzen und Ergänzen der Zeichen', () => {
  assert.equal(bare('amāvērunt rĕgĕre Tür'), 'amaverunt regere Tür');
  assert.deepEqual(bareDeep({ a: ['ō', 1, null], b: 'mēnsa' }), { a: ['o', 1, null], b: 'mensa' });
  assert.equal(hasMarks('Mädchen'), false);
});

test('jede Konjugation und Deklination zeigt die erwarteten Längen', () => {
  const verb = (id) => data.verbs.find((v) => v.id === id);
  const forms = (id, tense) => conjugate(verb(id), data.paradigms, tense).map((f) => f.text).join(' ');
  assert.equal(forms('amare', 'praesens'), 'amō amās amat amāmus amātis amant');
  assert.equal(forms('audire', 'imperfekt'), 'audiēbam audiēbās audiēbat audiēbāmus audiēbātis audiēbant');
  assert.equal(forms('videre', 'perfekt'), 'vīdī vīdistī vīdit vīdimus vīdistis vīdērunt');
  assert.equal(forms('ire', 'perfekt'), 'iī īstī iit iimus īstis iērunt');
  const noun = data.nouns.find((n) => n.id === 'femina');
  const table = decline(noun, data.declensions);
  assert.equal(table.sg.map((f) => f.text).join(' '), 'fēmina fēminae fēminae fēminam fēminā');
});

test('Übungsverben: dieselben Formen wie das an der Quelle geprüfte Verzeichnis', () => {
  const differences = [];
  let compared = 0;
  for (const verb of [...data.verbs, ...data.verbsExtra, ...data.deponents]) {
    if (isIrregular(verb) && ['esse', 'posse'].includes(verb.id)) continue;
    const own = (tense) => conjugate(verb, data.paradigms, tense).map((f) => f.text);
    const entry = find('Verb', [own('praesens')[0], infinitive(verb, data.paradigms), own('perfekt')[0]]);
    if (!entry) {
      differences.push(`${verb.id}: nicht im Verzeichnis`);
      continue;
    }
    compared += 1;
    const full = lexemeForms(entry).forms;
    for (const tense of ['praesens', 'imperfekt', 'perfekt', 'futur1']) {
      const expected = full[`ind.act.${tense}`] ?? full[`ind.pass.${tense}`];
      own(tense).forEach((form, i) => {
        // Zusammengesetzte Formen (hortātus sum) unterscheiden sich nicht in der Länge.
        if (expected?.[i] && join(expected[i]) !== form) differences.push(`${verb.id} ${tense} ${i + 1}: ${form} / ${join(expected[i])}`);
      });
    }
    const given = imperative(verb, data.paradigms);
    const expected = full['imp1.act'] ?? full['imp1.pass'];
    if (given && expected) given.forEach((form, i) => {
      if (join(expected[i]) !== form) differences.push(`${verb.id} Imperativ: ${form} / ${join(expected[i])}`);
    });
  }
  assert.deepEqual(differences, []);
  assert.ok(compared > 100, `nur ${compared} Verben verglichen`);
});

test('Übungsnomen und -adjektive: dieselben Formen wie das Verzeichnis', () => {
  const differences = [];
  let compared = 0;
  for (const noun of [...data.nouns, ...data.nounsExtra]) {
    const forms = decline(noun, data.declensions);
    const entry = find('Nomen', [forms.sg[0].text, forms.sg[1].text], noun.gender);
    // Zwei Verkleinerungsformen stehen nur in den Übungsdaten.
    if (!entry) continue;
    compared += 1;
    const full = lexemeForms(entry).table;
    for (const number of ['sg', 'pl']) {
      forms[number].forEach((form, i) => {
        if (full[number][i] && join(full[number][i]) !== form.text) differences.push(`${noun.id} ${number} ${i}: ${form.text} / ${join(full[number][i])}`);
      });
    }
  }
  for (const adjective of [...data.adjectives, ...data.adjectivesExtra]) {
    const forms = declineAdjective(adjective, data.declensions);
    const entry = find('Adjektiv', ['m', 'f', 'n'].map((g) => forms[g].sg[0].text));
    if (!entry) continue;
    compared += 1;
    const full = lexemeForms(entry).forms;
    for (const gender of ['m', 'f', 'n']) {
      for (const number of ['sg', 'pl']) {
        forms[gender][number].forEach((form, i) => {
          const expected = join(full[gender][number][i]);
          if (expected && expected !== form.text) differences.push(`${adjective.id} ${gender} ${number} ${i}: ${form.text} / ${expected}`);
        });
      }
    }
  }
  assert.deepEqual(differences, []);
  assert.ok(compared > 500, `nur ${compared} Wörter verglichen`);
});

test('mit Längenzeichen entstehen für jedes Thema gültige Aufgaben', () => {
  const settings = {
    ...DEFAULT_SETTINGS,
    macrons: true,
    tenses: ['praesens', 'imperfekt', 'perfekt', 'futur1'],
    voices: ['act', 'pass'],
    declensions: ['a', 'o', 'kons', 'i', 'u', 'e']
  };
  let marked = 0;
  for (const topic of TOPICS) {
    for (const type of topic.types) {
      for (let seed = 1; seed <= 4; seed += 1) {
        const questions = buildSession({ topic: topic.id, type, count: 8 }, data, settings, createRandom(seed));
        assert.ok(questions.length, `${topic.id} ${type}`);
        for (const q of questions) {
          if (q.type === 'mc') assert.ok(q.answer >= 0 && q.options[q.answer] !== undefined, `${topic.id}: ${q.prompt}`);
          if (q.type === 'cloze') {
            assert.ok(q.options.includes(q.answer), `${topic.id}: ${q.prompt}`);
            // Nicht dieselbe Lösung einmal mit und einmal ohne Längenzeichen, wenn der Satz ohne dasteht.
            if (topic.id === 'relativ') assert.ok(q.options.every((o) => !hasMarks(o)), q.options.join());
          }
          if (hasMarks(JSON.stringify(q))) marked += 1;
        }
      }
    }
  }
  assert.ok(marked > 500, `nur ${marked} Aufgaben mit Längenzeichen`);
  const rng = createRandom(7);
  for (const { value } of PAIR_KINDS) assert.ok(memoryPairs(value, data, settings, rng).length >= 4, value);
  for (let i = 0; i < 30; i += 1) assert.ok(rollForm(i % 2 ? 'nomen' : 'verben', data, settings, rng).form.text);
});

test('Grundformen im Wörterbuch tragen die Längen, auch ausgeschriebene', async () => {
  const { entries } = await readProjectJson('data/dictionary/words.json');
  const headword = (id) => markedHeadword(entries.find((e) => e.id === id));
  assert.equal(headword('aedilis'), 'aedīlis, aedīlis m.');
  assert.equal(headword('aedificium'), 'aedificium, aedificiī n.');
  assert.equal(headword('acutus'), 'acūtus, acūta, acūtum');
  for (const entry of entries.filter((e) => e.mpp)) assert.equal(bare(markedHeadword(entry)).length, markedHeadword(entry).length, entry.id);
});

test('die Dateien selbst führen die Längen', async () => {
  const paradigms = await readProjectJson('data/verbs/paradigms.json');
  assert.equal(paradigms.endings.praesens[0], 'ō');
});
