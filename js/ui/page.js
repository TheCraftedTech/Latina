// Seitenkopf mit kleinem Teilen-Symbol neben dem Titel.
import { h } from './dom.js';
import { icon } from './icons.js';

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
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
