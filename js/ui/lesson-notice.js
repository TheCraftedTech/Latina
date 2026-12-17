// Hinweis auf den Übungsseiten: Gerade ist eine Lektion eingestellt.
import { h, clear } from './dom.js';
import { lessonCoverage } from '../core/data.js';

export function lessonNotice(data, store, onChange = () => {}) {
  const lesson = store.settings.lesson;
  if (!lesson?.words?.length) return null;
  const node = h('div', { class: 'notice lesson-notice no-print' });
  clear(
    node,
    h(
      'p',
      {},
      h('strong', {}, `Lektion „${lesson.name}“ ist aktiv. `),
      `Das Thema „Vokabeln“ fragt ihre Wörter ab. In den Formenübungen kommen ${lessonCoverage(data, lesson.words)} von ${lesson.words.length} vor; wo es für eine Wortart zu wenige sind, helfen die üblichen aus.`
    ),
    h(
      'button',
      {
        type: 'button',
        class: 'button',
        onclick: () => {
          store.updateSettings({ lesson: null });
          node.remove();
          onChange();
        }
      },
      'Lektion aufheben'
    )
  );
  return node;
}
