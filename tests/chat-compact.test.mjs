import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import * as descriptions from '../scripts/item-descriptions.mjs';
const root=new URL('../',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('module.json',root),'utf8'));
const docs=manifest.packs.filter(p=>p.type==='Item').flatMap(p=>{try{return fs.readFileSync(new URL(p.path+'.db',root),'utf8').trim().split(/\r?\n/).map(JSON.parse);}catch{return [];}}).filter(d=>d.flags?.['sf2e-netrunning']?.descriptionLayout);
const source=fs.readFileSync(new URL('../scripts/main.mjs',import.meta.url),'utf8').replaceAll('\r\n','\n');
function context(){const c={...descriptions,normalizeNetrunningItemDescription:s=>s,moduleCategory:d=>d.flags['sf2e-netrunning'].category};vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function rawDescription('),source.indexOf('\nfunction descriptionDeckContextId(')),c);return c;}
const controls=html=>html.match(/<[^>]*class=["'][^"']*\bsf2e-net-[^>]*>/g)??[];
test('all 118 macro chat descriptions omit only the Parameters section and keep every gameplay control',()=>{
 const c=context();assert.equal(docs.length,118);
 for(const doc of docs){const before=structuredClone(doc),chat=c.chatDescriptionRaw(doc),full=c.interfaceDescriptionRaw(doc);
  assert.doesNotMatch(chat,/>Параметры<|net-item-parameters/,doc.name);
  for(const heading of ['Применение','Результат','Ограничения'])assert.ok(chat.includes('>'+heading+'<'),doc.name);
  assert.match(full,/>Параметры</,doc.name);assert.deepEqual(controls(chat),controls(full),doc.name);assert.deepEqual(doc,before,doc.name);
 }
});
test('a personally edited structured description keeps personal prose while its known parameter block stays out of chat',()=>{
 const c=context(),doc=structuredClone(docs.find(d=>d.flags['sf2e-netrunning'].category==='programs'));
 doc.system.description.value+='<p>Моя заметка для игроков.</p>';
 const before=doc.system.description.value,chat=c.chatDescriptionRaw(doc);
 assert.ok(chat.includes('Моя заметка для игроков.'));assert.doesNotMatch(chat,/>Параметры<|net-item-parameters/);
 assert.equal(doc.system.description.value,before);assert.match(c.interfaceDescriptionRaw(doc),/>Параметры</);
});
