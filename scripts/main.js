import { importJSON, importPDF, actorForCreation, actorForJSON } from "./import-actor.js";
import { exportDirectPDF, exportPDFBytes, readPDFFile, mapFields, detectSystem, download, safeName, saveMessage } from "./pdf-local.js";
/* PDF Export Importer – Foundry VTT 14
 * Imports an explicitly selected D&D 5e or DSA5 Actor JSON and creates an editable A4 print view.
 * PDF processing runs entirely in Foundry’s browser.
 */
const MODULE_ID = "pdf-export-importer";
const MODULE_TITLE = "PDF Export Importer";

const DND_ABILITIES = [
  ["str", "Stärke"], ["dex", "Geschicklichkeit"], ["con", "Konstitution"],
  ["int", "Intelligenz"], ["wis", "Weisheit"], ["cha", "Charisma"]
];
const DND_SKILLS = {
  acr: ["Akrobatik", "dex"], ani: ["Tierkunde", "wis"], arc: ["Arkane Kunde", "int"],
  ath: ["Athletik", "str"], dec: ["Täuschen", "cha"], his: ["Geschichte", "int"],
  ins: ["Motiv erkennen", "wis"], itm: ["Einschüchtern", "cha"], inv: ["Nachforschungen", "int"],
  med: ["Heilkunde", "wis"], nat: ["Naturkunde", "int"], prc: ["Wahrnehmung", "wis"],
  prf: ["Auftreten", "cha"], per: ["Überzeugen", "cha"], rel: ["Religion", "int"],
  slt: ["Fingerfertigkeit", "dex"], ste: ["Heimlichkeit", "dex"], sur: ["Überleben", "wis"]
};
const DSA_CHARACTERISTICS = [
  ["mu", "Mut"], ["kl", "Klugheit"], ["in", "Intuition"], ["ch", "Charisma"],
  ["ff", "Fingerfertigkeit"], ["ge", "Gewandtheit"], ["ko", "Konstitution"], ["kk", "Körperkraft"]
];
const DSA_LABELS = {
  characteristics: "Eigenschaften", status: "Abgeleitete Werte", details: "Persönliche Angaben",
  species: "Speziesmodifikator", initial: "Startwert", advances: "Steigerungen", modifier: "Modifikator",
  gearmodifier: "Ausrüstungsmodifikator", current: "Aktuell", max: "Maximum", value: "Wert",
  wounds: "Lebenspunkte (LeP)", temporaryLeP: "Temporäre LeP", astralenergy: "Astralpunkte (AsP)",
  karmaenergy: "Karmapunkte (KaP)", soulpower: "Seelenkraft", toughness: "Zähigkeit", dodge: "Ausweichen",
  speed: "Geschwindigkeit", initiative: "Initiative", fatePoints: "Schicksalspunkte", regeneration: "Regeneration",
  LePTemp: "Temporäre LeP-Regeneration", AsPTemp: "Temporäre AsP-Regeneration", KaPTemp: "Temporäre KaP-Regeneration",
  LePMod: "LeP-Regenerationsmodifikator", AsPMod: "AsP-Regenerationsmodifikator", KaPMod: "KaP-Regenerationsmodifikator",
  size: "Größenkategorie", experience: "Erfahrung", total: "Gesamt-AP", spent: "Ausgegebene AP",
  species: "Spezies", culture: "Kultur", career: "Profession", gender: "Geschlecht", socialstate: "Stand",
  Home: "Heimat", family: "Familie", age: "Alter", haircolor: "Haarfarbe", eyecolor: "Augenfarbe",
  height: "Größe", weight: "Gewicht", distinguishingmark: "Besonderes Merkmal", biography: "Biografie", notes: "Notizen",
  talentValue: "Fertigkeitswert", characteristic1: "Probe-Attribut 1", characteristic2: "Probe-Attribut 2",
  characteristic3: "Probe-Attribut 3", attack: "Attacke", parry: "Parade", damage: "Schaden", reach: "Reichweite",
  protection: "Rüstungsschutz", quantity: "Menge", weight: "Gewicht", price: "Preis", description: "Beschreibung",
  spells: "Zauber", liturgies: "Liturgien", skill: "Talent", combatskill: "Kampftechnik"
};
const DSA_TYPES = {
  skill: "Talent", combatskill: "Kampftechnik", spell: "Zauber", liturgy: "Liturgie", blessing: "Segnung",
  specialability: "Sonderfertigkeit", advantage: "Vorteil", disadvantage: "Nachteil", meleeweapon: "Nahkampfwaffe",
  rangeweapon: "Fernkampfwaffe", armor: "Rüstung", equipment: "Ausrüstung", consumable: "Verbrauchsgegenstand",
  ammunition: "Munition", container: "Behälter", plant: "Pflanze", poison: "Gift", disease: "Krankheit",
  book: "Buch", trait: "Eigenschaft", career: "Profession", culture: "Kultur", species: "Spezies", familiar: "Vertrauter"
};

if (typeof Hooks !== "undefined") {
  Hooks.once("init", () => game.keybindings.register(MODULE_ID,"open",{name:"PDF Export Importer öffnen",editable:[{key:"KeyP",modifiers:["CONTROL","SHIFT"]}],onDown:()=>{PDFExportImporter.open();return true;},restricted:false}));
  Hooks.once("ready", () => {
    console.log(`${MODULE_ID} | Version ${game.modules.get(MODULE_ID)?.version ?? "0.6.4"} | Bereit`);
    const module = game.modules.get(MODULE_ID);
    if (module) module.api = { open: () => PDFExportImporter.open(), exportActor: exportWorldActor };
  });

  Hooks.on("renderActorDirectory", (_app, html) => {
    const root = html?.[0] ?? html;
    if (!root?.querySelector || root.querySelector("[data-pdf-export-importer-launcher]")) return;
    const header = root.querySelector(".header-actions");
    if (!header) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "header-control";
    button.setAttribute("data-pdf-export-importer-launcher", "");
    button.innerHTML = '<i class="fas fa-file-pdf"></i> PDF Export Importer';
    button.addEventListener("click", () => PDFExportImporter.open());
    header.appendChild(button);
  });

  const addSheetButton = (app, html) => {
    const root = app.element?.[0] ?? app.element ?? html?.[0] ?? html;
    if (!root?.querySelector || root.querySelector("[data-pei-sheet-launcher]")) return;
    const header = root.querySelector(".window-header .window-controls") || root.querySelector(".window-header");
    if (!header) return;
    const button = document.createElement("a");
    button.className = "header-control";
    button.href = "#";
    button.title = "Charakterbogen als PDF exportieren";
    button.setAttribute("data-pei-sheet-launcher", "");
    button.innerHTML = '<i class="fas fa-file-pdf"></i>';
    button.addEventListener("click", (event) => {
      event.preventDefault();
      exportWorldActor(app.actor ?? app.document);
    });
    header.prepend(button);
  };
  Hooks.on("renderActorSheet", (app, html) => {
    const V2 = globalThis.foundry?.applications?.api?.ApplicationV2;
    if (!V2 || !(app instanceof V2)) addSheetButton(app, html);
  });
  // V14 ApplicationV2: use Foundry's supported header-control API.
  Hooks.on("getHeaderControlsApplicationV2", (app, controls) => {
    const actor = app.actor ?? app.document;
    if (!canExport(actor) || actor?.documentName !== "Actor" || !["dnd5e", "dsa5"].includes(game.system.id)) return;
    if (typeof actor.toObject !== "function" || controls.some(c => c.action === "pei-export-pdf")) return;
    controls.push({action: "pei-export-pdf", icon: "fa-solid fa-file-pdf", label: "PDF exportieren", onClick: () => exportWorldActor(actor)});
  });
  // Older sheets which do not use ApplicationV2 retain the legacy button.
  Hooks.on("renderActorSheetV2", (app, html) => {
    if (!globalThis.foundry?.applications?.api?.ApplicationV2 || !(app instanceof globalThis.foundry.applications.api.ApplicationV2)) addSheetButton(app, html);
  });
  Hooks.on("getActorContextOptions", (_html, entries) => {
    entries.push({label:"PDF exportieren", icon:'<i class="fas fa-file-pdf"></i>', condition: el => Boolean(game.actors.get((el?.[0] ?? el)?.dataset?.documentId ?? (el?.[0] ?? el)?.dataset?.entryId)), callback: el => exportWorldActor(game.actors.get((el?.[0] ?? el)?.dataset?.documentId ?? (el?.[0] ?? el)?.dataset?.entryId))});
  });
}

function actorData(actor) {
  const data=actor.toObject(false);
  data._stats={...data._stats,systemId:game.system.id};
  data._peiPrepared=true;
  // Keep the existing visual mapping; use the raw source for lossless PDF re-import.
  const source=actor.toObject(true);
  source._stats={...source._stats,systemId:game.system.id};
  Object.defineProperty(data,"_peiSource",{value:source,enumerable:false});
  return data;
}
function canExport(actor) { return actor && (game.user?.isGM || actor.isOwner !== false); }
function exportWorldActor(actor) {
  const system = {dnd5e:"dnd",dsa5:"dsa"}[game.system.id];
  if (!system || !canExport(actor)) return ui.notifications.error("PDF-Export unterstützt D&D 5e und DSA 5.");
  return exportDirectPDF(system, actorData(actor));
}

class PDFExportImporter {
  static open(initialActor = null) {
    const worldActors = (game.actors?.contents ?? []).filter(canExport).sort((a,b)=>a.name.localeCompare(b.name));
    if (canExport(initialActor) && !worldActors.some(a=>a.id===initialActor.id)) worldActors.push(initialActor);
    const worldOptions = worldActors.map(actor => `<option value="${escapeHTML(actor.id || actor._id || "")}">${escapeHTML(actor.name || "Unbenannt")}</option>`).join("");
    const content = document.createElement("div");
    const inner = document.createElement("div");
    inner.className = "pei-app";
    content.append(inner);
    inner.innerHTML = `
      <nav class="pei-tabs" role="tablist" aria-label="PDF Export Importer">
        <button type="button" role="tab" id="pei-tab-import" aria-controls="pei-panel-import" aria-selected="false" data-pei-tab="import"><i class="fas fa-file-import"></i> Import</button>
        <button type="button" role="tab" id="pei-tab-export" aria-controls="pei-panel-export" aria-selected="true" data-pei-tab="export"><i class="fas fa-file-export"></i> Export</button>
      </nav>
      <div id="pei-panel-import" class="pei-tab-panel" role="tabpanel" aria-labelledby="pei-tab-import" hidden>
        <section class="pei-section">
          <h3>PDF importieren</h3>
          <p>Originalbogen für D&D 5e oder DSA 5 auswählen. Die Formularfelder und ein eventuell eingebetteter Foundry-Akteur werden eingelesen.</p>
          <label for="pei-pdf-file">PDF-Datei</label><input id="pei-pdf-file" type="file" accept=".pdf,application/pdf">
          <button type="button" id="pei-read-pdf">PDF einlesen</button>
        </section>
        <section class="pei-section">
          <h3>Foundry-JSON importieren</h3>
          <label for="pei-import-system">Regelsystem für JSON</label><select id="pei-import-system"><option value="dnd">D&amp;D 5e</option><option value="dsa">DSA 5</option></select>
          <label for="pei-json-file">JSON-Datei</label><input id="pei-json-file" type="file" accept=".json,application/json">
          <button type="button" id="pei-read-json">JSON einlesen</button>
          <details class="pei-paste"><summary>JSON direkt einfügen</summary><textarea id="pei-json-text" rows="5" spellcheck="false" placeholder="Foundry-Actor-JSON"></textarea><button type="button" id="pei-parse-paste">JSON übernehmen</button></details>
        </section>
        <section class="pei-section" id="pei-import-result" hidden>
          <h3>Importierte Daten</h3><p id="pei-import-info"></p>
          <details id="pei-read-fields" hidden><summary>PDF-Formularwerte ansehen</summary><textarea id="pei-import-fields" rows="8" readonly></textarea></details>
          <p class="pei-note" id="pei-import-note">Die Daten stehen im Export-Tab als Quelle bereit.</p>
          <div class="pei-actions"><button type="button" id="pei-create-actor" hidden>Neuen Foundry-Akteur erstellen</button><button type="button" id="pei-save-import" hidden>Foundry-JSON sichern</button></div>
        </section>
        <p id="pei-import-status" class="pei-note" role="status"></p>
      </div>
      <div id="pei-panel-export" class="pei-tab-panel" role="tabpanel" aria-labelledby="pei-tab-export">
        <section class="pei-section">
          <h3>Charakterquelle auswählen</h3>
          <label for="pei-source">Quelle</label><select id="pei-source"><option value="world">Akteur aus der Foundry-Welt</option><option value="import" disabled>Importierter Charakter / PDF</option><option value="blank">Leere Originalvorlage</option></select>
          <div id="pei-world-source"><label for="pei-world-actor">Foundry-Akteur</label><select id="pei-world-actor"><option value="">– Akteur auswählen –</option>${worldOptions}</select></div>
          <label for="pei-export-system">Regelsystem</label><select id="pei-export-system"><option value="dnd">D&amp;D 5e</option><option value="dsa">DSA 5</option></select>
          <p id="pei-export-info" class="pei-note"></p>
        </section>
        <section class="pei-section">
          <h3>PDF-Ausgabe</h3>
          <div class="pei-actions"><button type="button" class="pei-export" id="pei-export"><i class="fas fa-file-pdf"></i> PDF exportieren</button><button type="button" id="pei-flat">Druck-PDF exportieren</button></div>
          <details id="pei-edit-details"><summary>PDF-Felder vor dem Export bearbeiten</summary><button type="button" id="pei-map">PDF-Felder laden</button><textarea id="pei-fields" rows="10" spellcheck="false" placeholder="Feldwerte werden nach dem Laden angezeigt."></textarea><p class="pei-note">Geänderte Feldwerte überschreiben die zugeordneten Werte beim PDF-Export.</p><button type="button" id="pei-reset-fields">Bearbeitung zurücksetzen</button></details>
          <details id="pei-html-details"><summary>Alternative HTML-Druckansicht</summary><label class="pei-check"><input type="checkbox" id="pei-images" checked> Charakterbild übernehmen</label><label class="pei-check"><input type="checkbox" id="pei-editable" checked> Druckansicht bearbeitbar</label><button type="button" id="pei-preview-print">HTML-Druckansicht öffnen</button></details>
        </section>
        <p id="pei-export-status" class="pei-note" role="status"></p>
      </div>`;
    // V14 requires a plain, attribute-free outer div. Styling belongs to its child.
    return foundry.applications.api.DialogV2.wait({
      window: {title: MODULE_TITLE, resizable: true},
      position: {width: 740, height: Math.min(780, Math.max(480, window.innerHeight - 80))},
      content, modal: false, rejectClose: false,
      buttons: [{action: "close", label: "Schließen"}],
      render: (_event, dialog) => this.bind(dialog.element, initialActor)
    }).catch(error => ui.notifications.error("PDF Export Importer: " + error.message));
  }

  static bind(root, initialActor = null) {
    const $ = selector => root.querySelector(selector);
    const app = $(".pei-app");
    if (!app || app.dataset.peiBound) return;
    app.dataset.peiBound = "true";
    const worldSystem = {dnd5e: "dnd", dsa5: "dsa"}[game.system.id];
    const state = {imported: null, fieldsActive: false, busy: false, created: false, initialActor};
    const status = (where, message, error = false) => {
      const element = $(`#pei-${where}-status`); element.textContent = message;
      element.classList.toggle("pei-error", error);
    };
    const switchTab = tab => {
      for (const name of ["import", "export"]) {
        const active = name === tab;
        $(`#pei-tab-${name}`).setAttribute("aria-selected", String(active));
        $(`#pei-tab-${name}`).tabIndex = active ? 0 : -1;
        $(`#pei-panel-${name}`).hidden = !active;
      }
    };
    root.querySelectorAll("[data-pei-tab]").forEach(button => {
      button.onclick = () => switchTab(button.dataset.peiTab);
      button.onkeydown = event => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const tab = event.key === "Home" ? "import" : event.key === "End" ? "export" : button.dataset.peiTab === "import" ? "export" : "import";
        switchTab(tab); $(`#pei-tab-${tab}`).focus();
      };
    });
    switchTab("export");
    $("#pei-import-system").value = worldSystem || "dnd";
    $("#pei-export-system").value = worldSystem || "dnd";
    const run = (where, callback) => async () => {
      if (state.busy) return;
      state.busy = true;
      const buttons = [...app.querySelectorAll("button, select, input, textarea")].filter(b => !b.disabled && b.getAttribute("role") !== "tab");
      buttons.forEach(b => b.disabled = true);
      try { status(where, "Verarbeitung …"); await callback(); }
      catch (error) { status(where, error.message, true); }
      finally { buttons.forEach(b => b.disabled = false); state.busy = false; refreshImport(); refreshExport(); }
    };
    const resetFields = () => { state.fieldsActive = false; $("#pei-fields").value = ""; };
    const canCreateActor = () => {
      const cls=globalThis.CONFIG?.Actor?.documentClass;
      return typeof cls?.canUserCreate === "function" ? cls.canUserCreate(game.user) : Boolean(game.user?.isGM);
    };
    function refreshImport() {
      const data=state.imported, button=$("#pei-create-actor");
      const same=Boolean(data && data.system===worldSystem);
      button.hidden=!data?.actor || !same || !canCreateActor();
      button.disabled=state.busy || state.created;
      $("#pei-save-import").hidden=!data?.actor;
      button.textContent=state.created ? "Akteur erstellt" : "Neuen Foundry-Akteur erstellen";
      if(!data) return;
      const notes=["Zum Import in die Welt einen neuen Akteur erstellen. Vorhandene Akteure bleiben unverändert."];
      if(data.partial) notes.push("PDF ohne eingebettete Foundry-Daten: Grundwerte und DSA-Talente werden übernommen. Weitere Formularwerte bleiben in den Akteur-Flags erhalten. Bitte den Akteur prüfen.");
      else if(data.fields) notes.push("Eingebettete Foundry-Daten werden übernommen. Nachträgliche PDF-Feldänderungen werden nicht automatisch zurückgeschrieben.");
      if(data.legacyPrepared) notes.push("Dieses ältere PDF kann unvollständige Foundry-Regeldaten enthalten. Für vollständige Daten die ursprüngliche Actor-JSON oder einen neuen PDF-Export verwenden.");
      if(!same) notes.push("Akteure können nur im passenden Regelsystem erstellt werden.");
      else if(!canCreateActor()) notes.push("Zum Erstellen werden die entsprechenden Foundry-Rechte benötigt.");
      $("#pei-import-note").textContent=notes.join(" ");
    }
    const clearImport = () => {
      state.wasImportSource=$("#pei-source").value==="import";
      state.imported=null; state.created=false;
      $("#pei-import-result").hidden=true;
      $("#pei-source option[value=import]").disabled=true;
      if($("#pei-source").value==="import") {$("#pei-source").value="world"; if(worldSystem) $("#pei-export-system").value=worldSystem; resetFields();}
      refreshImport(); refreshExport();
    };
    const acceptImport = data => {
      state.imported=data; state.created=false;
      $("#pei-import-result").hidden=false;
      $("#pei-import-info").textContent=`${data.name} · ${data.system==="dsa"?"DSA 5":"D&D 5e"} · ${data.fields?Object.keys(data.fields).length+" Formularfelder":"Actor-JSON"}`;
      $("#pei-read-fields").hidden=!data.fields;
      $("#pei-import-fields").value=data.fields?JSON.stringify(data.fields,null,2):"";
      $("#pei-source option[value=import]").disabled=false;
      if(state.wasImportSource){$("#pei-source").value="import"; resetFields(); $("#pei-export-system").value=data.system;}
      refreshImport(); refreshExport();
    };
    const parseActor = raw => {
      acceptImport(importJSON(raw,$("#pei-import-system").value));
      status("import","JSON erfolgreich importiert.");
    };
    $("#pei-read-json").onclick=run("import",async()=>{
      clearImport();
      const file=$("#pei-json-file").files[0]; if(!file)throw Error("Bitte zuerst eine JSON-Datei auswählen.");
      parseActor(await file.text());
    });
    $("#pei-parse-paste").onclick=run("import",async()=>{clearImport();parseActor($("#pei-json-text").value);});
    $("#pei-read-pdf").onclick=run("import",async()=>{
      clearImport();
      const file=$("#pei-pdf-file").files[0];if(!file)throw Error("Bitte zuerst eine PDF-Datei auswählen.");
      acceptImport(importPDF(await readPDFFile(file)));
      status("import","PDF erfolgreich importiert.");
    });
    $("#pei-create-actor").onclick=run("import",async()=>{
      const data=state.imported;
      if(!data?.actor || state.created)throw Error("Kein neuer Akteur verfügbar.");
      if(data.system!==worldSystem)throw Error("Das Regelsystem der Welt passt nicht zum Charakter.");
      if(!canCreateActor())throw Error("Keine Berechtigung zum Erstellen von Akteuren.");
      const cls=globalThis.CONFIG?.Actor?.documentClass;
      if(typeof cls?.create!=="function")throw Error("Foundry-Akteur-API nicht verfügbar.");
      const created=await cls.create(actorForCreation(data.actor,data.system),{keepEmbeddedIds:true,renderSheet:false});
      if(!created)throw Error("Foundry hat keinen Akteur erstellt.");
      state.created=true;
      status("import",`Akteur „${created.name}“ erstellt.`);
    });
    $("#pei-save-import").onclick=run("import",async()=>{
      if(!state.imported?.actor)throw Error("Keine Foundry-Charakterdaten zum Sichern vorhanden.");
      const {actor,system,name}=state.imported;
      const result=await download(JSON.stringify(actorForJSON(actor,system),null,2),safeName(name)+".json","application/json");
      status("import",saveMessage(result));
    });
    const sourceActor = () => {
      const source = $("#pei-source").value;
      if (source === "import") {
        const data = state.imported;
        if (!data) return null;
        if ($("#pei-export-system").value !== data.system) return null;
        return {system: data.system, actor: data.actor || {name: data.name, system: {}, items: []}, fields: data.fields, hasActor: Boolean(data.actor)};
      }
      if (source === "blank") return {system: $("#pei-export-system").value, actor: {name: "Originalvorlage", system: {}, items: []}, fields: null, blank: true};
      const id = $("#pei-world-actor").value;
      const actor = game.actors?.get(id) || (state.initialActor?.id === id ? state.initialActor : null);
      if (!canExport(actor) || !worldSystem || $("#pei-export-system").value !== worldSystem) return null;
      return {system: worldSystem, actor: actorData(actor), fields: null, hasActor: true};
    };
    function refreshExport() {
      const source = $("#pei-source").value;
      $("#pei-world-source").hidden = source !== "world";
      $("#pei-export-system").disabled = state.busy;
      const data = sourceActor();
      $("#pei-export-info").textContent = data ? `${data.actor.name || "Charakter"} · ${data.system === "dsa" ? "DSA 5" : "D&D 5e"}` : source === "world" && $("#pei-export-system").value !== worldSystem ? "Diese Welt enthält nur Charaktere ihres eigenen Regelsystems. Für das andere System bitte im Import-Tab eine passende PDF oder JSON einlesen und als Quelle auswählen." : source === "import" && state.imported && $("#pei-export-system").value !== state.imported.system ? "Das Regelsystem muss zum importierten Charakter passen." : "Bitte einen Charakter auswählen.";
      $("#pei-html-details").hidden = !data?.hasActor;
      $("#pei-edit-details").hidden = !data || data.blank;
      for (const id of ["pei-export", "pei-flat", "pei-map"]) $("#"+id).disabled = state.busy || !data;
    }
    for (const id of ["pei-source", "pei-world-actor", "pei-export-system"]) $("#" + id).onchange = () => { if(id==="pei-source"){const src=$("#pei-source").value;if(src==="world"&&worldSystem)$("#pei-export-system").value=worldSystem;if(src==="import"&&state.imported)$("#pei-export-system").value=state.imported.system;} resetFields(); refreshExport(); status("export", ""); };
    if (initialActor?.id) $("#pei-world-actor").value = initialActor.id;
    else if (game.user?.character && canExport(game.user.character)) $("#pei-world-actor").value=game.user.character.id;
    $("#pei-map").onclick = run("export", async () => {
      const data = sourceActor(); if (!data) throw new Error("Keine Charakterquelle ausgewählt.");
      const fields = data.fields ?? mapFields(data.system,data.actor);
      $("#pei-fields").value = JSON.stringify(fields, null, 2); state.fieldsActive = true;
      status("export", "PDF-Felder geladen.");
    });
    $("#pei-fields").oninput = () => { state.fieldsActive = true; };
    $("#pei-reset-fields").onclick = () => { resetFields(); status("export", "Manuelle Änderungen zurückgesetzt."); };
    const exportSelected = flat => run("export", async () => {
      const data = sourceActor(); if (!data) throw new Error("Keine Charakterquelle ausgewählt.");
      let fields = data.fields ?? undefined;
      if (state.fieldsActive && !data.blank) {
        fields = JSON.parse($("#pei-fields").value);
        if (!fields || typeof fields !== "object" || Array.isArray(fields)) throw new Error("Die PDF-Felder müssen ein JSON-Objekt sein.");
      }
      const result = await exportDirectPDF(data.system, data.actor, flat, fields, Boolean(data.blank));
      if (result.status === "error") throw new Error(result.message);
      status("export", saveMessage(result));
    });
    $("#pei-export").onclick = exportSelected(false);
    $("#pei-flat").onclick = exportSelected(true);
    $("#pei-preview-print").onclick = () => {
      const data = sourceActor(); if (!data?.hasActor) return;
      const win = window.open("", "_blank");
      if (!win) return status("export", "Ausgabefenster blockiert.", true);
      win.document.open(); win.document.write(buildPrintDocument(data.actor, {system: data.system, includeImage: $("#pei-images").checked, editable: $("#pei-editable").checked, fileName: "character.json"})); win.document.close();
    };
    refreshImport(); refreshExport();
  }
}

function getCharacterName(data) {
  return data?.name || data?.actor?.name || data?.data?.name || "Unbenannter Charakter";
}
function getCharacterImage(data) {
  return data?.img || data?.avatar || data?.image || data?.prototypeToken?.texture?.src || null;
}
function resolveImageURL(path) {
  if (!path || typeof path !== "string") return "";
  if (/^(data:image\/|https?:\/\/|blob:)/i.test(path)) return path;
  const clean = path.replace(/^\.\//, "").replace(/^\/+/, "");
  return `${window.location.origin}/${clean}`;
}
function asNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}
function signed(value) {
  const number = asNumber(value);
  if (number === null) return "—";
  return number >= 0 ? `+${number}` : String(number);
}
function abilityModifier(score) {
  const number = asNumber(score);
  return number === null ? null : Math.floor((number - 10) / 2);
}
function safeText(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Ja" : "Nein";
  if (Array.isArray(value)) return value.map(safeText).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
function stripHTML(value) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'").replace(/\s+/g, " ").trim();
}
function getAt(object, path, fallback = undefined) {
  const value = String(path).split(".").reduce((current, part) => current == null ? undefined : current[part], object);
  return value === undefined ? fallback : value;
}
function itemDescription(item) {
  const system = item?.system || {};
  const candidate = system.description?.value ?? system.description ?? system.effect?.value ?? system.effect ?? system.notes?.value ?? system.notes ?? "";
  return stripHTML(typeof candidate === "object" ? JSON.stringify(candidate) : candidate);
}
function getDndProficiency(actor) {
  const explicit = asNumber(actor?.system?.attributes?.prof ?? actor?.system?.attributes?.profBonus);
  if (explicit !== null && explicit > 0) return { value: explicit, inferred: false, note: "" };
  const classLevels = (actor?.items || []).filter(item => item.type === "class").reduce((sum, item) => {
    return sum + (asNumber(item?.system?.levels ?? item?.system?.level) || 0);
  }, 0);
  const level = classLevels || asNumber(actor?.system?.details?.level) || 0;
  if (level > 0) return { value: 2 + Math.floor((level - 1) / 4), inferred: true, note: "Übungsbonus aus Klassenstufe abgeleitet." };
  return { value: 2, inferred: true, note: "Keine Klassenstufe/kein Übungsbonus im Export; für die Anzeige wurde vorläufig +2 angenommen." };
}
function getDndAbilityRows(actor) {
  const abilities = actor?.system?.abilities || {};
  const proficiency = getDndProficiency(actor).value;
  return DND_ABILITIES.map(([key, label]) => {
    const ability = abilities[key] || {};
    const score = asNumber(ability.value);
    const mod = asNumber(ability.mod) ?? abilityModifier(score);
    const saveProf = asNumber(ability.proficient) || 0;
    const explicitSave = asNumber(ability.save);
    const save = explicitSave !== null ? explicitSave : (mod === null ? null : mod + saveProf * proficiency);
    return { label, score: score === null ? "—" : score, mod: signed(mod), save: signed(save), proficient: saveProf > 0 ? "Ja" : "Nein" };
  });
}
function getDndSkillRows(actor) {
  const skills = actor?.system?.skills || {};
  const abilities = actor?.system?.abilities || {};
  const proficiency = getDndProficiency(actor).value;
  return Object.entries(DND_SKILLS).filter(([key]) => skills[key]).map(([key, [label, defaultAbility]]) => {
    const skill = skills[key] || {};
    const abilityKey = skill.ability || defaultAbility;
    const ability = abilities[abilityKey] || {};
    const mod = asNumber(ability.mod) ?? abilityModifier(ability.value);
    const rank = asNumber(skill.value) || 0;
    const total = asNumber(skill.total) ?? (mod === null ? null : mod + rank * proficiency);
    const rankLabel = rank >= 2 ? "Expertise" : rank === 1 ? "Geübt" : rank === 0.5 ? "Halb geübt" : "—";
    return { label, ability: abilityKey.toUpperCase(), proficiency: rankLabel, bonus: signed(total), passive: asNumber(skill.passive) };
  });
}
function getDndItems(actor) { return Array.isArray(actor?.items) ? actor.items : []; }
function getDndIdentity(actor) {
  const items = getDndItems(actor);
  const findName = (type) => items.filter(item => item.type === type).map(item => item.name).filter(Boolean).join(", ");
  const details = actor?.system?.details || {};
  const displayReference = (value) => {
    if (typeof value !== "string") return value;
    return /^[a-z0-9]{12,24}$/i.test(value) ? `Nicht aufgelöste Foundry-ID: ${value}` : value;
  };
  return [
    ["Volk / Spezies", findName("race") || findName("species") || displayReference(details.race)],
    ["Hintergrund", findName("background") || displayReference(details.background)],
    ["Klasse", items.filter(item => ["class", "subclass"].includes(item.type)).map(item => {
      const level = item.system?.levels ?? item.system?.level;
      return level ? `${item.name} ${level}` : item.name;
    }).filter(Boolean).join(", ") || details.class],
    ["Ausrichtung", details.alignment], ["Erfahrungspunkte", details.xp?.value ?? details.xp],
    ["Übungsbonus", getDndProficiency(actor).value]
  ].filter(([, value]) => value !== undefined && value !== null && value !== "");
}
function buildDndSections(actor, editable) {
  const system = actor.system || {};
  const attributes = system.attributes || {};
  const hp = attributes.hp || {};
  const ac = attributes.ac || {};
  const movement = attributes.movement || {};
  const details = system.details || {};
  const proficiency = getDndProficiency(actor);
  const currency = system.currency || {};
  const currencyText = [["Platin", currency.pp], ["Gold", currency.gp], ["Elektrum", currency.ep], ["Silber", currency.sp], ["Kupfer", currency.cp]]
    .filter(([, value]) => value !== undefined && value !== null && value !== "");
  const combat = [
    ["Trefferpunkte", hp.value !== undefined || hp.max !== undefined ? `${safeText(hp.value)} / ${safeText(hp.max)}` : null],
    ["Temporäre TP", hp.temp], ["Rüstungsklasse", ac.value ?? ac.flat], ["Initiative", attributes.init?.bonus ?? attributes.init],
    ["Bewegung (Gehen)", movement.walk ?? movement.value], ["Zauberattribut", attributes.spellcasting],
    ["Erschöpfung", attributes.exhaustion], ["Inspiration", attributes.inspiration]
  ].filter(([, value]) => value !== undefined && value !== null && value !== "");
  const abilities = getDndAbilityRows(actor);
  const skills = getDndSkillRows(actor);
  const items = getDndItems(actor);
  const spells = items.filter(item => item.type === "spell").map(item => [item.name, item.system?.level ?? "", item.system?.school ?? "", item.system?.activation?.type ?? "", itemDescription(item).slice(0, 180)]);
  const weapons = items.filter(item => item.type === "weapon").map(item => [item.name, item.system?.damage?.base ?? item.system?.damage ?? "", item.system?.range?.value ?? item.system?.range ?? "", item.system?.equipped ?? "", itemDescription(item).slice(0, 140)]);
  const inventory = items.filter(item => ["equipment", "consumable", "tool", "backpack", "loot", "container"].includes(item.type))
    .map(item => [item.name, item.type, item.system?.quantity ?? item.system?.uses?.value ?? "", item.system?.weight?.value ?? item.system?.weight ?? "", itemDescription(item).slice(0, 150)]);
  const features = items.filter(item => ["feat", "classfeature", "subclassfeature", "backgroundfeature", "racefeature"].includes(item.type))
    .map(item => [item.name, item.type, item.system?.requirements ?? "", itemDescription(item).slice(0, 260)]);
  const saves = abilities.map(row => [row.label, row.score, row.mod, row.proficient, row.save]);
  const skillsTable = skills.map(row => [row.label, row.ability, row.proficiency, row.bonus]);
  const spellSlots = Object.entries(system.spells || {}).filter(([, slot]) => slot && typeof slot === "object")
    .map(([key, slot]) => [key.toUpperCase(), slot.value ?? "", slot.max ?? "", slot.override ?? ""]);
  const biography = [
    ["Alter", details.age], ["Größe", details.height], ["Gewicht", details.weight], ["Augen", details.eyes],
    ["Haare", details.hair], ["Haut", details.skin], ["Merkmale", details.trait], ["Erscheinung", details.appearance],
    ["Glaube", details.faith], ["Ideal", details.ideal], ["Bindung", details.bond], ["Makel", details.flaw],
    ["Biografie", details.biography?.value ?? details.biography]
  ].filter(([, value]) => value !== undefined && value !== null && value !== "");
  const sections = [
    ["Charakterdaten", makeValueGrid(getDndIdentity(actor), editable)],
    ["Kampf und Ressourcen", makeValueGrid(combat, editable)],
    ["Attribute und Rettungswürfe", makeTable(["Attribut", "Wert", "Modifikator", "RW geübt", "Rettungswurf"], saves, editable)],
    ["Fertigkeiten", makeTable(["Fertigkeit", "Attribut", "Übungsgrad", "Bonus"], skillsTable, editable)],
    ["Waffen", makeTable(["Waffe", "Schaden", "Reichweite", "Ausgerüstet", "Beschreibung"], weapons, editable)],
    ["Zauber", makeTable(["Zauber", "Grad", "Schule", "Aktivierung", "Beschreibung"], spells, editable)],
    ["Zauberplätze", makeTable(["Grad", "Verfügbar", "Maximum", "Überschreibung"], spellSlots, editable)],
    ["Ausrüstung und Verbrauchsgüter", makeTable(["Name", "Typ", "Menge/Nutzung", "Gewicht", "Beschreibung"], inventory, editable)],
    ["Talente und Klassenmerkmale", makeTable(["Name", "Typ", "Voraussetzung", "Beschreibung"], features, editable)],
    ["Geld", makeValueGrid(currencyText, editable)],
    ["Persönliche Angaben", makeValueGrid(biography, editable)]
  ];
  if (proficiency.note) sections.splice(2, 0, ["Hinweis zur Berechnung", `<p class="pei-info">${escapeHTML(proficiency.note)}</p>`]);
  return sections;
}

function dsaCharacteristicRows(actor) {
  const characteristics = actor?.system?.characteristics || {};
  return DSA_CHARACTERISTICS.filter(([key]) => characteristics[key]).map(([key, label]) => {
    const value = characteristics[key] || {};
    return [label, value.initial, value.species, value.advances, value.modifier, value.gearmodifier];
  });
}
function dsaStatusPairs(actor) {
  const status = actor?.system?.status || {};
  const pairs = [
    ["Lebenspunkte (LeP)", status.wounds?.current !== undefined || status.wounds?.max !== undefined ? `${safeText(status.wounds?.current)} / ${safeText(status.wounds?.max)}` : null],
    ["Temporäre LeP", status.temporaryLeP?.value !== undefined || status.temporaryLeP?.max !== undefined ? `${safeText(status.temporaryLeP?.value)} / ${safeText(status.temporaryLeP?.max)}` : null],
    ["Astralpunkte (AsP)", status.astralenergy?.current !== undefined || status.astralenergy?.max !== undefined ? `${safeText(status.astralenergy?.current)} / ${safeText(status.astralenergy?.max)}` : null],
    ["Karmapunkte (KaP)", status.karmaenergy?.current !== undefined || status.karmaenergy?.max !== undefined ? `${safeText(status.karmaenergy?.current)} / ${safeText(status.karmaenergy?.max)}` : null],
    ["Seelenkraft", status.soulpower?.value], ["Zähigkeit", status.toughness?.value], ["Ausweichen", status.dodge?.value],
    ["Geschwindigkeit", status.speed?.value ?? status.speed?.initial], ["Initiative", status.initiative?.value],
    ["Initiative-Würfel", status.initiative?.die], ["Initiative-Würfelmodifikator", status.initiative?.diemodifier],
    ["Schicksalspunkte", status.fatePoints?.current !== undefined || status.fatePoints?.value !== undefined ? `${safeText(status.fatePoints?.current ?? status.fatePoints?.value)} / ${safeText(status.fatePoints?.value)}` : null],
    ["Größenkategorie", status.size?.value]
  ];
  const regeneration = status.regeneration || {};
  for (const [label, modifier, temporary] of [
    ["LeP-Regeneration (Mod./Temp.)", regeneration.LePMod, regeneration.LePTemp],
    ["AsP-Regeneration (Mod./Temp.)", regeneration.AsPMod, regeneration.AsPTemp],
    ["KaP-Regeneration (Mod./Temp.)", regeneration.KaPMod, regeneration.KaPTemp]
  ]) {
    if ([modifier, temporary].some(value => value !== undefined && value !== null && value !== "")) {
      pairs.push([label, `${safeText(modifier)} / ${safeText(temporary)}`]);
    }
  }
  return pairs.filter(([, value]) => value !== undefined && value !== null && value !== "");
}
function dsaItemType(type) { return DSA_TYPES[type] || type || "Item"; }
function dsaSkillRows(items, type) {
  return items.filter(item => item.type === type).map(item => {
    const s = item.system || {};
    if (type === "skill") {
      const probe = [s.characteristic1?.value, s.characteristic2?.value, s.characteristic3?.value].filter(Boolean).join(" / ").toUpperCase();
      return [item.name, probe || "—", s.talentValue?.value ?? "—", stripHTML(s.category ?? "")];
    }
    return [item.name, s.guidevalue?.value ?? "—", s.talentValue?.value ?? "—", `${safeText(s.attack?.value)} / ${safeText(s.parry?.value)}`];
  });
}
function buildDsaSections(actor, editable) {
  const system = actor.system || {};
  const details = system.details || {};
  const experience = details.experience || {};
  const items = Array.isArray(actor.items) ? actor.items : [];
  const identity = [
    ["Spezies", details.species?.value], ["Kultur", details.culture?.value], ["Profession", details.career?.value],
    ["Geschlecht", details.gender?.value], ["Alter", details.age?.value], ["Größe", details.height?.value],
    ["Gewicht", details.weight?.value], ["Haarfarbe", details.haircolor?.value], ["Augenfarbe", details.eyecolor?.value],
    ["Heimat", details.Home?.value], ["Familie", details.family?.value], ["Stand", details.socialstate?.value],
    ["Besonderes Merkmal", details.distinguishingmark?.value]
  ].filter(([, value]) => value !== undefined && value !== null && value !== "");
  const experiencePairs = [["Gesamt-AP", experience.total], ["Ausgegebene AP", experience.spent],
    ["Verfügbare AP (Differenz)", asNumber(experience.total) !== null && asNumber(experience.spent) !== null ? asNumber(experience.total) - asNumber(experience.spent) : null]]
    .filter(([, value]) => value !== undefined && value !== null && value !== "");
  const spells = items.filter(item => ["spell", "liturgy", "blessing"].includes(item.type))
    .map(item => [item.name, dsaItemType(item.type), item.system?.talentValue?.value ?? "", item.system?.cost?.value ?? "", item.system?.range?.value ?? "", itemDescription(item).slice(0, 180)]);
  const weapons = items.filter(item => ["meleeweapon", "rangeweapon"].includes(item.type))
    .map(item => [item.name, dsaItemType(item.type), item.system?.attack?.value ?? "", item.system?.parry?.value ?? "", item.system?.damage?.value ?? item.system?.damage ?? "", item.system?.reach?.value ?? item.system?.range?.value ?? ""]);
  const armor = items.filter(item => item.type === "armor")
    .map(item => [item.name, item.system?.protection?.value ?? "", item.system?.encumbrance?.value ?? item.system?.encumbrance ?? "", item.system?.weight?.value ?? "", itemDescription(item).slice(0, 160)]);
  const inventory = items.filter(item => ["equipment", "consumable", "ammunition", "container", "plant", "poison", "disease", "book"].includes(item.type))
    .map(item => [item.name, dsaItemType(item.type), item.system?.quantity?.value ?? item.system?.quantity ?? "", item.system?.weight?.value ?? item.system?.weight ?? "", item.system?.price?.value ?? ""]);
  const advantages = items.filter(item => ["advantage", "disadvantage", "specialability", "trait"].includes(item.type))
    .map(item => [item.name, dsaItemType(item.type), item.system?.APValue?.value ?? item.system?.apValue?.value ?? item.system?.value ?? "", itemDescription(item).slice(0, 220)]);
  const skillRows = dsaSkillRows(items, "skill");
  const combatSkillRows = dsaSkillRows(items, "combatskill");
  const notes = [
    ["Biografie", stripHTML(details.biography?.value ?? "")],
    ["Notizen", stripHTML(details.notes?.value ?? "")],
    ["Eigentümernotizen", stripHTML(details.notes?.ownerdescription ?? "")],
    ["SL-Notizen", stripHTML(details.notes?.gmdescription ?? "")]
  ].filter(([, value]) => value && value !== "—");
  const knownTypes = new Set(["skill", "combatskill", "spell", "liturgy", "blessing", "meleeweapon", "rangeweapon", "armor", "equipment", "consumable", "ammunition", "container", "plant", "poison", "disease", "book", "advantage", "disadvantage", "specialability", "trait"]);
  const otherItems = items.filter(item => !knownTypes.has(item.type)).map(item => [item.name, dsaItemType(item.type), itemDescription(item).slice(0, 260)]);
  const knownSystemKeys = new Set(["characteristics", "status", "details", "config", "sheetLocked", "playerView", "guidevalue", "energyfactor", "tradition", "feature", "happyTalents", "freeLanguagePoints"]);
  const unknownSystem = {};
  for (const [key, value] of Object.entries(system)) if (!knownSystemKeys.has(key)) unknownSystem[key] = value;
  const extraRows = flatten(unknownSystem, "system").map(([key, value]) => [humanizeDsaPath(key), safeText(value)]);
  const sections = [
    ["Charakterdaten", makeValueGrid([["Name", actor.name], ...identity], editable)],
    ["Eigenschaften", makeTable(["Eigenschaft", "Startwert", "Spezies", "Steigerungen", "Modifikator", "Ausrüstung"], dsaCharacteristicRows(actor), editable)],
    ["Kampf, Ressourcen und abgeleitete Werte", makeValueGrid(dsaStatusPairs(actor), editable)],
    ["Erfahrung", makeValueGrid(experiencePairs, editable)],
    ["Talente", makeTable(["Talent", "Probe-Attribute", "FW", "Kategorie"], skillRows, editable)],
    ["Kampftechniken", makeTable(["Kampftechnik", "Leiteigenschaft", "KTW", "AT / PA"], combatSkillRows, editable)],
    ["Zauber, Liturgien und Segnungen", makeTable(["Name", "Art", "FW", "Kosten", "Reichweite", "Beschreibung"], spells, editable)],
    ["Waffen", makeTable(["Waffe", "Art", "AT", "PA", "Schaden", "Reichweite"], weapons, editable)],
    ["Rüstungen", makeTable(["Rüstung", "Rüstungsschutz", "Belastung", "Gewicht", "Beschreibung"], armor, editable)],
    ["Ausrüstung", makeTable(["Name", "Art", "Menge", "Gewicht", "Preis"], inventory, editable)],
    ["Vorteile, Nachteile und Sonderfertigkeiten", makeTable(["Name", "Art", "AP/Wert", "Beschreibung"], advantages, editable)],
    ["Biografie und Notizen", makeValueGrid(notes, editable)],
    ["Weitere Items", makeTable(["Name", "Foundry-Typ", "Beschreibung"], otherItems, editable)]
  ];
  if (extraRows.length) sections.push(["Weitere Systemdaten", makeTable(["Feld", "Wert"], extraRows.slice(0, 250), editable)]);
  return sections;
}
function humanizeDsaPath(path) {
  const map = { mu: "Mut", kl: "Klugheit", in: "Intuition", ch: "Charisma", ff: "Fingerfertigkeit", ge: "Gewandtheit", ko: "Konstitution", kk: "Körperkraft" };
  return String(path).split(" › ").map(part => {
    if (map[part]) return map[part];
    if (DSA_LABELS[part]) return DSA_LABELS[part];
    return part.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ").replace(/^./, c => c.toUpperCase());
  }).join(" › ");
}
function flatten(value, prefix = "", out = [], depth = 0) {
  if (depth > 7 || out.length >= 600 || value === null || value === undefined) return out;
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      const key = `${prefix}[${index + 1}]`;
      if (item && typeof item === "object") flatten(item, key, out, depth + 1);
      else if (item !== null && item !== undefined && item !== "") out.push([key, item]);
    });
  } else if (typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      if (["_stats", "ownership", "folder", "sort", "permission", "flags", "effects", "prototypeToken", "favorites", "uuid", "_id"].includes(key)) continue;
      const path = prefix ? `${prefix} › ${key}` : key;
      if (item && typeof item === "object") flatten(item, path, out, depth + 1);
      else if (item !== undefined && item !== null && item !== "") out.push([path, item]);
    }
  } else if (prefix) out.push([prefix, value]);
  return out;
}
function makeTable(headers, rows, editable = false) {
  if (!rows.length) return '<p class="pei-empty">Keine Einträge im JSON vorhanden.</p>';
  const edit = editable ? ' contenteditable="true" data-editable="true"' : "";
  return `<div class="pei-table-wrap"><table><thead><tr>${headers.map(header => `<th>${escapeHTML(header)}</th>`).join("")}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td${edit}>${escapeHTML(safeText(cell))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function makeValueGrid(pairs, editable = false) {
  const clean = (pairs || []).filter(([, value]) => value !== undefined && value !== null && value !== "");
  if (!clean.length) return '<p class="pei-empty">Keine Werte im JSON vorhanden.</p>';
  const edit = editable ? ' contenteditable="true" data-editable="true"' : "";
  return `<div class="pei-grid">${clean.map(([label, value]) => `<div class="pei-field"><span>${escapeHTML(label)}</span><strong${edit}>${escapeHTML(safeText(value))}</strong></div>`).join("")}</div>`;
}
function buildPrintDocument(actor, options) {
  const { system, includeImage, editable } = options;
  const name = getCharacterName(actor);
  const systemName = system === "dnd" ? "D&D 5e" : "DSA 5";
  const imagePath = includeImage ? resolveImageURL(getCharacterImage(actor)) : "";
  const sections = system === "dnd" ? buildDndSections(actor, editable) : buildDsaSections(actor, editable);
  const content = sections.map(([title, body]) => `<section class="pei-card"><h2>${escapeHTML(title)}</h2>${body}</section>`).join("");
  const portrait = imagePath ? `<img class="pei-portrait" src="${escapeHTML(imagePath)}" alt="Charakterbild" onerror="this.style.display='none'">` : "";
  const editing = editable ? "true" : "false";
  const safeName = escapeHTML(name);
  const date = new Date().toLocaleDateString("de-DE");
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${safeName} - ${systemName}</title><style>
    @page{size:A4;margin:11mm}*{box-sizing:border-box}html{font-family:Arial,Helvetica,sans-serif;color:#20242a}body{margin:0;font-size:8.5pt;background:#e8ebef}.pei-sheet{width:210mm;min-height:297mm;margin:14px auto;background:#fff;padding:11mm;box-shadow:0 2px 18px #0002}.pei-top{display:flex;align-items:flex-start;gap:14px;border-bottom:3px solid #29313a;padding-bottom:10px;margin-bottom:12px}.pei-portrait{width:78px;height:95px;object-fit:cover;border:1px solid #aeb4bb;border-radius:4px}.pei-title{flex:1;min-width:0}.pei-title h1{font-size:21pt;line-height:1.15;margin:0 0 5px;overflow-wrap:anywhere}.pei-subtitle{color:#626b75;font-size:8pt}.pei-stamp{display:inline-block;margin-top:7px;padding:3px 7px;border:1px solid #adb5bd;border-radius:12px;font-size:7.5pt;color:#525c66}.pei-card{margin:10px 0 13px;break-inside:auto}.pei-card h2{font-size:10.5pt;background:#e9edf2;padding:6px 8px;border-left:4px solid #485b70;margin:0 0 6px;break-after:avoid}.pei-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.pei-field{border:1px solid #c8cdd3;border-radius:3px;padding:5px;min-height:34px;break-inside:avoid}.pei-field span{display:block;color:#59616b;font-size:7pt;font-weight:bold;margin-bottom:3px}.pei-field strong{display:block;white-space:pre-wrap;overflow-wrap:anywhere;font-weight:600;min-height:11px}.pei-table-wrap{width:100%;overflow:visible}.pei-card table{width:100%;border-collapse:collapse;font-size:7.3pt;table-layout:auto}.pei-card th,.pei-card td{padding:4px 5px;border:1px solid #cdd2d8;text-align:left;vertical-align:top;overflow-wrap:anywhere;white-space:pre-wrap}.pei-card th{background:#f1f3f5;font-weight:bold;print-color-adjust:exact;-webkit-print-color-adjust:exact}.pei-card tr{break-inside:avoid}.pei-empty{color:#78818a;font-style:italic}.pei-tools{max-width:210mm;margin:10px auto;display:flex;flex-wrap:wrap;gap:8px}.pei-tools button{border:1px solid #7d8792;background:#fff;border-radius:4px;padding:8px 12px;cursor:pointer;font-size:9pt}.pei-tools .primary{background:#273747;color:#fff;border-color:#273747}.pei-footer{margin-top:14px;border-top:1px solid #c3c8ce;padding-top:6px;color:#77808a;font-size:6.5pt}.pei-info{background:#f1f5f8;border-left:3px solid #71869b;padding:7px 9px;margin:4px 0}.pei-edit-hint{margin:7px 0;color:#7b5721;font-size:7.5pt}.edit-on [data-editable="true"]{outline:1px dashed #b17a2e;outline-offset:1px;cursor:text}.edit-on [data-editable="true"]:focus{outline:2px solid #b17a2e;background:#fff9e9}.pei-tools .editing-active{background:#fff5df;border-color:#b17a2e;color:#503b1b}@media print{body{background:#fff}.pei-sheet{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}.pei-tools{display:none}.pei-card h2{print-color-adjust:exact;-webkit-print-color-adjust:exact}.pei-card th{print-color-adjust:exact;-webkit-print-color-adjust:exact}.pei-footer{margin-top:10px}}@media(max-width:760px){.pei-sheet{width:auto;min-height:0;margin:0;padding:16px}.pei-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.pei-tools{padding:0 10px}.pei-card table{font-size:7pt}}
    </style></head><body class="${editable ? "edit-on" : ""}"><div class="pei-tools"><button type="button" id="pei-edit-toggle" class="${editable ? "editing-active" : ""}">${editable ? "Bearbeitung ausschalten" : "Bearbeitung einschalten"}</button><button type="button" id="pei-print" class="primary">Drucken / als PDF speichern</button><button type="button" onclick="window.close()">Fenster schließen</button></div><main class="pei-sheet"><header class="pei-top">${portrait}<div class="pei-title"><h1>${safeName}</h1><div class="pei-subtitle">${systemName} · Foundry VTT Actor-Export</div><span class="pei-stamp">${editable ? "Bearbeitbare Druckansicht" : "Druckfertige Ansicht"}</span></div></header>${content}<div class="pei-footer">Erstellt mit ${MODULE_TITLE} · ${date} · Die Druckansicht gibt die in der importierten JSON enthaltenen Daten wieder.</div></main><script>
    (function(){const body=document.body;const toggle=document.getElementById('pei-edit-toggle');let enabled=${editing};function apply(){body.classList.toggle('edit-on',enabled);document.querySelectorAll('[data-editable="true"]').forEach(el=>{el.contentEditable=enabled?'true':'false';});toggle.textContent=enabled?'Bearbeitung ausschalten':'Bearbeitung einschalten';toggle.classList.toggle('editing-active',enabled);}toggle.addEventListener('click',()=>{enabled=!enabled;apply();});document.getElementById('pei-print').addEventListener('click',()=>window.print());apply();})();
    </script></body></html>`;
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[char]));
}
