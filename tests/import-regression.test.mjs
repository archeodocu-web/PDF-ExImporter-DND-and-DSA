import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {importJSON,importPDF,actorForCreation,actorForJSON} from '../scripts/import-actor.js';
import {inspectPDF,fillPDF} from '../scripts/pdf-engine.js';
import {mapActor} from '../scripts/pdf-fields.js';

// Optional paths to the user's files are supplied outside the distributed ZIP.
const cases=[
  {system:'dnd',example:'example-dnd5e-adriel-foundry.json',json:process.argv[2],pdf:process.argv[3]},
  {system:'dsa',example:'example-dsa5-character-structure.json',json:process.argv[4],pdf:process.argv[5]}
];
for(const c of cases){
  const original=JSON.parse(await fs.readFile(c.json||new URL('../examples/'+c.example,import.meta.url),'utf8'));
  const r=importJSON(JSON.stringify(original),c.system);
  assert.equal(r.system,c.system); assert.equal(r.actor.name,original.name);
  const wrapped=importJSON(JSON.stringify({actor:original,fields:null,system:c.system}),c.system);
  assert.equal(wrapped.actor.type,original.type);
  const created=actorForCreation(wrapped.actor,c.system);
  assert.equal(created.name,original.name); assert.ok(created.type);
  assert.ok(created.prototypeToken.name); assert.ok(!('_id' in created)); assert.ok(!('ownership' in created));
  const saved=actorForJSON(wrapped.actor,c.system);
  assert.equal(saved.name,original.name); assert.equal(saved.system!==undefined,true);
  assert.equal(importJSON(JSON.stringify(saved),c.system).actor.name,original.name);
  const template=await fs.readFile(new URL('../templates/'+c.system+'.pdf',import.meta.url));
  const filled=await fillPDF(template,mapActor(c.system,original),{actor:original});
  const inspected=await inspectPDF(c.pdf?await fs.readFile(c.pdf):filled.pdf);
  const result=importPDF(inspected);
  assert.equal(result.system,c.system);assert.equal(result.actor.name,original.name);
  assert.deepEqual(result.actor.items,inspected.actor.items);
  const roundTrip=importPDF(await inspectPDF(filled.pdf));
  assert.deepEqual(roundTrip.actor.items,original.items);
  const withoutEmbedded=await fillPDF(template,mapActor(c.system,original));
  const partial=importPDF(await inspectPDF(withoutEmbedded.pdf));
  assert.equal(partial.system,c.system);assert.equal(partial.actor.name,original.name);assert.equal(partial.partial,true);
  assert.ok(partial.actor.flags['pdf-export-importer'].importedPdfFields);
  assert.equal(actorForCreation(partial.actor,c.system).type,'character');
  console.log(c.system,'JSON, PDF, embedded actor, PDF without embedded actor: OK');
}
assert.throws(()=>importJSON('{"name":"broken"}','dsa'),/system fehlt/);
assert.throws(()=>importJSON('{"system":{}}','dnd'),/Charaktername fehlt/);
assert.throws(()=>importPDF({system:'unknown',fields:{}}),/nicht erkannt/);
const fixed=importJSON('{"name":"Test","system":{"abilities":{"str":{"value":10}}},"_stats":{"systemId":"dnd5e"},"prototypeToken":{}}','dnd');
assert.equal(fixed.actor.type,'character');assert.equal(fixed.actor.prototypeToken.name,'Test');
assert.throws(()=>importPDF({system:'dsa',fields:{Held_Name:'Test'},actor:fixed.actor}),/stimmt nicht/);
console.log('Invalid JSON and system mismatch checks: OK');

// A live export must retain raw data even if Foundry's prepared model omits it.
const {exportPDFBytes}=await import('../scripts/pdf-local.js');
const fetchBefore=globalThis.fetch;
globalThis.fetch=async url=>new Response(await fs.readFile(url));
try{
  const c=cases[0];
  const raw=JSON.parse(await fs.readFile(c.json||new URL('../examples/'+c.example,import.meta.url),'utf8'));
  const prepared=structuredClone(raw);
  prepared._peiPrepared=true;
  if(prepared.items?.length) prepared.items[0].system={};
  Object.defineProperty(prepared,'_peiSource',{value:raw});
  const result=importPDF(await inspectPDF((await exportPDFBytes('dnd',prepared)).pdf));
  assert.deepEqual(result.actor.items,raw.items);
  console.log('Live export keeps lossless actor source: OK');
}finally{globalThis.fetch=fetchBefore;}
