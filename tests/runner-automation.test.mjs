import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as R from '../scripts/runner-rules.mjs';
import {createRunner} from '../scripts/runner-engine.mjs';
import {commands} from '../scripts/runner-abilities.mjs';
import {consoleHtml} from '../scripts/runner-console.mjs';
const ns=R.NS, read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const manifest=JSON.parse(read('module.json'));
const feats=read(manifest.packs.find(p=>p.name==='netrunner-feats-v2').path+'.db').trim().split('\n').map(s=>JSON.parse(s));
const item=(slug,category,extra={})=>({id:slug,name:slug,flags:{[ns]:{slug,category,...extra}}});
const hack=item('quickhack-overheat','quickhacks',{software:{actions:2,interface:2,defense:'fortitude'}});
function actor(...slugs){
  globalThis.game={user:{targets:new Set()},time:{worldTime:10},combat:{id:'battle',started:true,round:1,turn:0}};
  globalThis.foundry={utils:{escapeHTML:String},applications:{api:{DialogV2:{confirm:async()=>true,input:async()=>null}}}};
  globalThis.ui={notifications:{warn(){}}};
  globalThis.ChatMessage={getSpeaker(){},async create(){}};
  const items=slugs.map(k=>item(k,'feats'));
  return {level:18,isOwner:true,id:'runner',flags:{[ns]:{}},items,async setFlag(n,k,v){this.flags[n][k]=v;}};
}
function engine(a,degree=2){
  const deck={itemId:'deck',overheat:0,overheatMax:4,range:30};
  const rolls=[],outcomes=[];
  const r=createRunner({
    currentDeckItemId:()=>deck.itemId,deckDisplay:()=>deck,normalizedCompiledScriptIdsForDeck:()=>[hack.id],
    quickhackIsAvailable:()=>true,netrunnerInterfaceLevel:()=>4,technologyDestroyed:()=>false,
    technologyIntegrityCurrent:()=>2,actorDefenseDc:()=>25,cleanModuleName:String,cloakCheckState:()=>null,
    async check(_,args){rolls.push(args);return degree==null?null:{degree,total:27};},
    async outcome(_a,_i,t,d){outcomes.push([t.id,d]);},refresh(){},
    async changeResource(kind,amount){if(kind==='overheat')deck.overheat+=amount;},
    async disconnectOwnedDeck(){deck.itemId=null;}
  });
  game.user.targets.add({actor:{id:'target',name:'test'}});
  return {r,rolls,outcomes,deck};
}
test('all 54 feat items retain their IDs and script unlocks stay virtual',()=>{
  const original=read('packs/netrunner-feats-v2-31600.db').trim().split('\n').map(s=>JSON.parse(s));
  assert.equal(feats.length,54);
  assert.deepEqual(feats.map(i=>i._id),original.map(i=>i._id));
  assert.equal(feats.filter(i=>i.system.description.value.includes('В библиотеке Интерфейса')).length,4);
  assert.ok(feats.every(i=>!i.system.rules.some(r=>r.key==='GrantItem' && r.uuid.includes('quickhacks'))));
  const slugs=feats.map(R.slug);
  assert.ok(Object.keys(commands).every(k=>slugs.includes(k)));
  const files=['main','runner-abilities','runner-engine','runner-rules','runner-console'].map(n=>read('scripts/'+n+'.mjs')).join(' ');
  assert.deepEqual(slugs.filter(k=>!files.includes(k)),[]);
});
test('separate deck range modes, one slot and one per-copy profile',()=>{
  const a=actor('long-range-intrusion','neural-daemon','ice-sculptor','apex-black-ice','black-ice-training','black-ice-master');
  assert.equal(R.rangeFor(a,30,true),80);
  const prep={training:'a',daemon:'a',sculpt:'a',apex:'a',mod:'living'};
  const base={attack:0,defense:-1,speed:1,detection:1,slots:3,integrity:4};
  const boosted=R.iceStats(a,{id:'a'},base,prep);
  assert.deepEqual([boosted.attack,boosted.speed,boosted.slots,boosted.detection,boosted.integrity,boosted.initiativeBonus],[2,1,0,2,9,1]);
  assert.equal(R.iceStats(a,{id:'b'},base,prep).integrity,4);
  assert.equal(base.integrity,4);
});
test('virtual cast, paid retry, target limit, immunity and expiry',async()=>{
  const a=actor('recursive-execution','overclocked-upload'), {r,rolls,deck}=engine(a,1);
  assert.equal((await r.script(a,hack,{fast:true})).cost,1);
  assert.equal(deck.overheat,1);
  assert.equal((await r.script(a,hack)).cost,2);
  assert.equal(rolls[1].modifier,-2);
  assert.equal(await r.script(a,hack),false);
  game.combat.turn++;
  assert.match(R.scriptPlan(a,hack,deck,'target').reason,/невосприимчивость/);
  game.time.worldTime+=61;
  assert.equal(R.scriptPlan(a,hack,deck,'target').reason,'');
  assert.equal(a.items.length,2);
});
test('canceling or declining the budget spends nothing',async()=>{
  const a=actor('overclocked-upload'),{r,deck,rolls}=engine(a,null);
  assert.equal(await r.script(a,hack,{fast:true}),false);
  assert.equal(await r.script(a,hack,{arch:{key:'t',target:{id:'t'},can:()=>false}}),false);
  assert.equal(rolls.length,1);
  assert.equal(deck.overheat,0);
  assert.equal(R.state(a).marks,undefined);
});
test('mass infection promotes a success and spread caps a critical success',async()=>{
  const a=actor(),{r,outcomes}=engine(a,2);
  await r.cast(a,hack,{mass:true});
  assert.deepEqual(outcomes,[['target',3]]);
  assert.ok(R.used(a,R.immunityKey('target','mass')));
  const chain=engine(a,3);
  await chain.r.cast(a,hack,{spread:true,token:{actor:{id:'other'}}});
  assert.deepEqual(chain.outcomes,[['other',2]]);
});
test('perfect overclock is free on first use and once per minute',async()=>{
  const a=actor('overclocked-upload','perfect-overclock'),{r,deck}=engine(a,3);
  deck.overheat=2;
  await r.script(a,hack,{fast:true});
  assert.equal(deck.overheat,1);
  assert.equal(R.ready(a,'overclocked-upload'),false);
  game.time.worldTime+=60;
  assert.equal(R.ready(a,'overclocked-upload'),true);
  assert.equal(R.scriptPlan(a,hack,deck,'other',{fast:true}).heat,1);
});
test('a master can run three different copies with swarm, one heat only',async()=>{
  const a=actor('black-ice-master','black-ice-swarm','black-ice-operator'),{r,deck}=engine(a);
  await r.launched(a,'new');
  assert.ok(R.procedurePlan(a,'new',true).reason);
  assert.equal(R.procedurePlan(a,'new',false).reason,'');
  for(const id of ['a','b','c'])assert.ok(await r.procedure(a,id,true));
  assert.equal(deck.overheat,1);
  assert.ok(R.procedurePlan(a,'d',true).reason);
  assert.ok(R.procedurePlan(a,'a').reason);
  game.combat.round++;
  assert.equal(R.procedurePlan(a,'a',true).reason,'');
});
test('heat at two and three, higher resistance, no double counting',()=>{
  const a=actor('neural-firewall','feedback-buffer');
  assert.deepEqual([R.heatPenalty(a,{overheat:2},2),R.heatPenalty(a,{overheat:2},3),R.heatPenalty(a,{overheat:3})],[0,-1,-1]);
  assert.equal(R.resistance(a,'mental',{armor:true,feedback:true}),11);
  assert.equal(R.resistance(a,'mental'),9);
  assert.equal(R.resistance(a,'physical'),0);
  assert.equal(R.defenseBonus(a,'quickhack','will'),1);
  assert.equal(R.defenseBonus(a,'quickhack','reflex'),0);
});
test('connection and daily immunity to root are distinct per target',async()=>{
  const a=actor('perfect-direct-connection'),{r}=engine(a);
  const attempt=k=>r.afterNode(a,'breach-firewall',k,3,{access:0,direct:true});
  assert.equal((await attempt('one')).access,3);
  assert.equal((await attempt('one')).access,2);
  assert.equal((await attempt('two')).access,3);
  game.time.worldTime+=86400;
  assert.equal((await attempt('one')).access,3);
});
test('distributed mind permits eligible actions only and never stacks with quickened',async()=>{
  const a=actor('combat-daemon','distributed-mind'),{r}=engine(a);
  await r.save(a,{architecture:true,dive:true});
  assert.equal(R.extraAction(a,'program-sword',1),true);
  assert.equal(R.extraAction(a,hack.id,1,{fast:true}),false);
  assert.equal(R.extraAction(a,'install-virus',1),false);
  a.hasCondition=()=>true;assert.equal(R.extraAction(a,'decrypt',1),false);
});
test('the session of another actor never takes over the combat clock',()=>{
  const a=actor(), s={options:{actor:{id:'other'},sessionId:'s'},initiative:{rolled:true,round:9,index:2}};
  game.modules=new Map([['netrunner-net-architecture',{api:{activeSession:s}}]]);
  assert.equal(R.clock(a).round,'battle:1');
  s.options.actor=a;assert.equal(R.clock(a).turn,'arch:s:9:2');
  s.options.observer=true;assert.equal(R.clock(a).round,'battle:1');
});
test('synapse applies once in a round and excludes ongoing damage and feedback',async()=>{
  const a=actor('synaptic-overload'),{r}=engine(a);
  assert.ok(r.scriptDamage(a,hack,'quickhack','fire',false,true));
  assert.ok(!r.scriptDamage(a,hack,'quickhack','fire',true,true));
  assert.ok(!r.scriptDamage(a,hack,'quickhack','fire',false,false));
  assert.equal((await Promise.all([r.synapse(a),r.synapse(a)])).filter(Boolean).length,1);
});
test('deus ex machina compares the actual system level once per day',async()=>{
  const a=actor('deus-ex-machina'),{r}=engine(a);
  assert.equal(await r.beforeNode(a,hack.id,'target'),null);
  assert.equal((await r.beforeNode(a,'decrypt','node',{systemLevel:19})).degree,2);
  assert.equal(await r.beforeNode(a,'decrypt','node',{systemLevel:1}),null);
});
test('extreme heat shuts down the current deck if no reaction is available',async()=>{
  const a=actor(),{r,deck}=engine(a);
  await r.shutdown(a,'deck');
  assert.equal(deck.itemId,null);
});

test('combat console offers only usable feat commands and shows manual turn controls on demand',async()=>{
  const a=actor('netrunner-dedication','expanded-cache','ghost-protocol','hot-swap','counterhack');
  for(const i of a.items)i.system={level:{value:4},actionType:{value:'free'}};
  a.items.at(-1).suppressed=true;
  const {r}=engine(a);
  Object.assign(r.io,{
    distance:()=>null,visibleVirtualQuickhacks:async()=>[],actions:async()=>[],
    enrichDescription:async()=>'',chatDescriptionButton:()=>'',compiledScriptLimit:()=>5,
    threadUsageBreakdownForDeck:()=>({total:0}),signed:String,getComputers:()=>8
  });
  Object.assign(r,{origin:()=>null,installed:()=>[],active:()=>[]});
  game.combat=null;
  const app={consoleGroup:3};
  const render=()=>consoleHtml(app,a,r);
  const html=await render();
  assert.equal(html.match(/data-nr="group"/g).length,4);
  assert.match(html,/data-nr="run" data-id="hot-swap"/);
  assert.match(html,/Заменить скрипт/);
  assert.doesNotMatch(html,/expanded-cache|ghost-protocol|counterhack|<footer|В РАБОТЕ|Архетип|Подклассы|Следующий ход/);
  assert.match(html,/data-nr="unsafe"/);
  const f=a.flags[ns];
  f.runner={marks:[R.mark(a,'attempt:one','turn')]};
  assert.match(await render(),/Следующий ход/);
  f.runner.round=2;
  assert.doesNotMatch(await render(),/Следующий ход/);
  f.runner.cold={id:'manual',through:2};
  assert.match(await render(),/Следующий ход/);
  game.combat={id:'combat',started:true,round:3,turn:0};
  assert.doesNotMatch(await render(),/Следующий ход/);
  assert.match(await render(),/Раунд 3 · Ход 1/);
  app.consoleGroup=4;
  assert.doesNotMatch(await render(),/data-nr="unsafe"|Архетип/);
  assert.equal(app.consoleGroup,0);
});
