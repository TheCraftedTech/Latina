// Deklination von Nomen und Adjektiven.

export const CASE_IDS = ['nom', 'gen', 'dat', 'akk', 'abl'];
export const NUMBER_IDS = ['sg', 'pl'];

function buildForm(nom, stem, ending) {
  // null = Form ist gleich dem Nominativ Singular (senator, rex, nomen, puer).
  if (ending === null) return { text: nom, segments: [{ text: nom, kind: 'stem' }] };
  return {
    text: stem + ending,
    segments: [{ text: stem, kind: 'stem' }, { text: ending, kind: 'ending' }]
  };
}

/** Liefert { sg: [5 Formen], pl: [5 Formen] } in der Reihenfolge Nom. bis Abl. */
export function decline(noun, declensions) {
  const type = declensions.types[noun.type];
  if (!type) throw new Error(`Unbekannte Deklination: ${noun.type}`);
  // e-Deklination: „diēī“ nach Vokal, sonst „reī“.
  const fit = (ending) => (ending === 'eī' && /[aeiouāēīōū]$/.test(noun.stem) ? 'ēī' : ending);
  return {
    sg: type.sg.map((ending) => buildForm(noun.nom, noun.stem, fit(ending))),
    pl: type.pl.map((ending) => buildForm(noun.nom, noun.stem, fit(ending)))
  };
}

/** Deklination eines Adjektivs auf -us/-er, -a, -um nach Genus. */
export function declineAdjective(adjective, declensions) {
  const masculineType = adjective.nomM.endsWith('r') ? 'o-er' : 'o';
  const forGender = (type, nom) => decline({ nom, stem: adjective.stem, type }, declensions);
  return {
    m: forGender(masculineType, adjective.nomM),
    f: forGender('a', `${adjective.stem}a`),
    n: forGender('o-n', `${adjective.stem}um`)
  };
}

/** Alle Kombinationen aus Kasus und Numerus, die zu einer Form passen. */
export function analyzeNounForm(text, noun, declensions) {
  const forms = decline(noun, declensions);
  const results = [];
  for (const number of NUMBER_IDS) {
    forms[number].forEach((form, i) => {
      if (form.text === text) results.push({ case: CASE_IDS[i], number });
    });
  }
  return results;
}
