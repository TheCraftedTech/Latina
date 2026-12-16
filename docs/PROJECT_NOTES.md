# Projektnotizen

Stand: 16.12.2026

## Was funktioniert

- Sieben Übungsarten (A–G) für die Themen Personalendungen, Konjugationen, esse/posse,
  Deklinationen, Kasus, Pronomen, hic, Adjektive, Präpositionen, Wortarten, Satzglieder.
  Nicht jedes Thema bietet jede Art an; „Gemischt“ geht immer.
- Unterrichtsmodus mit Fortschrittsleiste, Rückmeldung, Ergebnis, Wiederholen der Fehler,
  Vollbild, großer Schrift.
- Grammatik: zwölf Themen, Tabellengenerator, Wörterliste mit Formensuche.
- Spiele: Tauziehen, Paare finden, Formenwürfel.
- Arbeitsblätter mit Lösungsblatt, sieben fertige PDFs, Druckvermerk „© TheCraftedTech“.
- Fortschritt und Einstellungen in `localStorage`.
- PWA: installierbar, offline nutzbar, Hinweis bei neuer Version.

## Was noch fehlt

- Übungen und Spiele nutzen nur den kleinen Grundwortschatz (29 Verben, 42 Nomen, 7 Adjektive),
  nicht die 1000 Wörter der Wörterliste. Dafür fehlen für die neuen Verben die deutschen
  Verbformen („ich trage, ich trug“), die die Übersetzungsfragen brauchen.
- Futur, Passiv und Konjunktiv kommen in den Übungen nicht vor. Die Wörterliste zeigt nur
  Aktiv (Deponentien mit ihren Formen) im Indikativ.
- i-Stämme, ille, iste, ipse, idem, qui und quis haben Tabellen in der Wörterliste, aber keine
  Übungen.
- Keine Längenzeichen (Makrons).
- Kein Impressum und keine eigene Datenschutzseite. Für eine öffentlich angebotene Seite in
  Deutschland sollte das der Betreiber prüfen und selbst ergänzen.
- Keine Projektlizenz festgelegt.

## Bekannte Einschränkungen

- Der Druckvermerk steht im Seitenrand. Wer im Druckdialog die Ränder auf „keine“ stellt,
  bekommt ihn nicht.
- Die deutschen Kurzbedeutungen der Wörterliste sind neu formuliert und noch nicht von einer
  Lehrkraft geprüft.
- In der Wörterliste haben 12 Verben, Nomen, Adjektive und Pronomen keine Tabelle, vor allem
  unveränderliche Zahlwörter und Sonderfälle (centum, fore, inquam, nihil). Einzelne Tabellen sind lückenhaft,
  weil es die Formen nicht gibt oder die Quelle sie nicht führt (z. B. soleo ohne Futur).
- Die Wörterliste folgt bei Sonderfällen der Quelle (z. B. memini mit Präsensbedeutung).

## Entscheidungen

- Vorrang: erst Funktion, dann Gestaltung. Maßgeblich ist der Laptop (Prüfgröße 1366×650);
  das Handy im Hochformat soll funktionieren, hat aber geringere Priorität. Ein Test prüft, dass
  jede Übungsart dort ohne Scrollen bedienbar ist.
- Vanilla-JavaScript-Module, Hash-Adressen, relative Pfade: läuft ohne Build auf GitHub Pages.
- Formen des Grundwortschatzes entstehen aus Stamm und Endung (farbig markiert);
  unregelmäßige Formen stehen ausdrücklich in den Daten.
- Die Formen der Wörterliste werden nicht gebildet, sondern aus der Quelle übernommen.
  Ein Test vergleicht beide Wege.
- Mehrdeutige Formen (puellae, venit) erscheinen nie als „falsche“ Antwortmöglichkeit.
- Oberfläche bewusst schlank: Teilen nur als zwei kleine Zeichen neben dem Seitentitel
  (Link kopieren, Teilen-Menü des Geräts).

## Nächste sinnvolle Schritte

1. Deutsche Bedeutungen und Grundwortschatz von einer Lehrkraft gegenlesen lassen.
2. Lehrbuch-Lektionen als Wortpakete, die man für Übungen auswählen kann.
3. Deutsche Verbformen ergänzen, dann mehr Verben in den Übungen.
4. Futur als Thema.
5. Auf echter Tafel und echtem iPad ausprobieren (bisher nur automatisiert in Edge getestet).
