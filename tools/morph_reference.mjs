// Vergleich der Formen-Maschine mit den Tabellen der Quelle (Kennzeichen wie bei wiktextract).
import { lexemeForms } from '../js/grammar/morph/index.js';

export const plain = (text) => text.normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase().trim();

const PERSONS = [
  ['first-person', 'singular'], ['second-person', 'singular'], ['third-person', 'singular'],
  ['first-person', 'plural'], ['second-person', 'plural'], ['third-person', 'plural']
];
const TENSE_TAGS = {
  praesens: [['present'], ['perfect', 'future']],
  imperfekt: [['imperfect'], []],
  futur1: [['future'], ['perfect']],
  perfekt: [['perfect'], ['future', 'pluperfect']],
  plusquamperfekt: [['pluperfect'], []],
  futur2: [['future', 'perfect'], []]
};
const CASES = ['nominative', 'genitive', 'dative', 'accusative', 'ablative', 'vocative'];
const GENDERS = { m: 'masculine', f: 'feminine', n: 'neuter' };
const NOISE = ['potential', 'sigmatic', 'aorist'];

function verbChecks(result) {
  const checks = [];
  const add = (label, cell, wanted, banned = []) => checks.push({ label, cell, wanted, banned: [...banned, ...NOISE] });
  for (const [key, cells] of Object.entries(result.forms)) {
    const [mood, voice, tense] = key.split('.');
    if (mood !== 'ind' && mood !== 'sub') continue;
    const [wanted, banned] = TENSE_TAGS[tense];
    const voiceTag = voice === 'act' ? 'active' : 'passive';
    cells.forEach((cell, i) =>
      add(`${key}.${i + 1}`, cell, [...wanted, mood === 'ind' ? 'indicative' : 'subjunctive', voiceTag, ...PERSONS[i]],
        [...banned, mood === 'ind' ? 'subjunctive' : 'indicative'])
    );
  }
  for (const [voice, tag] of [['act', 'active'], ['pass', 'passive']]) {
    result.forms[`imp1.${voice}`]?.forEach((cell, i) =>
      add(`imp1.${voice}.${i}`, cell, ['imperative', 'present', tag, 'second-person', i ? 'plural' : 'singular'], ['future'])
    );
    const people = [['second-person', 'singular'], ['third-person', 'singular'], ['second-person', 'plural'], ['third-person', 'plural']];
    result.forms[`imp2.${voice}`]?.forEach((cell, i) => add(`imp2.${voice}.${i}`, cell, ['imperative', 'future', tag, ...people[i]]));
  }
  const infinitives = [['present', 'active'], ['perfect', 'active'], ['future', 'active'], ['present', 'passive'], ['perfect', 'passive'], ['future', 'passive']];
  result.forms.inf?.forEach((cell, i) => {
    const [tense, voice] = infinitives[i];
    add(`inf.${tense}.${voice}`, cell, ['infinitive', tense, voice], tense === 'perfect' ? ['future'] : ['perfect']);
  });
  const participles = [['present', 'active'], ['perfect', result.deponent || result.semiDeponent ? 'active' : 'passive'], ['future', 'active']];
  result.forms.part?.forEach((cell, i) => add(`part.${i}`, cell, ['participle', ...participles[i]], i === 2 ? ['infinitive', 'perfect'] : ['infinitive']));
  result.forms.gerund?.forEach((cell, i) => add(`gerund.${i}`, cell, ['gerund', ['genitive', 'dative', 'accusative', 'ablative'][i]]));
  result.forms.supine?.forEach((cell, i) => add(`supine.${i}`, cell, ['supine', i ? 'ablative' : 'accusative']));
  return checks;
}

function nominalChecks(table, gender, prefix) {
  const checks = [];
  for (const [number, tag] of [['sg', 'singular'], ['pl', 'plural']]) {
    table[number].forEach((cell, i) => {
      const banned = gender ? Object.values(GENDERS).filter((g) => g !== GENDERS[gender]) : [];
      checks.push({ label: `${prefix}${number}.${i}`, cell, wanted: [CASES[i], tag], banned, gender: gender && GENDERS[gender] });
    });
  }
  return checks;
}

function findSource(source, { wanted, banned, gender }) {
  return source.filter(([, tags]) => {
    if (!wanted.every((t) => tags.includes(t))) return false;
    if (!gender) return !banned.some((t) => tags.includes(t));
    // Gilt eine Zelle für mehrere Genera, trägt sie alle oder keines.
    return tags.includes(gender) || !Object.values(GENDERS).some((g) => tags.includes(g));
  });
}

/** { checked, wrong: [Text] } für einen Wörterbucheintrag. */
export function compareEntry(entry, source) {
  let result;
  try {
    result = lexemeForms(entry);
  } catch (error) {
    return { checked: 1, wrong: [`Fehler: ${error.message}`] };
  }
  let checks;
  if (result.type === 'verb') checks = verbChecks(result);
  else if (result.type === 'noun') checks = nominalChecks(result.table, null, '');
  else checks = ['m', 'f', 'n'].flatMap((g) => nominalChecks(result.forms[g], g, `${g}.`));

  let checked = 0;
  const wrong = [];
  // Was statt unserer Form stehen müsste (Längenzeichen weg, Groß/Klein bleibt).
  const fixes = {};
  const spelled = (text) => text.normalize('NFD').replace(/\p{Mn}/gu, '').normalize('NFC').replace(/!$/, '').trim();
  for (const check of checks) {
    const found = findSource(source, check);
    // Keine Angabe in der Quelle: nichts zu prüfen.
    if (!found.length) continue;
    // Verben ohne persönliches Passiv: die App zeigt bewusst keine Passivformen.
    if (entry.np && !check.cell && /pass|perf_pass/.test(check.label)) continue;
    const allowed = found.map(([text]) => plain(text.replace(/!$/, '')));
    const ours = check.cell ? plain(check.cell.join('')) : '-';
    // „-“ in der Quelle heißt: gibt es nicht.
    if (ours === '-' && allowed.includes('-')) continue;
    checked += 1;
    if (!allowed.includes(ours)) {
      wrong.push(`${check.label}: ${ours} statt ${[...new Set(allowed)].slice(0, 3).join('/')}`);
      fixes[check.label] = spelled(found[0][0]);
    }
  }
  return { checked, wrong, fixes };
}
