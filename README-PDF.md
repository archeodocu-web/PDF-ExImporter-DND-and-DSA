# PDF-Technik

Die Verarbeitung erfolgt direkt in den JavaScript-Dateien `scripts/pdf-engine.js`, `scripts/pdf-fields.js` und `scripts/pdf-local.js`. Die enthaltenen Originalvorlagen sind `templates/dnd.pdf` und `templates/dsa.pdf`. Es gibt keinen externen Dienst, keine Token-Eingabe und keine erforderliche Python-Installation.

Beim interaktiven Export werden Formularwerte und sichtbare Erscheinungsbilder aktualisiert. Die Original-PDF-Berechnungsskripte bleiben erhalten, werden aber vom Modul nicht ausgeführt. Beim Druckexport werden die sichtbaren Formular-Erscheinungsbilder in Seiteninhalte überführt. Es werden keine Foundry-Actor-Daten eingebettet.

Die vollständigen Regelberechnungen und die inverse Zuordnung sämtlicher PDF-Felder zu Foundry-Actor-Daten sind noch nicht verifiziert. Siehe README.md.

## Version 0.6.2
Beide Vorlagen wurden technisch normalisiert. Ungültige optionale Inhaltsmarkierungen (DSA), ein Schriftgewicht von 250 (DSA) eine unvollständige Ebenendefinition (D&D) und 131 fehlende Optionslisten in dynamischen DSA-Auswahlfeldern wurden korrigiert. Der Export schreibt eine vollständige klassische xref-Tabelle ohne verkettete Revisionen; die unveränderten PDF-Objekte bleiben bytegetreu erhalten. Der native Speicherdialog kontrolliert die geschriebenen Bytes durch erneutes Einlesen. Foxit und Acrobat wurden nicht nativ getestet.
