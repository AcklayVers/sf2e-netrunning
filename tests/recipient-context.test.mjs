import test from 'node:test';import assert from 'node:assert/strict';
import {selectSecondaryDamageTarget,selectResourceRecipient} from '../scripts/recipient-context.mjs';
const FLAG='sf2e-netrunning';
async function environment(work){const saved={game:globalThis.game,canvas:globalThis.canvas,foundry:globalThis.foundry,ui:globalThis.ui};try{return await work();}finally{Object.assign(globalThis,saved);}}
test('secondary chooser excludes the stamped primary token and respects cancel',()=>environment(async()=>{
 const primary={id:'primary',actor:{name:'Основная'},name:'Основная',document:{uuid:'Scene.s.Token.primary'}},secondary={id:'secondary',actor:{name:'Связанная'},name:'Связанная',document:{uuid:'Scene.s.Token.secondary'}};let selected;
 globalThis.game={user:{isGM:true}};globalThis.canvas={tokens:{placeables:[primary,secondary],setTargets(ids){selected=ids;}}};globalThis.ui={notifications:{warn:()=>{}}};
 globalThis.foundry={utils:{escapeHTML:s=>s},applications:{api:{DialogV2:{input:async config=>{assert.ok(!config.content.includes('Основная'));assert.ok(config.content.includes('Связанная'));return '0';}}}}};
 const element={closest:()=>({dataset:{netPrimaryTarget:primary.document.uuid}})};
 assert.equal(await selectSecondaryDamageTarget(element),secondary.actor);assert.deepEqual(selected,['secondary']);
 foundry.applications.api.DialogV2.input=async()=>null;assert.equal(await selectSecondaryDamageTarget(element),null);
}));
test('victim resource controls use the victim deck and discard the source deck context',()=>environment(async()=>{
 const victim={flags:{[FLAG]:{multiDeck:{currentDeckId:'victim-deck'}}}},origin={id:'source'};
 globalThis.game={user:{targets:new Set([{actor:victim}])}};
 const recipient=await selectResourceRecipient({dataset:{resourceTarget:'target',deckId:'source-deck'}},origin);
 assert.equal(recipient.actor,victim);assert.equal(recipient.deckId,'victim-deck');
}));
test('unidentified program ownership requires an explicit owner and deck choice',()=>environment(async()=>{
 const owner={uuid:'Actor.owner',name:'Владелец',items:[{id:'deck',name:'Его дека',flags:{[FLAG]:{category:'cyberdecks'}}}]};
 globalThis.game={user:{targets:new Set([{actor:{flags:{}}}])},actors:[owner]};globalThis.canvas={tokens:{placeables:[]}};globalThis.ui={notifications:{warn:()=>{}}};
 globalThis.foundry={utils:{escapeHTML:s=>s},applications:{api:{DialogV2:{input:async()=> '0'}}}};
 const result=await selectResourceRecipient({dataset:{resourceTarget:'owner',deckId:'source-deck'}},{id:'source'});
 assert.equal(result.actor,owner);assert.equal(result.deckId,'deck');
}));
