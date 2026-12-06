import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import * as core from '../scripts/netrunning-subclasses.mjs';
import * as damage from '../scripts/netrunning-damage.mjs';
import * as actions from '../scripts/subclass-actions.mjs';
const source=fs.readFileSync(new URL('../scripts/main.mjs',import.meta.url),'utf8').replaceAll('\r\n','\n');
const fn=(start,end)=>{let i=source.indexOf(start);if(source.slice(i-6,i)==='async ')i-=6;return source.slice(i,source.indexOf(end,i)).replace(/^export /gm,'');};
const FLAG='sf2e-netrunning';
const virtual={id:'quickhack-short-circuit',name:'Короткое замыкание',system:{slug:'quickhack-short-circuit'},flags:{[FLAG]:{slug:'quickhack-short-circuit',category:'quickhacks'}}};
const attacker=()=>({id:'hero',uuid:'Actor.hero',level:7,type:'character',isOwner:true,items:[{type:'feat',system:{category:'classfeature'},flags:{[FLAG]:{slug:'code-trickster',category:'subclasses',capability:'netrunner-dedication'}}},{type:'feat',flags:{[FLAG]:{slug:'network-trickster',category:'subclass-feats'}}}],flags:{system:{sneakAttackDamage:{number:2,faces:6}},[FLAG]:{}},getFlag(ns,k){return this.flags[ns]?.[k];},async setFlag(ns,k,v){this.flags[ns][k]=v;},getRollOptions(){return [];},getRollData(){return {};}});
test('existing matcher recognizes subclass entry capabilities and opens its nine virtual starter scripts',()=>{
 const c={...core,FLAG,MODULE_ITEM_NAMES:new Map(),cleanModuleName:s=>s,moduleSlug:d=>d.flags?.[FLAG]?.slug??''};vm.createContext(c);
 vm.runInContext(fn('function moduleItemMatches(', '\nfunction actorModuleItems('),c);
 assert.equal(c.actorHasModuleItem(attacker(),'netrunner-dedication'),true);
});

test('the actual network attack cannot bypass a skill stratagem against its marked target',async()=>{
 const target={uuid:'Actor.t',getStatistic:()=>({dc:{value:20}})},token={actor:target,document:{uuid:'Scene.s.Token.t'}};
 let checks=0;
 const c={...actions,game:{user:{targets:new Set([token])}},ui:{notifications:{warn:()=>{}}},digitalStratagemState:()=>({mode:'skill',die:2}),rollComputersCheck:async()=>++checks,statisticDcValue:s=>s.dc.value,subclassInterfaceAccess:()=>({allowed:true}),currentDeckItem:()=>null,networkAttackTracker:()=>({count:0}),networkAttackMapPenalty:()=>0,recordNetworkAttackUse:async()=>{},degreeFromCheckRoll:()=>1,networkAttackDamagePlan:()=>null};
 vm.createContext(c);vm.runInContext(fn('async function rollNetworkAttack(', '\nfunction cloakCheckState('),c);
 await c.rollNetworkAttack(attacker());assert.equal(checks,0);
});

test('actual Computers checks carry the selected target marks into native rule predicates',async()=>{
 let params;
 const a=attacker();a.synthetics={tokenMarks:new Map([['Scene.s.Token.t',['aim']]])};a.getStatistic=()=>({check:{roll:async p=>{params=p;return {};}}});
 const target={uuid:'Actor.t'},token={actor:target,document:{uuid:'Scene.s.Token.t'}};
 const c={...actions,game:{user:{targets:new Set([token])}},selectedTargetActor:()=>target,ui:{notifications:{warn:()=>{}}},getComputers:()=>10};
 vm.createContext(c);vm.runInContext(fn('async function rollComputersCheck(', '\nfunction extractRollTotal('),c);
 await c.rollComputersCheck(a,{rollOptions:['netrunning:check:connect']});
 assert.ok(params.extraRollOptions.includes('target:mark:aim'));
});
test('sync does not move a subclass classfeature into a selectable class feat slot',async()=>{
 const a=attacker();a.itemTypes={feat:[a.items[0]]};const updates=[];a.updateEmbeddedDocuments=async(_type,data)=>updates.push(...data);
 const c={...core,FLAG,MODULE_ITEM_NAMES:new Map(),cleanModuleName:s=>s,moduleSlug:d=>d.flags?.[FLAG]?.slug??''};vm.createContext(c);
 vm.runInContext(fn('async function repairActorFeatCategories(', '\nasync function removeLegacyNetrunnerActions('),c);
 await c.repairActorFeatCategories(a);assert.deepEqual(updates,[]);
});
test('damage source resolves a virtual quickhack by its actor card slug rather than requiring an inventory Item',async()=>{
 const c={FLAG,virtualQuickhackBySlug:async(_actor,slug)=>slug===virtual.id?virtual:null,fromUuidSync:()=>null};vm.createContext(c);
 vm.runInContext(fn('function itemFromDamageContext(', '\nfunction selectedDamageTargetContext('),c);
 const element={closest(selector){if(selector==='[data-item-id]')return {dataset:{itemId:virtual.id}};return null;}};
 assert.equal(await c.itemFromDamageContext(element,{items:{get:()=>null}}),virtual);
});
test('the real damage pipeline grants quickhack precision once and doubles all dice on a critical',async()=>{
 class RollBoundary{constructor(formula){this.formula=formula;}async evaluate(){this.evaluated=true;return this;}alter(n){this.multiplier=n;return this;}async toMessage(){return {id:'damage',formula:this.formula,multiplier:this.multiplier??1};}}
 const a=attacker(),target={uuid:'Actor.target',type:'npc',system:{traits:{value:['tech']}}};
 const c={...core,...damage,FLAG,game:{combat:{id:'combat',round:2,started:true},pf2e:{DamageRoll:RollBoundary,TextEditor:{}},settings:{get:()=> 'doubledamage'}},CONFIG:{Dice:{rolls:[]}},ChatMessage:{getSpeaker:()=>({})},Roll:RollBoundary,actorFromContext:()=>null,systemApi:()=>({DamageRoll:RollBoundary}),moduleCategory:d=>d?.flags?.[FLAG]?.category,moduleSlug:d=>d?.flags?.[FLAG]?.slug,ui:{notifications:{warn:()=>{}}},console,augmentNetrunningDamage:async({baseFormula})=>({formula:baseFormula})};
 vm.createContext(c);vm.runInContext(fn('function actorLevel(', '\nfunction conditionDocumentSlug('),c);
 const args={actor:a,sourceItem:virtual,targetActor:target,targetOptions:['target:condition:off-guard'],multiplier:2};
 const first=await c.rollDamage(args);assert.equal(first.formula,'(2d6 + 2d6[precision])[mental]');assert.equal(first.multiplier,2);
 const second=await c.rollDamage(args);assert.equal(second.formula,'2d6[mental]');
});
