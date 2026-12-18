import {fillPDF,inspectPDF} from './pdf-engine.js';
import {mapActor,detectSystem} from './pdf-fields.js';
import {saveFile,saveMessage} from './save-file.js';
export {detectSystem,saveMessage};
export function download(data,name,type){return saveFile(name,type,()=>data);}
export function safeName(name){return String(name||'Charakter').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,150)||'Charakter';}
async function template(system){if(!['dnd','dsa'].includes(system))throw Error('Regelsystem nicht erkannt.');const response=await fetch(new URL(`../templates/${system}.pdf`,import.meta.url));if(!response.ok)throw Error('PDF-Vorlage fehlt: '+system);return new Uint8Array(await response.arrayBuffer());}
export async function readPDFFile(file){if(file.size>28_000_000)throw Error('PDF-Datei ist zu groß (maximal 28 MB).');return inspectPDF(new Uint8Array(await file.arrayBuffer()));}
export function mapFields(system,actor){return mapActor(system,actor);}
// Foundry stores a portrait path, not its bytes. Read only the same Foundry origin.
async function localPortrait(actor){if(typeof document==='undefined'||!actor?.img)return null;try{const url=new URL(actor.img,window.location.href);if(url.protocol!=='data:'&&url.origin!==window.location.origin)return null;const res=await fetch(url.href);if(!res.ok)return null;const blob=await res.blob();if(blob.size>20_000_000||!blob.type.startsWith('image/'))return null;const bitmap=await createImageBitmap(blob);try{const scale=Math.min(1,768/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);const jpeg=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.9));return jpeg?{data:new Uint8Array(await jpeg.arrayBuffer()),width:canvas.width,height:canvas.height}:null;}finally{bitmap.close();}}catch{return null;}}
export async function exportPDFBytes(system,actor,{flat=false,fields,blank=false}={}){const data=await template(system);if(blank&&!flat)return {pdf:data,warnings:[]};let mapped=blank?{}:mapActor(system,actor??{});if(fields)Object.assign(mapped,fields);const portrait=blank?null:await localPortrait(actor);return fillPDF(data,mapped,{actor:blank||flat||!actor?.system||Object.keys(actor.system).length===0?null:(actor._peiSource??actor),flat,portrait,portraitField:system==='dnd'?'AussehenBild':'Charakterbild'});}
let busy=false;
export async function exportDirectPDF(system,actor,flat=false,fields=undefined,blank=false){
  if(busy)return {status:'error',message:'Ein PDF-Export läuft bereits.'};
  busy=true;
  try{
    const filename=(blank?`Originalvorlage-${system}`:safeName(actor.name))+(flat?'-Druck':'')+'.pdf';
    const result=await saveFile(filename,'application/pdf',()=>exportPDFBytes(system,actor,{flat,fields,blank}));
    if(result.status==='cancelled') return result;
    const message=saveMessage(result);
    if(result.warnings?.length){console.warn('PDF Export Importer – Feldzuordnung:',result.warnings);ui.notifications.warn(message+' '+result.warnings.length+' Hinweise zur Feldzuordnung; Details in F12.');}
    else ui.notifications.info(message);
    return result;
  }catch(error){const message='PDF-Export fehlgeschlagen: '+error.message;ui.notifications.error(message);return {status:'error',message};}
  finally{busy=false;}
}
