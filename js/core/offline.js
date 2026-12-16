// Offline-Speicher: Service Worker ein- und ausschalten, Status anzeigen, neue Versionen melden.
// Die Wahl steht in localStorage; ohne Eintrag ist das Speichern eingeschaltet.
import { h } from '../ui/dom.js';

export const PREFERENCE_KEY = 'latina.offline';
const CACHE_PREFIX = 'latina-';
const SCRIPT = 'service-worker.js';

export const isSupported = () => 'serviceWorker' in navigator && 'caches' in window;

export function isEnabled() {
  try {
    return localStorage.getItem(PREFERENCE_KEY) !== 'off';
  } catch {
    return true;
  }
}

function remember(enabled) {
  try {
    localStorage.setItem(PREFERENCE_KEY, enabled ? 'on' : 'off');
  } catch {
    // Privater Modus: die Wahl gilt dann nur bis zum Neuladen.
  }
}

const listeners = new Set();
/** Meldet Änderungen am Zustand; gibt eine Funktion zum Abmelden zurück. */
export function onChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
const changed = () => listeners.forEach((listener) => listener());

function updateToast(worker) {
  if (document.querySelector('.update-toast')) return;
  const toast = h(
    'div',
    { class: 'toast update-toast', role: 'status' },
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

function watch(registration) {
  if (registration.waiting && navigator.serviceWorker.controller) updateToast(registration.waiting);
  registration.addEventListener('updatefound', () => {
    const worker = registration.installing;
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) updateToast(worker);
      changed();
    });
  });
}

/** Nur die eigene Anmeldung: unter github.io liegen oft mehrere Projekte auf derselben Adresse. */
const ownRegistration = () => navigator.serviceWorker.getRegistration(new URL('./', document.baseURI).href);
const ownCaches = async () => (await caches.keys()).filter((key) => key.startsWith(CACHE_PREFIX));

export async function enable() {
  remember(true);
  const registration = await navigator.serviceWorker.register(SCRIPT);
  // Manche Testumgebungen sperren Service Worker und liefern dann nichts zurück.
  if (registration) watch(registration);
  changed();
}

export async function disable() {
  remember(false);
  const registration = await ownRegistration();
  if (registration?.scope === new URL('./', document.baseURI).href) await registration.unregister();
  await Promise.all((await ownCaches()).map((key) => caches.delete(key)));
  changed();
}

/** Sucht nach einer neuen Version; true, wenn eine geladen wird. */
export async function checkForUpdate() {
  const registration = await ownRegistration();
  if (!registration) return false;
  await registration.update();
  return Boolean(registration.installing || registration.waiting);
}

/** { supported, enabled, ready, files, version } für die Einstellungsseite. */
export async function offlineStatus() {
  const status = { supported: isSupported(), enabled: isEnabled(), ready: false, files: 0, version: null };
  if (!status.supported) return status;
  const [name] = await ownCaches();
  if (!name) return status;
  status.version = name.slice(CACHE_PREFIX.length);
  status.files = (await (await caches.open(name)).keys()).length;
  status.ready = Boolean((await ownRegistration())?.active) && status.files > 0;
  return status;
}

export function initOffline(statusElement) {
  let ready = false;
  const show = () => {
    statusElement.dataset.online = String(navigator.onLine);
    const text = !navigator.onLine ? 'Offline' : !isEnabled() ? 'Offline-Speicher aus' : ready ? 'Offline bereit' : 'Online';
    statusElement.textContent = text;
  };
  const refresh = async () => {
    ready = (await offlineStatus()).ready;
    show();
  };
  window.addEventListener('online', show);
  window.addEventListener('offline', show);
  onChange(refresh);
  show();

  if (!isSupported()) return;
  navigator.serviceWorker.ready.then(refresh);
  if (isEnabled()) enable().catch((error) => console.warn('Offline-Modus nicht verfügbar:', error));
  else disable().catch((error) => console.warn('Offline-Speicher nicht gelöscht:', error));
}
