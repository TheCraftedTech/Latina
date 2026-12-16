// Vollständige Deklination von Nomen und Adjektiven samt Steigerung.
//
// Eine Zelle ist [Stamm, Endung] oder null. Reihenfolge der Fälle:
// Nominativ, Genitiv, Dativ, Akkusativ, Ablativ, Vokativ.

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
  unregelmaessig: 'Unregelmäßig'
};

// ---------- unregelmäßige Nomen (Nom. Gen. Dat. Akk. Abl. Vok.) ----------

const IRREGULAR_NOUNS = {
  vis: { sg: 'vis vis vi vim vi vis', pl: 'vires virium viribus vires viribus vires', gender: 'f' },
  respublica: {
    sg: 'respublica reipublicae reipublicae rempublicam republica respublica',
    pl: 'respublicae rerumpublicarum rebuspublicis respublicas rebuspublicis respublicae',
    gender: 'f'
  },
  caelum: { sg: 'caelum caeli caelo caelum caelo caelum', pl: 'caeli caelorum caelis caelos caelis caeli', gender: 'n' },
  aether: { sg: 'aether aetheris aetheri aethera aethere aether', pl: 'aetheres aetherum aetheribus aetheres aetheribus aetheres', gender: 'm' },
  nefas: { sg: 'nefas - - nefas - -', pl: '- - - - - -', gender: 'n' },
  domus: { sg: 'domus domus domui domum domo domus', pl: 'domus domuum domibus domos domibus domus', gender: 'f' },
  deus: { sg: 'deus dei deo deum deo deus', pl: 'di deorum dis deos dis di', gender: 'm' },
  bos: { sg: 'bos bovis bovi bovem bove bos', pl: 'boves boum bubus boves bubus boves', gender: 'm' },
  iuppiter: { sg: 'Iuppiter Iovis Iovi Iovem Iove Iuppiter', pl: 'Ioves Iovum Iovibus Ioves Iovibus Ioves', gender: 'm' },
  nemo: { sg: 'nemo nullius nemini neminem nullo nemo', pl: '- - - - - -', gender: 'm' },
  nihil: { sg: 'nihil - - nihil - -', pl: '- - - - - -', gender: 'n' }
};

// Besonderheiten der 3. Deklination.
const NO_I = ['canis', 'iuvenis', 'senex', 'vates', 'panis', 'pater', 'mater', 'frater', 'accipiter', 'volucris'];
const EXTRA_IUM = ['nix', 'mus', 'lis', 'os-ossis', 'cor', 'faux', 'vas-vasis', 'mare', 'dos', 'trabs', 'venter', 'mel', 'imber'];
const ACC_IM = ['turris', 'sitis', 'febris', 'tiberis', 'puppis', 'securis', 'tussis', 'neptis'];
const ABL_I = ['volucris', 'aedilis', 'tigris'];

const syllables = (text) => (text.toLowerCase().match(/ae|oe|au|[aeiouy]/g) ?? []).length;

/** Deklinationsklasse aus Nominativ, Genitiv und Genus. */
export function detectDeclension(nom, gen, gender = '') {
  const n = nom.toLowerCase();
  const g = gen.toLowerCase();
  // Wörter, die nur im Plural vorkommen.
  if (g.endsWith('arum') && n.endsWith('ae')) return { type: 'a', stem: nom.slice(0, -2), pluralOnly: true };
  if (g.endsWith('orum') && /[ai]$/.test(n)) {
    return { type: n.endsWith('a') ? 'o-n' : 'o', stem: nom.slice(0, -1), pluralOnly: true };
  }
  if (g.endsWith('um') && /(es|ia)$/.test(n)) {
    return { type: g.endsWith('ium') ? 'i' : 'kons', stem: gen.slice(0, g.endsWith('ium') ? -3 : -2), pluralOnly: true };
  }
  if (g.endsWith('ae')) return { type: 'a', stem: gen.slice(0, -2) };
  if (g.endsWith('ei') && n.endsWith('es')) return { type: 'e', stem: gen.slice(0, -2) };
  if (g.endsWith('is')) {
    const stem = gen.slice(0, -2);
    return { type: isIStem(n, stem.toLowerCase(), gender) ? 'i' : 'kons', stem };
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

/**
 * Alle Formen eines Nomens: { sg: [6], pl: [6], type, gender, pluralOnly }.
 * options: { proper } – Eigennamen auf -ius bilden den Vokativ auf -i.
 */
export function declineNoun(nom, gen, gender = '', options = {}) {
  const key = nom.toLowerCase();
  const irregular = IRREGULAR_NOUNS[key];
  if (irregular) {
    return { sg: words(irregular.sg), pl: words(irregular.pl), type: 'unregelmaessig', gender: irregular.gender };
  }
  const found = detectDeclension(nom, gen, gender);
  if (!found) throw new Error(`Die Deklination von „${nom}, ${gen}“ lässt sich nicht erkennen.`);
  const { type, stem, pluralOnly } = found;
  const neuter = gender === 'n' || type === 'o-n';
  let sg;
  let pl;

  if (type === 'a') {
    sg = attach(stem, nom, [null, 'ae', 'ae', 'am', 'a', null]);
    pl = attach(stem, nom, ['ae', 'arum', 'is', 'as', 'is', 'ae']);
    // deae, filiae: -abus, damit man sie von den Männern unterscheiden kann.
    if (['dea', 'filia'].includes(key)) pl[2] = pl[4] = c(stem, 'abus');
  } else if (type === 'o') {
    const vocative = key.endsWith('us') ? 'e' : null;
    sg = attach(stem, nom, [null, 'i', 'o', 'um', 'o', vocative]);
    if (key === 'filius' || (options.proper && key.endsWith('ius'))) sg[5] = c(stem.slice(0, -1), 'i');
    pl = attach(stem, nom, ['i', 'orum', 'is', 'os', 'is', 'i']);
  } else if (type === 'o-n') {
    sg = attach(stem, nom, [null, 'i', 'o', null, 'o', null]);
    pl = attach(stem, nom, ['a', 'orum', 'is', 'a', 'is', 'a']);
  } else if (type === 'u') {
    sg = neuter ? attach(stem, nom, [null, 'us', 'u', null, 'u', null]) : attach(stem, nom, [null, 'us', 'ui', 'um', 'u', null]);
    pl = neuter
      ? attach(stem, nom, ['ua', 'uum', 'ibus', 'ua', 'ibus', 'ua'])
      : attach(stem, nom, ['us', 'uum', 'ibus', 'us', 'ibus', 'us']);
    if (['lacus', 'arcus', 'tribus'].includes(key)) pl[2] = pl[4] = c(stem, 'ubus');
  } else if (type === 'e') {
    sg = attach(stem, nom, [null, 'ei', 'ei', 'em', 'e', null]);
    pl = attach(stem, nom, ['es', 'erum', 'ebus', 'es', 'ebus', 'es']);
  } else if (neuter) {
    const i = type === 'i';
    // Neutra auf -e, -al, -ar haben überall das i; os, ossis und cor nur im Genitiv Plural.
    const pure = i && (/(e|al|ar)$/.test(key) || (pluralOnly && key.endsWith('ia')));
    sg = attach(stem, nom, [null, 'is', 'i', null, pure ? 'i' : 'e', null]);
    pl = attach(stem, nom, [pure ? 'ia' : 'a', i ? 'ium' : 'um', 'ibus', pure ? 'ia' : 'a', 'ibus', pure ? 'ia' : 'a']);
  } else {
    const i = type === 'i';
    sg = attach(stem, nom, [null, 'is', 'i', 'em', 'e', null]);
    pl = attach(stem, nom, ['es', i ? 'ium' : 'um', 'ibus', 'es', 'ibus', 'es']);
    if (ACC_IM.includes(key)) {
      sg[3] = c(stem, 'im');
      sg[4] = c(stem, 'i');
    } else if (ABL_I.includes(key)) {
      sg[4] = c(stem, 'i');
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
    m: { pl: 'duo duorum duobus duos duobus duo' },
    f: { pl: 'duae duarum duabus duas duabus duae' },
    n: { pl: 'duo duorum duobus duo duobus duo' }
  },
  tres: {
    m: { pl: 'tres trium tribus tres tribus tres' },
    f: { pl: 'tres trium tribus tres tribus tres' },
    n: { pl: 'tria trium tribus tria tribus tria' }
  },
  mille: {
    m: { sg: 'mille mille mille mille mille mille', pl: 'milia milium milibus milia milibus milia' },
    f: { sg: 'mille mille mille mille mille mille', pl: 'milia milium milibus milia milibus milia' },
    n: { sg: 'mille mille mille mille mille mille', pl: 'milia milium milibus milia milibus milia' }
  }
};

/** Adjektive der a- und o-Deklination: bonus, bona, bonum / pulcher, pulchra, pulchrum. */
function declineFirstSecond(m, f, n) {
  const key = m.toLowerCase();
  const stem = f.slice(0, -1);
  const masculine = declineNoun(m, `${stem}i`, 'm');
  const feminine = declineNoun(f, `${stem}ae`, 'f');
  const neuter = declineNoun(n, `${stem}i`, 'n');
  if (key === 'meus') masculine.sg[5] = word('mi');
  if (PRONOMINAL.includes(key)) {
    const genitive = key === 'alius' ? word('alterius') : c(stem, 'ius');
    for (const table of [masculine, feminine, neuter]) {
      table.sg[1] = genitive;
      table.sg[2] = c(stem, 'i');
    }
  }
  return { m: masculine, f: feminine, n: neuter };
}

/** Adjektive der 3. Deklination (ein, zwei oder drei Endungen). */
function declineThird(m, f, n, stem) {
  const key = m.toLowerCase();
  const plain = PLAIN_3RD.includes(key);
  const genitiveUm = plain || key === 'inops';
  const build = (nom, gender) => {
    const neuter = gender === 'n';
    const sg = [
      word(nom),
      c(stem, 'is'),
      c(stem, 'i'),
      neuter ? word(nom) : c(stem, 'em'),
      c(stem, plain || key === 'princeps' ? 'e' : 'i'),
      word(nom)
    ];
    const nominative = neuter ? (plain ? 'a' : 'ia') : 'es';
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
  const [a, b, d] = parts;
  if (IRREGULAR_ADJECTIVES[a]) return { kind: 'zahl', m: a, stem: a };
  // Komparative wie prior, prius.
  if (!d && a.endsWith('ior') && b?.endsWith('ius')) return { kind: 'komp', m: a, f: a, n: b, stem: a };
  if (d) {
    if (b.endsWith('a') && (d.endsWith('um') || d === 'aliud')) return { kind: 'ao', m: a, f: b, n: d, stem: b.slice(0, -1) };
    if (b.endsWith('is') && d.endsWith('e')) return { kind: '3', m: a, f: b, n: d, stem: b.slice(0, -2) };
  } else if (b) {
    if (b.endsWith('e') && a.endsWith('is')) return { kind: '3', m: a, f: a, n: b, stem: a.slice(0, -2) };
    if (b.endsWith('is')) return { kind: '3', m: a, f: a, n: a, stem: b.slice(0, -2) };
  }
  return null;
}

export function declineAdjectiveForms(parts) {
  const found = parseAdjective(parts);
  if (!found) throw new Error(`Das Adjektiv „${parts.filter(Boolean).join(', ')}“ lässt sich nicht deuten.`);
  let forms;
  if (found.kind === 'ao') forms = declineFirstSecond(found.m, found.f, found.n);
  else if (found.kind === '3') forms = declineThird(found.m, found.f, found.n, found.stem);
  else if (found.kind === 'komp') forms = declineComparative(found.m, found.n);
  else forms = declineNumeral(found.m);
  return { ...forms, kind: found.kind, stem: found.stem, positive: found };
}

function declineNumeral(key) {
  const empty = () => [null, null, null, null, null, null];
  const table = IRREGULAR_ADJECTIVES[key];
  return Object.fromEntries(
    ['m', 'f', 'n'].map((g) => [g, { sg: table[g].sg ? words(table[g].sg) : empty(), pl: words(table[g].pl) }])
  );
}

/** Komparative werden konsonantisch dekliniert: maior, maius, maioris. */
function declineComparative(masculine, neuterForm) {
  const build = (nom, neuter) => ({
    sg: [word(nom), c(masculine, 'is'), c(masculine, 'i'), neuter ? word(nom) : c(masculine, 'em'), c(masculine, 'e'), word(nom)],
    pl: ['es', 'um', 'ibus', 'es', 'ibus', 'es'].map((e) => c(masculine, neuter && e === 'es' ? 'a' : e))
  });
  return { m: build(masculine, false), f: build(masculine, false), n: build(neuterForm, true) };
}

// ---------- Steigerung ----------

const IRREGULAR_COMPARISON = {
  bonus: ['melior', 'melius', 'optimus'],
  malus: ['peior', 'peius', 'pessimus'],
  magnus: ['maior', 'maius', 'maximus'],
  parvus: ['minor', 'minus', 'minimus'],
  multus: [null, 'plus', 'plurimus'],
  senex: ['senior', null, null],
  iuvenis: ['iunior', null, null],
  vetus: ['vetustior', 'vetustius', 'veterrimus'],
  superus: ['superior', 'superius', 'supremus'],
  inferus: ['inferior', 'inferius', 'infimus'],
  exterus: ['exterior', 'exterius', 'extremus'],
  posterus: ['posterior', 'posterius', 'postremus']
};
const LIMUS = ['facilis', 'difficilis', 'similis', 'dissimilis', 'gracilis', 'humilis'];
const ADVERBS = {
  bonus: ['bene', 'melius', 'optime'],
  malus: ['male', 'peius', 'pessime'],
  magnus: ['magnopere', 'magis', 'maxime'],
  parvus: ['parum', 'minus', 'minime'],
  multus: ['multum', 'plus', 'plurimum'],
  facilis: ['facile', 'facilius', 'facillime'],
  audax: ['audacter', 'audacius', 'audacissime'],
  primus: ['primum', null, null],
  citus: ['cito', 'citius', 'citissime'],
  rarus: ['raro', 'rarius', 'rarissime'],
  certus: ['certe', 'certius', 'certissime']
};

/** Komparativ, Superlativ und die Adverbien. */
export function compare(parts) {
  const found = parseAdjective(parts);
  if (!found || found.kind === 'komp' || found.kind === 'zahl') return null;
  const key = found.m.toLowerCase();
  const { stem } = found;
  if (PRONOMINAL.includes(key)) return null;

  let comparative = `${stem}ior`;
  let neuterComparative = `${stem}ius`;
  let superlative = `${stem}issimus`;
  if (found.m.endsWith('er')) superlative = `${found.m}rimus`;
  if (LIMUS.includes(key)) superlative = `${stem}limus`;
  // idoneus, necessarius, arduus steigert man mit magis und maxime.
  const periphrastic = /[eiu]us$/.test(key) && /[eiu]$/.test(stem) && found.kind === 'ao';
  if (IRREGULAR_COMPARISON[key]) [comparative, neuterComparative, superlative] = IRREGULAR_COMPARISON[key];
  else if (periphrastic) comparative = neuterComparative = superlative = null;

  let adverbs;
  if (ADVERBS[key]) adverbs = ADVERBS[key];
  else {
    const positive = found.kind === 'ao' ? `${stem}e` : /nt$/.test(stem) ? `${stem}er` : `${stem}iter`;
    adverbs = [positive, neuterComparative, superlative ? `${superlative.slice(0, -2)}e` : null];
  }

  const comparativeForms = comparative ? declineComparative(comparative, neuterComparative) : null;
  const superlativeForms = superlative
    ? declineFirstSecond(superlative, `${superlative.slice(0, -2)}a`, `${superlative.slice(0, -2)}um`)
    : null;

  return { comparative, neuterComparative, superlative, adverbs, comparativeForms, superlativeForms, periphrastic };
}
