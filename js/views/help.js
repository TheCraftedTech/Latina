// Kurze Anleitung für Lehrkräfte.
import { h, pageHead } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { openShareDialog } from '../ui/share.js';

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
      h('p', {}, 'Öffne Latina einmal mit Internet und warte, bis oben „Offline bereit“ steht. Danach funktionieren Grammatik, Übungen, Spiele, Arbeitsblätter und die fertigen PDFs auch ohne Verbindung.'),
      h('p', {}, 'Im Teilen-Menü kannst du Latina als App installieren, wenn der Browser das anbietet. Auf dem iPad: Teilen → „Zum Home-Bildschirm“.')
    ),
    section(
      'Drucken und PDF',
      h('p', {}, 'Unter „Arbeitsblätter“ auf „Drucken / Als PDF speichern“ tippen und im Druckdialog als Ziel „Als PDF speichern“ wählen.')
    ),
    section(
      'Datenschutz',
      h('p', {}, 'Latina hat keine Konten, keine Cookies und keine Statistik-Dienste. Ergebnisse und Einstellungen liegen nur im Speicher dieses Browsers und lassen sich unter „Fortschritt“ löschen. Der Webserver, der die Seite ausliefert (z. B. GitHub Pages), protokolliert wie jeder Webserver die Abrufe.')
    ),
    h('button', { type: 'button', class: 'button', onclick: openShareDialog }, icon('share'), 'Latina teilen')
  );
}
