// Datenschutzerklärung. Bei jeder neuen Speicherung oder Verbindung mitführen.
import { h } from '../ui/dom.js';
import { pageHead } from '../ui/page.js';

const section = (title, ...content) => h('section', { class: 'card section' }, h('h2', {}, title), content);
const list = (items) => h('ul', {}, items.map((item) => h('li', {}, item)));
const external = (href, label) => h('a', { href, rel: 'noopener noreferrer', target: '_blank' }, label);

export function render() {
  return h(
    'div',
    {},
    pageHead('Datenschutz', 'Kurz gesagt: kein Konto, keine Cookies, keine Statistik-Dienste.'),
    section(
      'Verantwortlich',
      h('p', {}, 'TheCraftedTech, erreichbar über ', external('https://github.com/TheCraftedTech', 'github.com/TheCraftedTech'), '.')
    ),
    section(
      'Beim Aufrufen der Seite',
      h('p', {}, 'Latina liegt bei GitHub Pages, einem Dienst der GitHub, Inc. (USA) und der GitHub B.V. (Niederlande). GitHub speichert nach eigenen Angaben bei jedem Besuch die IP-Adresse zu Sicherheitszwecken. Latina selbst erhält diese Daten nicht.'),
      h('p', {}, 'Rechtsgrundlage ist das berechtigte Interesse, die Seite sicher auszuliefern (Art. 6 Abs. 1 Buchst. f DSGVO). Dabei können Daten in die USA gelangen; GitHub stützt sich dafür nach eigenen Angaben auf das EU-US Data Privacy Framework und auf Standardvertragsklauseln.'),
      h('p', {}, external('https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement', 'Datenschutzerklärung von GitHub')),
      h('p', {}, 'Schriften, Bilder und Daten kommen alle von derselben Adresse. Es werden keine Inhalte von anderen Anbietern nachgeladen.')
    ),
    section(
      'Was in deinem Browser gespeichert wird',
      h('p', {}, 'Diese Angaben bleiben auf dem Gerät und werden nirgends hingeschickt:'),
      list([
        'Einstellungen, zum Beispiel Zeitformen, Schriftgröße und Längenzeichen',
        'Übungsergebnisse, Verlauf, angesehene Themen und die Karteikästen des Vokabeltrainers',
        'selbst angelegte Lektionen und Wortlisten',
        'die Namen, die du bei „Wer ist dran?“ einträgst',
        'eine Kopie der Website, damit sie ohne Internet läuft'
      ]),
      h('p', {}, 'Das ist nötig, damit diese Funktionen arbeiten. Die Kopie für die Nutzung ohne Internet ist voreingestellt; unter ', h('a', { href: '#/hilfe/offline' }, 'Hilfe → Ohne Internet'), ' lässt sie sich abschalten und wird dann gelöscht.'),
      h('p', {}, 'An einem gemeinsam genutzten Gerät, etwa an der Tafel, sehen andere diese Angaben. Für das Auslosen genügen Vornamen.')
    ),
    section(
      'Löschen',
      list([
        'Ergebnisse und Karteikästen: unter „Fortschritt“ → „Fortschritt löschen“',
        'Lektionen: unter „Wörter“ → „Lektionen“',
        'Namen: das Namensfeld bei „Wer ist dran?“ leeren',
        'alles auf einmal: in den Browsereinstellungen die Websitedaten löschen'
      ])
    ),
    section(
      'Links, Teilen und Lektionen',
      h('p', {}, 'Erst wenn du einen Link zu einer anderen Website antippst oder das Teilen-Menü deines Geräts benutzt, gelten dort die Regeln des jeweiligen Anbieters.'),
      h('p', {}, 'Der Link einer Lektion enthält ihren Namen und ihre Wörter hinter dem Zeichen „#“. Diesen Teil schickt der Browser nicht an den Server. Wer den Link bekommt, kann ihn aber lesen.')
    ),
    section(
      'Deine Rechte',
      h('p', {}, 'Nach der DSGVO kannst du Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Datenübertragbarkeit verlangen, der Verarbeitung widersprechen und dich bei einer Datenschutzaufsichtsbehörde beschweren.'),
      h('p', {}, 'Stand: 17. Dezember 2026')
    )
  );
}
