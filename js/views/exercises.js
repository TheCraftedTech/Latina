// Übersicht nach Übungsart: ein Tipp auf ein Thema startet sofort.
import { h } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { TYPES, TOPICS, MIXED } from '../exercises/catalog.js';
import { lessonNotice } from '../ui/lesson-notice.js';
import { tenseSetting, declensionSetting, wordsetSetting } from './settings.js';

export function render({ data, store }) {
  return h(
    'div',
    {},
    pageHead('Übungen', 'Übungsart antippen, Thema wählen – die Runde startet sofort.'),
    lessonNotice(data, store),
    h(
      'details',
      { class: 'advanced' },
      h('summary', {}, 'Zeitformen, Deklinationen und Wortschatz wählen'),
      tenseSetting(data, store),
      declensionSetting(store),
      wordsetSetting(data, store)
    ),
    h(
      'div',
      { class: 'type-list' },
      Object.entries(TYPES).map(([id, type]) =>
        h(
          'details',
          // Gleicher Name: Es ist immer nur eine Übungsart aufgeklappt.
          { id: `art-${id}`, name: 'uebungsart' },
          h('summary', {}, h('strong', {}, type.name), h('span', {}, type.hint)),
          h(
            'div',
            { class: 'chips' },
            TOPICS.filter((t) => t.types.includes(id)).map((t) =>
              h('a', { class: 'chip', href: `#/uebung?thema=${t.id}&art=${id}&n=${type.count}` }, t.title)
            )
          )
        )
      )
    ),
    h('p', {}, h('a', { class: 'button primary', href: `#/unterricht?art=${MIXED.id}` }, 'Gemischte Runde zusammenstellen'))
  );
}
