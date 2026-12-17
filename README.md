# PDF Export Importer 0.6.3

Eigenständiges Foundry-VTT-14-Modul für D&D 5e und DSA 5. Die beiden PDF-Charakterbögen und die JavaScript-PDF-Engine liegen im Modulordner. Die Verarbeitung erfolgt direkt im Foundry-Client; außer dem üblichen Foundry-Zugriff zum Laden der Moduldateien ist keine Serververbindung erforderlich. Keine externe PDF-Brücke, kein Token, keine Python-Installation, keine Startdatei.

## Installation

1. Foundry vollständig schließen.
2. Den alten Ordner `Data/modules/pdf-export-importer` durch den gleichnamigen Ordner aus dem ZIP ersetzen (nicht darüberkopieren, damit die alten Startdateien verschwinden).
3. Foundry VTT 14 starten, Modul aktivieren.
4. Über `Strg+Umschalt+P` öffnen oder die PDF-Aktion am Charakterbogen verwenden. Die Tastaturbelegung ist konfigurierbar.

## Bedienung

**Export:** Charakterquelle (Foundry-Welt, zuvor importierter Charakter oder leere Vorlage) auswählen, gegebenenfalls Charakter auswählen, `PDF exportieren` klicken. Beide Regelsysteme sind auswählbar. Bei einem lebenden Foundry-Akteur muss die Vorlage zum Regelsystem der aktuellen Welt passen. Ein D&D-Charakter kann in einer DSA-Welt über den Import einer passenden JSON/PDF als Exportquelle genutzt werden. Das Modul übersetzt keine DSA-Regeln in D&D-Regeln oder umgekehrt. Ein Spieler kann seine berechtigten Akteure auswählen.

`PDF exportieren` erstellt einen interaktiven AcroForm-Charakterbogen und bettet, falls vorhanden, die ursprünglichen Foundry-Daten als `foundry-actor.json` ein. Die Datei enthält dadurch auch Daten, die möglicherweise nicht auf den PDF-Seiten sichtbar sind. `Druck-PDF exportieren` erzeugt eine Datei ohne interaktive Formularfelder und ohne eingebettete Actor-JSON. Die erweiterten Felder und HTML-Druckansicht sind optional.

**Import:** PDF oder Actor-JSON auswählen, einlesen. Die erkannten Daten stehen im Export-Tab als Quelle bereit. Fremde PDFs werden nur bei bekannten Formularfeldnamen erkannt. Gescannte oder bereits abgeflachte PDFs sind nicht als Charakterdaten importierbar. Der Import überschreibt keine Foundry-Akteure und legt noch keine neuen Akteure automatisch an. Die PDF-Felder und eingebettete JSON können als JSON gesichert werden. Die PDF-Feldänderungen werden nicht automatisch vollständig in die Actor-JSON zurückübersetzt.

## Technische Grenzen

- Die Zuordnung ist für die beiden enthaltenen deutschen Vorlagen implementiert, aber noch nicht lückenlos. Fehlende/abweichende Quellwerte bleiben leer; Konsolenhinweise melden nicht zuordenbare Felder.
- Die DSA5-Originalvorlage war mit Walter ausgefüllt. Charakterfelder und alte Revisionen wurden bereinigt; feste Feldkonfiguration und ursprüngliche JavaScript-Aktionen bleiben erhalten.
- Die Original-PDF-JavaScript-Berechnungen bleiben beim interaktiven Export erhalten, werden jedoch nicht in Foundry ausgeführt. Ob alle Rechnungen im PDF funktionieren, hängt vom PDF-Reader ab; die vollständige Acrobat-Berechnungslogik ist nicht verifiziert.
- Die selbst entwickelte PDF-Engine unterstützt klassische xref-Tabellen, Flate-xref-/Objektstreams und die relevanten AcroForm-Felder. Verschlüsselte oder abweichende PDF-Formate können nicht unterstützt sein. Für die Textanzeige wird eine WinAnsi-Schrift verwendet; Unicode außerhalb dieses Zeichensatzes kann in sichtbaren Feldwerten ersetzt erscheinen (der Unicode-Formularwert bleibt erhalten).
- Getestet mit beiden Beispielcharakteren, Node.js, Chromium (simulierte V14-Dialog-API, lokale Vorlagendateien als Fixture), PDF-Validierung durch PyMuPDF und visueller Kontrolle. Eine echte laufende Foundry-V14-Installation und ein kompletter Adobe-Acrobat-Regeltest standen nicht zur Verfügung.

## Quellen

D&D 5e: André Taendler, Charakterbogen v2.8.3. DSA 5: Thorsten Most, DSA5-Heldendokument V1.86b. Beide Vorlagen wurden vom Nutzer bereitgestellt. Urhebervermerke bleiben erhalten. Weiterverbreitungsrechte sind nicht geprüft; vor Veröffentlichung separat klären.

## Speichern unter (0.6.2)

Beim PDF-Export wird zuerst der native Dateispeicherdialog geöffnet, falls der Client `showSaveFilePicker` unterstützt. Der gewählte Dateiname wird erst nach erfolgreichem Schreiben, Schließen und bytegenauem Rücklesen der Datei als gespeichert gemeldet. Abbrechen beendet den Vorgang ohne PDF-Erzeugung. Normale Browser ohne diese API nutzen den gewöhnlichen Download, der nur als gestartet gemeldet wird. Erkennt das Modul einen Desktopclient ohne Speicher-API, wird kein Blob-Link geöffnet. In diesem Fall dieselbe laufende Foundry-Welt in Chrome oder Edge aufrufen und exportieren (lokal üblicherweise `http://localhost:30000`, abhängig von der Serverkonfiguration). Kein Zusatzprogramm und keine PDF-Brücke. Der native Dialog in Foundrys tatsächlicher Windows-Desktop-App ist nicht live getestet.

## Version 0.6.3 – reale Charakterdaten

Feldzuordnungen für dnd5e 6.x und dsa5 8.x ergänzt. D&D: Rüstungsklasse, Initiative, neue movement/senses-Struktur, Sprachen/Werkzeuge, Ausrüstungsübungen, Trefferwürfel, Angriffs- und Schadenswerte einschließlich einfacher numerischer aktiver Effekte, Last, Größenkategorie und Klassen-/Volksmerkmale. DSA: aktuelle LE aus `status.wounds.value`, Grund-/Maximalwerte, Schicksalspunkte, Waffenparameter, Geld, Inventarorte, Sprachen/Schriften, Sonderfertigkeiten nach Kategorien und Kampftechniken. Die DSA-Vorlage besitzt 14 Hauptzeilen und 19 feste AP-Zeilen. Weitere Techniken erscheinen zusätzlich im Notizfeld. Porträt wird nur eingebettet, wenn das Bild im aktuellen Foundry-Client tatsächlich verfügbar ist; ein JSON allein enthält normalerweise nur einen Bildpfad. Die Vorlage bleibt interaktiv.

Bei einem direkt exportierten Actor werden die von Foundry bereitgestellten berechneten Werte bevorzugt. Für importierte JSON-Rohdaten gibt es begrenzte Grundwertberechnungen; komplexe aktive Effekte, Hausregeln und situationsabhängige Kampfmodifikatoren lassen sich ohne das passende laufende Regelsystem nicht vollständig rekonstruieren. DSA-AP werden aus der Quelle übernommen und nicht neu berechnet. PDF-JavaScript wird weiterhin erst im jeweiligen PDF-Reader ausgeführt. Die Test-JSONs der Nutzercharaktere sind nicht Bestandteil des Installationspakets. Der Regressionstest `tests/real-regression.test.mjs` erwartet deren Pfade als Argumente.
