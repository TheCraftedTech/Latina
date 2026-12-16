// Kurze Anleitung für Lehrkräfte.
import { h } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';
import { icon } from '../ui/icons.js';

const section = (title, ...content) => h('section', { class: 'card section' }, h('h2', {}, title), content);
const list = (ordered, items) => h(ordered ? 'ol' : 'ul', {}, items.map((item) => h('li', {}, item)));

export function render() {
  return h(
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
    section(
      'Ohne Internet',
      h('p', {}, 'Öffne Latina einmal mit Internet und warte, bis unten auf der Seite „Offline bereit“ steht. Danach funktionieren Grammatik, Übungen, Spiele, Arbeitsblätter und die fertigen PDFs auch ohne Verbindung.'),
      h('p', {}, 'Wer mag, installiert Latina über das Browsermenü als App. Auf dem iPad: Teilen → „Zum Home-Bildschirm“.')
    ),
    section(
      'Drucken und PDF',
      h('p', {}, 'Unter „Arbeitsblätter“ auf „Drucken / Als PDF speichern“ tippen und im Druckdialog als Ziel „Als PDF speichern“ wählen.')
    ),
    section(
      'Quellen des Wortschatzes',
      h('p', {}, 'Die Übungen und Spiele nutzen einen kleinen, ausgewählten Grundwortschatz. Die Wörterliste enthält zusätzlich rund 1000 häufige Wörter:'),
      list(false, [
        'Wortauswahl: Dickinson College Commentaries, Latin Core Vocabulary (CC BY-SA)',
        'Formen: englisches Wiktionary (CC BY-SA 4.0), ausgelesen mit wiktextract / kaikki.org',
        'Deutsche Kurzbedeutungen: für Latina formuliert – Fehler bitte melden'
      ]),
      h('p', {},
        h('a', { href: 'https://dcc.dickinson.edu/latin-core-list1', rel: 'noopener', target: '_blank' }, 'Zur Wortliste'),
        ' · ',
        h('a', { href: 'https://creativecommons.org/licenses/by-sa/4.0/deed.de', rel: 'noopener', target: '_blank' }, 'Lizenz CC BY-SA 4.0')
      )
    ),
    section(
      'Datenschutz',
      h('p', {}, 'Latina hat keine Konten, keine Cookies und keine Statistik-Dienste. Ergebnisse und Einstellungen liegen nur im Speicher dieses Browsers und lassen sich unter „Fortschritt“ löschen. Der Webserver, der die Seite ausliefert (z. B. GitHub Pages), protokolliert wie jeder Webserver die Abrufe.')
    )
  );
}
