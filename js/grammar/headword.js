// Die Grundform, wie sie überall in der App steht: ausgeschrieben und mit Kommas,
// Verben mit dem Infinitiv zuerst („amare, amo, amavi, amatum“; „rex, regis m.“).

/** Stammformen eines Verbs in der Reihenfolge der Anzeige; pp: [1. Sg., Infinitiv, Perfekt, Supinum]. */
const verbLine = ([first, infinitive, ...rest]) => [infinitive, first, ...rest].filter(Boolean).join(', ');

/** Grundform zu den Stammformen; kind: Verb, Nomen oder Adjektiv. */
export function headwordOf(kind, pp, gender = '') {
  if (kind === 'Verb') return verbLine(pp);
  const line = pp.filter(Boolean).join(', ');
  return kind === 'Nomen' && gender ? `${line} ${gender}` : line;
}

/**
 * Ersetzt im Wörterbuch Kurzformen wie „abeo -ire -ii“ oder „porta -ae f.“. Einträge mit
 * Zusätzen, die nicht in den Stammformen stehen („deus -i m.; dea -ae f.“), bleiben.
 */
export function fullHeadword({ k, la, pp }) {
  if (!pp || !['Verb', 'Nomen', 'Adjektiv'].includes(k)) return la;
  if (k === 'Verb') return verbLine(pp);
  const [head, , ...rest] = la.split(/\s+/);
  if (/[;()]/.test(la) || head !== pp[0]) return la;
  return headwordOf(k, pp, rest.join(' ').replace('n. and m.', 'n./m.').replace(/^m$/, 'm.'));
}
