// Vollständige Konjugation aus den Stammformen.
//
// Eingabe: { p1, inf, perf, sup } – z. B. amo, amare, amavi, amatum
//          Deponens: p1 = hortor, inf = hortari, perf = hortatus sum
// Ausgabe: { kind, forms: { Schlüssel: [Zellen] } }. Eine Zelle ist eine Liste von
//          Bausteinen [Stamm, Vokal, Zeichen, Endung] oder null, wenn es die Form nicht gibt.

const ACT = ['m', 's', 't', 'mus', 'tis', 'nt'];
const PAS = ['r', 'ris', 'tur', 'mur', 'mini', 'ntur'];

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
  a: [['', 'o'], ['a', 's'], ['a', 't'], ['a', 'mus'], ['a', 'tis'], ['a', 'nt']],
  e: [['e', 'o'], ['e', 's'], ['e', 't'], ['e', 'mus'], ['e', 'tis'], ['e', 'nt']],
  kons: [['', 'o'], ['i', 's'], ['i', 't'], ['i', 'mus'], ['i', 'tis'], ['u', 'nt']],
  i: [['i', 'o'], ['i', 's'], ['i', 't'], ['i', 'mus'], ['i', 'tis'], ['iu', 'nt']],
  gemischt: [['i', 'o'], ['i', 's'], ['i', 't'], ['i', 'mus'], ['i', 'tis'], ['iu', 'nt']]
};
const PRESENT_PASSIVE = {
  a: [['', 'or'], ['a', 'ris'], ['a', 'tur'], ['a', 'mur'], ['a', 'mini'], ['a', 'ntur']],
  e: [['e', 'or'], ['e', 'ris'], ['e', 'tur'], ['e', 'mur'], ['e', 'mini'], ['e', 'ntur']],
  kons: [['', 'or'], ['e', 'ris'], ['i', 'tur'], ['i', 'mur'], ['i', 'mini'], ['u', 'ntur']],
  i: [['i', 'or'], ['i', 'ris'], ['i', 'tur'], ['i', 'mur'], ['i', 'mini'], ['iu', 'ntur']],
  gemischt: [['i', 'or'], ['e', 'ris'], ['i', 'tur'], ['i', 'mur'], ['i', 'mini'], ['iu', 'ntur']]
};
const IMPERFECT_VOWEL = { a: 'a', e: 'e', kons: 'e', i: 'ie', gemischt: 'ie' };
const SUBJUNCTIVE_VOWEL = { a: 'e', e: 'ea', kons: 'a', i: 'ia', gemischt: 'ia' };
const PARTICIPLE_VOWEL = { a: 'a', e: 'e', kons: 'e', i: 'ie', gemischt: 'ie' };
const ACTIVE_INFINITIVE = { a: 'are', e: 'ere', kons: 'ere', i: 'ire', gemischt: 'ere' };
const PASSIVE_INFINITIVE = { a: 'ari', e: 'eri', kons: 'i', i: 'iri', gemischt: 'i' };

/** Präsensstamm-Formen eines regelmäßigen Verbs, Aktiv und Passiv. */
function regularPresentSystem(conj, stem) {
  const futureWithB = conj === 'a' || conj === 'e';
  const futureVowel = conj === 'a' ? 'a' : conj === 'e' ? 'e' : conj === 'kons' ? '' : 'i';
  const activeInf = stem + ACTIVE_INFINITIVE[conj];
  const vowel = (v) => (conj === 'a' ? 'a' : v);

  const forms = {
    'ind.act.praesens': PRESENT[conj].map(([v, e]) => f(stem, v, '', e)),
    'ind.pass.praesens': PRESENT_PASSIVE[conj].map(([v, e]) => f(stem, v, '', e)),
    'ind.act.imperfekt': ACT.map((e) => f(stem, IMPERFECT_VOWEL[conj], 'ba', e)),
    'ind.pass.imperfekt': PAS.map((e) => f(stem, IMPERFECT_VOWEL[conj], 'ba', e)),
    'ind.act.futur1': (futureWithB ? ['bo', 'bis', 'bit', 'bimus', 'bitis', 'bunt'] : ['am', 'es', 'et', 'emus', 'etis', 'ent']).map(
      (e) => f(stem, futureVowel, '', e)
    ),
    'ind.pass.futur1': (futureWithB ? ['bor', 'beris', 'bitur', 'bimur', 'bimini', 'buntur'] : ['ar', 'eris', 'etur', 'emur', 'emini', 'entur']).map(
      (e) => f(stem, futureVowel, '', e)
    ),
    'sub.act.praesens': ACT.map((e) => f(stem, '', SUBJUNCTIVE_VOWEL[conj], e)),
    'sub.pass.praesens': PAS.map((e) => f(stem, '', SUBJUNCTIVE_VOWEL[conj], e)),
    'sub.act.imperfekt': ACT.map((e) => f(stem, '', activeInf.slice(stem.length), e)),
    'sub.pass.imperfekt': PAS.map((e) => f(stem, '', activeInf.slice(stem.length), e))
  };

  const shortVowel = { a: 'a', e: 'e', kons: 'i', i: 'i', gemischt: 'i' }[conj];
  const thirdVowel = { a: 'a', e: 'e', kons: 'u', i: 'iu', gemischt: 'iu' }[conj];
  forms['imp1.act'] = [f(stem, { a: 'a', e: 'e', kons: 'e', i: 'i', gemischt: 'e' }[conj]), f(stem, shortVowel, '', 'te')];
  forms['imp2.act'] = [
    f(stem, shortVowel, '', 'to'),
    f(stem, shortVowel, '', 'to'),
    f(stem, shortVowel, '', 'tote'),
    f(stem, thirdVowel, '', 'nto')
  ];
  forms['imp1.pass'] = [word(activeInf), forms['ind.pass.praesens'][4]];
  forms['imp2.pass'] = [f(stem, shortVowel, '', 'tor'), f(stem, shortVowel, '', 'tor'), null, f(stem, thirdVowel, '', 'ntor')];

  return {
    forms,
    inf: word(activeInf),
    infPass: f(stem, '', '', PASSIVE_INFINITIVE[conj]),
    participle: f(stem, vowel(PARTICIPLE_VOWEL[conj]), '', 'ns'),
    gerundStem: stem + vowel(PARTICIPLE_VOWEL[conj]) + 'nd'
  };
}

// ---------- unregelmäßige Verben ----------

const prefixed = (prefix, text) => list(text).map(([t]) => (t === '-' ? null : word(prefix + t)));
const withEndings = (base, endings) => endings.map((e) => f(base, '', '', e));

/** esse und seine Zusammensetzungen. „prod-“ steht vor Vokal. */
function sumSystem(prefix) {
  const join = (t) => (prefix === 'pro' && t.startsWith('e') ? 'prod' : prefix) + t;
  const make = (text) => text.split(' ').map((t) => word(join(t)));
  return {
    forms: {
      'ind.act.praesens': make('sum es est sumus estis sunt'),
      'ind.act.imperfekt': make('eram eras erat eramus eratis erant'),
      'ind.act.futur1': make('ero eris erit erimus eritis erunt'),
      'sub.act.praesens': make('sim sis sit simus sitis sint'),
      'sub.act.imperfekt': make('essem esses esset essemus essetis essent'),
      'imp1.act': make('es este'),
      'imp2.act': make('esto esto estote sunto')
    },
    inf: word(join('esse')),
    infPass: null,
    participle: prefix === 'ab' || prefix === 'prae' ? word(`${prefix}sens`) : null,
    gerundStem: null
  };
}

const POSSUM = {
  forms: {
    'ind.act.praesens': list('possum potes potest possumus potestis possunt'),
    'ind.act.imperfekt': list('poteram poteras poterat poteramus poteratis poterant'),
    'ind.act.futur1': list('potero poteris poterit poterimus poteritis poterunt'),
    'sub.act.praesens': list('possim possis possit possimus possitis possint'),
    'sub.act.imperfekt': list('possem posses posset possemus possetis possent')
  },
  inf: word('posse'),
  infPass: null,
  participle: word('potens'),
  gerundStem: null
};

/** ire und Zusammensetzungen; transitive (adire, transire) haben auch ein Passiv. */
function eoSystem(prefix) {
  const make = (text) => prefixed(prefix, text);
  return {
    forms: {
      'ind.act.praesens': make('eo is it imus itis eunt'),
      'ind.act.imperfekt': make('ibam ibas ibat ibamus ibatis ibant'),
      'ind.act.futur1': make('ibo ibis ibit ibimus ibitis ibunt'),
      'sub.act.praesens': make('eam eas eat eamus eatis eant'),
      'sub.act.imperfekt': make('irem ires iret iremus iretis irent'),
      'ind.pass.praesens': make('eor iris itur imur imini euntur'),
      'ind.pass.imperfekt': make('ibar ibaris ibatur ibamur ibamini ibantur'),
      'ind.pass.futur1': make('ibor iberis ibitur ibimur ibimini ibuntur'),
      'sub.pass.praesens': make('ear earis eatur eamur eamini eantur'),
      'sub.pass.imperfekt': make('irer ireris iretur iremur iremini irentur'),
      'imp1.act': make('i ite'),
      'imp2.act': make('ito ito itote eunto'),
      'imp1.pass': make('ire imini'),
      'imp2.pass': make('itor itor - euntor')
    },
    inf: word(`${prefix}ire`),
    infPass: word(`${prefix}iri`),
    participle: word(`${prefix}iens`),
    gerundStem: `${prefix}eund`
  };
}

function feroSystem(prefix) {
  const make = (text) => prefixed(prefix, text);
  return {
    forms: {
      'ind.act.praesens': make('fero fers fert ferimus fertis ferunt'),
      'ind.pass.praesens': make('feror ferris fertur ferimur ferimini feruntur'),
      'ind.act.imperfekt': withEndings(`${prefix}fereba`, ACT),
      'ind.pass.imperfekt': withEndings(`${prefix}fereba`, PAS),
      'ind.act.futur1': make('feram feres feret feremus feretis ferent'),
      'ind.pass.futur1': make('ferar fereris feretur feremur feremini ferentur'),
      'sub.act.praesens': make('feram feras ferat feramus feratis ferant'),
      'sub.pass.praesens': make('ferar feraris feratur feramur feramini ferantur'),
      'sub.act.imperfekt': withEndings(`${prefix}ferre`, ACT),
      'sub.pass.imperfekt': withEndings(`${prefix}ferre`, PAS),
      'imp1.act': make('fer ferte'),
      'imp2.act': make('ferto ferto fertote ferunto'),
      'imp1.pass': make('ferre ferimini'),
      'imp2.pass': make('fertor fertor - feruntor')
    },
    inf: word(`${prefix}ferre`),
    infPass: word(`${prefix}ferri`),
    participle: word(`${prefix}ferens`),
    gerundStem: `${prefix}ferend`
  };
}

function volitional(present, subjunctiveStem, infinitive, stem, imperatives) {
  return {
    forms: {
      'ind.act.praesens': list(present),
      'ind.act.imperfekt': withEndings(`${stem}eba`, ACT),
      'ind.act.futur1': ['am', 'es', 'et', 'emus', 'etis', 'ent'].map((e) => f(stem, '', '', e)),
      'sub.act.praesens': withEndings(`${subjunctiveStem}i`, ACT),
      'sub.act.imperfekt': withEndings(infinitive, ACT),
      ...imperatives
    },
    inf: word(infinitive),
    infPass: null,
    participle: f(stem, '', '', 'ens'),
    gerundStem: `${stem}end`
  };
}

const VOLO = () => volitional('volo vis vult volumus vultis volunt', 'vel', 'velle', 'vol', {});
const NOLO = () =>
  volitional('nolo non_vis non_vult nolumus non_vultis nolunt', 'nol', 'nolle', 'nol', {
    'imp1.act': list('noli nolite'),
    'imp2.act': list('nolito nolito nolitote nolunto')
  });
const MALO = () => {
  const system = volitional('malo mavis mavult malumus mavultis malunt', 'mal', 'malle', 'mal', {});
  return { ...system, participle: word('malens'), gerundStem: null };
};

/** aio („sage“) hat nur wenige Formen. */
const AIO = {
  forms: {
    'ind.act.praesens': [word('aio'), word('ais'), word('ait'), null, word('aitis'), word('aiunt')],
    'ind.act.imperfekt': withEndings('aieba', ACT),
    'sub.act.praesens': [word('aiam'), word('aias'), word('aiat'), null, null, word('aiant')]
  },
  inf: null,
  infPass: null,
  participle: word('aiens'),
  gerundStem: null
};

const FIO = {
  forms: {
    'ind.act.praesens': list('fio fis fit fimus fitis fiunt'),
    'ind.act.imperfekt': withEndings('fieba', ACT),
    'ind.act.futur1': list('fiam fies fiet fiemus fietis fient'),
    'sub.act.praesens': list('fiam fias fiat fiamus fiatis fiant'),
    'sub.act.imperfekt': withEndings('fiere', ACT),
    'imp1.act': list('fi fite')
  },
  inf: word('fieri'),
  infPass: null,
  participle: word('fiens'),
  gerundStem: null
};

// Zusammensetzungen: Vorsilbe -> erkannt an der 1. Person.
const SUM_PREFIXES = ['ab', 'ad', 'de', 'in', 'inter', 'ob', 'prae', 'pro', 'sub', 'super'];
const EO_PREFIXES = ['ab', 'ad', 'circum', 'co', 'ex', 'in', 'inter', 'ob', 'per', 'praeter', 'prod', 'red', 'sub', 'trans'];
const FERO_PREFIXES = ['af', 'au', 'circum', 'con', 'de', 'dif', 'ef', 'in', 'of', 'per', 'prae', 'pro', 're', 'suf', 'trans', 'ante'];

/** Liefert das Formensystem eines unregelmäßigen Verbs oder null. */
function irregularSystem(p1, inf) {
  if (p1 === 'sum' && inf === 'esse') return sumSystem('');
  if (p1 === 'possum') return POSSUM;
  if (inf.endsWith('esse') && p1.endsWith('sum')) {
    const prefix = p1.slice(0, -3) === 'prod' ? 'pro' : p1.slice(0, -3);
    if (SUM_PREFIXES.includes(prefix)) return sumSystem(prefix);
  }
  if (inf.endsWith('ire') && p1.endsWith('eo')) {
    const prefix = p1.slice(0, -2);
    if (prefix === '' || EO_PREFIXES.includes(prefix)) return eoSystem(prefix);
  }
  if (inf.endsWith('ferre') && p1.endsWith('fero')) {
    const prefix = p1.slice(0, -4);
    if (prefix === '' || FERO_PREFIXES.includes(prefix)) return feroSystem(prefix);
  }
  if (p1 === 'volo' && inf === 'velle') return VOLO();
  if (p1 === 'nolo') return NOLO();
  if (p1 === 'malo' && inf === 'malle') return MALO();
  if (p1 === 'fio') return FIO;
  if (p1 === 'aio') return AIO;
  return null;
}

// ---------- Erkennen der Konjugation ----------

const DEPONENT = /(or)$/;

/** Konjugation aus 1. Person und Infinitiv. */
export function detectConjugation(p1, inf) {
  if (DEPONENT.test(p1)) {
    if (inf.endsWith('ari')) return { conj: 'a', stem: inf.slice(0, -3), deponent: true };
    if (inf.endsWith('eri') && p1.endsWith('eor')) return { conj: 'e', stem: inf.slice(0, -3), deponent: true };
    if (inf.endsWith('iri')) return { conj: 'i', stem: inf.slice(0, -3), deponent: true };
    if (inf.endsWith('i')) {
      return { conj: p1.endsWith('ior') ? 'gemischt' : 'kons', stem: inf.slice(0, -1), deponent: true };
    }
    return null;
  }
  if (inf.endsWith('are')) return { conj: 'a', stem: inf.slice(0, -3) };
  if (inf.endsWith('ire')) return { conj: 'i', stem: inf.slice(0, -3) };
  if (inf.endsWith('ere')) {
    if (p1.endsWith('eo')) return { conj: 'e', stem: inf.slice(0, -3) };
    if (p1.endsWith('io')) return { conj: 'gemischt', stem: inf.slice(0, -3) };
    return { conj: 'kons', stem: inf.slice(0, -3) };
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
  'ind.act.perfekt': ['i', 'isti', 'it', 'imus', 'istis', 'erunt'],
  'ind.act.plusquamperfekt': ['eram', 'eras', 'erat', 'eramus', 'eratis', 'erant'],
  'ind.act.futur2': ['ero', 'eris', 'erit', 'erimus', 'eritis', 'erint'],
  'sub.act.perfekt': ['erim', 'eris', 'erit', 'erimus', 'eritis', 'erint'],
  'sub.act.plusquamperfekt': ['issem', 'isses', 'isset', 'issemus', 'issetis', 'issent']
};

const COMPOUND = {
  perfekt: ['ind', 'sum es est sumus estis sunt'],
  plusquamperfekt: ['ind', 'eram eras erat eramus eratis erant'],
  futur2: ['ind', 'ero eris erit erimus eritis erunt']
};
const COMPOUND_SUBJUNCTIVE = {
  perfekt: 'sim sis sit simus sitis sint',
  plusquamperfekt: 'essem esses esset essemus essetis essent'
};

/** amatus sum … amati sumus */
function compoundCells(stem, auxiliary) {
  return auxiliary.split(' ').map((aux, i) => f(stem, '', '', `${i < 3 ? 'us' : 'i'} ${aux}`));
}

const PRESENT_KEYS = Object.keys(regularPresentSystem('a', 'x').forms);

const SHORT_IMPERATIVE = /(dico|duco)$/;

/**
 * Alle Formen eines Verbs.
 * options: { noPassive, onlyThird } – aus den Wörterbuchdaten.
 */
export function conjugateVerb(parts, options = {}) {
  const p1 = parts.p1;
  const inf = parts.inf ?? '';
  const perf = p1 === 'aio' ? '' : parts.perf ?? '';
  const sup = parts.sup ?? '';

  // Nur im Perfekt vorhanden: coepi, memini, odi.
  if (p1.endsWith('i') && (!inf || inf.endsWith('isse'))) return perfectOnly(p1, sup, options);
  if (options.onlyThird === undefined && /(et|at|it)$/.test(p1) && /re$/.test(inf)) {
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
  }

  const semiDeponent = !deponent && perf.endsWith(' sum');
  const participleStem = perf.endsWith(' sum') ? perf.slice(0, -6) : sup.replace(/u[msr]$|um$|us$/, '');
  const perfectStem = perf && !perf.endsWith(' sum') ? perf.replace(/i$/, '') : '';
  const passiveParticipleStem = perf.endsWith(' sum') || sup ? participleStem : '';
  const futureStem = options.futureStem ?? (sup && sup.endsWith('um') ? sup.slice(0, -2) : participleStem);

  const out = { ...system.forms };

  // facio, calefacio: das Passiv im Präsensstamm ist fio (-ficio bleibt regelmäßig).
  const factitive = p1.endsWith('facio') ? p1.slice(0, -5) : null;
  if (factitive !== null) {
    for (const key of PRESENT_KEYS.filter((k) => k.includes('.pass'))) {
      const source = FIO.forms[key.replace('.pass', '.act')];
      if (source) out[key] = source.map((cell) => cell && word(factitive + cellText(cell)));
      else delete out[key];
    }
  }

  // Verkürzte Imperative: dic, duc, fac.
  if (SHORT_IMPERATIVE.test(p1) && conj === 'kons') out['imp1.act'] = [word(p1.slice(0, -1)), out['imp1.act'][1]];
  if (p1 === 'facio') out['imp1.act'] = [word('fac'), out['imp1.act'][1]];

  // ---- Perfektstamm, Aktiv ----
  if (perfectStem) {
    for (const [key, endings] of Object.entries(PERFECT_ENDINGS)) out[key] = endings.map((e) => f(perfectStem, '', '', e));
    // „ii“ (ire): vor „is“ verschmelzen die beiden i (isti, issem).
    if (system.forms && /(^|[a-z])i$/.test(perfectStem) && p1.endsWith('eo') && conj === 'unregelmaessig') {
      for (const key of ['ind.act.perfekt', 'sub.act.plusquamperfekt']) {
        out[key] = out[key].map((c) => (cellText(c).includes('iis') ? word(cellText(c).replace('iis', 'is')) : c));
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
  if (p1 === 'fio') {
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
  const future = futureStem ? `${futureStem}ur` : p1 === 'sum' || (system.inf && system.inf[0].endsWith('esse')) ? `${p1.replace(/sum$/, '')}futur` : '';
  const infinitive = deponent ? system.infPass : system.inf;
  out.inf = [
    infinitive,
    perfectStem
      ? word(cellText(out['sub.act.plusquamperfekt'][0]).slice(0, -1))
      : passiveParticipleStem && (deponent || semiDeponent)
        ? f(passiveParticipleStem, '', '', 'um esse')
        : p1 === 'fio'
          ? word('factum esse')
          : null,
    p1 === 'fio' ? word('factum iri') : future ? f(future, '', '', 'um esse') : null,
    !deponent && transitive ? (factitive !== null ? word(`${factitive}fieri`) : system.infPass) : null,
    !deponent && !semiDeponent && transitive && passiveParticipleStem ? f(passiveParticipleStem, '', '', 'um esse') : null,
    !deponent && !semiDeponent && transitive && sup ? f(sup, '', '', ' iri') : null
  ];
  out.part = [
    system.participle,
    passiveParticipleStem && (deponent || semiDeponent || transitive) ? f(passiveParticipleStem, '', '', 'us') : null,
    future && p1 !== 'fio' ? f(future, '', '', 'us') : null
  ];
  if (system.gerundStem) {
    out.gerund = ['i', 'o', 'um', 'o'].map((e) => f(system.gerundStem, '', '', e));
    out.gerundive = [transitive || deponent ? f(system.gerundStem, '', '', 'us') : null];
  }
  if (sup && sup.endsWith('um')) out.supine = [word(sup), word(sup.slice(0, -1))];

  return { conj, deponent, semiDeponent, forms: out };
}

function perfectOnly(p1, sup, options) {
  const stem = p1.slice(0, -1);
  const forms = {};
  for (const [key, endings] of Object.entries(PERFECT_ENDINGS)) forms[key] = endings.map((e) => f(stem, '', '', e));
  if (p1 === 'memini') forms['imp2.act'] = [word('memento'), word('memento'), word('mementote'), null];
  const future = options.futureStem ?? (sup ? sup.slice(0, -2) : '');
  // Die Perfektformen haben Gegenwartsbedeutung: meminisse = sich erinnern.
  const infinitive = word(`${stem}isse`);
  const perfectName = p1 === 'coepi';
  forms.inf = [perfectName ? null : infinitive, perfectName ? infinitive : null, future ? f(future, '', '', 'urum esse') : null, null, null, null];
  forms.part = [p1 === 'memini' ? word('meminens') : null, null, future ? f(future, '', '', 'urus') : null];
  return { conj: 'unregelmaessig', deponent: false, semiDeponent: false, perfectOnly: true, forms };
}

/** licet, decet …: nur die 3. Person. */
function impersonal(p1, inf, perf, options) {
  // Von der 3. Person auf die 1. schließen, regelmäßig bilden und nur die 3. Person behalten.
  const stem = inf.slice(0, -3);
  const conj = inf.endsWith('are') ? 'a' : inf.endsWith('ire') ? 'i' : p1.endsWith('et') ? 'e' : 'kons';
  const system = regularPresentSystem(conj, stem);
  const forms = {};
  // licet und decet haben auch „licent, decent“.
  const plural = p1 === 'licet' || p1 === 'decet';
  const third = (cells) => cells.map((c, i) => (i === 2 || (i === 5 && plural) ? c : null));
  for (const [key, cells] of Object.entries(system.forms)) {
    if (!key.includes('.pass') && !key.startsWith('imp')) forms[key] = third(cells);
  }
  const perfectStem = perf.replace(/it$|i$/, '');
  if (perfectStem && !perf.endsWith(' est')) {
    for (const [key, endings] of Object.entries(PERFECT_ENDINGS)) forms[key] = third(endings.map((e) => f(perfectStem, '', '', e)));
  }
  forms.inf = [system.inf, perfectStem ? word(`${perfectStem}isse`) : null, null, null, null, null];
  return { conj, deponent: false, semiDeponent: false, impersonal: true, forms };
}

