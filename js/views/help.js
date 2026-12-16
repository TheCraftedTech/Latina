// Kurze Anleitung für Lehrkräfte.
import { h } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { icon } from '../ui/icons.js';
import { offlinePanel } from './offline-panel.js';

const section = (title, ...content) => h('section', { class: 'card section' }, h('h2', {}, title), content);
const list = (ordered, items) => h(ordered ? 'ol' : 'ul', {}, items.map((item) => h('li', {}, item)));

export function render(ctx, { args } = {}) {
  const page = h(
    'div',
    {},
    pageHead('Hilfe', 'Latina in zwei Minuten.'),
    section(
      'Eine Übung starten',
      list(true, [
        '„Unterricht“ öffnen.',
        'Thema antippen, bei Bedarf Übungsart und Anzahl ändern.',
        '„Übung starten“. Die nummerierten Kreise zeigen den Stand.'
      ]),
      h('p', {}, 'Unter „Weitere Einstellungen“ legst du fest, welche Zeitformen und Deklinationen die Klasse schon kennt. Voreingestellt ist nur das Präsens.'),
      h('p', {}, h('a', { class: 'button primary', href: '#/unterricht' }, icon('play'), 'Zum Unterricht'))
    ),
    section(
      'An der interaktiven Tafel',
      list(false, [
        'Alles funktioniert durch Antippen. Kärtchen lassen sich auch ziehen: erst Kärtchen, dann Feld – oder umgekehrt.',
        '„Vollbild“ blendet die Browserleisten aus.',
        '„Große Schrift für die Tafel“ vergrößert alle Texte.'
      ])
    ),
    section(
      'Tastatur',
      list(false, ['1 bis 6: Antwort wählen', 'Enter: prüfen bzw. weiter', 'Tab: zwischen Feldern wechseln'])
    ),
    h(
      'section',
      { class: 'card section', id: 'offline' },
      h('h2', {}, 'Ohne Internet'),
      offlinePanel(),
      h('p', {}, 'Wer mag, installiert Latina über das Browsermenü als App. Auf dem iPad: Teilen → „Zum Home-Bildschirm“.')
    ),
    section(
      'Wörter nachschlagen und beugen',
      list(false, [
        '„Wörter“ findet Grundformen, gebeugte Formen („civium“) und deutsche Bedeutungen.',
        '„Eigenes Wort beugen“ bildet aus den Stammformen alle Tabellen – auch für Wörter aus dem Lehrbuch.',
        '„Vokabeltrainer“: häufigste Wörter, eine Wortart oder die eigene Lektionsliste im Karteikasten.'
      ])
    ),
    section(
      'Drucken und PDF',
      h('p', {}, 'Unter „Arbeitsblätter“ auf „Drucken / Als PDF speichern“ tippen und im Druckdialog als Ziel „Als PDF speichern“ wählen.')
    ),
    section(
      'Quellen und Prüfung',
      h('p', {}, 'Der Wortschatz umfasst rund 1500 Wörter. Gespeichert sind nur die Stammformen; alle anderen Formen bildet Latina selbst nach den Regeln.'),
      list(false, [
        'Häufigste Wörter: Dickinson College Commentaries, Latin Core Vocabulary (CC BY-SA)',
        'Zusätzlicher Schulwortschatz: eigene Auswahl für Latina',
        'Stammformen: englisches Wiktionary (CC BY-SA 4.0), ausgelesen mit wiktextract / kaikki.org',
        'Deutsche Kurzbedeutungen: für Latina formuliert – Fehler bitte melden'
      ]),
      h('p', {}, 'Geprüft: Über 59 000 gebildete Formen wurden mit den Tabellen des Wiktionary verglichen. Abweichungen gibt es nur bei einzelnen seltenen Infinitiven, die Latina weglässt. Die deutschen Bedeutungen sollte eine Lehrkraft gegenlesen.'),
      h('p', {},
        h('a', { href: 'https://dcc.dickinson.edu/latin-core-list1', rel: 'noopener', target: '_blank' }, 'Zur Wortliste'),
        ' · ',
        h('a', { href: 'https://kaikki.org/dictionary/Latin/', rel: 'noopener', target: '_blank' }, 'Zu den Stammformen'),
        ' · ',
        h('a', { href: 'https://creativecommons.org/licenses/by-sa/4.0/deed.de', rel: 'noopener', target: '_blank' }, 'Lizenz CC BY-SA 4.0')
      )
    ),
    section(
      'Datenschutz',
      h('p', {}, 'Latina hat keine Konten, keine Cookies und keine Statistik-Dienste. Ergebnisse und Einstellungen liegen nur im Speicher dieses Browsers und lassen sich unter „Fortschritt“ löschen. Der Webserver, der die Seite ausliefert (z. B. GitHub Pages), protokolliert wie jeder Webserver die Abrufe.')
    )
  );
  // #/hilfe/offline springt zum Schalter.
  if (args?.[0] === 'offline') requestAnimationFrame(() => page.querySelector('#offline').scrollIntoView());
  return page;
}
