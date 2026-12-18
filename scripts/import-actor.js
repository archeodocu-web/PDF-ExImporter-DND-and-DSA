import {detectSystem, DSA_TALENTS} from './pdf-fields.js';

const record = x => Boolean(x && typeof x === 'object' && !Array.isArray(x));
const copy = x => JSON.parse(JSON.stringify(x));
const number = x => {
  if (typeof x === 'number') return Number.isFinite(x) ? x : undefined;
  if (typeof x !== 'string' || !/^[+-]?\d+(?:[.,]\d+)?$/.test(x.trim())) return undefined;
  const n = Number(x.trim().replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
};
const checked = x => /^(yes|on|true|1|ja)$/i.test(String(x ?? '').trim());
const systemId = s => ({dnd:'dnd5e', dsa:'dsa5'})[s];
const fieldName = (s, f) => String(f?.[s === 'dsa' ? 'Held_Name' : 'Charaktername_page1'] || '').trim();

// Accept a native Foundry actor, a previous module envelope, or a legacy data wrapper.
export function normalizeActor(input, hint = null) {
  let a = input;
  for (let i=0; i<4 && record(a) && !record(a.system); i++) {
    if (record(a.actor)) a=a.actor;
    else if (record(a.data)) a=a.data;
    else if (record(a._source)) a=a._source;
    else break;
  }
  if (!record(a) || !record(a.system)) throw Error('Keine gültige Foundry-Actor-JSON: system fehlt.');
  const name = typeof a.name === 'string' ? a.name.trim() : '';
  if (!name) throw Error('Der Charaktername fehlt in der JSON.');
  const detected=detectSystem(a);
  if (detected && hint && detected !== hint) throw Error('Regelsystem der Charakterdaten stimmt nicht mit der Quelle überein.');
  const system=detected || (['dnd','dsa'].includes(hint) ? hint : null);
  if (!system) throw Error('Regelsystem der JSON nicht erkannt. Bitte das passende System auswählen.');
  const actor=copy(a);
  actor.name=name;
  actor.type=typeof actor.type==='string' && actor.type.trim() ? actor.type : 'character';
  if (!record(actor.prototypeToken)) actor.prototypeToken={name};
  else if (typeof actor.prototypeToken.name!=='string' || !actor.prototypeToken.name.trim()) actor.prototypeToken.name=name;
  actor._stats={...(record(actor._stats)?actor._stats:{}),systemId:systemId(system)};
  return {actor,system};
}

// A PDF without embedded actor data cannot encode all system documents. Keep its
// original form values in flags and reconstruct only values with known mappings.
export function actorFromFields(system, fields) {
  if (!['dnd','dsa'].includes(system) || !record(fields)) throw Error('Unbekannter PDF-Bogen.');
  const name=fieldName(system,fields);
  if (!name) return null;
  const s={}, items=[];
  const setNum=(obj,key,field) => {const n=number(fields[field]); if(n!==undefined)obj[key]=n;};
  const setText=(obj,key,field) => {const v=fields[field]; if(typeof v==='string' && v.trim())obj[key]=v;};
  if (system==='dnd') {
    s.abilities={}; const ab={str:'Str',dex:'Ges',con:'Kon',int:'Int',wis:'Wei',cha:'Cha'};
    for(const [key,f] of Object.entries(ab)) {
      const row={}; setNum(row,'value',f);
      if(fields[f+'Prof']!==undefined && String(fields[f+'Prof'])!=='')row.proficient=checked(fields[f+'Prof'])?1:0;
      if(Object.keys(row).length)s.abilities[key]=row;
    }
    const hp={}, attributes={};setNum(hp,'max','TrefferpunkteMaximum');setNum(hp,'value','AktTrefferpunkte');setNum(hp,'temp','TempTrefferpunkte');
    if(Object.keys(hp).length)attributes.hp=hp;
    const ac=number(fields.Rüstungsklasse);if(ac>0)attributes.ac={override:ac};
    if(fields.Inspiration!==undefined)attributes.inspiration=checked(fields.Inspiration);
    const move=String(fields.Bewegungsrate??'').match(/^\s*(\d+(?:[.,]\d+)?)\s*(ft|m|mi|km)?/i);
    if(move)attributes.movement={speeds:{walk:move[1].replace(',','.')},...(move[2]?{units:move[2].toLowerCase()}: {})};
    if(Object.keys(attributes).length)s.attributes=attributes;
    const details={};for(const [k,f] of Object.entries({alignment:'Gesinnung',faith:'Glaube',age:'Alter',gender:'Geschlecht',trait:'Persönlichkeitsmerkmale',ideal:'Ideale',bond:'Bindungen',flaw:'Makel',eyes:'Augenfarbe',hair:'Haarfarbe',skin:'Hautfarbe',height:'Körpergrösse',weight:'Gewicht',appearance:'Aussehen'}))setText(details,k,f);
    if(fields.Hintergrundgeschichte1)details.biography={value:String(fields.Hintergrundgeschichte1)};
    const xp=number(fields.Erfahrungspunkte);if(xp!==undefined)details.xp={value:xp};
    if(Object.keys(details).length)s.details=details;
    const currency={};for(const [k,f] of Object.entries({pp:'PM',gp:'GM',ep:'EM',sp:'SM',cp:'KM'}))setNum(currency,k,f);
    if(Object.keys(currency).length)s.currency=currency;
    const skills={acr:'AkrobatikGes',arc:'ArkaneKundeInt',ath:'AthletikStr',prf:'AuftretenCha',itm:'EinschüchternCha',slt:'FingerfertigkeitGes',his:'GeschichteInt',med:'HeilkundeWei',ste:'HeimlichkeitGes',ani:'MitTierenUmgehenWei',ins:'MotivErkennenWei',inv:'NachforschungenInt',nat:'NaturkundeInt',rel:'ReligionInt',dec:'TäuschenCha',sur:'ÜberlebenskunstWei',per:'ÜberzeugenCha',prc:'WahrnehmungWei'};
    s.skills={};for(const [key,f] of Object.entries(skills)){const base=f.slice(0,-3);if(checked(fields[base+'Exp']))s.skills[key]={value:2};else if(checked(fields[base+'Prof']))s.skills[key]={value:1};}
  } else {
    s.characteristics={};
    for(const key of ['mu','kl','in','ch','ff','ge','ko','kk']){
      const n=number(fields[key.toUpperCase()+'_1']);
      if(n!==undefined && n>=0)s.characteristics[key]={initial:Math.min(8,n),advances:Math.max(0,n-8),species:0,modifier:0};
    }
    const details={};for(const [k,f] of Object.entries({family:'Held_Familie',Home:'Held_Geburtsort',age:'Held_Alter',gender:'Held_Geschlecht',species:'Held_Spezies_Anzeige',culture:'Held_Kultur_Anzeige',career:'Held_Profession_Anzeige',height:'Held_Groesse',weight:'Held_Gewicht',haircolor:'Held_Haare',eyecolor:'Held_Augen'})) {
      if(typeof fields[f]==='string' && fields[f].trim())details[k]={value:fields[f]};
    }
    const total=number(fields.AP_gesamt),spent=number(fields.AP_ausgegeben);
    if(total!==undefined||spent!==undefined)details.experience={...(total!==undefined?{total}:{}),...(spent!==undefined?{spent}:{})};
    if(Object.keys(details).length)s.details=details;
    s.status={};for(const [key,field] of Object.entries({wounds:'LE_Aktuell_1',astralenergy:'AE_Aktuell',karmaenergy:'KE_Aktuell'})){
      const n=number(fields[field]);if(n!==undefined)s.status[key]={value:n};
    }
    const fate=number(fields.SchiP_Aktuell_1);if(fate!==undefined)s.status.fatePoints={current:fate};
    DSA_TALENTS.forEach((name,i)=>{const n=number(fields['Talent_FW_'+(i+1)]);if(n!==undefined)items.push({name,type:'skill',system:{talentValue:{value:n}}});});
  }
  const actor={name,type:'character',system:s,prototypeToken:{name},items,effects:[],
    _stats:{systemId:systemId(system)},flags:{'pdf-export-importer':{importedPdfFields:Object.fromEntries(Object.entries(fields).filter(([,v])=>v!==''&&v!=null))}}};
  return actor;
}

export function importJSON(raw, selectedSystem) {
  const parsed=JSON.parse(String(raw).replace(/^\uFEFF/, ""));
  if (!record(parsed)) throw Error('Die JSON muss ein Charakterobjekt enthalten.');
  if(record(parsed.fields) && ['dnd','dsa'].includes(parsed.system)) {
    const actor=parsed.actor ? normalizeActor(parsed.actor,parsed.system).actor : actorFromFields(parsed.system,parsed.fields);
    return {system:parsed.system,actor,fields:parsed.fields,name:actor?.name||'PDF-Vorlage',partial:!parsed.actor,legacyPrepared:parsed.actor?._peiPrepared===true};
  }
  let detected=detectSystem(parsed);
  for(const key of ["actor","data","_source"]) if(!detected) detected=detectSystem(parsed[key]);
  const {actor,system}=normalizeActor(parsed, detected || selectedSystem);
  return {actor,system,fields:null,name:actor.name,partial:false};
}

export function importPDF(result) {
  if(!['dnd','dsa'].includes(result?.system))throw Error('Dieser PDF-Bogen wird nicht erkannt.');
  const {system,fields}=result;
  const actor=result.actor ? normalizeActor(result.actor,system).actor : actorFromFields(system,fields);
  return {system,fields,actor,name:actor?.name||'PDF-Vorlage',partial:!result.actor,legacyPrepared:result.actor?._peiPrepared===true};
}

// New world documents must have a fresh ID and local permissions/folder.
export function actorForCreation(input, system) {
  const {actor}=normalizeActor(input,system);
  delete actor._id; delete actor.folder; delete actor.ownership; delete actor._peiPrepared;
  return actor;
}
export function actorForJSON(input, system) {
  const {actor}=normalizeActor(input,system);
  delete actor._peiPrepared;
  return actor;
}
