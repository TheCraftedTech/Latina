// Die wenigen Einstellungen, die eine Lehrkraft wirklich braucht.
import { h, chipGroup } from '../ui/dom.js';
import { DECLENSION_OPTIONS } from '../exercises/generators/nominal.js';

export function tenseSetting(data, store) {
  return h(
    'fieldset',
    { class: 'step' },
    h('legend', {}, 'Zeitformen'),
    chipGroup({
      label: 'Zeitformen',
      multiple: true,
      options: data.paradigms.tenses.map((t) => ({ value: t.id, label: t.name })),
      selected: store.settings.tenses,
      onChange: (tenses) => store.updateSettings({ tenses })
    })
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
    })
  );
}
