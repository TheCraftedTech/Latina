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
        '„Große Schrift für die Tafel“ vergrößert alle Texte.',
        '„Längenzeichen anzeigen“ schreibt ā, ē, ī, ō, ū an Wörtern und Formen (beides unter „Unterricht“ → „Weitere Einstellungen“). Übungssätze bleiben ohne.'
      ])
    ),
    section(
      'Spiele und Aktionen für die Klasse',
      list(false, [
        'Quizwand: zwei bis vier Teams wählen Felder mit 100 bis 400 Punkten.',
        'Satz-Detektiv: erst eine Rolle antippen (Subjekt, Prädikat …), dann das Wort im Satz.',
        'Sortierkisten: Wörter oder Formen in Kisten legen, zum Beispiel nach Deklination oder Zeit.',
        'Tauziehen, Paare finden, Formenwürfel – und „Wer ist dran?“ lost Namen aus.'
      ]),
      h('p', {}, h('a', { class: 'button', href: '#/spiele' }, 'Zu den Lernspielen'))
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
        '„Wörter“: irgendeine Form eintippen („civium“, „tulerunt“) oder ein deutsches Wort – die Tabellen erscheinen darunter.',
        'Steht ein Wort in keinem Verzeichnis, beugt Latina es nach den Regeln und sagt dazu, dass es eine Vermutung ist.',
        '„Stammformen selbst eingeben“ bildet aus den Stammformen alle Tabellen. Im Suchfeld geht auch „rex, regis m“.',
        '„Vokabeltrainer“: häufigste Wörter, eine Wortart oder die eigene Lektionsliste im Karteikasten.'
      ])
    ),
    section(
      'Lektion an die Klasse weitergeben',
      list(true, [
        '„Wörter“ → „Lektionen“: Name eintragen, je Zeile ein Wort. Mit „porta = die Tür“ gilt die Bedeutung aus eurem Buch.',
        '„Lektion öffnen“, dann den Link über das Symbol neben der Überschrift kopieren. Die Wörter stehen im Link selbst.',
        '„In Übungen verwenden“ lenkt Übungen, Spiele und Arbeitsblätter auf diese Wörter; „Lektion aufheben“ stellt es zurück.',
        '„Kärtchen“ druckt Vokabelkärtchen zum Ausschneiden, „Vokabeltest“ einen Test für Gruppe A und B mit Lösungen.'
      ]),
      h('p', {}, h('a', { class: 'button', href: '#/woerter/lektion' }, 'Zu den Lektionen'))
    ),
    section(
      'Drucken und PDF',
      h('p', {}, 'Unter „Arbeitsblätter“ auf „Drucken / Als PDF speichern“ tippen und im Druckdialog als Ziel „Als PDF speichern“ wählen.')
    ),
    section(
      'Quellen und Prüfung',
      h('p', {}, 'Grundwortschatz: rund 1500 Wörter. Großes Formenverzeichnis: rund 41 000 Wörter. Gespeichert sind nur die Stammformen (und seltene Ausnahmen); alle anderen Formen bildet Latina selbst nach den Regeln.'),
      list(false, [
        'Häufigste Wörter: Dickinson College Commentaries, Latin Core Vocabulary (CC BY-SA)',
        'Zusätzlicher Schulwortschatz: eigene Auswahl für Latina',
        'Stammformen: englisches Wiktionary (CC BY-SA 4.0), ausgelesen mit wiktextract / kaikki.org',
        'Deutsche Bedeutungen im Grundwortschatz: für Latina formuliert – Fehler bitte melden',
        'Deutsche Bedeutungen im großen Verzeichnis: deutsches Wiktionary (CC BY-SA 4.0); nicht jedes Wort hat eine'
      ]),
      h('p', {}, 'Geprüft: Für jedes Wort im großen Verzeichnis wurden die gebildeten Formen mit den Tabellen des Wiktionary verglichen (zusammen über 1,2 Millionen). Das Wiktionary ist ein Gemeinschaftswerk und kann selbst Fehler enthalten. Die deutschen Bedeutungen sollte eine Lehrkraft gegenlesen.'),
      h('p', {}, 'Lizenzen: Der Programmcode steht unter der MIT-Lizenz, die Wortdaten, Sätze und Erklärtexte unter CC BY-SA 4.0. Name und Logo von TheCraftedTech sind davon ausgenommen.'),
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
      h('p', {}, 'Keine Konten, keine Cookies, keine Statistik-Dienste. Ergebnisse, Einstellungen und Namen liegen nur im Speicher dieses Browsers. ', h('a', { href: '#/datenschutz' }, 'Zur Datenschutzerklärung'))
    )
  );
  // #/hilfe/offline springt zum Schalter.
  if (args?.[0] === 'offline') requestAnimationFrame(() => page.querySelector('#offline').scrollIntoView());
  return page;
}
