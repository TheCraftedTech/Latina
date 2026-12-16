# Projekt: Latina – Interaktive Latein-Grammatikplattform

Du bist ein erfahrener Webentwickler und sollst eine vollständige, moderne und funktionierende Website namens **Latina** entwickeln.

Das Projekt ist eine browserbasierte Lern- und Unterrichtsplattform für lateinische Grammatik. Sie richtet sich hauptsächlich an Lateinlehrer, die ihren Unterricht interaktiver gestalten und Grammatik gemeinsam mit der Klasse üben möchten.

Arbeite selbstständig, triff sinnvolle technische Entscheidungen und teste deine Implementierung. Entwickle nicht nur einen optischen Prototyp, sondern eine tatsächlich benutzbare Anwendung.

---

# 1. Grundlegende Anforderungen

- Die Website heißt **Latina**.
- Die Website wird als statische Website auf GitHub Pages gehostet.
- Verwende HTML, CSS und Vanilla JavaScript.
- Kein Backend, keine Datenbank und keine Benutzerkonten.
- Alle wesentlichen Funktionen müssen clientseitig im Browser funktionieren.
- Die Website muss nach dem ersten Laden auch offline funktionieren.
- Verwende keine externen Laufzeitabhängigkeiten oder CDNs, die für die grundlegenden Funktionen erforderlich sind.
- Speichere lokale Einstellungen, Lernfortschritte und Statistiken in `localStorage`.
- Die Anwendung muss auf Desktop, Laptop, Tablets und interaktiven Tafeln funktionieren.
- Touchbedienung muss vollständig unterstützt werden.

Arbeite im aktuell geöffneten Projektordner. Untersuche zuerst dessen Inhalt und den Git-Status. Überschreibe keine vorhandenen Dateien unüberlegt.

# 2. Zielgruppe und Bedienkonzept

Die Zielgruppe sind vor allem Lehrer, die mit einer Klasse gemeinsam Latein-Grammatik üben möchten.

Die Bedienung muss deshalb besonders einfach sein.

Ein Lehrer soll möglichst ohne Einarbeitung Folgendes machen können:

1. Latina öffnen.
2. Ein Grammatikthema auswählen.
3. Eine Übungsart auswählen.
4. Optional die Anzahl der Fragen einstellen.
5. Übung starten.

Vermeide komplizierte Konfigurationsmenüs und unnötige Einstellungen.

Es soll einen einfachen Standardablauf geben. Erweiterte Einstellungen dürfen vorhanden sein, müssen aber optional bleiben.

Die Anwendung ist keine klassische Selbstlern-App mit Schülerkonten. Sie ist primär ein Werkzeug für den gemeinsamen Unterricht.

# 3. Design und visuelle Gestaltung

Entwickle ein hochwertiges, freundliches und modernes Design mit einer dezenten römisch-antiken Gestaltungsidee.

Die Website soll angenehm und hochwertig aussehen und sich für den täglichen Schuleinsatz eignen.

## Farbgebung

Orientiere dich an:
- Weichen, gedeckten Rottönen.
- Warmem Cremeweiß statt reinem Weiß.
- Dezenter Terrakotta-Farbgebung.
- Ergänzenden natürlichen Farben wie warmem Grau, Beige und einem zurückhaltenden Grün.
- Ausreichend Kontrast für gute Lesbarkeit.

Lege keine zu starre Farbpalette fest. Entwickle ein harmonisches Designsystem mit CSS-Variablen.

## Gestaltungselemente

Mögliche Gestaltungsideen:
- Dezente römische Säulen.
- Lorbeerkränze.
- Antike Architektur.
- Schriftrollen und klassische Muster.
- Römische Ziffern für Kapitel.
- Klassische Serifenschrift für Überschriften.
- Moderne, gut lesbare Schrift für normale Inhalte.

Verwende kleine, eigens erstellte SVG-Grafiken oder andere lokale Vektorgrafiken.

**Keine Emojis als Gestaltungselemente oder Icons.** Verwende stattdessen konsistente SVG-Icons.

Vermeide überladene Oberflächen, starke Schatten, unnötige Animationen und zu viele Farben.

## Responsive Design

Die Website muss sowohl auf einem normalen Laptop als auch auf einer großen interaktiven Tafel funktionieren.

- Große Touch-Flächen.
- Gut lesbare Schriftgrößen.
- Klare Abstände.
- Keine ausschließlich hover-basierten Funktionen.
- Übungen müssen auch mit Touch einfach bedienbar sein.

# 4. Seitenstruktur

Entwickle eine übersichtliche Navigation mit folgenden Bereichen:

## Startseite

Eine freundliche Begrüßung und eine klare Übersicht der wichtigsten Funktionen.

Mögliche Funktionskarten:

- Grammatik
- Übungen
- Lernspiele
- Unterricht
- Arbeitsblätter
- Fortschritt

Die Startseite soll nicht überladen sein.

## Grammatik

Eine übersichtliche Sammlung der lateinischen Grammatik.

Mögliche Themen:

- Personalpronomen und Personen
- Personalendungen
- Konjugationen
- Das Verb esse
- Deklinationen
- Kasus
- hic, haec, hoc
- Adjektive und ihre Kongruenz
- Präpositionen und Kasus
- Wortarten
- Satzglieder und Satzbau
- Merksätze und Eselsbrücken

Die Inhalte sollen zunächst auf einen anfänglichen Lateinunterricht, insbesondere die sechste Klasse, ausgerichtet sein.

Jedes Thema soll eine verständliche Erklärung, Beispiele und gegebenenfalls eine übersichtliche Tabelle enthalten.

Die Grammatik muss fachlich korrekt sein. Erfinde keine Formen oder Regeln.

## Übungen

Eine Sammlung verschiedener Übungsarten.

## Lernspiele

Einfache interaktive Spiele, die sich für den Unterricht eignen.

## Unterricht

Eine besonders einfach bedienbare Übersicht für gemeinsame Klassenübungen.

## Arbeitsblätter

Hier können Lehrer Arbeitsblätter und Grammatikübersichten erstellen, drucken oder als PDF speichern.

## Fortschritt

Lokale Statistiken über absolvierte Übungen, richtige Antworten und bearbeitete Themen.

# 5. Übungssystem

Das Übungssystem ist eine der wichtigsten Funktionen von Latina.

Implementiere mehrere wiederverwendbare Übungstypen.

## Übungstyp A: Multiple Choice

Beispiel:

Welche Person steckt in der Verbform „amamus“?

Antwortmöglichkeiten:
- 1. Person Singular
- 2. Person Singular
- 3. Person Singular
- 1. Person Plural
- 2. Person Plural
- 3. Person Plural

Nach der Auswahl:
- Richtige Antwort: grüner Rahmen und positives Feedback.
- Falsche Antwort: roter Rahmen und Anzeige der richtigen Antwort.
- Eine kurze Erklärung soll erscheinen.
- Anschließend kann automatisch zur nächsten Frage gewechselt werden.

## Übungstyp B: Zuordnen

Begriffe und Formen müssen einander zugeordnet werden.

Beispielsweise:
- Person und Personalendung.
- Kasus und passende Frage.
- Pronomen und grammatische Bestimmung.

Die Zuordnung muss auch mit Touch bedienbar sein.

## Übungstyp C: Verbinden

Der Benutzer verbindet zusammengehörige Elemente.

Beispielsweise:
- Lateinische Form mit deutscher Bedeutung.
- Person mit Verbform.
- Kasus mit seiner Funktion.

## Übungstyp D: Lückentext

Der Benutzer ergänzt fehlende Endungen oder Formen.

## Übungstyp E: Tabelle vervollständigen

Eine unvollständige Deklinations- oder Konjugationstabelle muss ergänzt werden.

## Übungstyp F: Fehler finden

Eine Tabelle enthält falsche Formen. Der Benutzer muss die Fehler erkennen.

## Übungstyp G: Tabelle zusammensetzen

Der Benutzer soll eine vollständige Konjugation oder Deklination richtig zusammensetzen.

# 6. Unterrichtsmodus

Eine zentrale Funktion ist das gemeinsame Üben mit der Klasse.

Beispiel:

Ein Lehrer startet eine Übung mit zehn Fragen.

Oben wird eine Fortschrittsleiste mit zehn nummerierten Fragen angezeigt.

Ein Schüler oder eine Schülerin kann nach vorne gehen und die Fragen nacheinander an der interaktiven Tafel beantworten.

Beispielhafter Ablauf:

1. Frage 1 wird angezeigt.
2. Der Schüler wählt eine Antwort.
3. Die Antwort wird sofort als richtig oder falsch markiert.
4. Eine kurze Erklärung erscheint.
5. Es geht zur nächsten Frage.
6. Die Fortschrittsleiste zeigt den aktuellen Stand.
7. Nach zehn Fragen erscheint das Ergebnis.

Wichtig:
- Laptop und Tafel müssen nicht unterschiedliche Ansichten haben.
- Eine identische, duplizierte Anzeige ist vollkommen ausreichend.
- Die Fragen müssen groß und gut lesbar sein.
- Die Antwortmöglichkeiten müssen große Touch-Flächen haben.
- Die Bedienung muss ohne Maus funktionieren.
- Der Lehrer soll die Übung unkompliziert starten können.

Eine separate Präsentationsansicht kann später ergänzt werden, ist aber keine Voraussetzung für die erste Version.

# 7. Grammatikdaten und Tabellengenerator

Die Grammatik soll nicht fest in den einzelnen HTML-Seiten programmiert werden.

Entwickle ein strukturiertes Datenmodell, das Grammatik, Beispiele, Tabellen und Übungen voneinander trennt.

Verwende beispielsweise lokale JSON-Dateien.

Eine mögliche Struktur:

- `data/grammar/`
- `data/verbs/`
- `data/nouns/`
- `data/pronouns/`
- `data/exercises/`
- `data/vocabulary/`

Die genaue Struktur darfst du sinnvoll weiterentwickeln.

## Dynamische Tabellen

Es soll möglich sein, aus vorhandenen Grammatikdaten Tabellen zu erzeugen.

Beispielsweise:
- Konjugation eines Verbs.
- Deklination eines Nomens.
- Übersicht der Personalendungen.
- Übersicht der Kasus.
- Pronomenübersichten.

Für regelmäßige Formen kann eine regelbasierte Generierung verwendet werden.

Unregelmäßige Formen müssen ausdrücklich in den Daten hinterlegt werden.

Verwende keine vereinfachte Generierungsregel, wenn sie zu falschen lateinischen Formen führen würde.

## Grammatikdatenbank

Plane das Datenmodell so, dass es später erweitert werden kann.

Ein einzelner Eintrag kann beispielsweise enthalten:

- Grundform.
- Wortart.
- Genus.
- Deklination oder Konjugation.
- Stamm.
- Endungen.
- Besonderheiten.
- Übersetzung.
- Beispielsätze.
- Zugehörige Grammatikthemen.

Beginne mit einem kleinen, fachlich korrekten Bestand statt mit einer unvollständigen angeblich vollständigen Grammatik.

Die Daten sollen später einfach ergänzt werden können, ohne die gesamte Anwendung umzubauen.

## Vokabeln

Vokabeln sind zunächst nicht der Schwerpunkt.

Ein kleiner Wortbestand ist aber sinnvoll, damit Tabellen und Übungen mit echten lateinischen Beispielen funktionieren.

Verwende zunächst eine überschaubare, sorgfältig geprüfte Auswahl.

# 8. Datenquellen und Lizenzen

Prüfe bei Bedarf offene lateinische Datenquellen wie:

- Whitaker's WORDS
- Collatinus
- LiLa Lemma Bank

Beachte unbedingt die jeweiligen Lizenzen.

Wichtig:
- Übernimm keine fremden Daten oder Programmteile ohne Lizenzprüfung.
- Dokumentiere jede verwendete externe Datenquelle.
- Halte die Lizenzinformationen und erforderlichen Namensnennungen fest.
- Collatinus steht unter GPL-3.0. Eine Übernahme von Code kann Auswirkungen auf die Lizenz des eigenen Projekts haben.
- LiLa-Daten stehen unter CC BY-SA.
- Whitaker's WORDS stellt seine Daten unter sehr freizügigen Nutzungsbedingungen bereit.

Bevor du Daten übernimmst, prüfe die tatsächlichen Lizenzdateien der jeweiligen Quelle.

Die erste Version darf vollständig auf einem selbst erstellten, kleinen Grammatikdatenbestand basieren.

# 9. Arbeitsblätter und PDF

Lehrer sollen Tabellen und Übungen ausdrucken können.

Da Latina ohne Backend funktioniert, soll die Ausgabe direkt im Browser erfolgen.

Implementiere:
- Druckoptimierte Grammatikübersichten.
- Druckoptimierte Tabellen.
- Druckoptimierte Übungsblätter.
- Optional eine Lösungsversion.
- Eine saubere Druckansicht ohne Navigation und unnötige Bedienelemente.

Verwende CSS mit `@media print`.

Für dynamisch erzeugte Inhalte soll die Browserfunktion „Drucken / Als PDF speichern“ funktionieren.

Ein zusätzlicher PDF-Generator kann später geprüft werden, ist für die erste Version aber nicht erforderlich.

Stelle außerdem sicher, dass vorbereitete statische PDF-Dateien lokal im Projekt abgelegt und heruntergeladen werden können.

# 10. Offline-Funktionalität und PWA

Die Offline-Funktion ist eine wichtige Anforderung.

Implementiere eine Progressive Web App mit:
- `manifest.webmanifest`
- Service Worker
- Cache API
- Offline-Fallback

Nach dem ersten erfolgreichen Laden sollen die wichtigsten Funktionen ohne Internet funktionieren.

Lokal im Projekt gespeicherte HTML-, CSS-, JavaScript-, SVG- und JSON-Dateien müssen gecacht werden.

Auch die Grammatikdaten müssen offline verfügbar sein.

Verwende keine externen Ressourcen, die für den Betrieb notwendig sind.

Zeige in der Oberfläche einen dezenten Offline-/Online-Status an.

Vermeide unnötig komplizierte Synchronisationssysteme.

# 11. Fortschritt und lokale Speicherung

Speichere lokal:
- Absolvierte Übungen.
- Richtige und falsche Antworten.
- Ergebnisse.
- Bearbeitete Themen.
- Einstellungen.

Verwende `localStorage`.

Es gibt keine Benutzerkonten und keine zentrale Datensammlung.

Die Daten bleiben auf dem jeweiligen Gerät.

# 12. Technische Architektur

Verwende eine übersichtliche, modulare Projektstruktur.

Beispielsweise:

- `index.html`
- `manifest.webmanifest`
- `service-worker.js`
- `assets/`
- `css/`
- `js/`
- `data/`
- `docs/`
- `tests/`

Trenne insbesondere:
- Navigation und Seitenaufbau.
- Übungslogik.
- Grammatikdaten.
- Tabellen-Generierung.
- Fortschrittsspeicherung.
- Druckfunktionen.
- Offline-Funktionalität.

Vermeide eine einzige riesige JavaScript-Datei.

Verwende keine unnötigen Frameworks oder Build-Systeme.

# 13. Qualitätssicherung und Tests

Teste die Anwendung während der Entwicklung.

Prüfe insbesondere:

- Navigation zwischen allen Bereichen.
- Alle Übungstypen.
- Richtige und falsche Antworten.
- Fortschrittsanzeige.
- Tabellen-Generierung.
- Korrektheit der generierten Formen.
- Druckansichten.
- Speicherung und Wiederherstellung lokaler Daten.
- Offline-Funktion nach dem ersten Laden.
- Touchbedienung.
- Responsive Darstellung.

Nutze bei Bedarf Python für Tests, Datenvalidierung oder Hilfsskripte.

Falls Python-Bibliotheken installiert werden müssen, verwende ausschließlich eine lokale virtuelle Umgebung (`venv`) im Projekt. Installiere nichts global.

Schreibe automatisierte Tests für wichtige Funktionen, insbesondere die Grammatik- und Formenlogik.

# 14. Dokumentation und Notizen

Führe eigene Projektnotizen.

Lege beispielsweise an:

- `README.md`: Projektübersicht und Startanleitung.
- `docs/PROJECT_NOTES.md`: Entwicklungsstand, Entscheidungen und offene Aufgaben.
- `docs/GRAMMAR_DATA.md`: Aufbau und Regeln der Grammatikdaten.
- `docs/CHANGELOG.md`: wichtige Änderungen.
- `docs/LICENCES.md`: verwendete externe Daten und Lizenzen.

Aktualisiere die Notizen regelmäßig.

Dokumentiere insbesondere:
- Was bereits funktioniert.
- Was noch fehlt.
- Welche Grammatikthemen bereits enthalten sind.
- Welche Datenquellen verwendet wurden.
- Welche bekannten Fehler existieren.

# 15. Git

Verwende das lokale Git-Repository des Projektordners.

- Prüfe zunächst den bestehenden Git-Status.
- Erstelle sinnvolle lokale Commits nach abgeschlossenen Entwicklungsschritten.
- Verwende aussagekräftige Commit-Nachrichten.
- Vermeide riesige Sammelcommits.
- Verändere keine vorhandenen Remotes oder pushe nicht ohne ausdrückliche Aufforderung.

# 16. Vorgehensweise

Arbeite in sinnvollen Phasen.

**Phase 1 – Grundlage**
- Projektstruktur untersuchen.
- Grundgerüst aufbauen.
- Designsystem erstellen.
- Navigation und Startseite implementieren.
- Responsives Layout sicherstellen.

**Phase 2 – Grammatik**
- Datenmodell erstellen.
- Erste Grammatikthemen einbauen.
- Tabellenübersichten implementieren.
- Erste dynamische Tabellen erzeugen.

**Phase 3 – Übungen**
- Multiple Choice.
- Zuordnen und Verbinden.
- Lückentexte.
- Tabellenübungen.
- Feedback und Fortschrittsanzeige.

**Phase 4 – Unterricht**
- Zehn-Fragen-Ablauf.
- Fortschrittsleiste.
- Touchbedienung.
- Ergebnisübersicht.

**Phase 5 – Arbeitsblätter**
- Druckansichten.
- Dynamische Tabellen zum Ausdrucken.
- PDF-Ausgabe über den Browser.

**Phase 6 – Offline**
- PWA.
- Service Worker.
- Lokaler Cache.
- Offline-Tests.

**Phase 7 – Qualität**
- Tests durchführen.
- Fehler beheben.
- Dokumentation vervollständigen.
- Git-Commits erstellen.

Du darfst die Reihenfolge sinnvoll anpassen, wenn technische Abhängigkeiten das erfordern.

# 17. Wichtige Grundsätze

- Funktionalität geht vor unnötiger Dekoration.
- Einfachheit geht vor Funktionsüberladung.
- Fachliche Korrektheit ist wichtiger als eine große Menge an Inhalten.
- Baue keine Funktionen ein, die nur optisch existieren.
- Vermeide Platzhalter und nicht funktionierende Buttons.
- Erfinde keine lateinischen Grammatikregeln.
- Halte die Anwendung erweiterbar.
- Dokumentiere wichtige technische Entscheidungen.
- Teste regelmäßig und erstelle lokale Git-Commits.

**Beginne jetzt mit der Untersuchung des geöffneten Projektordners und erstelle anschließend einen konkreten Umsetzungsplan. Danach beginne selbstständig mit der Implementierung.**

