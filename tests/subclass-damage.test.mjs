import test from 'node:test';
import assert from 'node:assert/strict';
import * as damage from '../scripts/netrunning-damage.mjs';
class DamageRollBoundary{
 constructor(formula){this.formula=formula;this.total=8;this.evaluated=false;}
 async evaluate(){this.evaluated=true;return this;}
 alter(multiplier){const result=new DamageRollBoundary(this.formula);result.total=this.total*multiplier;result.evaluated=this.evaluated;result.multiplier=multiplier;return result;}
}
test('critical damage doubles the augmented roll including precision instead of doubling only base dice',async()=>{
 const result=await damage.evaluateNetrunningDamage?.(DamageRollBoundary,'(1d6 + 2d6[precision])[mental]',{}, {multiplier:2,critRule:'doubledamage'});
 assert.equal(result?.total,16);assert.equal(result?.evaluated,true);assert.equal(result?.formula,'(1d6 + 2d6[precision])[mental]');
});
test('subclass manual precision disables the native sneak predicate to prevent two sets of dice',()=>{
 const result=damage.netrunningDamageOptions({attackCompatible:true,manualPrecision:true,actorOptions:['item:tag:sneak-attack'],targetOptions:['target:condition:off-guard']});
 assert.equal(result.has('item:tag:sneak-attack'),false);
 assert.equal(result.has('target:condition:off-guard'),true);
});
