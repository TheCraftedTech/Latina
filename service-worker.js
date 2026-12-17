// Offline-Betrieb: Beim ersten Besuch wird die ganze Anwendung in den Cache gelegt.
// Die Liste zwischen den Markierungen schreibt tools/build_precache.py – nach jeder Änderung ausführen.

/* precache:start */
const VERSION = 'd07fa6f43e83';
const FILES = [
  "index.html",
  "offline.html",
  "manifest.webmanifest",
  "assets/brand/jakarta.woff2",
  "assets/brand/OFL-PlusJakartaSans.txt",
  "assets/brand/tct-logo.webp",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/favicon-32.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon.svg",
  "assets/icons/maskable-512.png",
  "assets/meander.svg",
  "assets/pdf/deklinationen-uebersicht.pdf",
  "assets/pdf/kasus-uebersicht.pdf",
  "assets/pdf/konjugationen-uebersicht.pdf",
  "assets/pdf/personalendungen-uebersicht.pdf",
  "assets/pdf/tabelle-amare.pdf",
  "assets/pdf/uebungsblatt-deklinationen.pdf",
  "assets/pdf/uebungsblatt-personalendungen.pdf",
  "css/base.css",
  "css/board.css",
  "css/brand.css",
  "css/components.css",
  "css/exercises.css",
  "css/layout.css",
  "css/print.css",
  "css/tokens.css",
  "js/app.js",
  "js/core/data.js",
  "js/core/lesson.js",
  "js/core/macrons.js",
  "js/core/offline.js",
  "js/core/random.js",
  "js/core/storage.js",
  "js/exercises/catalog.js",
  "js/exercises/generators/aci.js",
  "js/exercises/generators/constructions.js",
  "js/exercises/generators/irregular.js",
  "js/exercises/generators/nominal.js",
  "js/exercises/generators/participles.js",
  "js/exercises/generators/pronouns.js",
  "js/exercises/generators/questions.js",
  "js/exercises/generators/syntax.js",
  "js/exercises/generators/verbs.js",
  "js/exercises/generators/vocabulary.js",
  "js/exercises/helpers.js",
  "js/exercises/session.js",
  "js/exercises/ui/board.js",
  "js/exercises/ui/connect.js",
  "js/exercises/ui/render.js",
  "js/games/board.js",
  "js/games/leitner.js",
  "js/games/logic.js",
  "js/grammar/big-lexicon.js",
  "js/grammar/dictionary.js",
  "js/grammar/guess.js",
  "js/grammar/headword.js",
  "js/grammar/irregular.js",
  "js/grammar/lexicon.js",
  "js/grammar/morph/index.js",
  "js/grammar/morph/nominal.js",
  "js/grammar/morph/tables.js",
  "js/grammar/morph/verb.js",
  "js/grammar/nouns.js",
  "js/grammar/tables.js",
  "js/grammar/verbs.js",
  "js/print/cards.js",
  "js/print/sheet.js",
  "js/print/vocab-test.js",
  "js/ui/dom.js",
  "js/ui/icons.js",
  "js/ui/lesson-notice.js",
  "js/ui/page.js",
  "js/ui/table.js",
  "js/ui/topic-chips.js",
  "js/views/board/detective.js",
  "js/views/board/frame.js",
  "js/views/board/picker.js",
  "js/views/board/quizwall.js",
  "js/views/board/sorting.js",
  "js/views/classroom.js",
  "js/views/exercises.js",
  "js/views/games.js",
  "js/views/grammar.js",
  "js/views/help.js",
  "js/views/home.js",
  "js/views/irregular.js",
  "js/views/lesson.js",
  "js/views/offline-panel.js",
  "js/views/privacy.js",
  "js/views/progress.js",
  "js/views/session.js",
  "js/views/settings.js",
  "js/views/trainer.js",
  "js/views/words.js",
  "js/views/worksheets.js",
  "data/adjectives/adjectives-extra.json",
  "data/adjectives/adjectives.json",
  "data/dictionary/words.json",
  "data/exercises/aci.json",
  "data/exercises/participial.json",
  "data/exercises/pdfs.json",
  "data/exercises/questions.json",
  "data/exercises/relative.json",
  "data/exercises/sentences.json",
  "data/grammar/irregular.json",
  "data/grammar/topics.json",
  "data/lexicon/lexicon.txt",
  "data/LICENSE.md",
  "data/nouns/declensions.json",
  "data/nouns/nouns-extra.json",
  "data/nouns/nouns.json",
  "data/pronouns/pronouns.json",
  "data/verbs/deponents.json",
  "data/verbs/paradigms.json",
  "data/verbs/verbs-extra.json",
  "data/verbs/verbs.json",
  "data/vocabulary/words.json"
];
/* precache:end */

const CACHE_PREFIX = 'latina-';
const CACHE = CACHE_PREFIX + VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      // „reload“ umgeht den HTTP-Cache, damit keine alten Dateien in die neue Version geraten.
      cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

async function respond(request) {
  const cache = await caches.open(CACHE);
  const url = new URL(request.url);
  const isPage = request.mode === 'navigate';
  const cached = await cache.match(request, { ignoreSearch: isPage });
  if (cached) return cached;
  // „./“ und „index.html“ sind dieselbe Seite.
  if (isPage && url.pathname === new URL('./', self.registration.scope).pathname) {
    const index = await cache.match('index.html');
    if (index) return index;
  }
  try {
    return await fetch(request);
  } catch (error) {
    if (isPage) {
      const fallback = await cache.match('offline.html');
      if (fallback) return fallback;
    }
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(respond(request));
});
