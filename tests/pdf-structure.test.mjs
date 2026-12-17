import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {fillPDF,inspectPDF} from '../scripts/pdf-engine.js';
import {mapActor} from '../scripts/pdf-fields.js';
import {saveFile} from '../scripts/save-file.js';
for(const [sys,example] of [['dnd','example-dnd5e-adriel-foundry.json'],['dsa','example-dsa5-character-structure.json']]){
  const actor=JSON.parse(await fs.readFile(new URL('../examples/'+example,import.meta.url),'utf8'));
  const source=await fs.readFile(new URL('../templates/'+sys+'.pdf',import.meta.url));
  for(const flat of [false,true]){
    const {pdf}=await fillPDF(source,mapActor(sys,actor),{actor:flat?null:actor,flat});
    const txt=Buffer.from(pdf).toString('latin1');
    const match=/startxref\s+(\d+)\s+%%EOF\s*$/.exec(txt);assert.ok(match);
    const tail=txt.slice(Number(match[1]));assert.ok(tail.startsWith('xref\n0 '));assert.ok(!/\/Prev\b/.test(tail));
    const out=await inspectPDF(pdf);
    if(flat)assert.equal(Object.keys(out.fields).length,0);else{assert.equal(out.actor.name,actor.name);assert.equal(out.system,sys);}
    console.log(sys,flat?'print':'interactive','OK');
  }
}
let saved;globalThis.showSaveFilePicker=async()=>({name:'test.pdf',createWritable:async()=>({write:async b=>{saved=b},close:async()=>{}}),getFile:async()=>saved});
assert.equal((await saveFile('test.pdf','application/pdf',()=>new Uint8Array([1,2,3]))).status,'saved');
globalThis.showSaveFilePicker=async()=>({name:'test.pdf',createWritable:async()=>({write:async b=>{saved=b},close:async()=>{}}),getFile:async()=>new Blob([new Uint8Array([1])])});
await assert.rejects(saveFile('test.pdf','application/pdf',()=>new Uint8Array([1,2,3])),/Dateiprüfung/);console.log('Save readback OK');
