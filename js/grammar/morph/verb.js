// Vollständige Konjugation aus den Stammformen.
//
// Eingabe: { p1, inf, perf, sup } – z. B. amo, amare, amavi, amatum
//          Deponens: p1 = hortor, inf = hortari, perf = hortatus sum
// Längenzeichen: Die Regeln unten führen sie mit. Muster werden an den Formen ohne Zeichen
// erkannt (bare), die Stämme aus den Originalen geschnitten – beide sind gleich lang.
//
// Ausgabe: { kind, forms: { Schlüssel: [Zellen] } }. Eine Zelle ist eine Liste von
//          Bausteinen [Stamm, Vokal, Zeichen, Endung] oder null, wenn es die Form nicht gibt.

import { MACRONS, bare } from '../../core/macrons.js';

const ACT = ['m', 's', 't', 'mus', 'tis', 'nt'];
const PAS = ['r', 'ris', 'tur', 'mur', 'minī', 'ntur'];
// Vor -m, -t, -nt und -r ist der Vokal kurz: amās, aber amat; amēris, aber amer.
const isShort = (ending) => ['m', 't', 'nt', 'r', 'ntur'].includes(ending);
const fit = (vowel, ending) => (isShort(ending) ? vowel.slice(0, -1) + bare(vowel.slice(-1)) : vowel);

export const ACTIVE_TENSES = ['praesens', 'imperfekt', 'futur1', 'perfekt', 'plusquamperfekt', 'futur2'];
export const SUBJUNCTIVE_TENSES = ['praesens', 'imperfekt', 'perfekt', 'plusquamperfekt'];

/** Zelle: leere Bausteine fallen weg. */
const f = (stem, vowel = '', sign = '', ending = '') => [stem, vowel, sign, ending];
const word = (text) => f(text);
const six = (make) => [0, 1, 2, 3, 4, 5].map(make);
const list = (text) => text.split(' ').map((t) => word(t.replace(/_/g, ' ')));

export const cellText = (cell) => (cell ? cell.join('') : '');

// Vokal + Endung im Präsens, je Konjugation.
const PRESENT = {
  a: [['', 'ō'], ['ā', 's'], ['a', 't'], ['ā', 'mus'], ['ā', 'tis'], ['a', 'nt']],
  e: [['e', 'ō'], ['ē', 's'], ['e', 't'], ['ē', 'mus'], ['ē', 'tis'], ['e', 'nt']],
  kons: [['', 'ō'], ['i', 's'], ['i', 't'], ['i', 'mus'], ['i', 'tis'], ['u', 'nt']],
  i: [['i', 'ō'], ['ī', 's'], ['i', 't'], ['ī', 'mus'], ['ī', 'tis'], ['iu', 'nt']],
  gemischt: [['i', 'ō'], ['i', 's'], ['i', 't'], ['i', 'mus'], ['i', 'tis'], ['iu', 'nt']]
};
const PRESENT_PASSIVE = {
  a: [['', 'or'], ['ā', 'ris'], ['ā', 'tur'], ['ā', 'mur'], ['ā', 'minī'], ['a', 'ntur']],
  e: [['e', 'or'], ['ē', 'ris'], ['ē', 'tur'], ['ē', 'mur'], ['ē', 'minī'], ['e', 'ntur']],
  kons: [['', 'or'], ['e', 'ris'], ['i', 'tur'], ['i', 'mur'], ['i', 'minī'], ['u', 'ntur']],
  i: [['i', 'or'], ['ī', 'ris'], ['ī', 'tur'], ['ī', 'mur'], ['ī', 'minī'], ['iu', 'ntur']],
  gemischt: [['i', 'or'], ['e', 'ris'], ['i', 'tur'], ['i', 'mur'], ['i', 'minī'], ['iu', 'ntur']]
};
const IMPERFECT_VOWEL = { a: 'ā', e: 'ē', kons: 'ē', i: 'iē', gemischt: 'iē' };
const SUBJUNCTIVE_VOWEL = { a: 'ē', e: 'eā', kons: 'ā', i: 'iā', gemischt: 'iā' };
const ACTIVE_INFINITIVE = { a: 'āre', e: 'ēre', kons: 'ere', i: 'īre', gemischt: 'ere' };
const PASSIVE_INFINITIVE = { a: 'ārī', e: 'ērī', kons: 'ī', i: 'īrī', gemischt: 'ī' };

/** Präsensstamm-Formen eines regelmäßigen Verbs, Aktiv und Passiv. */
function regularPresentSystem(conj, stem) {
  const futureWithB = conj === 'a' || conj === 'e';
  const futureVowel = { a: 'ā', e: 'ē', kons: '', i: 'i', gemischt: 'i' }[conj];
  const activeInf = stem + ACTIVE_INFINITIVE[conj];
  const tail = activeInf.slice(stem.length);
  const imperfect = (e) => f(stem, IMPERFECT_VOWEL[conj], fit('bā', e), e);
  const subjunctive = (e) => f(stem, '', fit(SUBJUNCTIVE_VOWEL[conj], e), e);
  // amārem, amārēs: der Infinitiv mit langem e vor der Personalendung.
  const pastSubjunctive = (e) => f(stem, '', fit(`${tail.slice(0, -1)}ē`, e), e);

  const forms = {
    'ind.act.praesens': PRESENT[conj].map(([v, e]) => f(stem, v, '', e)),
    'ind.pass.praesens': PRESENT_PASSIVE[conj].map(([v, e]) => f(stem, v, '', e)),
    'ind.act.imperfekt': ACT.map(imperfect),
    'ind.pass.imperfekt': PAS.map(imperfect),
    'ind.act.futur1': (futureWithB ? ['bō', 'bis', 'bit', 'bimus', 'bitis', 'bunt'] : ['am', 'ēs', 'et', 'ēmus', 'ētis', 'ent']).map(
      (e) => f(stem, futureVowel, '', e)
    ),
    'ind.pass.futur1': (futureWithB ? ['bor', 'beris', 'bitur', 'bimur', 'biminī', 'buntur'] : ['ar', 'ēris', 'ētur', 'ēmur', 'ēminī', 'entur']).map(
      (e) => f(stem, futureVowel, '', e)
    ),
    'sub.act.praesens': ACT.map(subjunctive),
    'sub.pass.praesens': PAS.map(subjunctive),
    'sub.act.imperfekt': ACT.map(pastSubjunctive),
    'sub.pass.imperfekt': PAS.map(pastSubjunctive)
  };

  const singular = { a: 'ā', e: 'ē', kons: 'e', i: 'ī', gemischt: 'e' }[conj];
  const middle = { a: 'ā', e: 'ē', kons: 'i', i: 'ī', gemischt: 'i' }[conj];
  const third = { a: 'a', e: 'e', kons: 'u', i: 'iu', gemischt: 'iu' }[conj];
  forms['imp1.act'] = [f(stem, singular), f(stem, middle, '', 'te')];
  forms['imp2.act'] = [f(stem, middle, '', 'tō'), f(stem, middle, '', 'tō'), f(stem, middle, '', 'tōte'), f(stem, third, '', 'ntō')];
  forms['imp1.pass'] = [word(activeInf), forms['ind.pass.praesens'][4]];
  forms['imp2.pass'] = [f(stem, middle, '', 'tor'), f(stem, middle, '', 'tor'), null, f(stem, third, '', 'ntor')];

  return {
    forms,
    inf: word(activeInf),
    infPass: f(stem, '', '', PASSIVE_INFINITIVE[conj]),
    participle: f(stem, IMPERFECT_VOWEL[conj], '', 'ns'),
    gerundStem: `${stem}${bare(IMPERFECT_VOWEL[conj])}nd`
  };
}

/** dare hat (außer in „dās“ und „dā“) ein kurzes a: damus, dabō, datur. */
function shortenDare(system, stem) {
  const short = (cell) => cell && cell.map((part, i) => (i === 1 || i === 2 ? part.replace(/^ā/, 'a') : part));
  for (const [key, cells] of Object.entries(system.forms)) {
    system.forms[key] = cells.map((cell, i) =>
      (key === 'ind.act.praesens' && i === 1) || (key === 'imp1.act' && i === 0) ? cell : short(cell)
    );
  }
  system.forms['imp1.pass'][0] = system.inf = word(`${stem}are`);
  system.infPass = f(stem, '', '', 'arī');
  return system;
}

// ---------- unregelmäßige Verben ----------

const prefixed = (prefix, text) => list(text).map(([t]) => (t === '-' ? null : word(prefix + t)));
const withEndings = (base, endings) => endings.map((e) => f(base, '', '', e));

/** esse und seine Zusammensetzungen. „prod-“ steht vor Vokal. */
function sumSystem(prefix) {
  const join = (t) => (bare(prefix) === 'pro' && t.startsWith('e') ? 'prōd' : prefix) + t;
  const make = (text) => text.split(' ').map((t) => word(join(t)));
  return {
    forms: {
      'ind.act.praesens': make('sum es est sumus estis sunt'),
      'ind.act.imperfekt': make('eram erās erat erāmus erātis erant'),
      'ind.act.futur1': make('erō eris erit erimus eritis erunt'),
      'sub.act.praesens': make('sim sīs sit sīmus sītis sint'),
      'sub.act.imperfekt': make('essem essēs esset essēmus essētis essent'),
      'imp1.act': make('es este'),
      'imp2.act': make('estō estō estōte suntō')
    },
    inf: word(join('esse')),
    infPass: null,
    participle: ['ab', 'prae'].includes(bare(prefix)) ? word(`${prefix}sēns`) : null,
    gerundStem: null
  };
}

const POSSUM = {
  forms: {
    'ind.act.praesens': list('possum potes potest possumus potestis possunt'),
    'ind.act.imperfekt': list('poteram poterās poterat poterāmus poterātis poterant'),
    'ind.act.futur1': list('poterō poteris poterit poterimus poteritis poterunt'),
    'sub.act.praesens': list('possim possīs possit possīmus possītis possint'),
    'sub.act.imperfekt': list('possem possēs posset possēmus possētis possent')
  },
  inf: word('posse'),
  infPass: null,
  participle: word('potēns'),
  gerundStem: null
};

/** ire und Zusammensetzungen; transitive (adire, transire) haben auch ein Passiv. */
function eoSystem(prefix) {
  const make = (text) => prefixed(prefix, text);
  return {
    forms: {
      'ind.act.praesens': make('eō īs it īmus ītis eunt'),
      'ind.act.imperfekt': make('ībam ībās ībat ībāmus ībātis ībant'),
      'ind.act.futur1': make('ībō ībis ībit ībimus ībitis ībunt'),
      'sub.act.praesens': make('eam eās eat eāmus eātis eant'),
      'sub.act.imperfekt': make('īrem īrēs īret īrēmus īrētis īrent'),
      'ind.pass.praesens': make('eor īris ītur īmur īminī euntur'),
      'ind.pass.imperfekt': make('ībar ībāris ībātur ībāmur ībāminī ībantur'),
      'ind.pass.futur1': make('ībor īberis ībitur ībimur ībiminī ībuntur'),
      'sub.pass.praesens': make('ear eāris eātur eāmur eāminī eantur'),
      'sub.pass.imperfekt': make('īrer īrēris īrētur īrēmur īrēminī īrentur'),
      'imp1.act': make('ī īte'),
      'imp2.act': make('ītō ītō ītōte euntō'),
      'imp1.pass': make('īre īminī'),
      'imp2.pass': make('ītor ītor - euntor')
    },
    inf: word(`${prefix}īre`),
    infPass: word(`${prefix}īrī`),
    participle: word(`${prefix}iēns`),
    gerundStem: `${prefix}eund`
  };
}

function feroSystem(prefix) {
  const make = (text) => prefixed(prefix, text);
  const personal = (stem, endings, vowel) => endings.map((e) => f(stem, '', '', fit(vowel, e) + e));
  return {
    forms: {
      'ind.act.praesens': make('ferō fers fert ferimus fertis ferunt'),
      'ind.pass.praesens': make('feror ferris fertur ferimur feriminī feruntur'),
      'ind.act.imperfekt': personal(`${prefix}ferēb`, ACT, 'ā'),
      'ind.pass.imperfekt': personal(`${prefix}ferēb`, PAS, 'ā'),
      'ind.act.futur1': make('feram ferēs feret ferēmus ferētis ferent'),
      'ind.pass.futur1': make('ferar ferēris ferētur ferēmur ferēminī ferentur'),
      'sub.act.praesens': make('feram ferās ferat ferāmus ferātis ferant'),
      'sub.pass.praesens': make('ferar ferāris ferātur ferāmur ferāminī ferantur'),
      'sub.act.imperfekt': personal(`${prefix}ferr`, ACT, 'ē'),
      'sub.pass.imperfekt': personal(`${prefix}ferr`, PAS, 'ē'),
      'imp1.act': make('fer ferte'),
      'imp2.act': make('fertō fertō fertōte feruntō'),
      'imp1.pass': make('ferre feriminī'),
      'imp2.pass': make('fertor fertor - feruntor')
    },
    inf: word(`${prefix}ferre`),
    infPass: word(`${prefix}ferrī`),
    participle: word(`${prefix}ferēns`),
    gerundStem: `${prefix}ferend`
  };
}

/** Stamm + Vokal + Personalendung mit der Kürzungsregel. */
const personal = (stem, vowel) => ACT.map((e) => f(stem, '', '', fit(vowel, e) + e));

function volitional(present, subjunctiveStem, infinitive, stem, imperatives) {
  return {
    forms: {
      'ind.act.praesens': list(present),
      'ind.act.imperfekt': personal(`${stem}ēb`, 'ā'),
      'ind.act.futur1': ['am', 'ēs', 'et', 'ēmus', 'ētis', 'ent'].map((e) => f(stem, '', '', e)),
      'sub.act.praesens': personal(subjunctiveStem, 'ī'),
      'sub.act.imperfekt': personal(infinitive.slice(0, -1), 'ē'),
      ...imperatives
    },
    inf: word(infinitive),
    infPass: null,
    participle: f(stem, '', '', 'ēns'),
    gerundStem: `${stem}end`
  };
}

const VOLO = () => volitional('volō vīs vult volumus vultis volunt', 'vel', 'velle', 'vol', {});
const NOLO = () =>
  volitional('nōlō nōn_vīs nōn_vult nōlumus nōn_vultis nōlunt', 'nōl', 'nōlle', 'nōl', {
    'imp1.act': list('nōlī nōlīte'),
    'imp2.act': list('nōlītō nōlītō nōlītōte nōluntō')
  });
const MALO = () => {
  const system = volitional('mālō māvīs māvult mālumus māvultis mālunt', 'māl', 'mālle', 'māl', {});
  return { ...system, participle: word('mālēns'), gerundStem: null };
};

/** aio („sage“) hat nur wenige Formen. */
const AIO = {
  forms: {
    'ind.act.praesens': [word('āiō'), word('ais'), word('ait'), null, word('āitis'), word('āiunt')],
    'ind.act.imperfekt': personal('āiēb', 'ā'),
    'sub.act.praesens': [word('āiam'), word('āiās'), word('āiat'), null, null, word('āiant')]
  },
  inf: null,
  infPass: null,
  participle: word('āiēns'),
  gerundStem: null
};

function fioSystem(prefix) {
  const make = (text) => prefixed(prefix, text);
  return {
    forms: {
      'ind.act.praesens': make('fīō fīs fit fīmus fītis fīunt'),
      'ind.act.imperfekt': personal(`${prefix}fīēb`, 'ā'),
      'ind.act.futur1': make('fīam fīēs fīet fīēmus fīētis fīent'),
      'sub.act.praesens': make('fīam fīās fīat fīāmus fīātis fīant'),
      'sub.act.imperfekt': personal(`${prefix}fier`, 'ē'),
      'imp1.act': make('fī fīte')
    },
    inf: word(`${prefix}fierī`),
    infPass: null,
    participle: word(`${prefix}fīēns`),
    gerundStem: null
  };
}

/** Liefert das Formensystem eines unregelmäßigen Verbs oder null. */
function irregularSystem(p1, inf) {
  const p = bare(p1);
  const i = bare(inf);
  if (p === 'sum' && i === 'esse') return sumSystem('');
  if (p === 'possum') return POSSUM;
  if (i.endsWith('esse') && p.endsWith('sum')) {
    const prefix = p1.slice(0, -3);
    return sumSystem(bare(prefix) === 'prod' ? prefix.slice(0, -1) : prefix);
  }
  // Alle Zusammensetzungen: ein Verb auf -eo mit Infinitiv -ire kann nur zu „ire“ gehören.
  if (i.endsWith('ire') && p.endsWith('eo')) return eoSystem(p1.slice(0, -2));
  if (i.endsWith('ferre') && p.endsWith('fero')) return feroSystem(p1.slice(0, -4));
  if (p === 'volo' && i === 'velle') return VOLO();
  if (p === 'nolo') return NOLO();
  if (p === 'malo' && i === 'malle') return MALO();
  if (p.endsWith('fio') && i.endsWith('fieri')) return fioSystem(p1.slice(0, -3));
  if (p === 'aio') return AIO;
  return null;
}

// ---------- Erkennen der Konjugation ----------

const DEPONENT = /(or)$/;

/** Konjugation aus 1. Person und Infinitiv. */
export function detectConjugation(p1, inf) {
  const p = bare(p1);
  const i = bare(inf);
  const found = (conj, cut, extra) => ({ conj, stem: inf.slice(0, -cut), ...extra });
  if (DEPONENT.test(p)) {
    const deponent = { deponent: true };
    if (i.endsWith('ari')) return found('a', 3, deponent);
    if (i.endsWith('eri') && p.endsWith('eor')) return found('e', 3, deponent);
    if (i.endsWith('iri')) return found('i', 3, deponent);
    if (i.endsWith('i')) return found(p.endsWith('ior') ? 'gemischt' : 'kons', 1, deponent);
    return null;
  }
  if (i.endsWith('are')) return found('a', 3);
  if (i.endsWith('ire')) return found('i', 3);
  if (i.endsWith('ere')) {
    if (p.endsWith('eo')) return found('e', 3);
    if (p.endsWith('io')) return found('gemischt', 3);
    return found('kons', 3);
  }
  return null;
}

export const CONJUGATION_NAMES = {
  a: 'a-Konjugation',
  e: 'e-Konjugation',
  kons: 'konsonantische Konjugation',
  i: 'i-Konjugation',
  gemischt: 'gemischte Konjugation',
  unregelmaessig: 'unregelmäßig'
};

// ---------- Zusammenbau ----------

const PERFECT_ENDINGS = {
  'ind.act.perfekt': ['ī', 'istī', 'it', 'imus', 'istis', 'ērunt'],
  'ind.act.plusquamperfekt': ['eram', 'erās', 'erat', 'erāmus', 'erātis', 'erant'],
  'ind.act.futur2': ['erō', 'eris', 'erit', 'erimus', 'eritis', 'erint'],
  'sub.act.perfekt': ['erim', 'erīs', 'erit', 'erīmus', 'erītis', 'erint'],
  'sub.act.plusquamperfekt': ['issem', 'issēs', 'isset', 'issēmus', 'issētis', 'issent']
};

const COMPOUND = {
  perfekt: ['ind', 'sum es est sumus estis sunt'],
  plusquamperfekt: ['ind', 'eram erās erat erāmus erātis erant'],
  futur2: ['ind', 'erō eris erit erimus eritis erunt']
};
const COMPOUND_SUBJUNCTIVE = {
  perfekt: 'sim sīs sit sīmus sītis sint',
  plusquamperfekt: 'essem essēs esset essēmus essētis essent'
};

/** amatus sum … amati sumus */
function compoundCells(stem, auxiliary) {
  return auxiliary.split(' ').map((aux, i) => f(stem, '', '', `${i < 3 ? 'us' : 'ī'} ${aux}`));
}

const PRESENT_KEYS = Object.keys(regularPresentSystem('a', 'x').forms);

const SHORT_IMPERATIVE = /(dico|duco)$/;

/** Zellen ohne Längenzeichen. */
const bareCells = (cells) => cells.map((cell) => cell && cell.map(bare));

/**
 * Alle Formen eines Verbs.
 * options: { noPassive, onlyThird } – aus den Wörterbuchdaten; marks: Längenzeichen behalten.
 */
export function conjugateVerb(parts, options = {}) {
  const result = build(parts, options);
  if (options.marks ?? MACRONS) return result;
  const forms = Object.fromEntries(Object.entries(result.forms).map(([key, cells]) => [key, bareCells(cells)]));
  return { ...result, forms };
}

function build(parts, options) {
  const p1 = parts.p1;
  const inf = parts.inf ?? '';
  const perf = bare(p1) === 'aio' ? '' : parts.perf ?? '';
  const sup = parts.sup ?? '';
  const first = bare(p1);
  const compoundPerfect = bare(perf).endsWith(' sum');

  // Nur im Perfekt vorhanden: coepi, memini, odi.
  if (first.endsWith('i') && (!inf || bare(inf).endsWith('isse'))) return perfectOnly(p1, sup, options);
  if (options.onlyThird === undefined && /(et|at|it)$/.test(first) && /re$/.test(bare(inf))) {
    return impersonal(p1, inf, perf, options);
  }

  let system = irregularSystem(p1, inf);
  let conj = 'unregelmaessig';
  let deponent = false;
  if (!system) {
    const detected = detectConjugation(p1, inf);
    if (!detected) throw new Error(`Die Konjugation von „${p1}, ${inf}“ lässt sich nicht erkennen.`);
    ({ conj } = detected);
    deponent = Boolean(detected.deponent);
    system = regularPresentSystem(conj, detected.stem);
    if (conj === 'a' && !deponent && first.endsWith('do') && inf.endsWith('are')) system = shortenDare(system, detected.stem);
  }

  const semiDeponent = !deponent && compoundPerfect;
  const participleStem = compoundPerfect ? perf.slice(0, -6) : sup.replace(/u[msr]$|um$|us$/, '');
  const perfectStem = perf && !compoundPerfect ? perf.replace(/[iī]$/, '') : '';
  const passiveParticipleStem = compoundPerfect || sup ? participleStem : '';
  const futureStem = options.futureStem ?? (sup && sup.endsWith('um') ? sup.slice(0, -2) : participleStem);

  const out = { ...system.forms };

  // facio, calefacio: das Passiv im Präsensstamm ist fio (-ficio bleibt regelmäßig).
  const factitive = first.endsWith('facio') ? p1.slice(0, -5) : null;
  if (factitive !== null) {
    for (const key of PRESENT_KEYS.filter((k) => k.includes('.pass'))) {
      const source = fioSystem(factitive).forms[key.replace('.pass', '.act')];
      if (source) out[key] = source;
      else delete out[key];
    }
  }

  // Verkürzte Imperative: dic, duc, fac.
  if (SHORT_IMPERATIVE.test(first) && conj === 'kons') out['imp1.act'] = [word(p1.slice(0, -1)), out['imp1.act'][1]];
  if (first === 'facio') out['imp1.act'] = [word('fac'), out['imp1.act'][1]];

  // ---- Perfektstamm, Aktiv ----
  if (perfectStem) {
    for (const [key, endings] of Object.entries(PERFECT_ENDINGS)) out[key] = endings.map((e) => f(perfectStem, '', '', e));
    // „ii“ (ire): vor „is“ verschmelzen die beiden i (īstī, īssem).
    if (system.forms && bare(perfectStem).endsWith('i') && first.endsWith('eo') && conj === 'unregelmaessig') {
      for (const key of ['ind.act.perfekt', 'sub.act.plusquamperfekt']) {
        out[key] = out[key].map((c) => (bare(cellText(c)).includes('iis') ? word(cellText(c).replace(/[iī]is/, 'īs')) : c));
      }
    }
  }

  // ---- Perfektstamm, Passiv (und Deponentien) ----
  const transitive = !options.noPassive && system.infPass !== null;
  if (passiveParticipleStem && (deponent || semiDeponent || transitive)) {
    const voice = deponent || semiDeponent ? 'act' : 'pass';
    for (const [tense, [, aux]] of Object.entries(COMPOUND)) out[`ind.${voice}.${tense}`] = compoundCells(passiveParticipleStem, aux);
    for (const [tense, aux] of Object.entries(COMPOUND_SUBJUNCTIVE)) {
      out[`sub.${voice}.${tense}`] = compoundCells(passiveParticipleStem, aux);
    }
  }
  if (first === 'fio') {
    for (const [tense, [, aux]] of Object.entries(COMPOUND)) out[`ind.act.${tense}`] = compoundCells('fact', aux);
    for (const [tense, aux] of Object.entries(COMPOUND_SUBJUNCTIVE)) out[`sub.act.${tense}`] = compoundCells('fact', aux);
  }

  // ---- Deponentien: die Passivformen haben aktive Bedeutung ----
  if (deponent) {
    for (const key of PRESENT_KEYS) {
      if (!key.includes('.pass')) continue;
      const active = key.replace('.pass', '.act');
      if (key.startsWith('imp')) out[active] = out[key];
      else out[active] = out[key];
    }
    // 2. Sg. Imperativ: hortare (sieht aus wie ein Infinitiv Aktiv).
    out['imp1.act'] = [system.inf, system.forms['ind.pass.praesens'][4]];
  }
  if (deponent || !transitive) {
    for (const key of Object.keys(out)) if (key.includes('.pass')) delete out[key];
  }

  // ---- Infinitive, Partizipien, Gerundium, Supinum ----
  const toBe = first === 'sum' || (system.inf && bare(system.inf[0]).endsWith('esse'));
  const future = futureStem ? `${futureStem}ūr` : toBe ? `${p1.replace(/sum$/, '')}futūr` : '';
  const infinitive = deponent ? system.infPass : system.inf;
  out.inf = [
    infinitive,
    perfectStem
      ? word(cellText(out['sub.act.plusquamperfekt'][0]).slice(0, -1))
      : passiveParticipleStem && (deponent || semiDeponent)
        ? f(passiveParticipleStem, '', '', 'um esse')
        : first === 'fio'
          ? word('factum esse')
          : null,
    first === 'fio' ? word('factum īrī') : future ? f(future, '', '', 'um esse') : null,
    !deponent && transitive ? (factitive !== null ? word(`${factitive}fierī`) : system.infPass) : null,
    !deponent && !semiDeponent && transitive && passiveParticipleStem ? f(passiveParticipleStem, '', '', 'um esse') : null,
    !deponent && !semiDeponent && transitive && sup ? f(sup, '', '', ' īrī') : null
  ];
  out.part = [
    system.participle,
    passiveParticipleStem && (deponent || semiDeponent || transitive) ? f(passiveParticipleStem, '', '', 'us') : null,
    future && first !== 'fio' ? f(future, '', '', 'us') : null
  ];
  if (system.gerundStem) {
    out.gerund = ['ī', 'ō', 'um', 'ō'].map((e) => f(system.gerundStem, '', '', e));
    out.gerundive = [transitive || deponent ? f(system.gerundStem, '', '', 'us') : null];
  }
  if (sup && sup.endsWith('um')) out.supine = [word(sup), word(`${sup.slice(0, -2)}ū`)];

  return { conj, deponent, semiDeponent, forms: out };
}

function perfectOnly(p1, sup, options) {
  const stem = p1.slice(0, -1);
  const forms = {};
  for (const [key, endings] of Object.entries(PERFECT_ENDINGS)) forms[key] = endings.map((e) => f(stem, '', '', e));
  if (bare(p1) === 'memini') forms['imp2.act'] = [word('mementō'), word('mementō'), word('mementōte'), null];
  const future = options.futureStem || sup ? `${options.futureStem ?? sup.slice(0, -2)}ūr` : '';
  // Die Perfektformen haben Gegenwartsbedeutung: meminisse = sich erinnern.
  const infinitive = word(`${stem}isse`);
  const perfectName = bare(p1) === 'coepi';
  forms.inf = [perfectName ? null : infinitive, perfectName ? infinitive : null, future ? f(future, '', '', 'um esse') : null, null, null, null];
  forms.part = [bare(p1) === 'memini' ? word('meminēns') : null, null, future ? f(future, '', '', 'us') : null];
  return { conj: 'unregelmaessig', deponent: false, semiDeponent: false, perfectOnly: true, forms };
}

/** licet, decet …: nur die 3. Person. */
function impersonal(p1, inf, perf, options) {
  // Von der 3. Person auf die 1. schließen, regelmäßig bilden und nur die 3. Person behalten.
  const stem = inf.slice(0, -3);
  const conj = bare(inf).endsWith('are') ? 'a' : bare(inf).endsWith('ire') ? 'i' : bare(p1).endsWith('et') ? 'e' : 'kons';
  const system = regularPresentSystem(conj, stem);
  const forms = {};
  // licet und decet haben auch „licent, decent“.
  const plural = /(lic|dec)et$/.test(bare(p1));
  const third = (cells) => cells.map((c, i) => (i === 2 || (i === 5 && plural) ? c : null));
  for (const [key, cells] of Object.entries(system.forms)) {
    if (!key.includes('.pass') && !key.startsWith('imp')) forms[key] = third(cells);
  }
  const perfectStem = perf.replace(/it$|[iī]$/, '');
  if (perfectStem && !bare(perf).endsWith(' est')) {
    for (const [key, endings] of Object.entries(PERFECT_ENDINGS)) forms[key] = third(endings.map((e) => f(perfectStem, '', '', e)));
  }
  forms.inf = [system.inf, perfectStem ? word(`${perfectStem}isse`) : null, null, null, null, null];
  return { conj, deponent: false, semiDeponent: false, impersonal: true, forms };
}

