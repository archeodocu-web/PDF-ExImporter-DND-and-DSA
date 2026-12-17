# DSA5-Feldzuordnung – technische Referenz

Diese Datei dokumentiert die technischen Feldpfade, die der DSA5-Mapper aus einem Foundry-Actor ausliest. Sie ist keine Wiedergabe von Regeltexten.

**Referenz:** öffentliches Repository `Plushtoast/dsa5-foundryVTT`, Branch `foundry13`.

- Actor-Datenmodell: https://github.com/Plushtoast/dsa5-foundryVTT/tree/foundry13/modules/data/actor
- Charakter-Datenmodell: https://github.com/Plushtoast/dsa5-foundryVTT/blob/foundry13/modules/data/actor/character.js
- Eigenschaftsschema: https://github.com/Plushtoast/dsa5-foundryVTT/blob/foundry13/modules/data/actor/templates/characteristics.js
- Statusschema: https://github.com/Plushtoast/dsa5-foundryVTT/blob/foundry13/modules/data/actor/templates/status.js
- Detailschema: https://github.com/Plushtoast/dsa5-foundryVTT/blob/foundry13/modules/data/actor/templates/details.js
- Charakterbogen-Vorlagen: https://github.com/Plushtoast/dsa5-foundryVTT/tree/foundry13/templates/actors

## Actor-Systemfelder

| Bereich | Feldpfade |
|---|---|
| Eigenschaften | `system.characteristics.{mu,kl,in,ch,ff,ge,ko,kk}.{initial,species,advances,modifier}` |
| Lebenspunkte | `system.status.wounds.{current,max,value,initial,advances,modifier}` |
| Temporäre LeP | `system.status.temporaryLeP.{value,max}` |
| AsP / KaP | `system.status.astralenergy.*`, `system.status.karmaenergy.*` (`current`, `max`, `value` sowie weitere Modellwerte) |
| Abgeleitete Werte | `system.status.{soulpower,toughness,dodge,speed,initiative,fatePoints,size}` |
| Regeneration | `system.status.regeneration.{LePMod,LePTemp,AsPMod,AsPTemp,KaPMod,KaPTemp}` |
| Charakterdetails | `system.details.{species,gender,culture,career,socialstate,Home,family,age,haircolor,eyecolor,height,weight,distinguishingmark}.value` |
| Erfahrung | `system.details.experience.{total,spent}` |
| Texte | `system.details.{biography,notes}` einschließlich `value`, `ownerdescription` und `gmdescription` soweit vorhanden |

## Item-Zuordnung

| Foundry-Item-Typ | Ausgewertete Felder |
|---|---|
| `skill` | `system.characteristic1.value`, `characteristic2.value`, `characteristic3.value`, `talentValue.value` |
| `combatskill` | `system.guidevalue.value`, `talentValue.value`, `attack.value`, `parry.value` |
| `spell`, `liturgy`, `blessing` | Name, FW soweit vorhanden, Kosten, Reichweite, Beschreibung |
| `meleeweapon`, `rangeweapon` | Attacke, Parade, Schaden, Reichweite |
| `armor` | Rüstungsschutz, Belastung, Gewicht, Beschreibung |
| `equipment`, `consumable`, `ammunition`, `container`, `plant`, `poison`, `disease`, `book` | Menge, Gewicht, Preis und Beschreibung soweit vorhanden |
| `advantage`, `disadvantage`, `specialability`, `trait` | Typ, AP-/Wertfeld soweit vorhanden, Beschreibung |

Werte, die im konkreten Export fehlen oder anders strukturiert sind, bleiben leer oder werden – sofern sie im unbekannten Systemteil liegen – als zusätzliche Feldpfade ausgegeben. Der Exporter berechnet keine DSA5-Regelwerte neu.
