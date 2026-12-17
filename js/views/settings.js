// Die wenigen Einstellungen, die eine Lehrkraft wirklich braucht.
import { h, chipGroup } from '../ui/dom.js';
import { DECLENSION_OPTIONS } from '../exercises/generators/nominal.js';

const VOICES = [{ value: 'act', label: 'Aktiv' }, { value: 'pass', label: 'Passiv' }];
const MOODS = [{ value: 'ind', label: 'Indikativ' }, { value: 'sub', label: 'Konjunktiv' }];

/** Zeiten, dazu Aktiv/Passiv und Modus der Verbaufgaben. */
export function tenseSetting(data, store) {
  const chips = (label, key, options) =>
    chipGroup({
      label,
      multiple: true,
      options,
      selected: store.settings[key],
      onChange: (values) => store.updateSettings({ [key]: values })
    });
  return h(
    'fieldset',
    { class: 'step' },
    h('legend', {}, 'Zeitformen'),
    chips('Zeitformen', 'tenses', data.paradigms.tenses.map((t) => ({ value: t.id, label: t.name }))),
    h('div', { class: 'verb-options' }, chips('Aktiv oder Passiv', 'voices', VOICES), chips('Modus', 'moods', MOODS))
  );
}

export function declensionSetting(store) {
  return h(
    'fieldset',
    { class: 'step' },
    h('legend', {}, 'Deklinationen'),
    chipGroup({
      label: 'Deklinationen',
      multiple: true,
      options: DECLENSION_OPTIONS,
      selected: store.settings.declensions,
      onChange: (declensions) => store.updateSettings({ declensions })
    })
  );
}

export function wordsetSetting(data, store) {
  const count = (keys) => keys.reduce((sum, key) => sum + data[key].length, 0);
  const basis = count(['nouns', 'verbs', 'adjectives']);
  return h(
    'fieldset',
    { class: 'step' },
    h('legend', {}, 'Wortschatz'),
    chipGroup({
      label: 'Wortschatz',
      options: [
        { value: 'basis', label: `Grundwortschatz (${basis} Wörter)` },
        { value: 'gross', label: `Groß (${basis + count(['nounsExtra', 'verbsExtra', 'adjectivesExtra'])} Wörter)` }
      ],
      selected: store.settings.wordset,
      onChange: (wordset) => store.updateSettings({ wordset })
    })
  );
}

function checkbox(label, checked, onchange) {
  const input = h('input', { type: 'checkbox', checked, onchange: () => onchange(input.checked) });
  return h('label', { class: 'check' }, input, label);
}

export function displaySettings(store) {
  return h(
    'div',
    { class: 'button-row', style: 'gap: var(--space-4)' },
    checkbox('Nach richtiger Antwort automatisch weiter', store.settings.autoAdvance, (autoAdvance) =>
      store.updateSettings({ autoAdvance })
    ),
    checkbox('Große Schrift für die Tafel', store.settings.largeText, (largeText) => {
      store.updateSettings({ largeText });
      document.documentElement.classList.toggle('large-text', largeText);
    }),
    checkbox('Längenzeichen (ā, ē, ī) anzeigen', store.settings.macrons, (macrons) => {
      store.updateSettings({ macrons });
      // Alle Formen werden beim Start gebildet, darum einmal neu laden.
      location.reload();
    })
  );
}
