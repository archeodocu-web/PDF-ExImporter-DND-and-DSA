# PDF Export Importer

**Version 0.6.3 für Foundry VTT 14**

Mit diesem Modul kannst du Charaktere aus **Dungeons & Dragons 5e** und **Das Schwarze Auge 5** als PDF-Charakterbögen exportieren. Außerdem kannst du unterstützte PDFs und Foundry-JSON-Dateien einlesen und als Grundlage für einen neuen PDF-Export verwenden.

Die beiden Charakterbogen-Vorlagen sind im Modul enthalten. Du brauchst weder ein zusätzliches Programm noch eine Python-Installation oder einen externen PDF-Dienst. Die Verarbeitung findet im Foundry-Client statt.

## Was kann das Modul?

- Charaktere aus deiner Foundry-Welt als PDF exportieren.
- Bereits importierte Charakterdaten als Grundlage für einen Export verwenden.
- Leere Charakterbögen für D&D 5e und DSA 5 erstellen.
- Interaktive PDFs mit ausfüllbaren Formularfeldern erzeugen.
- Druckversionen ohne Formularfelder erstellen.
- Unterstützte PDFs und Foundry-Actor-JSON-Dateien einlesen.
- Erkannte PDF-Felder und eingebettete Charakterdaten als JSON sichern.

**Wichtig:** Das Modul befindet sich noch in Entwicklung. Nicht alle Felder werden bereits vollständig übernommen. Bitte kontrolliere den fertigen Charakterbogen, bevor du ihn verwendest.

## Installation

1. Schließe Foundry VTT vollständig.
2. Falls bereits eine ältere Version installiert ist, entferne den bisherigen Ordner:

   `Data/modules/pdf-export-importer`

3. Kopiere den gleichnamigen Ordner aus dem ZIP nach `Data/modules/`.
4. Starte Foundry VTT 14 und aktiviere das Modul in deiner Welt.
5. Öffne das Modul mit **Strg + Umschalt + P** oder über die PDF-Aktion am Charakterbogen.

Die Tastenkombination kannst du in den Foundry-Einstellungen ändern.

> **Beim Aktualisieren:** Bitte den alten Modulordner vollständig ersetzen und die neuen Dateien nicht einfach darüberkopieren. So bleiben keine veralteten Dateien zurück.

## Einen Charakter als PDF exportieren

1. Öffne das Modul.
2. Wähle die Quelle für deinen Charakter:
   - einen Charakter aus der aktuellen Foundry-Welt,
   - einen zuvor importierten Charakter oder
   - eine leere Vorlage.
3. Wähle das gewünschte Regelsystem und gegebenenfalls den Charakter aus.
4. Klicke auf **PDF exportieren** oder **Druck-PDF exportieren**.

Spieler können die Charaktere auswählen, für die sie in Foundry die entsprechenden Berechtigungen haben.

### Interaktives PDF oder Druck-PDF?

**PDF exportieren** erstellt einen ausfüllbaren Charakterbogen. Wenn die ursprünglichen Foundry-Daten vorhanden sind, werden sie zusätzlich als `foundry-actor.json` in die PDF-Datei eingebettet. Diese Daten können auch Informationen enthalten, die auf dem sichtbaren Charakterbogen nicht erscheinen.

**Druck-PDF exportieren** erstellt eine PDF-Datei ohne ausfüllbare Formularfelder und ohne eingebettete Foundry-JSON. Diese Variante eignet sich zum Ausdrucken oder Weitergeben, wenn die zusätzlichen Charakterdaten nicht enthalten sein sollen.

Erweiterte Felder und eine HTML-Druckansicht sind optional verfügbar.

### D&D und DSA in unterschiedlichen Welten

Wenn du einen Charakter direkt aus der aktuellen Foundry-Welt exportierst, muss der gewählte Charakterbogen zum Regelsystem dieser Welt passen.

Du kannst aber beispielsweise in einer DSA-Welt eine passende D&D-JSON oder ein unterstütztes D&D-PDF importieren und diese Daten anschließend für einen D&D-PDF-Export verwenden.

Das Modul übersetzt dabei keine Charaktere oder Regeln zwischen D&D und DSA.

## PDF oder JSON importieren

1. Öffne den Importbereich des Moduls.
2. Wähle eine PDF-Datei oder eine Foundry-Actor-JSON aus.
3. Lies die Datei ein.
4. Wechsle zum Export-Tab. Dort stehen die erkannten Daten als Quelle zur Verfügung.

Der Import verändert keine bestehenden Foundry-Charaktere und legt auch nicht automatisch neue Charaktere in deiner Welt an.

Bei PDFs anderer Herkunft kann das Modul Daten nur dann erkennen, wenn deren Formularfelder bekannte Namen verwenden. Gescannte PDFs und bereits abgeflachte PDFs ohne Formularfelder lassen sich nicht als Charakterdaten importieren.

**Bitte beachten:** Änderungen, die du später in den PDF-Feldern vornimmst, werden nicht automatisch vollständig in die eingebetteten Foundry-Daten zurückgeschrieben.

## Wo wird die PDF gespeichert?

Wenn dein Browser die Funktion unterstützt, öffnet das Modul beim Export einen **Speichern-unter-Dialog**. Du kannst dann den Speicherort und den Dateinamen selbst wählen.

Steht diese Funktion nicht zur Verfügung, verwendet das Modul im Browser den normalen Download. In diesem Fall kann es nur melden, dass der Download gestartet wurde.

Sollte der Export in der Foundry-Desktop-App keinen Speicherdialog öffnen, kannst du dieselbe Foundry-Welt in Chrome oder Edge aufrufen und es dort erneut versuchen. Bei einer lokalen Installation lautet die Adresse häufig:

`http://localhost:30000`

Die tatsächliche Adresse hängt von deiner Foundry-Konfiguration ab. Der Speicherdialog der Windows-Desktop-App wurde noch nicht in einer laufenden Foundry-Installation getestet.

## Was wird übernommen?

Das Modul unterstützt Datenstrukturen von **dnd5e 6.x** und **dsa5 8.x**. Dazu gehören unter anderem:

- **D&D:** Eigenschaften wie Rüstungsklasse und Initiative, Bewegung, Sinne, Sprachen, Werkzeuge, Ausrüstung, Trefferwürfel sowie Angriffs- und Schadenswerte.
- **DSA:** Lebensenergie, Schicksalspunkte, Waffenwerte, Geld, Inventar, Sprachen und Schriften, Sonderfertigkeiten und Kampftechniken.

Bei direkt aus Foundry exportierten Charakteren verwendet das Modul bevorzugt die Werte, die Foundry bereits berechnet hat.

Bei importierten JSON-Rohdaten sind nur begrenzte eigene Berechnungen möglich. Komplexe aktive Effekte, Hausregeln und situationsabhängige Kampfmodifikatoren lassen sich ohne das passende laufende Regelsystem möglicherweise nicht vollständig übernehmen. DSA-Abenteuerpunkte werden aus den Quelldaten übernommen und nicht neu berechnet.

Ein Porträt wird nur eingebettet, wenn das Bild im aktuellen Foundry-Client verfügbar ist. Eine JSON-Datei enthält normalerweise nur den Pfad zum Bild, nicht das Bild selbst.

Der enthaltene DSA-Bogen bietet 14 Hauptzeilen und 19 feste AP-Zeilen für Kampftechniken. Weitere Techniken werden zusätzlich im Notizfeld aufgeführt.

## Bekannte Einschränkungen

- **Feldzuordnung:** Die Zuordnung zu den beiden enthaltenen deutschen Vorlagen ist noch nicht vollständig. Fehlende oder nicht erkannte Werte bleiben leer. Hinweise zu nicht zugeordneten Feldern erscheinen in der Konsole.
- **Berechnungen im PDF:** Die ursprünglichen PDF-JavaScript-Berechnungen bleiben im interaktiven Export erhalten. Sie werden nicht in Foundry ausgeführt, sondern gegebenenfalls später vom PDF-Reader. Ob alle Berechnungen funktionieren, hängt vom verwendeten Reader ab und ist noch nicht vollständig mit Adobe Acrobat geprüft.
- **PDF-Kompatibilität:** Verschlüsselte oder ungewöhnlich aufgebaute PDFs werden möglicherweise nicht unterstützt.
- **Sonderzeichen:** Manche Zeichen außerhalb des verwendeten WinAnsi-Zeichensatzes können in der sichtbaren Darstellung ersetzt werden. Der Unicode-Wert des Formularfelds bleibt dabei erhalten.
- **DSA-Vorlage:** Die bereitgestellte Originalvorlage war zuvor mit einem Beispielcharakter namens Walter ausgefüllt. Charakterfelder und alte Revisionen wurden bereinigt; feste Feldeinstellungen und ursprüngliche JavaScript-Aktionen bleiben erhalten.

## Teststand

Das Modul wurde mit zwei Beispielcharakteren sowie mit Node.js und Chromium getestet. Dabei wurde die Foundry-V14-Dialog-API simuliert; die Vorlagen lagen lokal als Testdateien vor. Die erzeugten PDFs wurden außerdem mit PyMuPDF und visuell geprüft.

**Ein Test in einer tatsächlich laufenden Foundry-V14-Installation und ein vollständiger Test der Berechnungen in Adobe Acrobat stehen noch aus.**

Die JSON-Dateien der getesteten Nutzercharaktere sind nicht im Installationspaket enthalten. Der Regressionstest `tests/real-regression.test.mjs` erwartet deren Dateipfade als Argumente.

## Quellen und Rechte

Die enthaltenen Charakterbögen wurden vom Nutzer bereitgestellt:

- **D&D 5e:** André Taendler, Charakterbogen v2.8.3
- **DSA 5:** Thorsten Most, DSA5-Heldendokument V1.86b

Die Urhebervermerke bleiben erhalten. Die Rechte zur Weiterverbreitung der Vorlagen wurden noch nicht geprüft und müssen vor einer Veröffentlichung separat geklärt werden.

<img width="3440" height="1440" alt="grafik" src="https://github.com/user-attachments/assets/b4765c73-67ba-4dc5-8d1e-6afe98919777" />

