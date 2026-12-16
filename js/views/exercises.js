// Übersicht nach Übungsart: ein Tipp auf ein Thema startet sofort.
import { h, pageHead } from '../ui/dom.js';
import { TYPES, TOPICS, MIXED } from '../exercises/catalog.js';
import { tenseSetting, declensionSetting } from './settings.js';

export function render({ data, store }) {
  return h(
    'div',
    {},
    pageHead('Übungen', 'Übungsart aussuchen und ein Thema antippen – die Runde startet sofort.'),
    h(
      'details',
      { class: 'advanced' },
      h('summary', {}, 'Zeitformen und Deklinationen wählen'),
      tenseSetting(data, store),
      declensionSetting(store)
    ),
    Object.entries(TYPES).map(([id, type]) =>
      h(
        'section',
        { class: 'card section', id: `art-${id}` },
        h('h2', {}, type.name),
        h('p', {}, type.hint),
        h(
          'div',
          { class: 'chips' },
          TOPICS.filter((t) => t.types.includes(id)).map((t) =>
            h('a', { class: 'chip', href: `#/uebung?thema=${t.id}&art=${id}&n=${type.count}` }, t.title)
          )
        )
      )
    ),
    h('p', {}, h('a', { class: 'button primary', href: `#/unterricht?art=${MIXED.id}` }, 'Gemischte Runde zusammenstellen'))
  );
}
