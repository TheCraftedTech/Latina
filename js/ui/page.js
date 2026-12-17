// Seitenkopf mit kleinem Teilen-Symbol neben dem Titel.
import { h } from './dom.js';
import { icon } from './icons.js';

/** Älterer Weg über eine Textauswahl; geht auch ohne „https“, etwa im Schulnetz über die IP-Adresse. */
function copySelection(text) {
  const focused = document.activeElement;
  const field = h('textarea', { 'aria-hidden': 'true', style: 'position: fixed; top: 0; left: 0; opacity: 0; font-size: 16px' });
  field.value = text;
  // Nur lesen: So öffnet sich auf iPad und iPhone keine Tastatur.
  field.readOnly = true;
  document.body.append(field);
  field.focus({ preventScroll: true });
  field.select();
  field.setSelectionRange(0, text.length);
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    // Dann zeigt die Meldung den Link zum Abschreiben.
  }
  field.remove();
  focused?.focus({ preventScroll: true });
  return copied;
}

async function copy(text) {
  // Die Zwischenablage-Schnittstelle gibt es nur über „https“ und auf „localhost“.
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Gesperrt: noch den zweiten Weg versuchen.
    }
  }
  return copySelection(text);
}

function notify(message) {
  document.querySelector('.share-toast')?.remove();
  const toast = h('div', { class: 'toast share-toast', role: 'status' }, message);
  document.body.append(toast);
  setTimeout(() => toast.remove(), 3000);
}

async function copyLink() {
  const url = location.href;
  notify((await copy(url)) ? 'Link kopiert.' : `Link zum Kopieren: ${url}`);
}

/** Öffnet das Teilen-Menü des Geräts (z. B. auf iPad, iPhone und Mac). */
function openShareMenu() {
  navigator.share({ title: document.title, url: location.href }).catch((error) => {
    if (error.name !== 'AbortError') copyLink();
  });
}

const iconButton = (name, label, onclick) =>
  h('button', { type: 'button', class: 'share-icon', 'aria-label': label, title: label, onclick }, icon(name));

export const shareActions = () =>
  h(
    'span',
    { class: 'share-actions' },
    iconButton('copy', 'Link kopieren', copyLink),
    navigator.share ? iconButton('share', 'Teilen', openShareMenu) : null
  );

export const pageTitle = (title) => h('div', { class: 'title-row' }, h('h1', {}, title), shareActions());

export const pageHead = (title, intro) =>
  h('header', { class: 'page-head' }, pageTitle(title), intro ? h('p', {}, intro) : null);
