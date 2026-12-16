// Service Worker anmelden, Online-Status anzeigen, auf neue Versionen hinweisen.
import { h } from '../ui/dom.js';

function updateToast(worker) {
  if (document.querySelector('.toast')) return;
  const toast = h(
    'div',
    { class: 'toast', role: 'status' },
    'Neue Version von Latina ist bereit.',
    h('button', {
      type: 'button',
      class: 'button',
      onclick: () => {
        // Erst auf Wunsch wechseln, damit keine laufende Stunde unterbrochen wird.
        navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
        worker.postMessage({ type: 'SKIP_WAITING' });
      }
    }, 'Aktualisieren'),
    h('button', { type: 'button', class: 'button', onclick: () => toast.remove() }, 'Später')
  );
  document.body.append(toast);
}

export function initOffline(statusElement) {
  let ready = false;
  const show = () => {
    statusElement.dataset.online = String(navigator.onLine);
    const text = !navigator.onLine ? 'Offline' : ready ? 'Offline bereit' : 'Online';
    statusElement.textContent = text;
  };
  window.addEventListener('online', show);
  window.addEventListener('offline', show);
  show();

  if (!('serviceWorker' in navigator)) return;

  navigator.serviceWorker
    .register('service-worker.js')
    .then((registration) => {
      if (!registration) return;
      if (registration.waiting && navigator.serviceWorker.controller) updateToast(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) updateToast(worker);
        });
      });
    })
    .catch((error) => console.warn('Offline-Modus nicht verfügbar:', error));

  navigator.serviceWorker.ready.then(() => {
    ready = true;
    show();
  });
}
