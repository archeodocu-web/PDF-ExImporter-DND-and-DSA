# **PDF Export Importer – Version 0.6.5**

Ein Modul für Foundry VTT, mit dem sich Charaktere aus Dungeons & Dragons 5e und Das Schwarze Auge 5 als PDF exportieren und wieder importieren lassen.

## **Kompatibilität**

| Einstellung | Version |
| ----------- | ------- |
| Minimum     | 14      |
| Verified    | 14      |
| Maximum     | 14      |

Das Modul funktioniert direkt in Foundry. Es werden keine zusätzlichen Programme oder externen Dienste benötigt.

## **Installation**

1. Foundry VTT schließen.
2. Den bisherigen Modulordner `pdf-export-importer` durch den neuen ersetzen.
3. Foundry VTT starten und das Modul aktivieren.
4. Das Modul über **Strg + Umschalt + P** oder die PDF-Schaltfläche am Charakterbogen öffnen.

## **Charakter exportieren**

1. Den Bereich **Export** öffnen.
2. Das Regelsystem auswählen.
3. Den gewünschten Charakter auswählen.
4. Die PDF exportieren und speichern.

Es stehen zwei PDF-Formate zur Verfügung.

| Format          | Funktion                                                             |
| --------------- | -------------------------------------------------------------------- |
| Interaktive PDF | Ausfüllbarer Charakterbogen mit eingebetteten Foundry-Charakterdaten |
| Druck-PDF       | Fertiger Charakterbogen zum Ausdrucken                               |

Auch leere Charakterbögen können exportiert werden.

## **Charakter importieren**

1. Den Bereich **Import** öffnen.
2. Eine PDF- oder JSON-Datei auswählen.
3. Die Datei einlesen.
4. Auf **Neuen Foundry-Akteur erstellen** klicken.

Der Charakter wird in der aktuellen Spielwelt angelegt. Bestehende Charaktere bleiben unverändert.

## **Versionsverlauf**

### **Version 0.6.5 – Importkorrektur**

- PDF- und JSON-Import überarbeitet.
- Erstellung neuer Charaktere direkt in Foundry.
- Fehler bei fehlenden Pflichtfeldern behoben.
- Verbesserte Speicherung der vollständigen Charakterdaten.

### **Version 0.6.4 – D&D-Charakterbogen**

- Gendersprache aus dem D&D-Charakterbogen entfernt.
- PDF-Layout und interaktive Formularfelder beibehalten.

### **Version 0.6.3 – Charakterdaten**

- Verbesserte Übernahme von Attributen, Kampfwerten und Fertigkeiten.
- Erweiterte Übernahme von Ausrüstung, Sonderfertigkeiten und Vermögen.
- Unterstützung von Charakterporträts.

### **Version 0.6.2 – Dateispeicherung**

- Verbesserter Speicherdialog.
- Überprüfung der gespeicherten PDF-Dateien.
- Probleme mit Blob-Links reduziert.

## **Bekannte Einschränkungen**

- Fremde PDFs ohne eingebettete Foundry-Daten können nur teilweise importiert werden.
- Nachträgliche Änderungen im PDF werden noch nicht vollständig in die Charakterdaten übernommen.
- Eingescannte Charakterbögen werden nicht unterstützt.
- Ein vollständiger Praxistest unter Foundry VTT 14 steht noch aus.

## **Verwendete Charakterbögen**

- **D&D 5e:** André Taendler, Version 2.8.3
- **DSA 5:** Thorsten Most, Heldendokument V1.86b

Die ursprünglichen Urhebervermerke bleiben erhalten. Die Weiterverbreitungsrechte wurden noch nicht geprüft.

<img width="3440" height="1440" alt="grafik" src="https://github.com/user-attachments/assets/7e3e5a7d-3d3c-4e93-a435-635defeadbed" />
