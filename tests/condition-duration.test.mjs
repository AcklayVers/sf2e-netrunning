import test from 'node:test';
import assert from 'node:assert/strict';
const timing=await import('../scripts/condition-duration.mjs').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;});
const context={now:100,combatId:'fight',round:1,turn:0,sourceActorUuid:'Actor.source',targetActorUuid:'Actor.target'};

test('end of next target turn requires a future start and then its end, not the current source turn',()=>{
 let state=timing.conditionDuration?.({unit:'turns',value:1,expiry:'turn-end',subject:'target'},context);assert.ok(state);
 assert.equal(timing.advanceConditionDuration(state,{type:'turn-end',combatId:'fight',actorUuid:'Actor.source'}).expired,false);
 assert.equal(timing.advanceConditionDuration(state,{type:'turn-end',combatId:'fight',actorUuid:'Actor.target'}).expired,false);
 let step=timing.advanceConditionDuration(state,{type:'turn-start',combatId:'fight',actorUuid:'Actor.target'});assert.equal(step.expired,false);state=step.state;
 assert.equal(timing.advanceConditionDuration(state,{type:'turn-end',combatId:'fight',actorUuid:'Actor.target'}).expired,true);
});
test('start of next source turn expires exactly when that actor next begins',()=>{
 const state=timing.conditionDuration?.({unit:'turns',value:1,expiry:'turn-start',subject:'origin'},context);assert.ok(state);
 assert.equal(timing.advanceConditionDuration(state,{type:'turn-start',combatId:'fight',actorUuid:'Actor.target'}).expired,false);
 assert.equal(timing.advanceConditionDuration(state,{type:'turn-start',combatId:'fight',actorUuid:'Actor.source'}).expired,true);
});
test('minute effects follow game time while turn effects are protected from unrelated world time ticks during combat',()=>{
 const minute=timing.conditionDuration?.({unit:'seconds',value:60},context);assert.ok(minute);
 assert.equal(timing.advanceConditionDuration(minute,{type:'time',now:159,activeCombatIds:['fight']}).expired,false);
 assert.equal(timing.advanceConditionDuration(minute,{type:'time',now:160,activeCombatIds:['fight']}).expired,true);
 const turns=timing.conditionDuration({unit:'turns',value:1,expiry:'turn-end',subject:'target'},context);
 assert.equal(timing.advanceConditionDuration(turns,{type:'time',now:200,activeCombatIds:['fight']}).expired,false);
});
test('invalid duration and unsupported permanent conditions do not receive an expiration timer',()=>{
 assert.equal(timing.conditionDuration?.({unit:'turns',value:-1},context),null);
 assert.equal(timing.conditionDuration?.({unit:'forever',value:1},context),null);
});
