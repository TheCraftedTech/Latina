// Karteikasten nach Leitner: fünf Fächer mit wachsenden Abständen.

export const BOXES = 5;
/** Tage bis zur nächsten Wiederholung, je Fach. */
export const INTERVALS = [0, 1, 3, 7, 16];

const DAY = 24 * 60 * 60 * 1000;
export const dayNumber = (date = new Date()) => Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / DAY);

/** Neuer Stand einer Karte nach „gewusst“ oder „nicht gewusst“. */
export function rate(card, known, today = dayNumber()) {
  const box = known ? Math.min((card?.box ?? 0) + 1, BOXES) : 1;
  return { box, due: today + (known ? INTERVALS[box - 1] : 0) };
}

/**
 * Welche Karten jetzt drankommen: zuerst fällige (niedriges Fach zuerst),
 * dann neue, höchstens limit. Reicht das nicht, wird aufgefüllt, was bald fällig ist.
 */
export function pickCards(ids, state, { limit = 15, today = dayNumber() } = {}) {
  const due = ids
    .filter((id) => state[id] && state[id].due <= today)
    .sort((a, b) => state[a].box - state[b].box || state[a].due - state[b].due);
  const fresh = ids.filter((id) => !state[id]);
  const later = ids.filter((id) => state[id] && state[id].due > today).sort((a, b) => state[a].due - state[b].due);
  return [...due, ...fresh, ...later].slice(0, limit);
}

/** Wie viele Karten liegen in welchem Fach (Index 0 = noch nie geübt). */
export function boxCounts(ids, state) {
  const counts = Array(BOXES + 1).fill(0);
  for (const id of ids) counts[state[id]?.box ?? 0] += 1;
  return counts;
}
