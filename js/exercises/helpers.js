// Bausteine für die Aufgaben-Generatoren. Eine Aufgabe ist ein reines Datenobjekt.

export const unique = (list) => [...new Set(list)];

/** Entfernt Einträge, deren Schlüssel schon vorkam. */
export function uniqueBy(list, key) {
  const seen = new Set();
  return list.filter((item) => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Multiple Choice mit zufällig angeordneten Antworten. */
export function choice(ctx, { correct, distractors, size = 4, ...rest }) {
  const wrong = ctx.rng.sample(unique(distractors).filter((d) => d !== correct), size - 1);
  const options = ctx.rng.shuffle([correct, ...wrong]);
  return { type: 'mc', options, answer: options.indexOf(correct), ...rest };
}

/** Multiple Choice mit fester Reihenfolge (Personen, Kasus). */
export function fixedChoice({ options, correct, ...rest }) {
  return { type: 'mc', options, answer: options.indexOf(correct), ...rest };
}

/** Zuordnen: Felder mit Beschriftung, darunter gemischte Kärtchen. */
export function assignment(ctx, { slots, ...rest }) {
  return { type: 'assign', slots, tiles: ctx.rng.shuffle(slots.map((s) => s.answer)), ...rest };
}

/** Verbinden: nur Paare, bei denen linke und rechte Seite eindeutig sind. */
export function connection(ctx, { pairs, size = 5, ...rest }) {
  const distinct = uniqueBy(uniqueBy(ctx.rng.shuffle(pairs), (p) => p.left), (p) => p.right).slice(0, size);
  return {
    type: 'connect',
    pairs: distinct,
    left: ctx.rng.shuffle(distinct.map((p) => p.left)),
    right: ctx.rng.shuffle(distinct.map((p) => p.right)),
    ...rest
  };
}

/** Lückentext. options sind die Kärtchen, answer die richtige Füllung. */
export function cloze(ctx, { answer, distractors, size = 5, ...rest }) {
  const wrong = ctx.rng.sample(unique(distractors).filter((d) => d !== answer), size - 1);
  return { type: 'cloze', answer, options: ctx.rng.shuffle([answer, ...wrong]), ...rest };
}

/** „konsonantische Deklination“ nach „zur“: „konsonantischen Deklination“. */
export const dative = (name) => name.replace(/(konsonantische|gemischte)(?= )/g, '$1n');

export const endingOf = (form) => form.segments.find((s) => s.kind === 'ending')?.text ?? null;
export const withoutEnding = (form) => form.text.slice(0, form.text.length - (endingOf(form)?.length ?? 0));
