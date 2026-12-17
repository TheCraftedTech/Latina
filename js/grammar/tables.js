// Erzeugt aus den Grammatikdaten ein einheitliches Tabellenmodell:
// { title, corner, columns: [..], rows: [{ label, cells: [{ text, segments? }] }] }

import { byId } from '../core/data.js';
import { conjugate, infinitive, principalParts, BASIC_TENSES } from './verbs.js';
import { decline, declineAdjective, CASE_IDS } from './nouns.js';

const cell = (text) => ({ text });

const basicTenses = (data) => data.paradigms.tenses.filter((t) => BASIC_TENSES.includes(t.id));
const tenseName = (data, id) => data.paradigms.tenses.find((t) => t.id === id).name;
const caseRows = (data) => data.declensions.cases;

function need(list, id, what) {
  const entry = byId(list, id);
  if (!entry) throw new Error(`${what} nicht gefunden: ${id}`);
  return entry;
}

export function verbTable(data, id, tenses = BASIC_TENSES, { mood = 'ind', voice = 'act' } = {}) {
  const verb = byId(data.verbs, id) ?? need(data.deponents ?? [], id, 'Verb');
  const columns = tenses.map((t) => conjugate(verb, data.paradigms, t, { mood, voice }));
  const extra = [mood === 'sub' ? 'Konjunktiv' : null, voice === 'pass' ? 'Passiv' : null].filter(Boolean).join(' ');
  return {
    title: `${principalParts(verb, data.paradigms)} – ${verb.de.inf}${extra ? ` · ${extra}` : ''}`,
    corner: 'Person',
    columns: tenses.map((t) => tenseName(data, t)),
    rows: data.paradigms.persons.map((person, i) => ({
      label: person.short,
      cells: columns.map((forms) => forms[i])
    }))
  };
}

export function conjugationTable(data, ids, tense) {
  const verbs = ids.map((id) => need(data.verbs, id, 'Verb'));
  const columns = verbs.map((verb) => conjugate(verb, data.paradigms, tense));
  return {
    title: tenseName(data, tense),
    corner: 'Person',
    columns: verbs.map((verb) => infinitive(verb, data.paradigms)),
    rows: data.paradigms.persons.map((person, i) => ({
      label: person.short,
      cells: columns.map((forms) => forms[i])
    }))
  };
}

export function nounTable(data, id) {
  const noun = need(data.nouns, id, 'Nomen');
  const forms = decline(noun, data.declensions);
  const gender = data.declensions.genders[noun.gender];
  return {
    title: `${noun.nom}, ${forms.sg[1].text} (${gender}) – ${noun.de}`,
    subtitle: data.declensions.types[noun.type].name,
    corner: 'Kasus',
    columns: ['Singular', 'Plural'],
    rows: caseRows(data).map((c, i) => ({ label: c.short, cells: [forms.sg[i], forms.pl[i]] }))
  };
}

export function adjectiveTables(data, id) {
  const adjective = need(data.adjectives, id, 'Adjektiv');
  const forms = declineAdjective(adjective, data.declensions);
  const name = `${forms.m.sg[0].text}, ${forms.f.sg[0].text}, ${forms.n.sg[0].text} – ${adjective.de}`;
  return ['sg', 'pl'].map((number) => ({
    title: `${name} · ${number === 'sg' ? 'Singular' : 'Plural'}`,
    corner: 'Kasus',
    columns: ['maskulin', 'feminin', 'neutrum'],
    rows: caseRows(data).map((c, i) => ({
      label: c.short,
      cells: [forms.m[number][i], forms.f[number][i], forms.n[number][i]]
    }))
  }));
}

export function pronounTables(data, id) {
  const pronoun = need(data.pronouns, id, 'Pronomen');
  return pronoun.groups.map((group) => ({
    title: group.label ? `${pronoun.title} · ${group.label}` : pronoun.title,
    corner: 'Kasus',
    columns: group.columns,
    rows: CASE_IDS.map((_, i) => ({
      label: caseRows(data)[i].short,
      cells: group.rows[i].map(cell)
    }))
  }));
}

export function endingsTable(data) {
  return {
    title: 'Personalendungen im Aktiv',
    corner: 'Person',
    columns: basicTenses(data).map((t) => t.name),
    rows: data.paradigms.persons.map((person, i) => ({
      label: person.short,
      cells: basicTenses(data).map((t) => {
        // Im Präsens von esse/posse steht in der 1. Person -m statt -o.
        const ending = data.paradigms.endings[t.id][i];
        return { text: `-${ending}`, segments: [{ text: `-${ending}`, kind: 'ending' }] };
      })
    }))
  };
}

export function casesTable(data) {
  return {
    title: 'Die lateinischen Fälle',
    corner: 'Kasus',
    columns: ['Frage', 'Aufgabe im Satz', 'Beispiel'],
    rows: caseRows(data).map((c) => ({
      label: c.name,
      cells: [cell(c.question), cell(c.function), cell(`${c.example.la} – ${c.example.de}`)]
    }))
  };
}

export function prepositionTable(data) {
  const caseName = { akk: 'Akkusativ', abl: 'Ablativ', both: 'Akkusativ oder Ablativ' };
  return {
    title: 'Präpositionen',
    corner: 'Latein',
    columns: ['Bedeutung', 'Kasus'],
    rows: data.vocabulary.prepositions.map((p) => ({
      label: p.la,
      cells: [cell(p.de), cell(caseName[p.case])]
    }))
  };
}

export function rolesTable(data) {
  return {
    title: 'Die Satzglieder',
    corner: 'Satzglied',
    columns: ['So fragst du'],
    rows: data.sentences.roles.map((r) => ({ label: r.name, cells: [cell(r.question)] }))
  };
}

/** Wandelt eine Tabellen-Beschreibung aus den Daten in eine Liste von Tabellenmodellen um. */
export function buildTables(data, source) {
  switch (source.kind) {
    case 'verb':
      return [verbTable(data, source.id, source.tense ? [source.tense] : BASIC_TENSES)];
    case 'conjugations':
      return [conjugationTable(data, source.ids, source.tense)];
    case 'noun':
      return [nounTable(data, source.id)];
    case 'nouns':
      return source.ids.map((id) => nounTable(data, id));
    case 'adjective':
      return adjectiveTables(data, source.id);
    case 'pronoun':
      return pronounTables(data, source.id);
    case 'endings':
      return [endingsTable(data)];
    case 'cases':
      return [casesTable(data)];
    case 'prepositions':
      return [prepositionTable(data)];
    case 'roles':
      return [rolesTable(data)];
    default:
      throw new Error(`Unbekannte Tabellenart: ${source.kind}`);
  }
}

/** Tabellenmodell für statische Tabellen aus den Themendaten. */
export function staticTable(block) {
  return {
    title: block.title || '',
    corner: '',
    columns: block.columns,
    rows: block.rows.map((row) => ({ label: row.label, cells: row.cells.map(cell) }))
  };
}
