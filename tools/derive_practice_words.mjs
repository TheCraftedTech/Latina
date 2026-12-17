// Macht Wörter aus dem großen Wörterbuch übungstauglich.
//
//   node tools/derive_practice_words.mjs [--candidates]
//
// Ein Wort kommt nur hinein, wenn die einfachen Übungsregeln ALLE seine Formen exakt so bilden wie
// die an der Quelle geprüfte Formen-Maschine. i-Stämme, Deponentien und unregelmäßige Wörter fallen dadurch von selbst heraus.
// Verben brauchen zusätzlich deutsche Formen aus tools/vocab/german-verbs.txt.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { conjugate, imperative } from '../js/grammar/verbs.js';
import { decline, declineAdjective, CASE_IDS, NUMBER_IDS } from '../js/grammar/nouns.js';
import { lexemeForms } from '../js/grammar/morph/index.js';
import { setMacrons, bare } from '../js/core/macrons.js';

// Die Zusatzwörter behalten ihre Längenzeichen; verglichen wird samt Längen.
setMacrons(true);

const root = new URL('../', import.meta.url);
const read = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));

const dictionary = (await read('data/dictionary/words.json')).entries;
const paradigms = await read('data/verbs/paradigms.json');
const declensions = await read('data/nouns/declensions.json');
const curated = {
  verbs: await read('data/verbs/verbs.json'),
  nouns: await read('data/nouns/nouns.json'),
  adjectives: await read('data/adjectives/adjectives.json')
};

const text = (cell) => (cell ? cell.join('') : '');
const same = (a, b) => a.length === b.length && a.every((value, i) => value === b[i]);
/** „die Familie, die Hausgemeinschaft“ -> „die Familie“ */
const shortMeaning = (text) => text.split(/[;,(]/)[0].trim();

function nouns() {
  const taken = new Set(curated.nouns.map((n) => bare(n.nom)));
  const meanings = new Set(curated.nouns.map((n) => n.de));
  const result = [];
  for (const word of dictionary) {
    if (word.k !== 'Nomen' || !word.pp || word.pl || !['m', 'f', 'n'].includes(word.gender?.charAt(0))) continue;
    const [nom, genitive] = word.mpp ?? word.pp;
    const id = bare(nom);
    const de = shortMeaning(word.de);
    if (!genitive || nom !== nom.toLowerCase() || taken.has(id) || meanings.has(de) || !/^(der|die|das) /.test(de)) continue;
    const full = lexemeForms(word).table;
    for (const [type, pattern] of Object.entries(declensions.types)) {
      const ending = pattern.sg[1];
      // Ohne Längen vergleichen: „diēī“ endet auf „ēī“, „reī“ auf „eī“. Die Formen unten prüfen genau.
      if (!bare(genitive).endsWith(bare(ending))) continue;
      const noun = { id, nom, stem: genitive.slice(0, -ending.length), type, gender: word.gender.charAt(0), de };
      const forms = decline(noun, declensions);
      if (!NUMBER_IDS.every((n) => same(forms[n].map((f) => f.text), full[n].slice(0, 5).map(text)))) continue;
      result.push(noun);
      taken.add(id);
      meanings.add(de);
      break;
    }
  }
  return result;
}

function adjectives() {
  const taken = new Set(curated.adjectives.map((a) => bare(a.nomM)));
  const meanings = new Set(curated.adjectives.map((a) => a.de));
  const result = [];
  for (const word of dictionary) {
    if (word.k !== 'Adjektiv' || word.pp?.length !== 3) continue;
    const [nomM, nomF] = word.mpp ?? word.pp;
    const id = bare(nomM);
    const de = shortMeaning(word.de);
    if (!nomF.endsWith('a') || nomM !== nomM.toLowerCase() || taken.has(id) || meanings.has(de) || /^(der|die|das) /.test(de)) continue;
    const adjective = { id, nomM, stem: nomF.slice(0, -1), de };
    const forms = declineAdjective(adjective, declensions);
    const full = lexemeForms(word).forms;
    const fits = NUMBER_IDS.every((n) => CASE_IDS.every((_, i) => ['m', 'f', 'n'].every((g) => forms[g][n][i].text === text(full[g][n][i]))));
    if (!fits) continue;
    result.push(adjective);
    taken.add(id);
    meanings.add(de);
  }
  return result;
}

const TENSES = { praesens: 'ind.act.praesens', imperfekt: 'ind.act.imperfekt', perfekt: 'ind.act.perfekt' };

/** Regelmäßige Verben, deren Formen die Übungsregeln exakt nachbilden (noch ohne deutsche Formen). */
function verbCandidates() {
  const taken = new Set(curated.verbs.map((v) => v.id));
  const result = [];
  for (const word of dictionary) {
    if (word.k !== 'Verb' || !word.pp) continue;
    const [head, inf, perfect, supine] = word.mpp ?? word.pp;
    const id = bare(inf ?? '');
    if (!inf || taken.has(id) || !bare(perfect).endsWith('i') || perfect.includes(' ')) continue;
    const full = lexemeForms(word);
    if (full.deponent || full.impersonal || full.perfectOnly || full.conj === 'unregelmaessig') continue;
    const pattern = paradigms.conjugations[full.conj];
    const verb = { id, conjugation: full.conj, stem: inf.slice(0, -pattern.infinitive.length), perfectStem: perfect.slice(0, -1) };
    const fits = Object.entries(TENSES).every(([tense, key]) =>
      same(conjugate(verb, paradigms, tense).map((f) => f.text), full.forms[key].map(text))
    );
    if (!fits) continue;
    // „dic“, „duc“: abweichende Imperative stehen ausdrücklich in den Daten.
    const given = full.forms['imp1.act'].map(text);
    if (!same(imperative(verb, paradigms), given)) verb.imperative = given;
    if (supine?.endsWith('um')) verb.sup = supine;
    result.push({ verb, head: bare(head), meaning: word.de });
    taken.add(id);
  }
  return result;
}

/** german-verbs.txt: Stichwort|Infinitiv|Präsens ×6|Präteritum ×6|Partizip|haben oder sein */
async function verbs() {
  let text = '';
  try {
    text = await readFile(new URL('tools/vocab/german-verbs.txt', root), 'utf8');
  } catch {
    return [];
  }
  const german = new Map();
  for (const line of text.split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const [head, inf, present, past, partizip, aux] = line.trim().split('|');
    const list = (value) => value.split(',');
    if (list(present).length !== 6 || list(past).length !== 6 || !['haben', 'sein'].includes(aux)) {
      throw new Error(`german-verbs.txt: Zeile für ${head} ist unvollständig`);
    }
    german.set(head, { inf, praesens: list(present), praeteritum: list(past), partizip, aux });
  }
  const meanings = new Set(curated.verbs.map((v) => v.de.inf));
  const passive = new Set((await readFile(new URL('tools/vocab/passive-verbs.txt', root), 'utf8')).split('\n'));
  return verbCandidates().flatMap(({ verb }) => {
    const de = german.get(verb.id);
    if (!de || meanings.has(de.inf)) return [];
    meanings.add(de.inf);
    if (verb.sup && passive.has(verb.id)) verb.passive = true;
    return [{ ...verb, de }];
  });
}

const lines = (list) => `[\n${list.map((entry) => `  ${JSON.stringify(entry)}`).join(',\n')}\n]\n`;

if (process.argv.includes('--candidates')) {
  for (const { verb, head, meaning } of verbCandidates()) console.log(`${verb.id}|${head}|${meaning}`);
} else {
  const output = { nouns: nouns(), adjectives: adjectives(), verbs: await verbs() };
  const files = {
    nouns: 'data/nouns/nouns-extra.json',
    adjectives: 'data/adjectives/adjectives-extra.json',
    verbs: 'data/verbs/verbs-extra.json'
  };
  for (const [key, path] of Object.entries(files)) {
    await writeFile(fileURLToPath(new URL(path, root)), lines(output[key]));
    console.log(`${path}: ${output[key].length}`);
  }
}
