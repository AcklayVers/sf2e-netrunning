import test from 'node:test';
import assert from 'node:assert/strict';
const core=await import('../scripts/netrunning-subclasses.mjs').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;});
const FLAG='sf2e-netrunning';
const feat=(slug,capability=null,category='subclass-feats')=>({type:'feat',name:slug,system:{category:category==='subclasses'?'classfeature':'class',slug,level:{value:1},traits:{value:['netrunner']}},flags:{[FLAG]:{slug,category,...(capability?{capability}:{})}}});
const actor=(items=[],level=7)=>({id:'actor-1',uuid:'Actor.actor-1',type:'character',items,system:{details:{level:{value:level}},traits:{value:[]}},flags:{[FLAG]:{},system:{sneakAttackDamage:{number:2,faces:6}}},getFlag(ns,k){return this.flags[ns]?.[k];},async setFlag(ns,k,v){this.flags[ns]??={};this.flags[ns][k]=structuredClone(v);}});
const target={id:'target-1',uuid:'Actor.target-1',type:'npc',system:{traits:{value:['tech']}},items:[],getSelfRollOptions:()=>['target:trait:tech','target:condition:off-guard']};
test('all four subclass entries open Interface I without an archetype dedication',()=>{
 for(const slug of ['code-trickster','digital-investigator','network-infiltrator','network-coordinator']){
  const a=actor([feat(slug,'netrunner-dedication','subclasses')],1);
  assert.equal(core.subclassInterfaceLevel?.(a),1,slug);
  assert.equal(core.hasNetrunnerEntry?.(a),true,slug);
 }
});
test('paid interface capabilities unlock higher tiers without adding ranks together',()=>{
 const a=actor([feat('code-trickster','netrunner-dedication','subclasses'),feat('subclass-improved-interface','improved-interface'),feat('netrunner-dedication',null,'feats')]);
 assert.equal(core.subclassInterfaceLevel?.(a),2);
 a.items.push(feat('subclass-deep-interface','deep-interface'));assert.equal(core.subclassInterfaceLevel?.(a),3);
 a.items.push(feat('subclass-legendary-interface','legendary-interface'));assert.equal(core.subclassInterfaceLevel?.(a),4);
});

test('a subclass entry remains discoverable by its own slug as well as its shared Interface capability',()=>{
 const a=actor([feat('network-coordinator','netrunner-dedication','subclasses')]);
 assert.equal(core.actorHasNetrunnerCapability(a,'network-coordinator'),true);
 assert.equal(core.actorHasNetrunnerCapability(a,'netrunner-dedication'),true);
});
test('initial subclass features retain their classfeature category during synchronization',()=>{
 const source=feat('code-trickster','netrunner-dedication','subclasses');
 assert.equal(core.netrunnerFeatCategory?.(source),'classfeature');
 assert.equal(core.netrunnerFeatCategory?.(feat('expanded-cache',null,'feats')),'class');
 const skill=feat('ghost-protocol',null,'feats');skill.system.traits.value.push('skill');assert.equal(core.netrunnerFeatCategory?.(skill),'skill');
});
test('direct single-target quickhacks receive exactly the actor ordinary sneak dice',()=>{
 const a=actor([feat('code-trickster','netrunner-dedication','subclasses'),feat('network-trickster')]);
 const result=core.precisionDamagePlan?.({actor:a,targetActor:target,kind:'quickhack',roundKey:'combat:2',targetCount:1,targetOptions:target.getSelfRollOptions(),attackCompatible:true});
 assert.equal(result?.kind,'sneak');assert.equal(result?.diceNumber,2);assert.equal(result?.dieSize,6);
});
test('direct network attacks share the same once per round sneak budget with quickhacks',()=>{
 const a=actor([feat('code-trickster','netrunner-dedication','subclasses'),feat('network-trickster')]);
 a.flags[FLAG].subclassPrecision={sneakRound:'combat:2'};
 assert.equal(core.precisionDamagePlan?.({actor:a,targetActor:target,kind:'network-attack',roundKey:'combat:2',targetCount:1,targetOptions:target.getSelfRollOptions(),attackCompatible:true}),null);
 const next=core.precisionDamagePlan?.({actor:a,targetActor:target,kind:'network-attack',roundKey:'combat:3',targetCount:1,targetOptions:target.getSelfRollOptions(),attackCompatible:true});
 assert.equal(next?.diceNumber,2);
});
test('persistent damage feedback programs ICE area and unsupported targets do not gain subclass precision',()=>{
 const a=actor([feat('code-trickster','netrunner-dedication','subclasses'),feat('network-trickster')]);
 const base={actor:a,targetActor:target,kind:'quickhack',roundKey:'combat:2',targetCount:1,targetOptions:target.getSelfRollOptions(),attackCompatible:true};
 for(const extra of [{persistent:true},{attackCompatible:false},{kind:'program'},{kind:'blackIce'},{targetCount:2},{targetOptions:[]},{targetActor:{...target,system:{traits:{value:[]}}}}])assert.equal(core.precisionDamagePlan?.({...base,...extra}),null,JSON.stringify(extra));
});
test('the racket alone does not grant precision before the level two feat',()=>{
 const a=actor([feat('code-trickster','netrunner-dedication','subclasses')]);
 assert.equal(core.precisionDamagePlan?.({actor:a,targetActor:target,kind:'quickhack',targetCount:1,targetOptions:target.getSelfRollOptions(),attackCompatible:true}),null);
});
test('runtimes without a sneak attack source never invent rogue dice from character level',()=>{
 const a=actor([feat('network-trickster')],20);delete a.flags.system.sneakAttackDamage;
 assert.equal(core.precisionDamagePlan?.({actor:a,targetActor:target,kind:'quickhack',targetCount:1,targetOptions:target.getSelfRollOptions(),attackCompatible:true}),null);
});
test('precision is part of the same typed damage expression rather than a duplicate native bonus',()=>{
 assert.equal(core.withPrecisionFormula?.('2d6','mental',{diceNumber:2,dieSize:6}),'(2d6 + 2d6[precision])[mental]');
 assert.equal(core.withPrecisionFormula?.('2d6','mental',null),'2d6[mental]');
});
test('concurrent damage clicks consume a single shared round budget after a successful roll',async()=>{
 const a=actor([feat('network-trickster')]);
 const context={actor:a,targetActor:target,kind:'quickhack',roundKey:'combat:2',targetCount:1,targetOptions:target.getSelfRollOptions(),attackCompatible:true};
 const applied=[];
 const run=()=>core.withPrecisionBudget?.(a,context,async plan=>{await new Promise(r=>setTimeout(r,3));applied.push(plan?.diceNumber??0);return {id:'message-'+applied.length};});
 await Promise.all([run(),run()]);assert.deepEqual(applied,[2,0]);
 assert.equal(a.flags[FLAG].subclassPrecision?.sneakRound,'combat:2');
});
test('failed and canceled damage rolls do not spend a sneak round',async()=>{
 const a=actor([feat('network-trickster')]);
 const context={actor:a,targetActor:target,kind:'quickhack',roundKey:'combat:2',targetCount:1,targetOptions:target.getSelfRollOptions(),attackCompatible:true};
 await core.withPrecisionBudget?.(a,context,async()=>null);
 assert.equal(a.flags[FLAG].subclassPrecision,undefined);
 if(core.withPrecisionBudget)await assert.rejects(core.withPrecisionBudget(a,context,async()=>{throw Error('roll failed');}),/roll failed/);
 assert.equal(a.flags[FLAG].subclassPrecision,undefined);
});
test('a substituted network stratagem uses the investigator precision progression but never quickhacks',()=>{
 const a=actor([feat('digital-stratagem')],9);a.items.push({type:'feat',system:{slug:'strategic-strike'},flags:{}});
 const context={actor:a,targetActor:target,kind:'network-attack',targetCount:1,attackCompatible:true,strategic:{substituted:true,checkId:'check-1',targetUuid:target.uuid}};
 const plan=core.precisionDamagePlan?.(context);assert.equal(plan?.kind,'strategic');assert.equal(plan?.diceNumber,3);
 assert.equal(core.precisionDamagePlan?.({...context,kind:'quickhack'}),null);
 assert.equal(core.precisionDamagePlan?.({...context,strategic:{...context.strategic,substituted:false}}),null);
});
test('the same stratagem check cannot grant precision on repeated damage clicks',async()=>{
 const a=actor([feat('digital-stratagem'),{type:'feat',system:{slug:'strategic-strike'}}],9);
 const context={actor:a,targetActor:target,kind:'network-attack',targetCount:1,attackCompatible:true,roundKey:'c:3',strategic:{substituted:true,checkId:'check-1',targetUuid:target.uuid}};
 const seen=[];await core.withPrecisionBudget?.(a,context,async p=>{seen.push(p?.diceNumber??0);return {id:'one'};});
 await core.withPrecisionBudget?.(a,context,async p=>{seen.push(p?.diceNumber??0);return {id:'two'};});
 assert.deepEqual(seen,[3,0]);
});
