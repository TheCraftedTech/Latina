// Einstellungen, Statistik und Verlauf in localStorage. Nichts verlässt das Gerät.

export const STORAGE_KEY = 'latina.v1';
const HISTORY_LIMIT = 50;

export const DEFAULT_SETTINGS = {
  autoAdvance: false,
  largeText: false,
  // Längenzeichen (ā, ē …) anzeigen.
  macrons: false,
  tenses: ['praesens'],
  voices: ['act'],
  moods: ['ind'],
  declensions: ['a', 'o', 'kons'],
  // 'basis' = geprüfter Grundwortschatz, 'gross' = dazu die Wörter aus dem großen Wörterbuch.
  wordset: 'basis'
};

const emptyState = () => ({
  version: 1,
  settings: { ...DEFAULT_SETTINGS },
  totals: { answered: 0, correct: 0, sessions: 0 },
  topics: {},
  read: [],
  history: [],
  cards: {},
  lessons: []
});

function parseState(raw) {
  const state = emptyState();
  if (!raw) return state;
  try {
    const saved = JSON.parse(raw);
    if (saved?.version !== 1) return state;
    return {
      ...state,
      settings: { ...state.settings, ...saved.settings },
      totals: { ...state.totals, ...saved.totals },
      topics: saved.topics ?? {},
      read: Array.isArray(saved.read) ? saved.read : [],
      history: Array.isArray(saved.history) ? saved.history : [],
      cards: saved.cards ?? {},
      lessons: Array.isArray(saved.lessons) ? saved.lessons : []
    };
  } catch {
    return state;
  }
}

/** storage: ein Objekt wie localStorage. Fehlt es (privater Modus), bleibt alles im Speicher. */
export function createStore(storage) {
  let state = emptyState();
  try {
    state = parseState(storage?.getItem(STORAGE_KEY));
  } catch {
    storage = null;
  }

  const save = () => {
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Speicher voll oder gesperrt: die laufende Stunde soll trotzdem funktionieren.
    }
  };

  const topicStats = (topic) => (state.topics[topic] ??= { answered: 0, correct: 0, sessions: 0, last: null });

  return {
    get lessons() {
      return state.lessons;
    },
    /** Gleicher Name ersetzt die alte Fassung. */
    saveLesson({ name, items }) {
      state.lessons = [{ name, items }, ...state.lessons.filter((l) => l.name !== name)];
      save();
    },
    removeLesson(name) {
      state.lessons = state.lessons.filter((l) => l.name !== name);
      save();
    },
    get settings() {
      return state.settings;
    },
    updateSettings(patch) {
      state.settings = { ...state.settings, ...patch };
      save();
    },
    recordAnswer(topic, correct, now = new Date()) {
      const stats = topicStats(topic);
      stats.answered += 1;
      state.totals.answered += 1;
      if (correct) {
        stats.correct += 1;
        state.totals.correct += 1;
      }
      stats.last = now.toISOString();
      save();
    },
    recordSession({ topic, type, total, correct }, now = new Date()) {
      state.totals.sessions += 1;
      topicStats(topic).sessions += 1;
      state.history.unshift({ date: now.toISOString(), topic, type, total, correct });
      state.history.length = Math.min(state.history.length, HISTORY_LIMIT);
      save();
    },
    /** Karteikasten des Vokabeltrainers: { wortId: { box, due } }. */
    get cards() {
      return state.cards;
    },
    saveCard(id, card) {
      state.cards[id] = card;
      save();
    },
    markRead(topicId) {
      if (state.read.includes(topicId)) return;
      state.read.push(topicId);
      save();
    },
    snapshot() {
      return structuredClone(state);
    },
    reset() {
      // Lektionen sind angelegtes Material, kein Fortschritt.
      state = { ...emptyState(), settings: state.settings, lessons: state.lessons };
      save();
    }
  };
}
