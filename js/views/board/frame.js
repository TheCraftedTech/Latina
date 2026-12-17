// Gemeinsamer Rahmen der Spiele und Tafelaktionen.
import { h } from '../../ui/dom.js';
import { pageHead } from '../../ui/page.js';

export function frame(title, ...content) {
  return h(
    'div',
    { class: 'game' },
    h('p', { class: 'game-back' }, h('a', { href: '#/spiele' }, 'Alle Spiele')),
    pageHead(title),
    content
  );
}

/** Während des Spiels verschwinden Kopf- und Fußzeile, damit alles auf die Tafel passt. */
export const playing = (on) => document.body.classList.toggle('in-session', on);
