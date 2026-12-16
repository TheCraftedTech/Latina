import { h, clear, chipGroup } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { byId } from '../core/data.js';
import { conjugate, germanForm, infinitive } from '../grammar/verbs.js';

const SEGMENT_NAMES = { stem: 'Stamm', vowel: 'Vokal', sign: 'Zeitzeichen', ending: 'Endung' };

const AREAS = [
  ['grammatik', 'grammar', 'Grammatik', 'Erklärungen, Tabellen und Merksätze'],
  ['uebungen', 'exercise', 'Übungen', 'Sieben Übungsarten zum direkten Loslegen'],
  ['spiele', 'games', 'Lernspiele', 'Tauziehen, Paare finden, Formenwürfel'],
  ['unterricht', 'classroom', 'Unterricht', 'Gemeinsam an der Tafel üben'],
  ['arbeitsblaetter', 'worksheet', 'Arbeitsblätter', 'Drucken oder als PDF speichern'],
  ['fortschritt', 'progress', 'Fortschritt', 'Was auf diesem Gerät schon geübt wurde']
];

/** Zerlegt eine Verbform in ihre Bausteine; Person und Zeit sind umschaltbar. */
function anatomy(data) {
  const state = { verb: 'amare', tense: 'imperfekt', person: 3 };
  const output = h('div', { 'aria-live': 'polite' });

  const update = () => {
    const verb = byId(data.verbs, state.verb);
    const form = conjugate(verb, data.paradigms, state.tense)[state.person];
    clear(
      output,
      h(
        'div',
        { class: 'anatomy-form', lang: 'la', 'aria-label': form.text },
        form.segments.map((s) =>
          h('span', { class: `anatomy-part seg-${s.kind}` }, s.text, h('small', { lang: 'de' }, SEGMENT_NAMES[s.kind]))
        )
      ),
      h('p', { class: 'anatomy-german' }, germanForm(verb, state.tense, state.person))
    );
  };
  update();

  const group = (key, label, options) =>
    chipGroup({
      label,
      options,
      selected: state[key],
      onChange: (value) => {
        state[key] = key === 'person' ? Number(value) : value;
        update();
      }
    });

  const persons = group(
    'person',
    'Person',
    data.paradigms.persons.map((p, i) => ({ value: String(i), label: p.pronoun }))
  );
  persons.children[state.person].setAttribute('aria-pressed', 'true');

  return h(
    'div',
    { class: 'tabula anatomy' },
    output,
    persons,
    h('div', { class: 'button-row', style: 'margin-top: var(--space-3); justify-content: space-between' },
      group('verb', 'Verb', ['amare', 'monere', 'regere', 'audire'].map((id) => ({
        value: id,
        label: infinitive(byId(data.verbs, id), data.paradigms)
      }))),
      group('tense', 'Zeit', data.paradigms.tenses.map((t) => ({ value: t.id, label: t.name })))
    )
  );
}

export function render({ data }) {
  return h(
    'div',
    {},
    h(
      'section',
      { class: 'hero' },
      h(
        'div',
        {},
        h('h1', {}, 'Latein gemeinsam an der Tafel'),
        h('p', {}, 'Thema wählen, Übung starten, zusammen lösen. Ohne Anmeldung und auch ohne Internet.'),
        h(
          'div',
          { class: 'button-row' },
          h('a', { class: 'button primary big', href: '#/unterricht' }, icon('play'), 'Übung starten'),
          h('a', { class: 'button big', href: '#/grammatik' }, 'Grammatik nachschlagen')
        )
      ),
      anatomy(data)
    ),
    h(
      'ul',
      { class: 'overview' },
      AREAS.map(([route, iconName, title, text]) =>
        h(
          'li',
          {},
          h('a', { class: 'link-card', href: `#/${route}` }, icon(iconName), h('div', {}, h('strong', {}, title), h('span', {}, text)))
        )
      )
    )
  );
}
