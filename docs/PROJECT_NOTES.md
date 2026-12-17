# Projektnotizen

Stand: 17.12.2026

## Was funktioniert

- Sieben Übungsarten (A–G) für die Themen Personalendungen, Konjugationen, esse/posse,
  Deklinationen, Kasus, Pronomen, hic, Adjektive, Präpositionen, Wortarten, Satzglieder,
  Partizipien, AcI, Relativsätze, ille/iste/ipse/idem, Vokabeln, ire/ferre/velle/nolle/malle,
  Deponentien, Fragewörter, PC und Ablativus absolutus. Unregelmäßige Verben, Deponentien, Partizipien, AcI, Relativsätze und die
  Demonstrativpronomen fehlen als späterer Stoff in „Alles gemischt“.
- Thema „Vokabeln“: Karten der aktiven Lektion (ab 4 mit Bedeutung), sonst der Übungswortschatz.
- Partizipien: Formen aus der Formen-Maschine; Passivpartizip nur bei Verben mit Passiv.
  AcI: 26 Sätze (vor-, gleich- und nachzeitig) in `data/exercises/aci.json` mit falschen Antworten zu jedem Satz.
  Nicht jedes Thema bietet jede Art an; „Gemischt“ geht immer.
- Unterrichtsmodus mit Fortschrittsleiste, Rückmeldung, Ergebnis, Wiederholen der Fehler,
  Vollbild, großer Schrift.
- Verbaufgaben mit allen sechs Zeiten, Aktiv/Passiv und Indikativ/Konjunktiv (einstellbar).
  Passiv nur bei Verben aus `tools/vocab/passive-verbs.txt`; Konjunktiv wird bestimmt und gebildet,
  nicht übersetzt.
- Wortschatz wählbar: Grundwortschatz (78 Wörter) oder groß (913 Verben, Nomen, Adjektive).
- Grammatik: sechzehn Themen, Merksprüche.
- Unregelmäßige Wörter (`#/grammatik/unregelmaessig`, `?wort=<id>`): feste Tabellen aus
  `data/grammar/irregular.json`. Neue Einträge dort ergänzen; mit `check` prüft der Test sie mit.
  Die Übungsthemen `formen` und `stammformen` (`js/exercises/generators/irregular.js`) fragen
  genau diese Tabellen ab; `#/uebung?thema=formen&wort=<id oder Gruppe>` schränkt ein. Bei Verben
  gelten die eingestellten Zeiten, Modi und Aktiv/Passiv.
  „Formen verdecken“ ersetzt Zellen durch Knöpfe (`.cover`); im Druck werden daraus Schreiblinien.
- Wörter: ein Eingabefeld für irgendeine Form; vollständige Tabellen sofort darunter. Gesuchte
  Form markiert, Adresse enthält die Suche (teilbar).
- Großes Formenverzeichnis mit 41 050 Wörtern (`data/lexicon/lexicon.txt`, 1,5 MB, erst beim
  Suchen geladen). Unbekannte Wörter: Vermutung nach Endungsmustern, als solche gekennzeichnet.
- „Stammformen selbst eingeben“, Vokabeltrainer mit Karteikasten.
- Lektionspakete (`#/woerter/lektion`): Name und Wörter stehen in der Adresse (höchstens 200);
  eine aktive Lektion lenkt die Wortauswahl der Übungen, mit Hinweis und „Lektion aufheben“.
- Vokabelkärtchen (`js/print/cards.js`) aus Lektion und Vokabeltrainer, höchstens 200 auf einmal.
- Vokabeltest (`js/print/vocab-test.js`) aus Lektion und Vokabeltrainer.
- Spiele: Tauziehen, Paare finden, Formenwürfel.
- Tafelaktionen (`js/views/board/`, Logik in `js/games/board.js`): Quizwand (bis 5 Themen, 2–4 Teams),
  Satz-Detektiv (Satzglieder markieren), Sortierkisten (Deklination, Konjugation, Genus, Zeit,
  Wortart), „Wer ist dran?“ (Namen nur in `localStorage`).
- Arbeitsblätter mit Lösungsblatt, sieben fertige PDFs, Druckvermerk „© TheCraftedTech“.
- Fortschritt, Einstellungen und Karteikasten in `localStorage`.
- PWA: installierbar; Offline-Speicher auf der Hilfeseite ein- und ausschaltbar.

## Längenzeichen

- Die Daten führen die Längen immer mit; `js/core/macrons.js` entfernt sie beim Laden, solange
  die Einstellung aus ist. Die Formenregeln vergleichen ohne (`bare`) und geben je nach Schalter aus.
- `tests/unit/macrons.test.js` vergleicht jedes Übungswort mit dem an der Quelle geprüften
  Verzeichnis. Nach neuen Wörtern laufen lassen.
- Umschalten lädt die Seite neu, weil Daten und Tabellen einmal beim Start entstehen.

## Was noch fehlt

- Verbformen-Spiel „Paare finden“ fragt nur den Indikativ ab (Aktiv und Passiv), die Sortierkisten
  „Zeitformen“ nur Indikativ Aktiv.
- Die Übungen nutzen für den großen Wortschatz nur Wörter, deren Formen die einfachen
  Übungsregeln exakt bilden; Deponentien und unregelmäßige Verben kommen aus festen, kleinen
  Listen (11 Deponentien, ire, ferre, velle, nolle, malle).
- Eine Lektion wirkt in Übungen nur mit Verben, Nomen und Adjektiven der Übungsdaten; eigene
  Bedeutungen und übrige Wörter erscheinen nur in der Liste und im Vokabeltrainer. Unter 2 Verben,
  3 Nomen oder 2 Adjektiven kommen für diese Wortart die üblichen Wörter.
- Längenzeichen fehlen in Übungssätzen (Satzglieder, AcI, Relativ-, PC- und Fragesätze), bei
  nicht gebeugten Wörtern außerhalb der festen Listen, bei 64 Wörtern des großen Verzeichnisses
  und bei den zwei Doppeleinträgen „deus/dea“ und „dominus/domina“. Vermutungen und selbst eingegebene
  Stammformen haben nur Längen, wenn man sie mit eintippt.
- Kein Impressum (Entscheidung am 17.12.2026). Das Hosting bei GitHub Pages befreit nicht von der
  Pflicht; ob sie gilt, hängt vom Angebot selbst ab (§ 5 DDG, § 18 MStV).
- Die Datenschutzseite nennt als Kontakt nur das GitHub-Profil. Die DSGVO verlangt Name und
  Kontaktdaten der verantwortlichen Person.

## Bekannte Einschränkungen

- Suchmaschinen kennen nur die Startseite, weil alle Ansichten hinter „#“ liegen. Eigene
  Suchtreffer je Thema bräuchten fest erzeugte HTML-Seiten.
- `robots.txt` und das Symbol in den Google-Treffern gelten je Domain, kommen also vom Projekt
  `thecraftedtech.github.io`, nicht von Latina.
- Der Druckvermerk steht im Seitenrand. Wer im Druckdialog die Ränder auf „keine“ stellt,
  bekommt ihn nicht.
- Die deutschen Bedeutungen und die deutschen Verbformen (`tools/vocab/`) sind eigene
  Formulierungen und noch nicht von einer Lehrkraft geprüft.
- Die Merksprüche wurden aus dem Gedächtnis formuliert; bitte gegenlesen.
- Die AcI- und Relativsätze, ihre Übersetzungen und die Erklärseiten zu Partizipien, AcI und
  Relativsätzen, die PC-/Ablativsätze und die Fragesätze sind neu geschrieben und noch nicht von einer Lehrkraft geprüft.
- Deutsche Bedeutungen im großen Verzeichnis stammen ungeprüft aus dem deutschen Wiktionary und
  fehlen bei den meisten Wörtern (rund 8 000 von 41 000 haben eine).
- Rund 100 Wörter fehlen, weil sie sich nicht fehlerfrei bilden lassen (z. B. Zusammensetzungen
  mit -oides, *unusquisque*). Mehrteilige Wörter fehlen ebenfalls.
- Fünf seltene Formen lässt die Formen-Maschine weg (Infinitiv Futur von aio, decet, libet,
  licet; Infinitiv Perfekt von odi).
- Ein per „Stammformen selbst eingeben“ eingegebenes Wort wird nach den Regeln gebeugt. Ausnahmen, die
  man den Stammformen nicht ansieht, kennt die App nur für die Wörter ihrer Ausnahmelisten.

## Entscheidungen

- Vorrang: erst Funktion, dann Gestaltung. Maßgeblich ist der Laptop (Prüfgröße 1366×650);
  das Handy im Hochformat soll funktionieren, hat aber geringere Priorität. Ein Test prüft, dass
  jede Übungsart dort ohne Scrollen bedienbar ist.
- Vanilla-JavaScript-Module, Hash-Adressen, relative Pfade: läuft ohne Build auf GitHub Pages.
- Zwei Formenwege: Die Übungen bilden Formen aus Stamm und Endung (mit farbiger Markierung und
  Erklärungen), die Wörterseite nutzt die Formen-Maschine in `js/grammar/morph`. Tests
  vergleichen beide.
- Mehrdeutige Formen (puellae, venit) erscheinen nie als „falsche“ Antwortmöglichkeit.
- Oberfläche bewusst schlank: Teilen nur als zwei kleine Zeichen neben dem Seitentitel
  (Link kopieren, Teilen-Menü des Geräts).
- Gestaltung: kalkweißes Papier, pompejanisch-rote Kopfzeile mit ockerfarbenem Mäander, kleine
  Eckenrundung, Übersichten als linierte Verzeichnisse nach Zweck statt Kachelraster. Angewandt
  wurde die Skill „frontend-design“; fremde Skills wurden nicht installiert.

## Nächste sinnvolle Schritte

1. Deutsche Bedeutungen, Verbformen, Merksprüche, AcI- und Relativsätze von einer Lehrkraft gegenlesen lassen.
2. Kärtchen einmal wirklich beidseitig drucken (Passgenauigkeit hängt vom Drucker ab).
3. Auf echter Tafel und echtem iPad ausprobieren (bisher nur automatisiert in Edge getestet).
