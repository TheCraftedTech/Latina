// Für Wörter, die in keinem Verzeichnis stehen: aus einer Grundform auf die Stammformen schließen.
// Das sind begründete Vermutungen nach den häufigsten Mustern – die Oberfläche sagt das dazu.
import { lexemeForms } from './morph/index.js';

const verb = (label, p1, inf, perf = '', sup = '') => ({ label, lexeme: { type: 'verb', pp: [p1, inf, perf, sup] } });
const noun = (label, nom, gen, gender) => ({ label, lexeme: { type: 'noun', pp: [nom, gen], gender } });
const adjective = (label, ...pp) => ({ label, lexeme: { type: 'adjective', pp } });

const aVerb = (s) => verb('Verb der a-Konjugation', `${s}o`, `${s}are`, `${s}avi`, `${s}atum`);
const eVerb = (s) => verb('Verb der e-Konjugation', `${s}eo`, `${s}ere`, `${s}ui`, `${s}itum`);
const iVerb = (s) => verb('Verb der i-Konjugation', `${s}io`, `${s}ire`, `${s}ivi`, `${s}itum`);
const consonantVerb = (s) => verb('Verb der konsonantischen Konjugation (ohne Perfekt)', `${s}o`, `${s}ere`);
const mixedVerb = (s) => verb('Verb der gemischten Konjugation (ohne Perfekt)', `${s}io`, `${s}ere`);

/** Regeln: erste passende Endung je Zeile; alle passenden Zeilen ergeben Vorschläge. */
const RULES = [
  [/are$/, (s) => [aVerb(s)]],
  [/ari$/, (s) => [verb('Deponens der a-Konjugation', `${s}or`, `${s}ari`, `${s}atus sum`)]],
  [/ire$/, (s) => [iVerb(s)]],
  [/iri$/, (s) => [verb('Deponens der i-Konjugation', `${s}ior`, `${s}iri`, `${s}itus sum`)]],
  [/eri$/, (s) => [verb('Deponens der e-Konjugation', `${s}eor`, `${s}eri`, `${s}itus sum`)]],
  [/ere$/, (s) => [eVerb(s), consonantVerb(s)]],
  [/eo$/, (s) => [eVerb(s)]],
  [/io$/, (s) => [noun('Nomen der 3. Deklination (wie legio)', `${s}io`, `${s}ionis`, 'f'), iVerb(s), mixedVerb(s)]],
  [/(?<![ei])o$/, (s) => [aVerb(s), consonantVerb(s), noun('Nomen der 3. Deklination (wie sermo)', `${s}o`, `${s}onis`, 'm')]],
  [/tas$/, (s) => [noun('Nomen der 3. Deklination (wie libertas)', `${s}tas`, `${s}tatis`, 'f')]],
  [/tudo$/, (s) => [noun('Nomen der 3. Deklination (wie multitudo)', `${s}tudo`, `${s}tudinis`, 'f')]],
  [/go$/, (s) => [noun('Nomen der 3. Deklination (wie virgo)', `${s}go`, `${s}ginis`, 'f')]],
  [/or$/, (s) => [noun('Nomen der 3. Deklination (wie orator)', `${s}or`, `${s}oris`, 'm'), verb('Deponens der a-Konjugation', `${s}or`, `${s}ari`, `${s}atus sum`)]],
  [/men$/, (s) => [noun('Neutrum der 3. Deklination (wie nomen)', `${s}men`, `${s}minis`, 'n')]],
  [/a$/, (s) => [noun('Nomen der a-Deklination', `${s}a`, `${s}ae`, 'f')]],
  [/um$/, (s) => [noun('Neutrum der o-Deklination', `${s}um`, `${s}i`, 'n')]],
  [/us$/, (s) => [
    noun('Nomen der o-Deklination', `${s}us`, `${s}i`, 'm'),
    adjective('Adjektiv auf -us, -a, -um', `${s}us`, `${s}a`, `${s}um`),
    noun('Nomen der u-Deklination', `${s}us`, `${s}us`, 'm')
  ]],
  [/er$/, (s) => [
    noun('Nomen der o-Deklination (wie puer)', `${s}er`, `${s}eri`, 'm'),
    ...(/[bcdfgpt]$/.test(s) ? [noun('Nomen der o-Deklination (wie ager)', `${s}er`, `${s}ri`, 'm')] : [])
  ]],
  [/is$/, (s) => [noun('Nomen der 3. Deklination (wie civis)', `${s}is`, `${s}is`, 'm'), adjective('Adjektiv auf -is, -e', `${s}is`, `${s}e`)]],
  [/es$/, (s) => [noun('Nomen der e-Deklination', `${s}es`, `${s}ei`, 'f'), noun('Nomen der 3. Deklination (wie nubes)', `${s}es`, `${s}is`, 'f')]],
  [/(al|ar)$/, (s, m) => [noun('Neutrum der 3. Deklination (wie animal)', `${s}${m}`, `${s}${m}is`, 'n')]],
  [/x$/, (s) => [
    noun('Nomen der 3. Deklination (wie dux)', `${s}x`, `${s}cis`, 'f'),
    noun('Nomen der 3. Deklination (wie rex)', `${s}x`, `${s}gis`, 'm'),
    adjective('Adjektiv mit einer Endung (wie felix)', `${s}x`, `${s}cis`)
  ]],
  [/ns$/, (s) => [adjective('Adjektiv mit einer Endung (wie prudens)', `${s}ns`, `${s}ntis`), noun('Nomen der 3. Deklination (wie mons)', `${s}ns`, `${s}ntis`, 'm')]],
  [/u$/, (s) => [noun('Neutrum der u-Deklination', `${s}u`, `${s}us`, 'n')]]
];

const usable = (guess) => {
  try {
    lexemeForms(guess.lexeme);
    return true;
  } catch {
    return false;
  }
};

/** Vorschläge für ein einzelnes, klein geschriebenes Wort; die wahrscheinlichsten zuerst. */
export function guessFromForm(word) {
  if (!/^[a-z]{3,}$/.test(word)) return [];
  const found = [];
  const seen = new Set();
  // Längere Endungen zuerst, damit „-tas“ vor „-as“ und „-tudo“ vor „-o“ greift.
  const matches = RULES.map(([pattern, make]) => ({ match: word.match(pattern), make }))
    .filter((r) => r.match)
    .sort((a, b) => b.match[0].length - a.match[0].length);
  for (const { match, make } of matches) {
    for (const guess of make(word.slice(0, -match[0].length), match[0])) {
      const key = `${guess.lexeme.type}|${guess.lexeme.pp.join(',')}`;
      if (!seen.has(key) && usable(guess)) found.push(guess);
      seen.add(key);
    }
  }
  return found.slice(0, 4);
}

/**
 * Eingabe mit Komma als Stammformen lesen: „rex, regis m“, „amo, amare, amavi, amatum“,
 * „acer, acris, acre“. Gibt { type, pp, gender? } oder null zurück.
 */
export function parseStemForms(text) {
  const parts = text.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2 || parts.length > 4) return null;
  let gender = null;
  const last = parts.at(-1).match(/^(.*?)\s+([mfn])\.?$/);
  if (last) {
    parts[parts.length - 1] = last[1].trim();
    gender = last[2];
  }
  if (!parts.every((p) => /^[a-z]+( sum)?$/.test(p))) return null;
  const [first, second] = parts;
  const infinitive = /(re|sse|lle|ferre|fieri)$/.test(second) || (first.endsWith('or') && second.endsWith('i'));
  if (!gender && (parts.length === 4 || (infinitive && /(o|or|m)$/.test(first)))) {
    return { type: 'verb', pp: [0, 1, 2, 3].map((i) => parts[i] ?? '') };
  }
  if (parts.length === 2 && (gender || /(ae|i|is|us|ei)$/.test(second))) {
    const guessed = second.endsWith('ae') ? 'f' : second.endsWith('ei') ? 'f' : first.endsWith('um') ? 'n' : 'm';
    const adjectiveLike = !gender && first.endsWith('is') && second.endsWith('e');
    if (!adjectiveLike) return { type: 'noun', pp: [first, second], gender: gender ?? guessed };
  }
  return { type: 'adjective', pp: parts };
}
