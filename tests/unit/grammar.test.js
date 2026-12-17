// Die erwarteten Formen sind von Hand geschrieben und bewusst nicht aus den Daten abgeleitet.
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { loadTestData } from './helpers.js';
import { byId } from '../../js/core/data.js';
import { conjugate, imperative, infinitive, germanForm, analyzeVerbForm } from '../../js/grammar/verbs.js';
import { decline, declineAdjective, analyzeNounForm } from '../../js/grammar/nouns.js';
import { buildTables, staticTable } from '../../js/grammar/tables.js';
import { buildLexicon, searchLexicon } from '../../js/grammar/lexicon.js';
import { declineNoun } from '../../js/grammar/morph/index.js';
import { conjugateVerb } from '../../js/grammar/morph/verb.js';

const data = await loadTestData();
const verb = (id) => byId(data.verbs, id);
const noun = (id) => byId(data.nouns, id);
const words = (forms) => forms.map((f) => f.text).join(' ');

const VERB_PARADIGMS = {
  amare: {
    praesens: 'amo amas amat amamus amatis amant',
    imperfekt: 'amabam amabas amabat amabamus amabatis amabant',
    perfekt: 'amavi amavisti amavit amavimus amavistis amaverunt',
    imperative: ['ama', 'amate']
  },
  monere: {
    praesens: 'moneo mones monet monemus monetis monent',
    imperfekt: 'monebam monebas monebat monebamus monebatis monebant',
    perfekt: 'monui monuisti monuit monuimus monuistis monuerunt',
    imperative: ['mone', 'monete']
  },
  regere: {
    praesens: 'rego regis regit regimus regitis regunt',
    imperfekt: 'regebam regebas regebat regebamus regebatis regebant',
    perfekt: 'rexi rexisti rexit reximus rexistis rexerunt',
    imperative: ['rege', 'regite']
  },
  audire: {
    praesens: 'audio audis audit audimus auditis audiunt',
    imperfekt: 'audiebam audiebas audiebat audiebamus audiebatis audiebant',
    perfekt: 'audivi audivisti audivit audivimus audivistis audiverunt',
    imperative: ['audi', 'audite']
  },
  capere: {
    praesens: 'capio capis capit capimus capitis capiunt',
    imperfekt: 'capiebam capiebas capiebat capiebamus capiebatis capiebant',
    perfekt: 'cepi cepisti cepit cepimus cepistis ceperunt',
    imperative: ['cape', 'capite']
  },
  esse: {
    praesens: 'sum es est sumus estis sunt',
    imperfekt: 'eram eras erat eramus eratis erant',
    perfekt: 'fui fuisti fuit fuimus fuistis fuerunt',
    imperative: ['es', 'este']
  },
  posse: {
    praesens: 'possum potes potest possumus potestis possunt',
    imperfekt: 'poteram poteras poterat poteramus poteratis poterant',
    perfekt: 'potui potuisti potuit potuimus potuistis potuerunt',
    imperative: null
  }
};

test('Konjugationen stimmen mit den Musterformen überein', () => {
  for (const [id, expected] of Object.entries(VERB_PARADIGMS)) {
    for (const tense of ['praesens', 'imperfekt', 'perfekt']) {
      assert.equal(words(conjugate(verb(id), data.paradigms, tense)), expected[tense], `${id} ${tense}`);
    }
    assert.deepEqual(imperative(verb(id), data.paradigms), expected.imperative, `Imperativ ${id}`);
  }
});

test('1. Person Präsens und Perfekt aller Verben', () => {
  const expected = {
    amare: 'amo amavi', vocare: 'voco vocavi', laudare: 'laudo laudavi', portare: 'porto portavi',
    clamare: 'clamo clamavi', laborare: 'laboro laboravi', intrare: 'intro intravi',
    monere: 'moneo monui', videre: 'video vidi', habere: 'habeo habui', sedere: 'sedeo sedi',
    ridere: 'rideo risi', timere: 'timeo timui', tacere: 'taceo tacui',
    regere: 'rego rexi', mittere: 'mitto misi', ducere: 'duco duxi', dicere: 'dico dixi',
    currere: 'curro cucurri', legere: 'lego legi', scribere: 'scribo scripsi',
    audire: 'audio audivi', venire: 'venio veni', dormire: 'dormio dormivi', sentire: 'sentio sensi',
    capere: 'capio cepi', facere: 'facio feci', esse: 'sum fui', posse: 'possum potui',
    ire: 'eo ii', ferre: 'fero tuli', velle: 'volo volui', nolle: 'nolo nolui', malle: 'malo malui'
  };
  assert.deepEqual(data.verbs.map((v) => v.id).sort(), Object.keys(expected).sort());
  for (const v of data.verbs) {
    const forms = `${conjugate(v, data.paradigms, 'praesens')[0].text} ${conjugate(v, data.paradigms, 'perfekt')[0].text}`;
    assert.equal(forms, expected[v.id], v.id);
    assert.equal(infinitive(v, data.paradigms), v.id);
  }
});

test('ire, ferre, velle, nolle, malle: Übungsformen stimmen mit der Formen-Maschine überein', () => {
  for (const id of ['ire', 'ferre', 'velle', 'nolle', 'malle']) {
    const v = verb(id);
    const first = (tense) => conjugate(v, data.paradigms, tense)[0].text;
    const full = conjugateVerb({ p1: first('praesens'), inf: id, perf: first('perfekt'), sup: v.sup });
    for (const tense of ['praesens', 'imperfekt', 'perfekt']) {
      conjugate(v, data.paradigms, tense).forEach((form, i) => {
        assert.equal(full.forms[`ind.act.${tense}`][i].join(''), form.text, `${id} ${tense} ${i + 1}`);
      });
    }
  }
  assert.equal(conjugate(verb('ire'), data.paradigms, 'perfekt')[1].text, 'isti');
});

test('Deponentien: passive Formen, aktive Bedeutung', () => {
  const forms = (id, tense, options) => conjugate(byId(data.deponents, id), data.paradigms, tense, options)?.map((f) => f.text);
  assert.deepEqual(forms('hortari', 'praesens'), ['hortor', 'hortaris', 'hortatur', 'hortamur', 'hortamini', 'hortantur']);
  assert.deepEqual(forms('sequi', 'praesens'), ['sequor', 'sequeris', 'sequitur', 'sequimur', 'sequimini', 'sequuntur']);
  assert.deepEqual(forms('pati', 'futur1').slice(0, 3), ['patiar', 'patieris', 'patietur']);
  assert.equal(forms('mori', 'perfekt')[0], 'mortuus sum');
  assert.equal(conjugate(byId(data.deponents, 'hortari'), data.paradigms, 'praesens', { voice: 'pass' }), null);
  for (const v of data.deponents) {
    assert.equal(conjugate(v, data.paradigms, 'praesens')[0].text, v.p1, v.id);
    assert.equal(conjugate(v, data.paradigms, 'perfekt')[0].text, v.perf, v.id);
  }
  assert.equal(germanForm(byId(data.deponents, 'hortari'), 'praesens', 2), 'er/sie/es ermahnt');
});

test('i-Stämme und gemischte Deklination stimmen mit der Formen-Maschine überein', () => {
  const special = data.nouns.filter((n) => n.type === 'gemischt' || n.type === 'i-n');
  assert.ok(special.length >= 14);
  for (const n of special) {
    const simple = decline(n, data.declensions);
    const full = declineNoun(n.nom, simple.sg[1].text, n.gender);
    for (const number of ['sg', 'pl']) {
      simple[number].forEach((form, i) => assert.equal(full[number][i].join(''), form.text, `${n.id} ${number} ${i}`));
    }
  }
  assert.equal(decline(noun('mare'), data.declensions).pl[1].text, 'marium');
});

test('unregelmäßige Imperative', () => {
  assert.deepEqual(imperative(verb('dicere'), data.paradigms), ['dic', 'dicite']);
  assert.deepEqual(imperative(verb('ducere'), data.paradigms), ['duc', 'ducite']);
  assert.deepEqual(imperative(verb('facere'), data.paradigms), ['fac', 'facite']);
});

test('Segmente ergeben zusammen die Form', () => {
  for (const v of data.verbs) {
    for (const tense of ['praesens', 'imperfekt', 'perfekt']) {
      for (const form of conjugate(v, data.paradigms, tense)) {
        assert.equal(form.segments.map((s) => s.text).join(''), form.text);
      }
    }
  }
  assert.deepEqual(
    conjugate(verb('amare'), data.paradigms, 'imperfekt')[3].segments.map((s) => s.text),
    ['am', 'a', 'ba', 'mus']
  );
});

test('deutsche Formen', () => {
  assert.equal(germanForm(verb('amare'), 'praesens', 3), 'wir lieben');
  assert.equal(germanForm(verb('venire'), 'perfekt', 0), 'ich bin gekommen');
  assert.equal(germanForm(verb('videre'), 'imperfekt', 2), 'er/sie/es sah');
});

test('mehrdeutige Verbformen werden vollständig erkannt', () => {
  const venit = analyzeVerbForm('venit', verb('venire'), data.paradigms);
  assert.deepEqual(venit.map((a) => a.tense), ['praesens', 'perfekt']);
});

const NOUN_PARADIGMS = {
  puella: ['puella puellae puellae puellam puella', 'puellae puellarum puellis puellas puellis'],
  dominus: ['dominus domini domino dominum domino', 'domini dominorum dominis dominos dominis'],
  puer: ['puer pueri puero puerum puero', 'pueri puerorum pueris pueros pueris'],
  ager: ['ager agri agro agrum agro', 'agri agrorum agris agros agris'],
  vir: ['vir viri viro virum viro', 'viri virorum viris viros viris'],
  templum: ['templum templi templo templum templo', 'templa templorum templis templa templis'],
  senator: [
    'senator senatoris senatori senatorem senatore',
    'senatores senatorum senatoribus senatores senatoribus'
  ],
  pater: ['pater patris patri patrem patre', 'patres patrum patribus patres patribus'],
  rex: ['rex regis regi regem rege', 'reges regum regibus reges regibus'],
  homo: ['homo hominis homini hominem homine', 'homines hominum hominibus homines hominibus'],
  nomen: ['nomen nominis nomini nomen nomine', 'nomina nominum nominibus nomina nominibus'],
  tempus: ['tempus temporis tempori tempus tempore', 'tempora temporum temporibus tempora temporibus'],
  manus: ['manus manus manui manum manu', 'manus manuum manibus manus manibus'],
  res: ['res rei rei rem re', 'res rerum rebus res rebus'],
  dies: ['dies diei diei diem die', 'dies dierum diebus dies diebus']
};

test('Deklinationen stimmen mit den Musterformen überein', () => {
  for (const [id, [sg, pl]] of Object.entries(NOUN_PARADIGMS)) {
    const forms = decline(noun(id), data.declensions);
    assert.equal(words(forms.sg), sg, `${id} Sg.`);
    assert.equal(words(forms.pl), pl, `${id} Pl.`);
  }
});

test('Genitive aller Nomen', () => {
  const expected = 'puellae dominae villae viae silvae feminae ancillae amicae domini amici servi horti equi ' +
    'pueri agri magistri viri templi fori doni oppidi verbi senatoris mercatoris clamoris patris matris sororis ' +
    'uxoris regis legis vocis militis hominis nominis temporis corporis fluminis manus senatus rei diei ' +
    'civis hostis navis finis collis urbis montis partis gentis mortis artis noctis maris animalis';
  assert.equal(data.nouns.map((n) => decline(n, data.declensions).sg[1].text).join(' '), expected);
});

test('Nominativ Singular entspricht dem Wörterbucheintrag', () => {
  for (const n of data.nouns) assert.equal(decline(n, data.declensions).sg[0].text, n.nom, n.id);
});

test('Adjektive', () => {
  const pulcher = declineAdjective(byId(data.adjectives, 'pulcher'), data.declensions);
  assert.equal(words(pulcher.m.sg), 'pulcher pulchri pulchro pulchrum pulchro');
  assert.equal(words(pulcher.f.sg), 'pulchra pulchrae pulchrae pulchram pulchra');
  assert.equal(words(pulcher.n.pl), 'pulchra pulchrorum pulchris pulchra pulchris');
  const miser = declineAdjective(byId(data.adjectives, 'miser'), data.declensions);
  assert.equal(miser.m.sg[1].text, 'miseri');
  assert.equal(miser.f.sg[0].text, 'misera');
  const bonus = declineAdjective(byId(data.adjectives, 'bonus'), data.declensions);
  assert.equal(words(bonus.m.pl), 'boni bonorum bonis bonos bonis');
});

test('mehrdeutige Nomenformen', () => {
  assert.deepEqual(analyzeNounForm('puellae', noun('puella'), data.declensions), [
    { case: 'gen', number: 'sg' }, { case: 'dat', number: 'sg' }, { case: 'nom', number: 'pl' }
  ]);
});

test('Pronomen: hic und is', () => {
  const [sg, pl] = buildTables(data, { kind: 'pronoun', id: 'hic' });
  assert.equal(sg.rows.map((r) => r.cells[1].text).join(' '), 'haec huius huic hanc hac');
  assert.equal(pl.rows.map((r) => r.cells[0].text).join(' '), 'hi horum his hos his');
  const [isSg] = buildTables(data, { kind: 'pronoun', id: 'is-ea-id' });
  assert.equal(isSg.rows.map((r) => r.cells[2].text).join(' '), 'id eius ei id eo');
});

test('jede Tabelle in den Themen lässt sich erzeugen und ist rechteckig', () => {
  for (const topic of data.topics) {
    for (const block of topic.blocks.filter((b) => b.type === 'table')) {
      const tables = block.source ? buildTables(data, block.source) : [staticTable(block)];
      for (const table of tables) {
        assert.ok(table.rows.length > 0, topic.id);
        for (const row of table.rows) assert.equal(row.cells.length, table.columns.length, `${topic.id} ${row.label}`);
      }
    }
  }
});

test('IDs sind eindeutig und Sätze passen zu ihren Teilen', () => {
  for (const list of [data.verbs, data.nouns, data.adjectives, data.pronouns, data.topics]) {
    assert.equal(new Set(list.map((e) => e.id)).size, list.length);
  }
  const roles = new Set(data.sentences.roles.map((r) => r.id));
  for (const sentence of data.sentences.sentences) {
    assert.equal(sentence.parts.map((p) => p.text).join(' ') + '.', sentence.la);
    for (const part of sentence.parts) assert.ok(roles.has(part.role), part.role);
  }
});

test('die Wörterliste findet gebeugte Formen und deutsche Bedeutungen', () => {
  const lexicon = buildLexicon(data);
  const find = (query) => searchLexicon(lexicon, query);

  assert.deepEqual(find('amavit')[0].analyses, ['3. Person Singular Perfekt']);
  assert.match(find('Amavit')[0].entry.la, /^amare/);
  assert.deepEqual(find('puellae')[0].analyses, ['Genitiv Singular', 'Dativ Singular', 'Nominativ Plural']);
  assert.ok(find('Garten').some((hit) => hit.entry.la.startsWith('hortus')));
  assert.ok(find('duc')[0].analyses.includes('Imperativ Singular'));
  assert.ok(find('vestrum')[0].analyses.length > 0);
  assert.equal(find('xyz').length, 0);
  assert.equal(find('').length, lexicon.length);
});

test('das große Wörterbuch ergänzt die geprüften Wörter, ohne sie zu verdoppeln', async () => {
  const dictionary = JSON.parse(await readFile(new URL('../../data/dictionary/words.json', import.meta.url), 'utf8'));
  const lexicon = buildLexicon(data, dictionary);
  const find = (query) => searchLexicon(lexicon, query);

  assert.ok(lexicon.length > 900);
  assert.equal(find('amavit').filter((hit) => hit.entry.kind === 'Verb' && hit.analyses.length).length, 1);
  assert.equal(find('tulerunt')[0].entry.word, 'fero');
  assert.match(find('amandum')[0].analyses.join(), /Gerundium/);
  assert.match(find('fortiorem')[0].analyses.join(), /Komparativ/);
  assert.deepEqual(find('civium')[0].analyses, ['Genitiv Plural']);
  assert.ok(find('secutus sum').length > 0);
});

test('die einfache Übungs-Konjugation stimmt mit der Formen-Maschine überein', () => {
  let compared = 0;
  for (const verb of data.verbs.filter((v) => v.conjugation !== 'unregelmaessig')) {
    const first = (tense) => conjugate(verb, data.paradigms, tense)[0].text;
    const full = conjugateVerb({ p1: first('praesens'), inf: infinitive(verb, data.paradigms), perf: first('perfekt') });
    for (const tense of ['praesens', 'imperfekt', 'perfekt']) {
      conjugate(verb, data.paradigms, tense).forEach((form, i) => {
        assert.equal(full.forms[`ind.act.${tense}`][i].join(''), form.text, `${verb.id} ${tense} ${i + 1}`);
        compared += 1;
      });
    }
  }
  assert.ok(compared > 200, `nur ${compared} Formen verglichen`);
});

test('Übungsformen: neue Zeiten, Passiv und Konjunktiv samt Übersetzung', () => {
  const amare = data.verbs.find((v) => v.id === 'amare');
  const form = (tense, options, i = 0) => conjugate(amare, data.paradigms, tense, options)[i].text;
  assert.equal(form('futur1'), 'amabo');
  assert.equal(form('plusquamperfekt'), 'amaveram');
  assert.equal(form('praesens', { voice: 'pass' }), 'amor');
  assert.equal(form('perfekt', { voice: 'pass' }), 'amatus sum');
  assert.equal(form('praesens', { mood: 'sub' }), 'amem');
  assert.equal(form('plusquamperfekt', { mood: 'sub', voice: 'pass' }, 3), 'amati essemus');
  assert.equal(germanForm(amare, 'futur1', 1), 'du wirst lieben');
  assert.equal(germanForm(amare, 'praesens', 0, 'pass'), 'ich werde geliebt');
  assert.equal(germanForm(amare, 'perfekt', 0, 'pass'), 'ich bin geliebt worden');
  assert.equal(germanForm(amare, 'plusquamperfekt', 2), 'er/sie/es hatte geliebt');

  const esse = data.verbs.find((v) => v.id === 'esse');
  assert.equal(conjugate(esse, data.paradigms, 'futur1')[5].text, 'erunt');
  assert.equal(conjugate(esse, data.paradigms, 'praesens', { mood: 'sub' })[0].text, 'sim');
  assert.equal(conjugate(esse, data.paradigms, 'praesens', { voice: 'pass' }), null);
});

test('jedes Verb mit Passiv hat ein Supinum und alle Passivformen', () => {
  const verbs = [...data.verbs, ...data.verbsExtra].filter((v) => v.passive);
  assert.ok(verbs.length > 100);
  for (const verb of verbs) {
    for (const tense of ['praesens', 'imperfekt', 'perfekt', 'plusquamperfekt', 'futur1', 'futur2']) {
      assert.equal(conjugate(verb, data.paradigms, tense, { voice: 'pass' })?.length, 6, `${verb.id} ${tense}`);
    }
  }
});
