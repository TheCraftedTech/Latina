// Macht aus den Formen der Maschine Tabellen in Abschnitten (Indikativ, Konjunktiv …).
import { declineAdjectiveForms, DECLENSION_NAMES } from './nominal.js';
import { bare, hasMarks } from '../../core/macrons.js';
import { CONJUGATION_NAMES } from './verb.js';

export const PERSON_LABELS = ['1. Sg.', '2. Sg.', '3. Sg.', '1. Pl.', '2. Pl.', '3. Pl.'];
export const CASE_LABELS = ['Nom.', 'Gen.', 'Dat.', 'Akk.', 'Abl.', 'Vok.'];
export const TENSE_NAMES = {
  praesens: 'Präsens',
  imperfekt: 'Imperfekt',
  futur1: 'Futur I',
  perfekt: 'Perfekt',
  plusquamperfekt: 'Plusquamperfekt',
  futur2: 'Futur II'
};
const GENDER_NAMES = ['maskulin', 'feminin', 'neutrum'];
const VERB_KINDS = ['stem', 'vowel', 'sign', 'ending'];
const NOMINAL_KINDS = ['stem', 'ending'];

export function cellModel(cell, kinds = NOMINAL_KINDS) {
  if (!cell) return { text: '–' };
  const segments = cell.map((text, i) => ({ text, kind: kinds[i] })).filter((s) => s.text);
  return { text: cell.join(''), segments };
}

const verbCell = (cell) => cellModel(cell, VERB_KINDS);

function tenseTable(forms, prefix, tenses, title) {
  const present = tenses.filter((t) => forms[`${prefix}.${t}`]?.some(Boolean));
  if (!present.length) return null;
  return {
    title,
    corner: 'Person',
    columns: present.map((t) => TENSE_NAMES[t]),
    rows: PERSON_LABELS.map((label, i) => ({ label, cells: present.map((t) => verbCell(forms[`${prefix}.${t}`][i])) }))
  };
}

function moodSection(forms, mood, id, title, groups, deponent) {
  const tables = [];
  for (const [voice, voiceName] of [['act', 'Aktiv'], ['pass', 'Passiv']]) {
    for (const [tenses, groupName] of groups) {
      const name = deponent
        ? `${groupName || 'Alle Zeiten'} (Deponens: passive Form, aktive Bedeutung)`
        : [voiceName, groupName].filter(Boolean).join(' · ');
      const table = tenseTable(forms, `${mood}.${voice}`, tenses, name);
      if (table) tables.push({ ...table, voice });
    }
  }
  return tables.length ? { id, title, tables } : null;
}

function imperativeSection(forms) {
  const tables = [];
  for (const [voice, voiceName] of [['act', 'Aktiv'], ['pass', 'Passiv']]) {
    const one = forms[`imp1.${voice}`];
    const two = forms[`imp2.${voice}`];
    if (!one?.some(Boolean) && !two?.some(Boolean)) continue;
    const rows = [];
    if (one) rows.push({ label: 'I · 2. Person', cells: [verbCell(one[0]), verbCell(one[1])] });
    if (two) {
      rows.push({ label: 'II · 2. Person', cells: [verbCell(two[0]), verbCell(two[2])] });
      rows.push({ label: 'II · 3. Person', cells: [verbCell(two[1]), verbCell(two[3])] });
    }
    tables.push({ title: voiceName, corner: 'Imperativ', columns: ['Singular', 'Plural'], rows, voice });
  }
  return tables.length ? { id: 'imperativ', title: 'Imperativ', tables } : null;
}

function nonFiniteSection(forms) {
  const tables = [];
  if (forms.inf?.some(Boolean)) {
    tables.push({
      title: 'Infinitive',
      corner: 'Zeit',
      columns: ['Aktiv', 'Passiv'],
      rows: ['Präsens', 'Perfekt', 'Futur'].map((label, i) => ({
        label,
        cells: [verbCell(forms.inf[i]), verbCell(forms.inf[i + 3])]
      }))
    });
  }
  if (forms.part?.some(Boolean)) {
    tables.push({
      title: 'Partizipien',
      corner: 'Partizip',
      columns: ['Form'],
      rows: ['Präsens Aktiv', 'Perfekt Passiv', 'Futur Aktiv'].map((label, i) => ({ label, cells: [verbCell(forms.part[i])] }))
    });
  }
  if (forms.gerund) {
    tables.push({
      title: 'Gerundium und Supinum',
      corner: 'Kasus',
      columns: ['Form'],
      rows: [
        ...['Gen.', 'Dat.', 'Akk.', 'Abl.'].map((label, i) => ({ label: `Gerundium ${label}`, cells: [verbCell(forms.gerund[i])] })),
        { label: 'Gerundivum', cells: [verbCell(forms.gerundive?.[0])] },
        ...(forms.supine
          ? [
              { label: 'Supinum I', cells: [verbCell(forms.supine[0])] },
              { label: 'Supinum II', cells: [verbCell(forms.supine[1])] }
            ]
          : [])
      ]
    });
  }
  return tables.length ? { id: 'infinit', title: 'Infinitive und Partizipien', tables } : null;
}

/** Die Stammformen der Partizipien, damit man sie wie Adjektive deklinieren kann. */
export function participleParts(result) {
  const part = result.forms.part ?? [];
  const text = (cell) => cell?.join('');
  const list = [];
  if (part[0]) {
    const nom = text(part[0]);
    // eo: iens, euntis
    // amāns, amantis: vor -nt wird der Vokal kurz.
    const genitive = bare(nom).endsWith('iens') && bare(result.forms.gerund?.[0].join('') ?? '').includes('eund')
      ? `${nom.slice(0, -4)}euntis`
      : `${nom.slice(0, -3)}${bare(nom.slice(-3, -2))}ntis`;
    list.push({ id: 'ppa', title: 'Partizip Präsens Aktiv', pp: [nom, genitive] });
  }
  for (const [index, id, title] of [[1, 'ppp', 'Partizip Perfekt Passiv'], [2, 'pfa', 'Partizip Futur Aktiv']]) {
    if (!part[index]) continue;
    const nom = text(part[index]);
    const stem = nom.slice(0, -2);
    list.push({ id, title: index === 1 && (result.deponent || result.semiDeponent) ? 'Partizip Perfekt' : title, pp: [nom, `${stem}a`, `${stem}um`] });
  }
  return list;
}

/**
 * Alle Formen eines Partizips. Beim PPA steht im Ablativ Singular -e (puella ridente), wie es
 * das Partizip im Satz braucht; als Eigenschaftswort gebraucht, endet er auf -i.
 */
export function participleForms({ id, pp }) {
  // Die Partizipien kommen schon mit oder ohne Längenzeichen an; so bleiben sie auch.
  const forms = declineAdjectiveForms(pp, { marks: pp.some(hasMarks) });
  if (id !== 'ppa') return forms;
  const result = { ...forms };
  for (const g of ['m', 'f', 'n']) {
    const sg = [...forms[g].sg];
    const cell = [...sg[4]];
    const last = cell.findLastIndex((part) => bare(part).endsWith('i'));
    cell[last] = `${cell[last].slice(0, -1)}e`;
    sg[4] = cell;
    result[g] = { ...forms[g], sg };
  }
  return result;
}

function genderTables(forms, title) {
  return ['sg', 'pl']
    .filter((number) => ['m', 'f', 'n'].some((g) => forms[g][number].some(Boolean)))
    .map((number) => ({
      title: `${title} · ${number === 'sg' ? 'Singular' : 'Plural'}`,
      corner: 'Kasus',
      columns: GENDER_NAMES,
      rows: CASE_LABELS.map((label, i) => ({ label, cells: ['m', 'f', 'n'].map((g) => cellModel(forms[g][number][i])) }))
    }));
}

function verbSections(result) {
  const { forms, deponent } = result;
  const participles = participleParts(result).flatMap((p) => {
    const tables = genderTables(participleForms(p), p.title);
    if (p.id === 'ppa') tables[0].subtitle = 'Ablativ Singular: als Partizip auf -e, als Eigenschaftswort auf -i';
    return tables;
  });
  return [
    moodSection(forms, 'ind', 'indikativ', 'Indikativ', [
      [['praesens', 'imperfekt', 'futur1'], 'Präsensstamm'],
      [['perfekt', 'plusquamperfekt', 'futur2'], 'Perfektstamm']
    ], deponent),
    moodSection(forms, 'sub', 'konjunktiv', 'Konjunktiv', [
      [['praesens', 'imperfekt', 'perfekt', 'plusquamperfekt'], '']
    ], deponent),
    imperativeSection(forms),
    nonFiniteSection(forms),
    participles.length ? { id: 'partizipien', title: 'Partizipien dekliniert', tables: participles } : null
  ].filter(Boolean);
}

function nounSections(result) {
  const { table } = result;
  const numbers = ['sg', 'pl'].filter((n) => table[n].some(Boolean));
  return [
    {
      id: 'deklination',
      title: 'Deklination',
      tables: [
        {
          title: DECLENSION_NAMES[table.type],
          corner: 'Kasus',
          columns: numbers.map((n) => (n === 'sg' ? 'Singular' : 'Plural')),
          rows: CASE_LABELS.map((label, i) => ({ label, cells: numbers.map((n) => cellModel(table[n][i])) }))
        }
      ]
    }
  ];
}

function adjectiveSections(result) {
  const sections = [{ id: 'positiv', title: 'Grundstufe', tables: genderTables(result.forms, 'Positiv') }];
  const comparison = result.comparison;
  if (comparison?.comparativeForms) {
    sections.push({ id: 'komparativ', title: 'Komparativ', tables: genderTables(comparison.comparativeForms, 'Komparativ') });
  }
  if (comparison?.superlativeForms) {
    sections.push({ id: 'superlativ', title: 'Superlativ', tables: genderTables(comparison.superlativeForms, 'Superlativ') });
  }
  if (comparison?.adverbs?.some(Boolean)) {
    sections.push({
      id: 'adverb',
      title: 'Adverb',
      tables: [
        {
          title: 'Adverb und Steigerung',
          corner: 'Stufe',
          columns: ['Form'],
          rows: ['Positiv', 'Komparativ', 'Superlativ'].map((label, i) => ({
            label,
            cells: [{ text: comparison.adverbs[i] ?? '–' }]
          }))
        }
      ]
    });
  }
  return sections;
}

/** Abschnitte mit Tabellen zu einem Ergebnis von lexemeForms. */
export function formSections(result) {
  if (result.type === 'verb') return verbSections(result);
  if (result.type === 'noun') return nounSections(result);
  return adjectiveSections(result);
}

/** Kurze Einordnung, z. B. „e-Konjugation“ oder „3. Deklination“. */
export function classification(result) {
  if (result.type === 'verb') {
    const notes = [CONJUGATION_NAMES[result.conj]];
    if (result.deponent) notes.push('Deponens');
    if (result.semiDeponent) notes.push('Semideponens');
    if (result.impersonal) notes.push('unpersönlich');
    if (result.perfectOnly) notes.push('nur Perfektstamm');
    return notes.join(' · ');
  }
  if (result.type === 'noun') {
    const gender = { m: 'maskulin', f: 'feminin', n: 'neutrum' }[result.table.gender?.charAt(0)];
    return [DECLENSION_NAMES[result.table.type], gender, result.table.pluralOnly ? 'nur Plural' : null].filter(Boolean).join(' · ');
  }
  const kind = {
    ao: 'a- und o-Deklination',
    3: '3. Deklination',
    komp: 'Komparativ',
    zahl: 'Zahlwort',
    a1: 'a-Deklination, eine Form für alle Geschlechter',
    gr: 'o-Deklination, griechisch',
    pl: 'nur Plural'
  }[result.forms.kind];
  return result.comparison?.periphrastic ? `${kind} · Steigerung mit magis und maxime` : kind;
}

