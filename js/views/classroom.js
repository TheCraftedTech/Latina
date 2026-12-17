// Unterricht: Thema, Übungsart, Anzahl – Start. Alles vorausgewählt.
import { h, clear, chipGroup } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { icon } from '../ui/icons.js';
import { TOPICS, TYPES, MIXED, COUNTS, defaultCount, typeName, topicName } from '../exercises/catalog.js';
import { resolveSelection } from '../exercises/session.js';
import { lessonNotice } from '../ui/lesson-notice.js';
import { tenseSetting, declensionSetting, wordsetSetting, displaySettings } from './settings.js';

export function render({ data, store, navigate }, { query }) {
  const initial = resolveSelection(query.get('thema'), query.get('art') ?? MIXED.id);
  const state = { topic: initial.topic.id, type: initial.type, count: null };
  const count = () => state.count ?? defaultCount(state.type);

  const typeField = h('div');
  const countField = h('div');
  const summary = h('p', { 'aria-live': 'polite' });

  function drawTypes() {
    const { topic, type } = resolveSelection(state.topic, state.type);
    state.type = type;
    const options = [MIXED.id, ...topic.types].map((id) => ({ value: id, label: typeName(id) }));
    clear(
      typeField,
      chipGroup({
        label: 'Übungsart',
        options,
        selected: state.type,
        onChange: (value) => {
          state.type = value;
          drawCount();
        }
      }),
      h('p', { class: 'hint' }, state.type === MIXED.id ? MIXED.hint : TYPES[state.type].hint)
    );
  }

  function drawCount() {
    const { type } = state;
    typeField.querySelector('.hint').textContent = type === MIXED.id ? MIXED.hint : TYPES[type].hint;
    clear(
      countField,
      chipGroup({
        label: 'Anzahl der Fragen',
        options: COUNTS.map((n) => ({ value: String(n), label: String(n) })),
        selected: String(count()),
        onChange: (value) => {
          state.count = Number(value);
          drawSummary();
        }
      })
    );
    drawSummary();
  }

  function drawSummary() {
    summary.textContent = `${topicName(state.topic)} · ${typeName(state.type)} · ${count()} Fragen`;
  }

  const topicField = chipGroup({
    label: 'Thema',
    className: 'topic-grid',
    options: TOPICS.map((t) => ({ value: t.id, label: t.title })),
    selected: state.topic,
    onChange: (value) => {
      state.topic = value;
      drawTypes();
      drawCount();
    }
  });

  drawTypes();
  drawCount();

  const step = (title, content) => h('fieldset', { class: 'step' }, h('legend', {}, title), content);

  return h(
    'div',
    {},
    pageHead('Unterricht', 'Gemeinsam an der Tafel üben – in drei Schritten.'),
    lessonNotice(data, store),
    step('1. Thema', topicField),
    step('2. Übungsart', typeField),
    step('3. Anzahl der Fragen', countField),
    h(
      'details',
      { class: 'advanced' },
      h('summary', {}, 'Weitere Einstellungen'),
      tenseSetting(data, store),
      declensionSetting(store),
      wordsetSetting(data, store),
      displaySettings(store)
    ),
    h(
      'div',
      { class: 'start-bar' },
      h(
        'button',
        {
          type: 'button',
          class: 'button primary big',
          id: 'start-session',
          onclick: () => navigate(`#/uebung?thema=${state.topic}&art=${state.type}&n=${count()}`)
        },
        icon('play'),
        'Übung starten'
      ),
      summary
    )
  );
}
