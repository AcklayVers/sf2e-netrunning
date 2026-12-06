import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root=new URL('../',import.meta.url);
const manifest=JSON.parse(fs.readFileSync(new URL('module.json',root),'utf8'));
function pack(name){const meta=manifest.packs.find(p=>p.name===name);if(!meta)return {items:[],folders:[]};const data=new URL(meta.path+'.db',root),folders=new URL(meta.path+'.folders.json',root);return {items:fs.existsSync(data)?fs.readFileSync(data,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[],folders:fs.existsSync(folders)?JSON.parse(fs.readFileSync(folders,'utf8')):[]};}
const flags=d=>d.flags?.['sf2e-netrunning']??{};
test('four initial subclass documents participate in native subclass ChoiceSets rather than create a class',()=>{
 const entries=pack('netrunner-subclasses').items.filter(d=>flags(d).entry===true);
 assert.equal(entries.length,4);
 const bySlug=new Map(entries.map(d=>[flags(d).slug,d]));
 for(const [slug,tag]of [['code-trickster','rogue-racket'],['digital-investigator','investigator-methodology'],['network-infiltrator','operative-specialization'],['network-coordinator','envoy-leadership-style']]){
  const doc=bySlug.get(slug);assert.equal(doc?.type,'feat');assert.equal(doc.system.category,'classfeature');assert.ok(doc.system.traits.otherTags.includes(tag));assert.equal(flags(doc).capability,'netrunner-dedication');
 }
 assert.ok(pack('netrunner-subclasses').items.every(d=>d.type!=='class'));
});
test('the investigator mandatory dedication occupies the actual second level class feat slot',()=>{
 const entry=pack('netrunner-subclasses').items.find(d=>flags(d).slug==='digital-investigator');
 const dedication=pack('netrunner-subclass-feats').items.find(d=>flags(d).slug==='digital-methodology-dedication');
 assert.equal(dedication?.system.location,'class-2');assert.equal(dedication.system.level.value,2);
 const rule=entry?.system.rules.find(r=>r.key==='GrantItem'&&r.uuid.endsWith('.'+dedication._id));
 assert.equal(rule?.reevaluateOnUpdate,true);assert.deepEqual(rule.predicate,[{gte:['self:level',2]}]);
});
test('the operative enhanced exploit is granted at level nine without granting the original enhanced Sabotage',()=>{
 const entry=pack('netrunner-subclasses').items.find(d=>flags(d).slug==='network-infiltrator');
 const enhanced=pack('netrunner-subclasses').items.find(d=>flags(d).slug==='enhanced-network-exploit');
 assert.equal(enhanced?.system.level.value,9);
 const rule=entry?.system.rules.find(r=>r.key==='GrantItem'&&r.uuid.endsWith('.'+enhanced._id));
 assert.deepEqual(rule?.predicate,[{gte:['self:level',9]}]);
 assert.equal(entry.system.rules.filter(r=>r.key==='GrantItem'&&r.uuid.endsWith('.qbyer2woEdGXZzoR')).length,1);
});
test('shared Interface feats use class feat slots at six ten and sixteen and retain class eligibility',()=>{
 const docs=pack('netrunner-subclass-feats').items;
 for(const [slug,level]of [['subclass-improved-interface',6],['subclass-deep-interface',10],['subclass-legendary-interface',16]]){
  const feat=docs.find(d=>flags(d).slug===slug);assert.equal(feat?.system.level.value,level);assert.equal(feat.system.category,'class');
  for(const trait of ['rogue','investigator','operative','envoy'])assert.ok(feat.system.traits.value.includes(trait));
  assert.ok(!feat.system.traits.value.includes('skill'));
 }
});
test('all archetype abilities appear in real level folders without losing IDs or game rules',()=>{
 const {items,folders}=pack('netrunner-feats-v2');assert.equal(items.length,54);assert.equal(folders.length,10);
 const byId=new Map(folders.map(d=>[d._id,d]));
 for(const doc of items){const folder=byId.get(doc.folder);assert.equal(folder?.type,'Item');assert.equal(folder?.flags?.['sf2e-netrunning']?.level,doc.system.level.value,doc.name);}
 assert.ok(new Set(items.map(d=>d._id)).size===54);
});
test('new ability documents have a resolvable folder and native rules point to registered module or system sources',()=>{
 const feats=pack('netrunner-subclass-feats');assert.equal(feats.items.length,19);
 const folderIds=new Set(feats.folders.map(f=>f._id));
 for(const feat of feats.items)assert.ok(folderIds.has(feat.folder),feat.name);
 const moduleIds=new Set([...pack('netrunner-subclasses').items,...feats.items,...pack('netrunner-subclass-actions').items].map(d=>d._id));
 for(const doc of [...pack('netrunner-subclasses').items,...feats.items])for(const rule of doc.system.rules??[]){
  if(rule.key!=='GrantItem'||!rule.uuid.startsWith('Compendium.sf2e-netrunning.'))continue;
  assert.ok(moduleIds.has(rule.uuid.split('.').at(-1)),rule.uuid);
 }
});
