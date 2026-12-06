import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as descriptions from '../scripts/item-descriptions.mjs';
import * as timing from '../scripts/condition-duration.mjs';
const source=fs.readFileSync(new URL('../scripts/main.mjs',import.meta.url),'utf8').replaceAll('\r\n','\n');
const fn=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a))).replace(/^export /gm,'');

test('actual ICE chat output hides Parameters while retaining use results and limitations',()=>{
 const doc={type:'equipment',flags:{'sf2e-netrunning':{category:'blackIce',descriptionLayout:{summary:'Лёд',useHtml:'<p>Атака</p>',resultHtml:'<p>Урон</p>',limitsHtml:'<p>Только обнаруженная цель.</p>'}}},system:{level:{value:3},description:{value:''}}};
 doc.system.description.value=descriptions.composeItemDescription(doc);doc.flags['sf2e-netrunning'].descriptionFingerprint=descriptions.descriptionFingerprint(doc.system.description.value);
 const c={...descriptions,normalizeNetrunningItemDescription:s=>s,moduleCategory:d=>d.flags['sf2e-netrunning'].category};vm.createContext(c);
 vm.runInContext(fn('function rawDescription(', '\nfunction descriptionDeckContextId('),c);
 assert.ok(c.chatDescriptionRaw(doc).includes('Только обнаруженная цель.'));
 assert.ok(!c.chatDescriptionRaw(doc).includes('Поправка к атаке'));
 assert.ok(!c.chatDescriptionRaw(doc).includes('net-item-parameters'));
 assert.ok(c.chatDescriptionRaw(doc).includes('Атака'));
 assert.ok(c.chatDescriptionRaw(doc).includes('Урон'));
 assert.ok(c.interfaceDescriptionRaw(doc).includes('Поправка к атаке'));
});

test('timed module conditions remain separate from an already existing permanent condition',async()=>{
 let created,oldUpdated=false;
 const target={uuid:'Actor.target',items:[{type:'condition',system:{slug:'slowed'},async update(){oldUpdated=true;}}],async createEmbeddedDocuments(_type,rows){created=rows[0];}};
 const origin={uuid:'Actor.source'};
 const c={...timing,FLAG:'sf2e-netrunning',MODULE_ID:'sf2e-netrunning',actorFromContext:()=>origin,targetActors:()=>[target],game:{time:{worldTime:100},combat:{id:'fight',started:true}},loadOfficialSf2eCondition:async()=>({document:{toObject:()=>({type:'condition',system:{slug:'slowed',badge:{value:1}}})},uuid:'native'}),conditionDocumentSlug:i=>i.system.slug,setConditionSourceValue:(s,_slug,v)=>{s.system.badge.value=v;},russianConditionLabel:()=> 'Замедлен 1',ui:{notifications:{warn:()=>{}}},console};
 vm.createContext(c);vm.runInContext(fn('export async function applyCondition(', '\nexport async function applyManagedEffect('),c);
 await c.applyCondition('slowed',1,[target],{duration:{unit:'turns',value:1,expiry:'turn-end',subject:'target'},origin});
 assert.equal(oldUpdated,false);assert.ok(created?.flags?.['sf2e-netrunning']?.timedCondition);
 assert.equal(created.flags['sf2e-netrunning'].timedCondition.subjectActorUuid,target.uuid);
});

test('actual feedback buttons roll against their own actor without precision while conditions use that actor too',async()=>{
 const actor={id:'self'},enemy={id:'enemy'};let damageArgs,conditionArgs;
 const c={...descriptions,...timing,actorFromContext:()=>actor,selectedDamageTargetContext:()=>({targetActor:enemy,targetOptions:[],ambiguous:false}),itemFromDamageContext:async()=>({}),rollDamage:async args=>{damageArgs=args;},applyCondition:async(...args)=>{conditionArgs=args;}};
 vm.createContext(c);vm.runInContext(fn('async function activateNetrunningInteractiveControl(', '\nfunction installClickHandlers('),c);
 const element={dataset:{target:'self',damageRole:'feedback',condition:'stupefied',value:'1'},textContent:'обратная связь',classList:{contains:cls=>cls==='sf2e-net-damage'}};
 await c.activateNetrunningInteractiveControl(element);
 assert.equal(damageArgs.targetActor,actor);assert.equal(damageArgs.attackCompatible,false);
 element.classList.contains=cls=>cls==='sf2e-net-condition';await c.activateNetrunningInteractiveControl(element);
 assert.equal(conditionArgs[2]?.[0],actor);
});
