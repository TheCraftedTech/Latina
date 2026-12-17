// Längenzeichen (ā, ē, ī, ō, ū). Die Formenregeln und Daten führen sie immer mit;
// ist die Anzeige ausgeschaltet (Standard), werden sie entfernt.

export let MACRONS = false;

/** Wird beim Start gesetzt, bevor die Daten geladen werden. */
export function setMacrons(on) {
  MACRONS = Boolean(on);
}

const MARKED = /[^\u0000-\u007f]/;

/** Ohne Längen- und Kürzezeichen; Umlaute bleiben. */
export const bare = (text) =>
  MARKED.test(text) ? text.normalize('NFD').replace(/[̄̆]/g, '').normalize('NFC') : text;

export const hasMarks = (text) => bare(text) !== text;

/** Für fest im Code stehendes Latein (mit Längenzeichen geschrieben). */
export const shown = (text) => (MACRONS ? text : bare(text));

/** Alle Zeichenketten eines Datenbaums ohne Längenzeichen. */
export function bareDeep(value) {
  if (typeof value === 'string') return bare(value);
  if (Array.isArray(value)) return value.map(bareDeep);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, bareDeep(entry)]));
  }
  return value;
}
