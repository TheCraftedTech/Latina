// Vollständige Deklination von Nomen und Adjektiven samt Steigerung.
//
// Eine Zelle ist [Stamm, Endung] oder null. Reihenfolge der Fälle:
// Nominativ, Genitiv, Dativ, Akkusativ, Ablativ, Vokativ.

import { MACRONS, bare } from '../../core/macrons.js';

export const FULL_CASES = ['nom', 'gen', 'dat', 'akk', 'abl', 'vok'];

const c = (stem, ending = '') => [stem, ending];
const word = (text) => (text === '-' || text === '' ? null : [text, '']);
const words = (text) => text.split(' ').map(word);
/** Endungen an den Stamm hängen; null = Grundform (Nominativ) unverändert. */
const attach = (stem, nom, endings) => endings.map((e) => (e === null ? word(nom) : c(stem, e)));

export const DECLENSION_NAMES = {
  a: 'a-Deklination',
  o: 'o-Deklination',
  'o-n': 'o-Deklination (Neutrum)',
  kons: '3. Deklination, konsonantisch',
  i: '3. Deklination, mit i-Endungen',
  u: 'u-Deklination',
  e: 'e-Deklination',
  'gr-e': 'a-Deklination, griechisch',
  'gr-3': '3. Deklination, griechisch',
  'gr-o': 'griechisch auf -o',
  indekl: 'unveränderlich',
  unregelmaessig: 'Unregelmäßig'
};

// ---------- unregelmäßige Nomen (Nom. Gen. Dat. Akk. Abl. Vok.) ----------

const IRREGULAR_NOUNS = {
  vis: { sg: 'vīs vīs vī vim vī vīs', pl: 'vīrēs vīrium vīribus vīrēs vīribus vīrēs', gender: 'f' },
  respublica: {
    sg: 'rēspūblica reīpūblicae reīpūblicae rempūblicam rēpūblicā rēspūblica',
    pl: 'rēspūblicae rērumpūblicārum rēbuspūblicīs rēspūblicās rēbuspūblicīs rēspūblicae',
    gender: 'f'
  },
  caelum: { sg: 'caelum caelī caelō caelum caelō caelum', pl: 'caelī caelōrum caelīs caelōs caelīs caelī', gender: 'n' },
  aether: { sg: 'aethēr aetheris aetherī aethera aethere aethēr', pl: 'aetherēs aetherum aetheribus aetherēs aetheribus aetherēs', gender: 'm' },
  nefas: { sg: 'nefās - - nefās - -', pl: '- - - - - -', gender: 'n' },
  domus: { sg: 'domus domūs domuī domum domō domus', pl: 'domūs domuum domibus domōs domibus domūs', gender: 'f' },
  deus: { sg: 'deus deī deō deum deō deus', pl: 'dī deōrum dīs deōs dīs dī', gender: 'm' },
  bos: { sg: 'bōs bovis bovī bovem bove bōs', pl: 'bovēs boum būbus bovēs būbus bovēs', gender: 'm' },
  iuppiter: { sg: 'Iuppiter Iovis Iovī Iovem Iove Iuppiter', pl: 'Iovēs Iovum Iovibus Iovēs Iovibus Iovēs', gender: 'm' },
  nemo: { sg: 'nēmō nūllīus nēminī nēminem nūllō nēmō', pl: '- - - - - -', gender: 'm' },
  nihil: { sg: 'nihil - - nihil - -', pl: '- - - - - -', gender: 'n' },
  zeus: { sg: 'Zeus Dios Diī Dia Die Zeus', pl: '- - - - - -', gender: 'm' },
  jesus: { sg: 'Jēsūs Jēsū Jēsū Jēsum Jēsū Jēsū', pl: '- - - - - -', gender: 'm' },
  iesus: { sg: 'Iēsūs Iēsū Iēsū Iēsum Iēsū Iēsū', pl: '- - - - - -', gender: 'm' }
};
// „vas, vasis“ (Gefäß) – im Unterschied zu „vas, vadis“ (Bürge).
const VESSEL = { sg: 'vās vāsis vāsī vās vāse vās', pl: 'vāsa vāsōrum vāsīs vāsa vāsīs vāsa', gender: 'n' };

// Griechische Wörter auf -sis: Akkusativ -im, Ablativ -i.
const GREEK_SIS = /(esis|ysis|psis|asis|osis|xis)$/;

// Besonderheiten der 3. Deklination.
const NO_I = ['canis', 'iuvenis', 'senex', 'vates', 'panis', 'pater', 'mater', 'frater', 'accipiter', 'volucris'];
const EXTRA_IUM = ['nix', 'mus', 'lis', 'os-ossis', 'cor', 'faux', 'vas-vasis', 'mare', 'dos', 'trabs', 'venter', 'mel', 'imber'];
const ACC_IM = ['turris', 'sitis', 'febris', 'tiberis', 'puppis', 'securis', 'tussis', 'neptis'];
const ABL_I = ['volucris', 'aedilis', 'tigris'];

const syllables = (text) => (text.toLowerCase().match(/ae|oe|au|[aeiouy]/g) ?? []).length;

/** Deklinationsklasse aus Nominativ, Genitiv und Genus. */
export function detectDeclension(nom, gen, gender = '', options = {}) {
  // Die Muster werden ohne Längenzeichen erkannt, die Stämme aus den Originalen geschnitten.
  const n = bare(nom.toLowerCase());
  const g = bare(gen.toLowerCase());
  // Fremde Namen wie Adam oder Israel verändern sich nicht.
  if (g === n && !/(is|es|us)$/.test(n)) return { type: 'indekl', stem: nom };
  if (g.endsWith('uum') && n.endsWith('us')) return { type: 'u', stem: nom.slice(0, -2), pluralOnly: true };
  if (g.endsWith('es') && n.endsWith('e')) return { type: 'gr-e', stem: gen.slice(0, -2) };
  if (g.endsWith('os') && !n.endsWith('os')) return { type: 'gr-3', stem: gen.slice(0, -2) };
  if (n.endsWith('o') && g === `${n.slice(0, -1)}us`) return { type: 'gr-o', stem: nom.slice(0, -1) };
  // Wörter, die nur im Plural vorkommen.
  if (g.endsWith('arum') && n.endsWith('ae')) return { type: 'a', stem: nom.slice(0, -2), pluralOnly: true };
  if (g.endsWith('orum') && /[ai]$/.test(n)) {
    return { type: n.endsWith('a') ? 'o-n' : 'o', stem: nom.slice(0, -1), pluralOnly: true };
  }
  if (g.endsWith('um') && /(es|a)$/.test(n)) {
    return { type: g.endsWith('ium') ? 'i' : 'kons', stem: gen.slice(0, g.endsWith('ium') ? -3 : -2), pluralOnly: true };
  }
  if (g.endsWith('ae')) return { type: 'a', stem: gen.slice(0, -2) };
  if (g.endsWith('ei') && n.endsWith('es')) return { type: 'e', stem: gen.slice(0, -2) };
  if (g.endsWith('is')) {
    const stem = gen.slice(0, -2);
    // Eigennamen (Hercules, Aristoteles) bilden den Genitiv Plural auf -um.
    return { type: !options.proper && isIStem(n, stem.toLowerCase(), gender) ? 'i' : 'kons', stem };
  }
  if (g.endsWith('us') && /(us|u)$/.test(n)) return { type: 'u', stem: gen.slice(0, -2) };
  if (g.endsWith('i')) return { type: n.endsWith('um') || gender === 'n' ? 'o-n' : 'o', stem: gen.slice(0, -1) };
  return null;
}

/** Bildet die 3. Deklination den Genitiv Plural auf -ium? */
function isIStem(nom, stem, gender) {
  if (NO_I.includes(nom)) return false;
  if (EXTRA_IUM.includes(nom) || EXTRA_IUM.includes(`${nom}-${stem}is`)) return true;
  if (gender === 'n') return /(e|al|ar)$/.test(nom) && !['far', 'iubar', 'nectar'].includes(nom);
  // gleichsilbig: civis, civis / nubes, nubis
  if (/(is|es)$/.test(nom) && syllables(nom) === syllables(`${stem}is`)) return true;
  // zwei Konsonanten am Stammende: mons, urbs, nox, pars, cliens
  if (/([bcdfglmnprstv])\1$/.test(stem)) return syllables(nom) === 1 && !['os'].includes(nom);
  if (/(nt|rt|rb|rc|lc|rp|ct|st|nc)$/.test(stem) || /(ns|rs)$/.test(nom)) return true;
  return false;
}

const bareCells = (cells) => cells.map((cell) => cell && cell.map(bare));
const bareTable = (table) => ({ ...table, sg: bareCells(table.sg), pl: bareCells(table.pl) });
const bareGenders = (forms) => ({ ...forms, m: bareTable(forms.m), f: bareTable(forms.f), n: bareTable(forms.n) });

/**
 * Alle Formen eines Nomens: { sg: [6], pl: [6], type, gender, pluralOnly }.
 * options: { proper } – Eigennamen auf -ius bilden den Vokativ auf -i; marks: Längenzeichen behalten.
 */
export function declineNoun(nom, gen, gender = '', options = {}) {
  const table = nounForms(nom, gen, gender, options);
  return options.marks ?? MACRONS ? table : bareTable(table);
}

function nounForms(nom, gen, gender = '', options = {}) {
  const key = bare(nom.toLowerCase());
  const irregular = key === 'vas' && bare(gen.toLowerCase()) === 'vasis' ? VESSEL : IRREGULAR_NOUNS[key];
  if (irregular) {
    return { sg: words(irregular.sg), pl: words(irregular.pl), type: 'unregelmaessig', gender: irregular.gender };
  }
  const found = detectDeclension(nom, gen, gender, options);
  if (!found) throw new Error(`Die Deklination von „${nom}, ${gen}“ lässt sich nicht erkennen.`);
  const { type, stem, pluralOnly } = found;
  const neuter = gender === 'n' || type === 'o-n';
  let sg;
  let pl;

  if (type === 'indekl') {
    sg = attach(stem, nom, [null, null, null, null, null, null]);
    pl = [null, null, null, null, null, null];
  } else if (type === 'gr-e') {
    sg = attach(stem, nom, [null, 'ēs', 'ae', 'ēn', 'ē', 'ē']);
    pl = attach(stem, nom, ['ae', 'ārum', 'īs', 'ās', 'īs', 'ae']);
  } else if (type === 'gr-o') {
    sg = attach(stem, nom, [null, 'ūs', 'ō', 'ō', 'ō', null]);
    pl = [null, null, null, null, null, null];
  } else if (type === 'gr-3') {
    sg = attach(stem, nom, [null, 'os', 'ī', neuter ? null : 'a', 'e', null]);
    if (!neuter && key.endsWith('ys')) sg[3] = c(stem, 'n');
    pl = attach(stem, nom, neuter ? ['a', 'um', 'ibus', 'a', 'ibus', 'a'] : ['es', 'um', 'ibus', 'as', 'ibus', 'es']);
  } else if (type === 'a') {
    sg = attach(stem, nom, [null, 'ae', 'ae', 'am', 'ā', null]);
    // Griechische Namen und Wörter: Aeneas, cometes.
    if (!pluralOnly && key.endsWith('as')) sg[5] = c(stem, 'ā');
    if (!pluralOnly && key.endsWith('es')) {
      sg[3] = c(stem, 'ēn');
      sg[4] = sg[5] = c(stem, 'ē');
    }
    pl = attach(stem, nom, ['ae', 'ārum', 'īs', 'ās', 'īs', 'ae']);
    // deae, filiae: -abus, damit man sie von den Männern unterscheiden kann.
    if (['dea', 'filia'].includes(key)) pl[2] = pl[4] = c(stem, 'ābus');
  } else if (type === 'o') {
    const vocative = key.endsWith('us') ? 'e' : null;
    sg = attach(stem, nom, [null, 'ī', 'ō', 'um', 'ō', vocative]);
    if (key === 'filius' || (options.proper && key.endsWith('ius'))) sg[5] = c(stem.slice(0, -1), 'ī');
    pl = attach(stem, nom, ['ī', 'ōrum', 'īs', 'ōs', 'īs', 'ī']);
    // Griechisch: Delos, Akk. Delon. Orpheus, Vok. Orpheu.
    if (key.endsWith('os')) {
      sg[3] = c(stem, 'on');
      sg[5] = c(stem, 'e');
    }
    if (options.proper && key.endsWith('eus') && !key.endsWith('aeus')) sg[5] = c(stem, 'u');
  } else if (type === 'o-n') {
    sg = attach(stem, nom, [null, 'ī', 'ō', null, 'ō', null]);
    pl = attach(stem, nom, ['a', 'ōrum', 'īs', 'a', 'īs', 'a']);
  } else if (type === 'u') {
    sg = neuter ? attach(stem, nom, [null, 'ūs', 'ū', null, 'ū', null]) : attach(stem, nom, [null, 'ūs', 'uī', 'um', 'ū', null]);
    pl = neuter
      ? attach(stem, nom, ['ua', 'uum', 'ibus', 'ua', 'ibus', 'ua'])
      : attach(stem, nom, ['ūs', 'uum', 'ibus', 'ūs', 'ibus', 'ūs']);
    if (['lacus', 'arcus', 'tribus'].includes(key)) pl[2] = pl[4] = c(stem, 'ubus');
  } else if (type === 'e') {
    // diēī nach Vokal, reī nach Konsonant.
    const long = /[aeiou]$/.test(bare(stem)) ? 'ēī' : 'eī';
    sg = attach(stem, nom, [null, long, long, 'em', 'ē', null]);
    pl = attach(stem, nom, ['ēs', 'ērum', 'ēbus', 'ēs', 'ēbus', 'ēs']);
  } else if (neuter) {
    const i = type === 'i';
    // Neutra auf -e, -al, -ar haben überall das i; os, ossis und cor nur im Genitiv Plural.
    const pure = i && (/(e|al|ar)$/.test(key) || (pluralOnly && key.endsWith('ia')));
    sg = attach(stem, nom, [null, 'is', 'ī', null, pure ? 'ī' : 'e', null]);
    pl = attach(stem, nom, [pure ? 'ia' : 'a', i ? 'ium' : 'um', 'ibus', pure ? 'ia' : 'a', 'ibus', pure ? 'ia' : 'a']);
  } else {
    const i = type === 'i';
    sg = attach(stem, nom, [null, 'is', 'ī', 'em', 'e', null]);
    pl = attach(stem, nom, ['ēs', i ? 'ium' : 'um', 'ibus', 'ēs', 'ibus', 'ēs']);
    if (ACC_IM.includes(key) || (gender === 'f' && bare(gen.toLowerCase()) === key && GREEK_SIS.test(key))) {
      sg[3] = c(stem, 'im');
      sg[4] = c(stem, 'ī');
    } else if (ABL_I.includes(key)) {
      sg[4] = c(stem, 'ī');
    }
  }

  if (pluralOnly) {
    sg = sg.map(() => null);
    const nomPl = word(nom);
    pl[0] = pl[5] = nomPl;
  }
  return { sg, pl, type, gender, pluralOnly: Boolean(pluralOnly) };
}

// ---------- Adjektive ----------

// Pronominaladjektive: Genitiv auf -ius, Dativ auf -i.
const PRONOMINAL = ['unus', 'solus', 'totus', 'ullus', 'nullus', 'uter', 'neuter', 'alter', 'alius'];
const PLAIN_3RD = ['vetus', 'pauper', 'particeps', 'compos', 'superstes', 'iuvenis', 'senex', 'dives'];

// Zahlwörter (Nom. Gen. Dat. Akk. Abl. Vok.).
const IRREGULAR_ADJECTIVES = {
  duo: {
    m: { pl: 'duo duōrum duōbus duōs duōbus duo' },
    f: { pl: 'duae duārum duābus duās duābus duae' },
    n: { pl: 'duo duōrum duōbus duo duōbus duo' }
  },
  tres: {
    m: { pl: 'trēs trium tribus trēs tribus trēs' },
    f: { pl: 'trēs trium tribus trēs tribus trēs' },
    n: { pl: 'tria trium tribus tria tribus tria' }
  },
  mille: {
    m: { sg: 'mīlle mīlle mīlle mīlle mīlle mīlle', pl: 'mīlia mīlium mīlibus mīlia mīlibus mīlia' },
    f: { sg: 'mīlle mīlle mīlle mīlle mīlle mīlle', pl: 'mīlia mīlium mīlibus mīlia mīlibus mīlia' },
    n: { sg: 'mīlle mīlle mīlle mīlle mīlle mīlle', pl: 'mīlia mīlium mīlibus mīlia mīlibus mīlia' }
  }
};

/** Adjektive der a- und o-Deklination: bonus, bona, bonum / pulcher, pulchra, pulchrum. */
function declineFirstSecond(m, f, n) {
  const key = bare(m.toLowerCase());
  const stem = f.slice(0, -1);
  const masculine = nounForms(m, `${stem}ī`, 'm');
  const feminine = nounForms(f, `${stem}ae`, 'f');
  const neuter = nounForms(n, `${stem}ī`, 'n');
  if (key === 'meus') masculine.sg[5] = word('mi');
  if (PRONOMINAL.includes(key)) {
    const genitive = key === 'alius' ? word('alterīus') : c(stem, 'īus');
    for (const table of [masculine, feminine, neuter]) {
      table.sg[1] = genitive;
      table.sg[2] = c(stem, 'ī');
    }
  }
  return { m: masculine, f: feminine, n: neuter };
}

/** Adjektive der 3. Deklination (ein, zwei oder drei Endungen). */
function declineThird(m, f, n, stem) {
  const key = bare(m.toLowerCase());
  // pubes, caeles und ähnliche gehen wie vetus (Ablativ -e, Genitiv Plural -um).
  const plain = PLAIN_3RD.includes(key) || /(pubes|caeles|praepes|indecor|ales)$/.test(key);
  const genitiveUm = plain || key === 'inops';
  const build = (nom, gender) => {
    const neuter = gender === 'n';
    const sg = [
      word(nom),
      c(stem, 'is'),
      c(stem, 'ī'),
      neuter ? word(nom) : c(stem, 'em'),
      c(stem, plain || key === 'princeps' ? 'e' : 'ī'),
      word(nom)
    ];
    const nominative = neuter ? (plain ? 'a' : 'ia') : 'ēs';
    const pl = [
      c(stem, nominative),
      c(stem, genitiveUm ? 'um' : 'ium'),
      c(stem, 'ibus'),
      c(stem, nominative),
      c(stem, 'ibus'),
      c(stem, nominative)
    ];
    // dives hat im Neutrum Plural keine eigene Form.
    if (neuter && key === 'dives') pl[0] = pl[3] = pl[5] = null;
    return { sg, pl };
  };
  return { m: build(m, 'm'), f: build(f, 'f'), n: build(n, 'n') };
}

/**
 * Stammformen eines Adjektivs deuten:
 *   bonus, bona, bonum · acer, acris, acre · fortis, forte · felix, felicis
 */
export function parseAdjective(parts) {
  // a, b, d ohne Längenzeichen für die Muster; A, B, D sind die Originale.
  const [A, B, D] = parts;
  const [a, b, d] = [A, B, D].map((part) => part && bare(part));
  if (IRREGULAR_ADJECTIVES[a]) return { kind: 'zahl', m: A, stem: A };
  // Komparative wie prior, prius und minor, minus.
  if (!d && a.endsWith('or') && b === `${a.slice(0, -2)}us`) return { kind: 'komp', m: A, f: A, n: B, stem: A };
  // Nur eine Form für alle Geschlechter, a-Deklination: indigena, indigenae.
  if (!d && a.endsWith('a') && b === `${a}e`) return { kind: 'a1', m: A, f: A, n: A, stem: A.slice(0, -1) };
  // Griechisch: azygos, azygon.
  if (!d && a.endsWith('os') && b === `${a.slice(0, -2)}on`) return { kind: 'gr', m: A, f: A, n: B, stem: A.slice(0, -2) };
  // Monatsnamen: December, Decembris.
  if (!d && /(September|October|November|December)$/.test(a) && b?.endsWith('bris')) {
    return { kind: '3', m: A, f: B, n: `${B.slice(0, -2)}e`, stem: B.slice(0, -2) };
  }
  if (d) {
    // Nur im Plural: ducenti, ducentae, ducenta.
    if (a.endsWith('i') && b === `${a.slice(0, -1)}ae` && d === `${a.slice(0, -1)}a`) {
      return { kind: 'pl', m: A, f: B, n: D, stem: A.slice(0, -1) };
    }
    if (b.endsWith('a') && (d.endsWith('um') || d.endsWith('on') || d === 'aliud')) {
      return { kind: 'ao', m: A, f: B, n: D, stem: B.slice(0, -1) };
    }
    if (b.endsWith('is') && d.endsWith('e')) return { kind: '3', m: A, f: B, n: D, stem: B.slice(0, -2) };
  } else if (b) {
    if (b.endsWith('e') && a.endsWith('is')) return { kind: '3', m: A, f: A, n: B, stem: A.slice(0, -2) };
    if (b.endsWith('is')) return { kind: '3', m: A, f: A, n: A, stem: B.slice(0, -2) };
  }
  return null;
}

export function declineAdjectiveForms(parts, { marks = MACRONS } = {}) {
  const forms = adjectiveForms(parts);
  return marks ? forms : bareGenders(forms);
}

function adjectiveForms(parts) {
  const found = parseAdjective(parts);
  if (!found) throw new Error(`Das Adjektiv „${parts.filter(Boolean).join(', ')}“ lässt sich nicht deuten.`);
  let forms;
  if (found.kind === 'ao') forms = declineFirstSecond(found.m, found.f, found.n);
  else if (found.kind === 'a1' || found.kind === 'gr' || found.kind === 'pl') forms = declineByNouns(found);
  else if (found.kind === '3') forms = declineThird(found.m, found.f, found.n, found.stem);
  else if (found.kind === 'komp') forms = declineComparative(found.m, found.n);
  else forms = declineNumeral(found.m);
  return { ...forms, kind: found.kind, stem: found.stem, positive: found };
}

/** Adjektive, deren Formen ganz wie Nomen gehen. */
function declineByNouns({ kind, m, f, n, stem }) {
  const genitive = { a1: [`${stem}ae`, `${stem}ae`], gr: [`${stem}ī`, `${stem}ī`], pl: [`${stem}ōrum`, `${stem}ārum`] }[kind];
  return {
    m: nounForms(m, genitive[0], 'm'),
    f: nounForms(f, kind === 'gr' ? genitive[0] : genitive[1], kind === 'gr' ? 'm' : 'f'),
    n: kind === 'a1' ? nounForms(n, genitive[0], 'm') : nounForms(n, genitive[0], 'n')
  };
}

function declineNumeral(key) {
  const empty = () => [null, null, null, null, null, null];
  const table = IRREGULAR_ADJECTIVES[bare(key)];
  return Object.fromEntries(
    ['m', 'f', 'n'].map((g) => [g, { sg: table[g].sg ? words(table[g].sg) : empty(), pl: words(table[g].pl) }])
  );
}

/** Komparative werden konsonantisch dekliniert: maior, maius, maioris. */
function declineComparative(masculine, neuterForm) {
  // Vor einer Endung ist das o lang: maior, aber maiōris.
  const stem = `${masculine.slice(0, -2)}ōr`;
  const build = (nom, neuter) => ({
    sg: [word(nom), c(stem, 'is'), c(stem, 'ī'), neuter ? word(nom) : c(stem, 'em'), c(stem, 'e'), word(nom)],
    pl: ['ēs', 'um', 'ibus', 'ēs', 'ibus', 'ēs'].map((e) => c(stem, neuter && e === 'ēs' ? 'a' : e))
  });
  return { m: build(masculine, false), f: build(masculine, false), n: build(neuterForm, true) };
}

// ---------- Steigerung ----------

const IRREGULAR_COMPARISON = {
  bonus: ['melior', 'melius', 'optimus'],
  malus: ['peior', 'peius', 'pessimus'],
  magnus: ['māior', 'māius', 'māximus'],
  parvus: ['minor', 'minus', 'minimus'],
  multus: [null, 'plūs', 'plūrimus'],
  senex: ['senior', null, null],
  iuvenis: ['iūnior', null, null],
  vetus: ['vetustior', 'vetustius', 'veterrimus'],
  superus: ['superior', 'superius', 'suprēmus'],
  inferus: ['īnferior', 'īnferius', 'īnfimus'],
  exterus: ['exterior', 'exterius', 'extrēmus'],
  posterus: ['posterior', 'posterius', 'postrēmus']
};
const LIMUS = ['facilis', 'difficilis', 'similis', 'dissimilis', 'gracilis', 'humilis'];
const ADVERBS = {
  bonus: ['bene', 'melius', 'optimē'],
  malus: ['male', 'peius', 'pessimē'],
  magnus: ['magnopere', 'magis', 'māximē'],
  parvus: ['parum', 'minus', 'minimē'],
  multus: ['multum', 'plūs', 'plūrimum'],
  facilis: ['facile', 'facilius', 'facillimē'],
  audax: ['audācter', 'audācius', 'audācissimē'],
  primus: ['prīmum', null, null],
  citus: ['citō', 'citius', 'citissimē'],
  rarus: ['rārō', 'rārius', 'rārissimē'],
  certus: ['certē', 'certius', 'certissimē']
};

/** Komparativ, Superlativ und die Adverbien. */
export function compare(parts, { marks = MACRONS } = {}) {
  const result = comparisonOf(parts);
  if (!result || marks) return result;
  const text = (value) => value && bare(value);
  return {
    ...result,
    comparative: text(result.comparative),
    neuterComparative: text(result.neuterComparative),
    superlative: text(result.superlative),
    adverbs: result.adverbs.map(text),
    comparativeForms: result.comparativeForms && bareGenders(result.comparativeForms),
    superlativeForms: result.superlativeForms && bareGenders(result.superlativeForms)
  };
}

function comparisonOf(parts) {
  const found = parseAdjective(parts);
  if (!found || (found.kind !== 'ao' && found.kind !== '3')) return null;
  const key = bare(found.m.toLowerCase());
  const { stem } = found;
  if (PRONOMINAL.includes(key)) return null;

  let comparative = `${stem}ior`;
  let neuterComparative = `${stem}ius`;
  let superlative = `${stem}issimus`;
  if (bare(found.m).endsWith('er')) superlative = `${found.m}rimus`;
  if (LIMUS.includes(key)) superlative = `${stem}limus`;
  // idoneus, necessarius, arduus steigert man mit magis und maxime.
  const periphrastic = /[eiu]us$/.test(key) && /[eiu]$/.test(bare(stem)) && found.kind === 'ao';
  if (IRREGULAR_COMPARISON[key]) [comparative, neuterComparative, superlative] = IRREGULAR_COMPARISON[key];
  else if (periphrastic) comparative = neuterComparative = superlative = null;

  let adverbs;
  if (ADVERBS[key]) adverbs = ADVERBS[key];
  else {
    const positive = found.kind === 'ao' ? `${stem}ē` : /nt$/.test(bare(stem)) ? `${stem}er` : `${stem}iter`;
    adverbs = [positive, neuterComparative, superlative ? `${superlative.slice(0, -2)}ē` : null];
  }

  const comparativeForms = comparative ? declineComparative(comparative, neuterComparative) : null;
  const superlativeForms = superlative
    ? declineFirstSecond(superlative, `${superlative.slice(0, -2)}a`, `${superlative.slice(0, -2)}um`)
    : null;

  return { comparative, neuterComparative, superlative, adverbs, comparativeForms, superlativeForms, periphrastic };
}
