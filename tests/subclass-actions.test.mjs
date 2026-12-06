import test from 'node:test';
import assert from 'node:assert/strict';
const actions=await import('../scripts/subclass-actions.mjs').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;});
const FLAG='sf2e-netrunning';
const own=slug=>({type:'feat',system:{slug},flags:{[FLAG]:{slug}}});
test('digital stratagem extends the original effect with a required Computers substitution sharing removal',()=>{
 const source={type:'effect',system:{slug:'effect-devise-a-stratagem',badge:{type:'value',value:3},rules:[{key:'TokenMark',slug:'devise-a-stratagem',uuid:'Scene.s.Token.t'},{key:'SubstituteRoll',selector:'strike-attack-roll',slug:'devise-a-stratagem',value:'@item.badge.value',required:true,removeAfterRoll:'if-enabled',predicate:['devise-a-stratagem:attack','target:mark:devise-a-stratagem']}]}};
 const result=actions.extendDigitalStratagem?.(source);
 const rule=result?.system.rules.find(r=>r.key==='SubstituteRoll'&&r.selector==='computers');
 assert.equal(rule?.value,'@item.badge.value');assert.equal(rule?.required,true);assert.equal(rule?.removeAfterRoll,'if-enabled');
 assert.ok(rule.predicate.includes('netrunning:check:network-attack'));
 assert.equal(result.system.rules.filter(r=>r.key==='TokenMark').length,1);
 assert.deepEqual(result.system.badge,{type:'value',value:3});
 assert.deepEqual(actions.extendDigitalStratagem(result),result);
 assert.equal(source.system.rules.length,2);
});
test('skill stratagem forbids the selected target network attack while another target remains eligible',()=>{
 const effect={type:'effect',id:'prediction',system:{slug:'effect-devise-a-stratagem',badge:{value:3},rules:[{key:'TokenMark',slug:'devise-a-stratagem',uuid:'Scene.s.Token.t'}]}};
 const actor={items:[own('digital-stratagem'),effect],getRollOptions:()=>['devise-a-stratagem:skill']};
 assert.equal(actions.digitalStratagemState?.(actor,'Scene.s.Token.t')?.mode,'skill');
 assert.equal(actions.digitalStratagemState?.(actor,'Scene.s.Token.other'),null);
});
test('the native predicted die is kept even when it is low',()=>{
 const actor={items:[own('digital-stratagem'),{type:'effect',id:'prediction',system:{slug:'effect-devise-a-stratagem',badge:{value:2},rules:[{key:'TokenMark',slug:'devise-a-stratagem',uuid:'Scene.s.Token.t'}]}}],getRollOptions:()=>['devise-a-stratagem:attack']};
 assert.equal(actions.digitalStratagemState?.(actor,'Scene.s.Token.t')?.die,2);
});
test('a ten minute ability stays spent across combat turns and becomes available after six hundred seconds',()=>{
 const actor={items:[own('setup-channel')],flags:{[FLAG]:{subclassActionUses:{'setup-channel':{worldTime:100}}}}};
 assert.equal(actions.subclassActionAvailability?.(actor,'setup-channel',{worldTime:699,roundKey:'c:9'})?.available,false);
 assert.equal(actions.subclassActionAvailability?.(actor,'setup-channel',{worldTime:700,roundKey:'c:9'})?.available,true);
});
test('an actor without the ability cannot activate its gameplay operation',()=>{
 assert.equal(actions.subclassActionAvailability?.({items:[],flags:{}},'setup-channel',{worldTime:1000})?.available,false);
});
test('feint applies a marked target ephemeral condition instead of global off guard',()=>{
 const source=actions.digitalFeintEffect?.({targetTokenUuid:'Scene.s.Token.t',degree:2,worldTime:100,initiative:10});
 assert.equal(source?.type,'effect');
 const rule=source?.system.rules.find(r=>r.key==='EphemeralEffect');
 assert.deepEqual(rule?.predicate,['target:mark:netrunner-digital-feint']);
 assert.equal(source.system.duration.value,0);assert.equal(source.system.duration.expiry,'turn-end');
 assert.equal(source.system.rules.find(r=>r.key==='TokenMark')?.uuid,'Scene.s.Token.t');
 assert.equal(actions.digitalFeintEffect?.({targetTokenUuid:'Scene.s.Token.t',degree:1}),null);
});

test('the prediction dialog creates the native effect with the selected mode and the same formula badge',async()=>{
 const original={game:globalThis.game,foundry:globalThis.foundry,fromUuid:globalThis.fromUuid,ui:globalThis.ui,canvas:globalThis.canvas};
 let created;
 const a={isOwner:true,items:[own('digital-stratagem')],flags:{[FLAG]:{}},getFlag(ns,k){return this.flags[ns][k];},async setFlag(ns,k,v){this.flags[ns][k]=v;},async createEmbeddedDocuments(_type,rows){created=rows[0];return rows;}};
 globalThis.game={user:{targets:new Set([{actor:{},document:{uuid:'Scene.s.Token.t'}}])},time:{worldTime:10},modules:new Map([[FLAG,{api:{}}]])};
 globalThis.foundry={applications:{api:{DialogV2:{input:async options=>options.ok.callback(null,{form:{elements:{namedItem:()=>({value:'skill'})}}})}}}};
 globalThis.ui={notifications:{warn:m=>{throw Error(m);}}};
 globalThis.fromUuid=async()=>({toObject:()=>({type:'effect',name:'native',system:{slug:'effect-devise-a-stratagem',badge:{type:'formula',value:'1d20'},rules:[{key:'TokenMark',slug:'devise-a-stratagem'},{key:'RollOption',option:'devise-a-stratagem'}]}})});
 try {
  assert.equal(await actions.useSubclassAbility('digital-stratagem',a),true);
  assert.equal(created.system.badge.value,'1d20');
  assert.equal(created.system.rules.find(r=>r.key==='TokenMark').uuid,'Scene.s.Token.t');
  assert.equal(created.system.rules.find(r=>r.key==='RollOption').selection,'skill');
 } finally {Object.assign(globalThis,original);}
});
