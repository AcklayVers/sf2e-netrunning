import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import * as descriptions from '../scripts/item-descriptions.mjs';import * as timing from '../scripts/condition-duration.mjs';import {normalizeNetrunningItemDescription} from '../scripts/netrunning-core.mjs';
const FLAG='sf2e-netrunning',source=fs.readFileSync(new URL('../scripts/main.mjs',import.meta.url),'utf8').replaceAll('\r\n','\n');
const fn=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a))).replace(/^export /gm,'');

test('a GM observes owner-originated HP loss after update and wakes only the module unconscious entry',async()=>{
 const saved={game:globalThis.game,Hooks:globalThis.Hooks};const handlers=new Map(),ready=[];let deleted=[];
 const actor={uuid:'Actor.hero',system:{attributes:{hp:{value:30}}},items:[{id:'sleep',flags:{[FLAG]:{timedCondition:{unit:'seconds',expiresAt:160,awakenOnDamage:true}}}},{id:'permanent',type:'condition'}],async deleteEmbeddedDocuments(_type,ids){deleted.push(...ids);}};
 globalThis.Hooks={on(name,callback){handlers.set(name,callback);},once(name,callback){if(name==='ready')ready.push(callback);}};
 globalThis.game={user:{id:'gm',isGM:true},users:[{id:'gm',isGM:true,active:true}],actors:[actor],scenes:[],combats:[],time:{worldTime:100}};
 try{await import('../scripts/condition-duration.mjs?review-owner-hp');for(const callback of ready)await callback();
  assert.equal(typeof handlers.get('updateActor'),'function');actor.system.attributes.hp.value=20;
  await handlers.get('updateActor')(actor,{'system.attributes.hp.value':20},{},'owner');assert.deepEqual(deleted,['sleep']);
 }finally{Object.assign(globalThis,saved);}
});

test('the first player-originated turn after GM reload arms and expires the correct target timer',async()=>{
 const saved={game:globalThis.game,Hooks:globalThis.Hooks};const handlers=new Map(),ready=[];let deleted=[];
 const origin={uuid:'Actor.source',items:[]},target={uuid:'Actor.target',items:[]};
 const item={id:'timed',flags:{[FLAG]:{timedCondition:timing.conditionDuration({unit:'turns',value:1,expiry:'turn-end',subject:'target'},{now:0,combatId:'fight',sourceActorUuid:origin.uuid,targetActorUuid:target.uuid})}},async update(patch){this.flags[FLAG].timedCondition=patch[`flags.${FLAG}.timedCondition`];}};
 target.items=[item];target.deleteEmbeddedDocuments=async(_type,ids)=>{deleted.push(...ids);target.items=[];};
 const combat={id:'fight',started:true,round:1,turn:0,combatant:{actor:origin},combatants:[{actor:origin},{actor:target}]};
 globalThis.Hooks={on(n,cb){handlers.set(n,cb);},once(n,cb){if(n==='ready')ready.push(cb);}};
 globalThis.game={user:{id:'gm',isGM:true},users:[{id:'gm',isGM:true,active:true}],actors:[origin,target],scenes:[],combats:[combat],time:{worldTime:0}};
 try{await import('../scripts/condition-duration.mjs?review-remote-first-turn');for(const cb of ready)await cb();
  combat.turn=1;combat.combatant={actor:target};await handlers.get('updateCombat')(combat,{turn:1},{},'player');assert.equal(item.flags[FLAG].timedCondition.armed,true);
  combat.turn=0;combat.round=2;combat.combatant={actor:origin};await handlers.get('updateCombat')(combat,{turn:0,round:2},{},'player');assert.deepEqual(deleted,['timed']);
 }finally{Object.assign(globalThis,saved);}
});

test('an ordinary condition application never merges into an independently expiring entry',async()=>{
 let modified=false,created;
 const actor={uuid:'Actor.target',items:[{type:'condition',system:{slug:'slowed'},flags:{[FLAG]:{timedCondition:{}}},async update(){modified=true;}}],async createEmbeddedDocuments(_t,rows){created=rows[0];}};
 const c={...timing,FLAG,MODULE_ID:FLAG,actorFromContext:()=>({uuid:'Actor.source'}),targetActors:()=>[actor],game:{time:{worldTime:0},combats:[]},loadOfficialSf2eCondition:async()=>({uuid:'native',document:{toObject:()=>({type:'condition',system:{slug:'slowed',badge:{value:1}}})}}),conditionDocumentSlug:i=>i.system.slug,conditionValuePath:()=> 'system.badge.value',conditionDocumentValue:()=>1,setConditionSourceValue:(s,_slug,value)=>{s.system.badge.value=value;},russianConditionLabel:()=> 'Замедлен 2',console,ui:{notifications:{warn:()=>{}}}};
 vm.createContext(c);vm.runInContext(fn('export async function applyCondition(', '\nexport async function applyManagedEffect('),c);await c.applyCondition('slowed',2,[actor]);
 assert.equal(modified,false);assert.equal(created?.system.badge.value,2);assert.equal(created.flags[FLAG].timedCondition,undefined);
});

test('turn durations choose a combat containing the subject and otherwise use the outside-combat clock',()=>{
 const combats=[{id:'other',started:true,combatants:[{actor:{uuid:'Actor.other'}}]}];
 assert.equal(timing.combatForCondition?.(combats,'Actor.target'),null);
 combats.push({id:'right',started:true,combatants:[{actor:{uuid:'Actor.target'}}]});assert.equal(timing.combatForCondition(combats,'Actor.target'),'right');
});

test('digital-only off-guard is an effect marker with no global condition or armor-class rule',()=>{
 const effect=timing.networkOnlyConditionSource?.('off-guard',{unit:'seconds',value:60},{now:0,targetActorUuid:'Actor.target'});
 assert.equal(effect?.type,'effect');assert.deepEqual(effect.system.rules,[]);
 assert.equal(effect.flags[FLAG].networkOnlyCondition,'off-guard');
 assert.deepEqual(descriptions.networkTargetOptions?.({items:[effect]}),['target:condition:off-guard']);
});

test('synthetic actor UUID wins over shared world actor ID in a chat source context',()=>{
 const synthetic={documentName:'Actor',uuid:'Scene.s.Token.t.Actor.base'},world={id:'base'};
 const element={closest(selector){if(selector==='[data-actor-uuid]')return {dataset:{actorUuid:synthetic.uuid}};if(selector==='[data-actor-id]')return {dataset:{actorId:'base'}};return null;}};
 const c={game:{actors:{get:()=>world}},fromUuidSync:()=>synthetic};vm.createContext(c);vm.runInContext(fn('function actorFromContext(', '\nasync function itemFromDamageContext('),c);
 assert.equal(c.actorFromContext(element),synthetic);
 c.fromUuidSync=uuid=>{if(uuid===synthetic.uuid)throw Error('Embedded actor is not directly indexed');return {actor:synthetic};};
 assert.equal(c.actorFromContext(element),synthetic);
});
test('legacy synthetic chat cards resolve their message speaker token before a shared world actor ID',()=>{
 const tokenActor={uuid:'Scene.s.Token.t.Actor.base'},world={id:'base'};
 const element={closest(selector){if(selector==='[data-message-id]')return {dataset:{messageId:'message'}};if(selector==='[data-actor-id]')return {dataset:{actorId:'base'}};return null;}};
 const c={game:{actors:{get:()=>world},messages:{get:()=>({speaker:{scene:'s',token:'t'}})},scenes:{get:()=>({tokens:{get:()=>({actor:tokenActor})}})}}};vm.createContext(c);vm.runInContext(fn('function actorFromContext(', '\nasync function itemFromDamageContext('),c);assert.equal(c.actorFromContext(element),tokenActor);
});

test('legacy startup cleanup leaves personal prose in managed catalog categories intact',async()=>{
 let updates=0;const item={actor:null,id:'local',system:{description:{value:'<p><strong>Стоимость:</strong> ◆ моё важное правило</p>'}},flags:{[FLAG]:{slug:'program-sword',category:'programs'}},async update(){updates++;}};
 const c={...descriptions,game:{user:{isGM:true},actors:[],items:[item]},moduleSlug:d=>d.flags[FLAG].slug,moduleCategory:d=>d.flags[FLAG].category,rawDescription:d=>d.system.description.value,normalizeNetrunningItemDescription,ui:{notifications:{info:()=>{}}}};vm.createContext(c);
 const begin=source.indexOf('async function cleanupExistingNetrunningDescriptions('),end=source.indexOf('\nasync function ',begin+10);
 vm.runInContext(source.slice(begin,end).replace(/^export /gm,''),c);await c.cleanupExistingNetrunningDescriptions({notify:false});assert.equal(updates,0);
});

test('secondary and target resource controls use chosen recipient context instead of source or primary',async()=>{
 const origin={id:'source'},primary={id:'primary'},secondary={id:'secondary',getSelfRollOptions:()=>['target:secondary']};let damageArgs,resourceArgs;
 const c={...descriptions,...timing,actorFromContext:()=>origin,selectedDamageTargetContext:()=>({targetActor:primary,targetOptions:[],ambiguous:false}),itemFromDamageContext:async()=>({}),selectSecondaryDamageTarget:async()=>secondary,selectResourceRecipient:async()=>({actor:secondary,deckId:'victim-deck'}),rollDamage:async args=>{damageArgs=args;},changeDeckResource:async(...args)=>{resourceArgs=args;}};
 vm.createContext(c);vm.runInContext(fn('async function activateNetrunningInteractiveControl(', '\nfunction installClickHandlers('),c);
 const element={dataset:{damageRole:'secondary',resource:'overheat',delta:'1',resourceTarget:'target'},textContent:'вторичный урон',classList:{contains:cls=>cls==='sf2e-net-damage'}};
 await c.activateNetrunningInteractiveControl(element);assert.equal(damageArgs.targetActor,secondary);assert.equal(damageArgs.attackCompatible,false);
 element.classList.contains=cls=>cls==='sf2e-net-resource';await c.activateNetrunningInteractiveControl(element);assert.equal(resourceArgs[2],secondary);assert.equal(resourceArgs[3],'victim-deck');
});

test('Self-ICE relay preserves authorized damage, persistent damage and conditions after UUID lookup',async()=>{
 const actor={uuid:'Actor.source'}, recipient={documentName:'Actor',uuid:'Actor.fixed',flags:{}};
 const message={id:'m1',uuid:'ChatMessage.m1',flags:{[FLAG]:{descriptionSlug:'quickhack-overheat',runnerRecipient:recipient.uuid}}};
 const damage=[],conditions=[],warnings=[];
 const c={...descriptions,...timing,FLAG,game:{messages:new Map([[message.id,message]])},
   fromUuid:async uuid=>uuid===recipient.uuid?recipient:null,actorFromContext:()=>actor,itemFromDamageContext:async()=>({}),
   rollDamage:async args=>damage.push(args),applyCondition:async(...args)=>conditions.push(args),
   ui:{notifications:{warn:m=>warnings.push(m)}}};
 vm.createContext(c);vm.runInContext(fn('function netrunningInteractiveControlFromEvent(', '\nfunction installClickHandlers('),c);
 async function relay(kind,attrs={}){
   const cls='sf2e-net-'+kind,classes=new Set();
   const el={dataset:{...attrs,cpel1640NetControl:kind},textContent:'Урон [cpel-net-origin:m1]',
     closest:s=>s==='[data-message-id]'?{dataset:{messageId:message.id}}:classes.has(cls)&&s.includes('.'+cls)?el:null,
     classList:{contains:k=>classes.has(k)}};
   assert.equal(c.netrunningInteractiveControlFromEvent({target:el}),null);
   classes.add(cls);
   const pending=c.activateNetrunningInteractiveControl(c.netrunningInteractiveControlFromEvent({target:el}));
   classes.clear();
   await pending;
 }
 await relay('damage',{tier:'standard',multiplier:'2',damageType:'fire'});
 await relay('damage',{formula:'2d6',persistent:'true',damageRole:'persistent',damageType:'fire'});
 await relay('condition',{condition:'stunned',value:'1'});
 assert.equal(damage.length,2);
 assert.equal(damage[0].multiplier,2);assert.equal(damage[0].targetActor,recipient);
 assert.match(damage[0].flavor,/cpel-net-origin:m1/);
 assert.equal(damage[1].persistent,true);assert.equal(damage[1].formula,'2d6');assert.equal(damage[1].multiplier,1);
 assert.equal(conditions[0][2][0],recipient);
 recipient.flags['cyberpunk-equipment-library']={selfIce1640Blocks:{m1:{message:message.uuid}}};
 await relay('damage');await relay('condition');
 message.flags[FLAG].runnerRecipient='Actor.deleted';await relay('damage');
 assert.equal(damage.length,2);assert.equal(conditions.length,1);assert.equal(warnings.length,3);
});
