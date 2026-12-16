// Schalter für den Offline-Speicher auf der Hilfeseite.
import { h, clear } from '../ui/dom.js';
import { enable, disable, offlineStatus, onChange, checkForUpdate, isSupported } from '../core/offline.js';

export function offlinePanel() {
  const facts = h('dl', { class: 'offline-facts' });
  const message = h('p', { class: 'hint', role: 'status' });
  const toggle = h('input', {
    type: 'checkbox',
    id: 'offline-toggle',
    role: 'switch',
    disabled: !isSupported(),
    onchange: async () => {
      toggle.disabled = true;
      try {
        if (toggle.checked) {
          message.textContent = 'Dateien werden gespeichert …';
          await enable();
        } else {
          await disable();
          message.textContent = 'Der Offline-Speicher ist gelöscht. Deine Ergebnisse und Einstellungen bleiben.';
        }
      } catch (error) {
        console.warn(error);
        message.textContent = 'Das hat nicht geklappt. Prüfe die Internetverbindung und lade die Seite neu.';
      }
      toggle.disabled = false;
    }
  });
  const update = h(
    'button',
    {
      type: 'button',
      class: 'button',
      onclick: async () => {
        message.textContent = 'Suche nach einer neuen Version …';
        try {
          message.textContent = (await checkForUpdate()) ? 'Eine neue Version wird geladen.' : 'Du hast die neueste Version.';
        } catch {
          message.textContent = 'Ohne Internet lässt sich nicht nach Updates suchen.';
        }
      }
    },
    'Nach neuer Version suchen'
  );

  let filled = false;
  const show = async () => {
    const status = await offlineStatus();
    // Seite inzwischen verlassen: nicht mehr zuhören.
    if (filled && !facts.isConnected) return stop();
    filled = true;
    toggle.checked = status.supported && status.enabled;
    update.hidden = !status.ready;
    if (!status.supported) message.textContent = 'Dieser Browser kann nichts offline speichern (z. B. im privaten Modus).';
    else if (status.ready && message.textContent.endsWith('…')) message.textContent = '';
    clear(
      facts,
      h('dt', {}, 'Stand'),
      h('dd', { id: 'offline-state' }, !status.enabled ? 'ausgeschaltet' : status.ready ? 'vollständig gespeichert' : 'noch nicht gespeichert'),
      status.files ? [h('dt', {}, 'Dateien'), h('dd', {}, String(status.files)), h('dt', {}, 'Version'), h('dd', {}, status.version)] : null
    );
    return undefined;
  };
  const stop = onChange(show);
  show();
  if (isSupported()) navigator.serviceWorker.ready.then(show);

  return h(
    'div',
    {},
    h('label', { class: 'switch' }, toggle, 'Auf diesem Gerät offline speichern'),
    h('p', {}, 'Eingeschaltet funktionieren Grammatik, Wörter, Übungen, Spiele, Arbeitsblätter und die fertigen PDFs auch ohne Verbindung. Beim Ausschalten werden die gespeicherten Dateien wieder gelöscht.'),
    facts,
    update,
    message
  );
}
