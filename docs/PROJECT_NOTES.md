# Projektnotizen

Stand: 17.12.2026

## Was funktioniert

- Sieben Übungsarten (A–G) für die Themen Personalendungen, Konjugationen, esse/posse,
  Deklinationen, Kasus, Pronomen, hic, Adjektive, Präpositionen, Wortarten, Satzglieder.
  Nicht jedes Thema bietet jede Art an; „Gemischt“ geht immer.
- Unterrichtsmodus mit Fortschrittsleiste, Rückmeldung, Ergebnis, Wiederholen der Fehler,
  Vollbild, großer Schrift.
- Wortschatz wählbar: Grundwortschatz (78 Wörter) oder groß (913 Verben, Nomen, Adjektive).
- Grammatik: zwölf Themen, Merksprüche.
- Wörter: 1580 Einträge mit Formensuche, vollständige Tabellen, „Eigenes Wort beugen“,
  Vokabeltrainer mit Karteikasten.
- Spiele: Tauziehen, Paare finden, Formenwürfel.
- Arbeitsblätter mit Lösungsblatt, sieben fertige PDFs, Druckvermerk „© TheCraftedTech“.
- Fortschritt, Einstellungen und Karteikasten in `localStorage`.
- PWA: installierbar; Offline-Speicher auf der Hilfeseite ein- und ausschaltbar.

## Was noch fehlt

- Übungen fragen nur Präsens, Imperfekt und Perfekt im Indikativ Aktiv ab. Futur, Passiv,
  Konjunktiv, Partizipien und AcI kommen nicht vor, obwohl die Formen-Maschine sie bildet.
- Die Übungen nutzen für den großen Wortschatz nur Wörter, deren Formen die einfachen
  Übungsregeln exakt bilden: keine i-Stämme, Deponentien oder unregelmäßigen Wörter.
- ille, iste, ipse, idem, qui und quis haben Tabellen, aber keine Übungen.
- Keine Längenzeichen (Makrons).
- Kein Impressum und keine eigene Datenschutzseite. Für eine öffentlich angebotene Seite in
  Deutschland sollte das der Betreiber prüfen und selbst ergänzen.
- Keine Projektlizenz festgelegt.

## Bekannte Einschränkungen

- Der Druckvermerk steht im Seitenrand. Wer im Druckdialog die Ränder auf „keine“ stellt,
  bekommt ihn nicht.
- Die deutschen Bedeutungen und die deutschen Verbformen (`tools/vocab/`) sind eigene
  Formulierungen und noch nicht von einer Lehrkraft geprüft.
- Die Merksprüche wurden aus dem Gedächtnis formuliert; bitte gegenlesen.
- Fünf seltene Formen lässt die Formen-Maschine weg (Infinitiv Futur von aio, decet, libet,
  licet; Infinitiv Perfekt von odi).
- Ein per „Eigenes Wort beugen“ eingegebenes Wort wird nach den Regeln gebeugt. Ausnahmen, die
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

1. Deutsche Bedeutungen, Verbformen und Merksprüche von einer Lehrkraft gegenlesen lassen.
2. Lektionspakete der Lehrkraft, als Link an die Klasse weitergeben (ohne Server, in der Adresse).
3. Futur, Passiv und Konjunktiv als Übungsthemen; später Partizipien und AcI.
4. Vokabelkärtchen zum Ausdrucken.
5. Auf echter Tafel und echtem iPad ausprobieren (bisher nur automatisiert in Edge getestet).
