import { h, clear, chipGroup } from '../ui/dom.js';
import { shareActions } from '../ui/page.js';
import { icon } from '../ui/icons.js';
import { byId } from '../core/data.js';
import { conjugate, germanForm, BASIC_TENSES } from '../grammar/verbs.js';

const SEGMENT_NAMES = { stem: 'Stamm', vowel: 'Vokal', sign: 'Zeitzeichen', ending: 'Endung' };

const DIRECTORY = [
  ['Im Unterricht', [
    ['unterricht', 'Unterricht', 'Thema wählen und gemeinsam an der Tafel üben'],
    ['arbeitsblaetter', 'Arbeitsblätter', 'Drucken oder als PDF speichern'],
    ['woerter/lektion', 'Lektionen', 'Eigene Wörterliste als Link an die Klasse']
  ]],
  ['Selbst üben', [
    ['uebungen', 'Übungen', 'Sieben Übungsarten'],
    ['woerter/trainer', 'Vokabeltrainer', 'Karteikasten mit über 1500 Wörtern'],
    ['spiele', 'Lernspiele', 'Quizwand, Satz-Detektiv, Tauziehen und mehr'],
    ['fortschritt', 'Fortschritt', 'Was auf diesem Gerät schon geübt wurde']
  ]],
  ['Nachschlagen', [
    ['grammatik', 'Grammatik', 'Erklärungen und Tabellen in sechzehn Kapiteln'],
    ['woerter', 'Wörter', 'Jede Form bestimmen, jedes Wort beugen'],
    ['grammatik/merksaetze', 'Merksprüche', 'Reime und Eselsbrücken']
  ]]
];

/** Zerlegt eine Verbform in ihre Bausteine; Person und Zeit sind umschaltbar. */
function anatomy(data) {
  const state = { tense: 'imperfekt', person: 3 };
  const output = h('div', { 'aria-live': 'polite' });

  const update = () => {
    const verb = byId(data.verbs, 'amare');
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
    h(
      'div',
      { class: 'anatomy-tense' },
      group('tense', 'Zeit', data.paradigms.tenses.filter((t) => BASIC_TENSES.includes(t.id)).map((t) => ({ value: t.id, label: t.name })))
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
          shareActions()
        )
      ),
      anatomy(data)
    ),
    h(
      'nav',
      { class: 'directory', 'aria-label': 'Alle Bereiche' },
      DIRECTORY.map(([title, links]) =>
        h(
          'div',
          {},
          h('h2', {}, title),
          h(
            'ul',
            {},
            links.map(([route, name, text]) =>
              h('li', {}, h('a', { href: `#/${route}` }, h('div', {}, h('strong', {}, name), h('span', {}, text))))
            )
          )
        )
      )
    )
  );
}
