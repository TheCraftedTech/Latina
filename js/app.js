// Einstieg: Daten laden, Navigation und Routing.
import { loadData } from './core/data.js';
import { createStore } from './core/storage.js';
import { setMacrons } from './core/macrons.js';
import { initOffline } from './core/offline.js';
import { h, clear } from './ui/dom.js';
import * as home from './views/home.js';
import * as grammar from './views/grammar.js';
import * as exercises from './views/exercises.js';
import * as classroom from './views/classroom.js';
import * as session from './views/session.js';
import * as games from './views/games.js';
import * as worksheets from './views/worksheets.js';
import * as progress from './views/progress.js';
import * as help from './views/help.js';
import * as words from './views/words.js';
import * as privacy from './views/privacy.js';

const ROUTES = {
  '': [home, 'Latein-Grammatik für den Unterricht'],
  grammatik: [grammar, 'Grammatik'],
  uebungen: [exercises, 'Übungen'],
  woerter: [words, 'Wörter'],
  unterricht: [classroom, 'Unterricht'],
  uebung: [session, 'Übung'],
  spiele: [games, 'Lernspiele'],
  arbeitsblaetter: [worksheets, 'Arbeitsblätter'],
  fortschritt: [progress, 'Fortschritt'],
  hilfe: [help, 'Hilfe'],
  datenschutz: [privacy, 'Datenschutz']
};

const main = document.getElementById('main');
const nav = document.getElementById('main-nav');
const menuButton = document.getElementById('menu-button');

export function parseHash(hash) {
  const [path, search = ''] = hash.replace(/^#\/?/, '').split('?');
  const [route = '', ...args] = path.split('/').filter(Boolean);
  return { route, args, query: new URLSearchParams(search) };
}

function safeStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function setMenu(open) {
  nav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
}

async function start() {
  // Browser ohne Seitenränder-Text (@page) bekommen den Druckvermerk als Element.
  if (!('CSSMarginRule' in window)) document.documentElement.classList.add('no-margin-boxes');
  initOffline(document.getElementById('net-status'));
  const store = createStore(safeStorage());
  document.documentElement.classList.toggle('large-text', store.settings.largeText);
  // Vor dem Laden: danach richten sich Daten und Formenregeln.
  setMacrons(store.settings.macrons);

  let data;
  try {
    data = await loadData();
  } catch (error) {
    console.error(error);
    clear(
      main,
      h('div', { class: 'notice' },
        h('h1', {}, 'Die Grammatikdaten konnten nicht geladen werden'),
        h('p', {}, 'Prüfe die Internetverbindung und lade die Seite neu. Wichtig: Latina muss über einen Webserver geöffnet werden, nicht direkt als Datei.'),
        h('button', { class: 'button primary', type: 'button', onclick: () => location.reload() }, 'Neu laden'))
    );
    return;
  }

  let cleanup = null;
  const ctx = {
    data,
    store,
    navigate(hash) {
      if (location.hash === hash) show();
      else location.hash = hash;
    }
  };

  function show({ focus = true } = {}) {
    const { route, args, query } = parseHash(location.hash);
    const [view, title] = ROUTES[route] ?? ROUTES[''];
    cleanup?.();
    cleanup = null;

    let result;
    try {
      result = view.render(ctx, { args, query });
    } catch (error) {
      console.error(error);
      result = h('div', { class: 'notice' },
        h('h1', {}, 'Diese Seite konnte nicht angezeigt werden'),
        h('p', {}, 'Geh zurück zur Startseite und versuche es noch einmal.'),
        h('a', { class: 'button', href: '#/' }, 'Zur Startseite'));
    }
    if (result instanceof Node) clear(main, result);
    else {
      clear(main, result.node);
      cleanup = result.cleanup;
    }

    document.title = `${title} – Latina`;
    const active = route === 'uebung' ? 'unterricht' : ROUTES[route] ? route : '';
    for (const link of nav.querySelectorAll('a')) {
      if (link.dataset.route === active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    setMenu(false);
    window.scrollTo(0, 0);
    if (focus) main.focus({ preventScroll: true });
  }

  menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.getElementById('skip').addEventListener('click', (event) => {
    event.preventDefault();
    main.focus();
  });
  window.addEventListener('hashchange', () => show());
  show({ focus: false });
  document.documentElement.dataset.ready = 'true';
}

start();
