// Teilen-Menü: Link kopieren, System-Teilen, E-Mail, QR-Code und „Als App installieren“.
import '../vendor/qr.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';

const NS = 'http://www.w3.org/2000/svg';

export function qrSvg(text) {
  const { d, size } = globalThis.TCTQR.path(globalThis.TCTQR.matrix(text, 'M'));
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('class', 'qr');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'QR-Code zum Link');
  svg.setAttribute('shape-rendering', 'crispEdges');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Ohne Zwischenablage-Recht (z. B. in manchen Tafel-Browsern): über ein Textfeld kopieren.
    const field = h('textarea', { class: 'visually-hidden' });
    field.value = text;
    (document.querySelector('dialog[open]') ?? document.body).append(field);
    field.select();
    const ok = document.execCommand('copy');
    field.remove();
    return ok;
  }
}

let installEvent = null;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installEvent = event;
});
window.addEventListener('appinstalled', () => { installEvent = null; });

export function openShareDialog() {
  const url = location.href;
  const title = document.title;
  const status = h('p', { class: 'share-status', role: 'status' });
  const field = h('input', { type: 'text', readonly: true, value: url, 'aria-label': 'Link', onfocus: () => field.select() });

  const dialog = h('dialog', { class: 'share', 'aria-labelledby': 'share-title' });
  const close = () => dialog.close();

  clear(
    dialog,
    h(
      'div',
      { class: 'share-head' },
      h('h2', { id: 'share-title' }, 'Diese Seite teilen'),
      h('button', { type: 'button', class: 'button quiet', onclick: close }, icon('cross'), 'Schließen')
    ),
    h('p', {}, 'Die Klasse kann den Code direkt von der Tafel abscannen.'),
    h('div', { class: 'share-qr' }, qrSvg(url)),
    h('div', { class: 'share-link' }, field,
      h('button', {
        type: 'button',
        class: 'button primary',
        onclick: async () => {
          status.textContent = (await copy(url)) ? 'Link kopiert.' : 'Kopieren nicht möglich – bitte den Link markieren.';
        }
      }, 'Link kopieren')),
    h(
      'div',
      { class: 'button-row' },
      navigator.share
        ? h('button', { type: 'button', class: 'button', onclick: () => navigator.share({ title, url }).catch(() => {}) }, icon('share'), 'Teilen …')
        : null,
      h('a', { class: 'button', href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}` }, 'Per E-Mail'),
      installEvent
        ? h('button', {
            type: 'button',
            class: 'button',
            onclick: async (event) => {
              const prompt = installEvent;
              installEvent = null;
              event.currentTarget.remove();
              await prompt.prompt();
            }
          }, icon('download'), 'Als App installieren')
        : null
    ),
    status
  );

  dialog.addEventListener('close', () => dialog.remove());
  // Antippen neben dem Fenster schließt es.
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  document.body.append(dialog);
  dialog.showModal();
}
