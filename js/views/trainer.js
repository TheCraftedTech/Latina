// Vokabeltrainer mit Karteikasten (Leitner). Stand nur auf diesem Gerät.
import { h, clear, chipGroup } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { cardsView } from '../print/cards.js';
import { testView } from '../print/vocab-test.js';
import { loadDictionary } from '../grammar/dictionary.js';
import { pickCards, rate, boxCounts, BOXES } from '../games/leitner.js';
import { parseList, resolveList, lessonCards, MAX_WORDS } from '../core/lesson.js';

const PACK = 50;
const ROUND = 15;

const DIRECTIONS = [{ value: 'la', label: 'Latein → Deutsch' }, { value: 'de', label: 'Deutsch → Latein' }];
const SETS = [
  { value: 'frequent', label: 'Häufigste Wörter' },
  { value: 'kind', label: 'Nach Wortart' },
  { value: 'own', label: 'Eigene Liste' }
];
const KINDS = ['Verb', 'Nomen', 'Adjektiv', 'Adverb', 'Konjunktion / Subjunktion', 'Präposition', 'Pronomen'];

function cardsFor(entries, state) {
  const ranked = entries.filter((e) => e.r).sort((a, b) => a.r - b.r);
  if (state.set === 'kind') return ranked.filter((e) => e.k === state.kind).concat(entries.filter((e) => !e.r && e.k === state.kind));
  return ranked.slice(state.pack * PACK, state.pack * PACK + PACK);
}

function trainer(data, store, entries) {
  const saved = store.settings.trainer ?? {};
  const state = { set: 'frequent', kind: 'Verb', pack: 0, direction: 'la', list: '', ...saved };
  const stage = h('div', { class: 'trainer-stage' });
  const options = h('div', { class: 'trainer-options' });
  let keyHandler = null;

  const remember = () => store.updateSettings({ trainer: { ...state } });

  // Die eigene Liste wird erst nachgeschlagen; nur die neueste Antwort zählt.
  let request = 0;

  function overview() {
    keyHandler = null;
    const current = (request += 1);
    if (state.set !== 'own') return show({ cards: cardsFor(entries, state), unknown: [], untranslated: [] });
    return resolveList(data, parseList(state.list)).then((words) => {
      if (current === request) show(lessonCards(words));
    });
  }

  function show({ cards, unknown, untranslated }) {
    const counts = boxCounts(cards.map((c) => c.id), store.cards);
    clear(
      stage,
      cards.length
        ? [
            h(
              'ol',
              { class: 'boxes', 'aria-label': 'Karteikasten' },
              counts.map((count, box) =>
                h('li', { class: box === BOXES ? 'leitner-box done' : 'leitner-box' }, h('strong', {}, String(count)), h('span', {}, box ? `Fach ${box}` : 'neu'))
              )
            ),
            h(
              'div',
              { class: 'button-row' },
              h('button', { type: 'button', class: 'button primary big', id: 'trainer-start', onclick: () => round(cards) }, `${Math.min(ROUND, cards.length)} Karten üben`),
              h('button', { type: 'button', class: 'button big', id: 'trainer-print', onclick: () => printable(cards, cardsView) }, 'Kärtchen drucken'),
              h('button', { type: 'button', class: 'button big', id: 'trainer-test', onclick: () => printable(cards, testView) }, 'Vokabeltest')
            )
          ]
        : h('p', { class: 'hint' }, state.set === 'own' ? 'Trage oben die Vokabeln ein, je Zeile ein Wort (Grundform, z. B. „porta“). Eigene Bedeutung: „porta = die Tür“.' : 'Keine Wörter in dieser Auswahl.'),
      unknown.length ? h('p', { class: 'hint' }, `Nicht im Wörterbuch: ${unknown.join(', ')}`) : null,
      untranslated.length ? h('p', { class: 'hint' }, `Ohne deutsche Bedeutung (mit „= …“ ergänzen): ${untranslated.join(', ')}`) : null
    );
  }

  function printable(cards, printView) {
    keyHandler = null;
    // Eine ganze Wortart wäre ein Stapel Papier: höchstens so viele wie eine Lektion.
    const chosen = cards.slice(0, MAX_WORDS);
    options.hidden = true;
    clear(
      stage,
      cards.length > chosen.length ? h('p', { class: 'hint no-print' }, `Die ersten ${MAX_WORDS} von ${cards.length} Wörtern.`) : null,
      printView(chosen, {
        title: state.set === 'own' ? 'Eigene Liste' : state.set === 'kind' ? state.kind : `Häufigste Wörter, Paket ${state.pack + 1}`,
        onBack: () => {
          options.hidden = false;
          overview();
        }
      })
    );
  }

  function round(cards) {
    const byIdMap = new Map(cards.map((c) => [c.id, c]));
    const queue = pickCards([...byIdMap.keys()], store.cards, { limit: ROUND }).map((id) => byIdMap.get(id));
    const total = queue.length;
    const done = new Set();
    let known = 0;
    const repeated = new Set();

    function next() {
      if (!queue.length) {
        clear(
          stage,
          h('p', { class: 'trainer-result' }, `${known} von ${total} beim ersten Mal gewusst.`),
          h('div', { class: 'button-row' }, h('button', { type: 'button', class: 'button primary', onclick: overview }, 'Zurück zum Karteikasten'))
        );
        keyHandler = null;
        return;
      }
      const entry = queue[0];
      const front = state.direction === 'la' ? h('p', { class: 'card-front latin', lang: 'la' }, entry.la) : h('p', { class: 'card-front' }, entry.de);
      const back = h(
        'div',
        { class: 'card-back', hidden: true },
        state.direction === 'la' ? h('p', {}, entry.de) : h('p', { class: 'latin', lang: 'la' }, entry.la),
        h('p', { class: 'card-kind' }, entry.k)
      );
      const reveal = h('button', { type: 'button', class: 'button primary big', onclick: flip }, 'Aufdecken');
      const rating = h(
        'div',
        { class: 'button-row card-rating', hidden: true },
        h('button', { type: 'button', class: 'button big', 'data-rate': 'no', onclick: () => answer(false) }, 'Noch nicht'),
        h('button', { type: 'button', class: 'button primary big', 'data-rate': 'yes', onclick: () => answer(true) }, 'Gewusst')
      );
      function flip() {
        back.hidden = false;
        rating.hidden = false;
        reveal.hidden = true;
        rating.lastChild.focus({ preventScroll: true });
      }
      function answer(ok) {
        store.saveCard(entry.id, rate(store.cards[entry.id], ok));
        queue.shift();
        if (ok) {
          if (!repeated.has(entry.id)) known += 1;
          done.add(entry.id);
        } else {
          repeated.add(entry.id);
          queue.splice(Math.min(3, queue.length), 0, entry);
        }
        next();
      }
      keyHandler = (event) => {
        if (back.hidden && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          flip();
        } else if (!back.hidden && (event.key === '1' || event.key === '2')) answer(event.key === '2');
      };
      clear(
        stage,
        h('p', { class: 'trainer-count', role: 'status' }, `${done.size} von ${total} geschafft`),
        h('div', { class: 'flashcard' }, front, back),
        reveal,
        rating,
        h('p', { class: 'hint' }, 'Tastatur: Enter deckt auf, 1 = noch nicht, 2 = gewusst.'),
        h('div', { class: 'button-row' }, h('button', { type: 'button', class: 'button quiet', onclick: overview }, 'Runde beenden'))
      );
      reveal.focus({ preventScroll: true });
    }
    next();
  }

  let typing = null;

  function buildOptions() {
    const ranked = entries.filter((e) => e.r).length;
    const packs = Math.ceil(ranked / PACK);
    const pack = h(
      'select',
      { id: 'trainer-pack', onchange: () => { state.pack = Number(pack.value); remember(); overview(); } },
      Array.from({ length: packs }, (_, i) => h('option', { value: String(i) }, `Rang ${i * PACK + 1} bis ${Math.min((i + 1) * PACK, ranked)}`))
    );
    pack.value = String(Math.min(state.pack, packs - 1));
    const kind = h(
      'select',
      { id: 'trainer-kind', onchange: () => { state.kind = kind.value; remember(); overview(); } },
      KINDS.map((k) => h('option', { value: k }, k))
    );
    kind.value = state.kind;
    const list = h('textarea', {
      id: 'trainer-list',
      rows: '5',
      placeholder: 'porta\namare\nrex',
      spellcheck: 'false',
      oninput: () => {
        state.list = list.value;
        remember();
        clearTimeout(typing);
        typing = setTimeout(overview, 250);
      }
    });
    list.value = state.list;

    const detail =
      state.set === 'frequent'
        ? h('label', { class: 'field' }, h('span', {}, 'Paket'), pack)
        : state.set === 'kind'
          ? h('label', { class: 'field' }, h('span', {}, 'Wortart'), kind)
          : h('label', { class: 'field trainer-list' }, h('span', {}, 'Vokabeln eurer Lektion'), list);
    clear(
      options,
      h(
        'div',
        { class: 'form-row' },
        h('div', { class: 'field' }, h('span', {}, 'Wörter'), chipGroup({
          label: 'Wörter',
          options: SETS,
          selected: state.set,
          onChange: (value) => { state.set = value; remember(); buildOptions(); overview(); }
        })),
        h('div', { class: 'field' }, h('span', {}, 'Richtung'), chipGroup({
          label: 'Richtung',
          options: DIRECTIONS,
          selected: state.direction,
          onChange: (value) => { state.direction = value; remember(); overview(); }
        }))
      ),
      h('div', { class: 'form-row' }, detail)
    );
  }

  buildOptions();
  overview();

  const listener = (event) => {
    if (!stage.isConnected) return document.removeEventListener('keydown', listener);
    if (event.target.closest?.('input, textarea, select')) return undefined;
    // Enter und Leertaste lösen auf Knöpfen schon selbst einen Klick aus.
    if ((event.key === 'Enter' || event.key === ' ') && event.target.closest?.('button, a')) return undefined;
    return keyHandler?.(event);
  };
  document.addEventListener('keydown', listener);
  return [options, stage];
}

export function render({ data, store }, { tabs }) {
  const body = h('div', {}, h('p', { role: 'status' }, 'Wörterbuch wird geladen …'));
  loadDictionary().then(
    (dictionary) => clear(body, trainer(data, store, dictionary.entries)),
    (error) => {
      console.error(error);
      clear(body, h('p', { class: 'notice' }, 'Das Wörterbuch konnte nicht geladen werden. Lade die Seite neu.'));
    }
  );
  return h('div', {}, pageHead('Wörter', 'Vokabeln im Karteikasten: Was sitzt, kommt seltener dran.'), tabs, body);
}
