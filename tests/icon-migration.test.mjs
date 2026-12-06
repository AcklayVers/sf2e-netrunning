import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';
import {migrateIconSource,imageMigrationUpdate,actorImageMigrationUpdate,migrateItemIcons} from '../scripts/item-image-migration.mjs';
const MOD='sf2e-netrunning';
const dir=path.dirname(fileURLToPath(import.meta.url));
const fixtures=JSON.parse(fs.readFileSync(path.join(dir,'icon-migration-fixtures.json'),'utf8'));
const quick=fixtures.find(f=>f.source.flags[MOD].slug==='quickhack-short-circuit');
const ice=fixtures.find(f=>f.source.flags[MOD].slug==='black-ice-wisp');
const hardware=fixtures.find(f=>f.source.flags[MOD].slug==='hardware-dna-lock');
const copy=structuredClone;

test('migrates all 118 legacy item images without mutating input or nonvisual values',()=>{
 assert.equal(fixtures.length,118);
 for(const fixture of fixtures){
  const before=copy(fixture.source);
  assert.deepEqual(migrateIconSource(fixture.source),fixture.expected,fixture.source.name);
  assert.deepEqual(fixture.source,before);
 }
});
test('new images are idempotent and require no document update',()=>{
 for(const fixture of fixtures){
  assert.deepEqual(migrateIconSource(fixture.expected),fixture.expected);
  assert.equal(imageMigrationUpdate(fixture.expected),null);
 }
});
test('renamed world copies migrate by module identity and retain customized statistics',()=>{
 for(const fixture of fixtures){
  const source=copy(fixture.source);source._id='local-id';source.name='Renamed item';source.system.price={value:{sp:17}};
  source.flags.world={myNumber:99};
  assert.deepEqual(migrateIconSource(source),{...source,img:fixture.expected.img});
 }
});
test('custom world and remote artwork is never replaced',()=>{
 for(const fixture of fixtures)for(const img of ['worlds/custom.webp','https://example.com/my-icon.png','data:image/png;base64,aGVsbG8=']){
  const source={...copy(fixture.source),img};
  assert.equal(imageMigrationUpdate(source),null);
  assert.deepEqual(migrateIconSource(source),source);
 }
});
test('source UUID identifies an inventory ICE whose local ID and module flags were removed',()=>{
 const source=copy(ice.source);source._id='local';source.name='Renamed';delete source.flags[MOD];
 source._stats={compendiumSource:'Compendium.sf2e-netrunning.netrunner-black-ice-v2.Item.'+ice.source._id};
 assert.deepEqual(imageMigrationUpdate(source),{img:ice.expected.img});
});
test('deleted legacy assets migrate with URL prefixes, query strings and encoded paths',()=>{
 const source=copy(hardware.source);delete source.flags;source._id='local';
 source.img='https://foundry.example/table/'+hardware.source.img+'?v=old#crop';
 assert.deepEqual(imageMigrationUpdate(source),{img:hardware.expected.img});
});
test('associated effect artwork is updated before its old image is removed',()=>{
 const source={_id:'effect',type:'effect',name:'Custom effect',img:hardware.source.img,system:{rules:[{key:'FlatModifier',value:6}]},flags:{[MOD]:{category:'effects'}}};
 assert.deepEqual(migrateIconSource(source),{...source,img:hardware.expected.img});
});
test('nested subitems and removed effect-icon values migrate without changing rules or activation data',()=>{
 const source=copy(hardware.source);
 source.system.subitems=[copy(quick.source)];
 source.system.rules=[{key:'FlatModifier',value:6},{key:'TokenEffectIcon',value:quick.source.img}];
 source.flags[MOD].activation={effectImg:quick.source.img,actions:2};
 const expected=copy(source);expected.img=hardware.expected.img;expected.system.subitems[0].img=quick.expected.img;
 expected.system.rules[1].value=quick.expected.img;expected.flags[MOD].activation.effectImg=quick.expected.img;
 assert.deepEqual(migrateIconSource(source),expected);
});
test('actor portraits, token artwork and summoned procedures do not become inventory pictograms',()=>{
 const actor={type:'npc',img:ice.source.img,prototypeToken:{texture:{src:ice.source.img}},flags:{[MOD]:{slug:'black-ice-wisp'}}};
 assert.deepEqual(migrateIconSource(actor),actor);
 const action={...copy(ice.source),type:'action',flags:{[MOD]:{slug:'black-ice-wisp',summonedProcedure:true}}};
 assert.deepEqual(migrateIconSource(action),action);
 const effect={...copy(ice.source),type:'effect',flags:{[MOD]:{category:'effects'}}};
 assert.deepEqual(migrateIconSource(effect),effect);
});
test('saved virtual quickhacks change only their image fields',()=>{
 const own=copy(quick.source);own._id='local';own.system.price.value.sp=777;
 const custom={...copy(quick.source),img:'worlds/my-script.png'};
 const actor={img:'worlds/portrait.png',prototypeToken:{texture:{src:'worlds/token.png'}},flags:{[MOD]:{virtualQuickhackSources:{'quickhack-short-circuit':own,custom},virtualQuickhackStates:{'quickhack-short-circuit':{integrityCurrent:1,destroyed:true}},myValue:8}}};
 const expected=copy(actor.flags[MOD].virtualQuickhackSources);expected['quickhack-short-circuit'].img=quick.expected.img;
 assert.deepEqual(actorImageMigrationUpdate(actor),{['flags.'+MOD+'.virtualQuickhackSources']:expected});
 assert.equal(actor.flags[MOD].virtualQuickhackSources['quickhack-short-circuit'].img,quick.source.img);
});

function setPath(object,path,value){const parts=path.split('.');let out=object;for(const part of parts.slice(0,-1))out=out[part]??={};out[parts.at(-1)]=copy(value);}
function itemDocument(source,fail=false){
 const document={...copy(source),updates:[],toObject(){const {updates,update,toObject,...data}=this;return copy(data);},async update(changes){if(fail)throw Error('Update denied');this.updates.push(copy(changes));for(const [key,value]of Object.entries(changes))setPath(this,key,value);}};
 return document;
}
function actorDocument(items=[],sources={}){
 return {id:'owner',img:'worlds/portrait.webp',prototypeToken:{texture:{src:'worlds/token.webp'}},items,flags:{[MOD]:{virtualQuickhackSources:sources,virtualQuickhackStates:{a:1}}},updates:[],toObject(){return {id:this.id,img:this.img,prototypeToken:copy(this.prototypeToken),flags:copy(this.flags)};},async update(changes){this.updates.push(copy(changes));for(const [key,value]of Object.entries(changes))setPath(this,key,value);}};
}
test('GM migration covers world items, actor items, virtual scripts and unlinked scene actors',async()=>{
 const world=itemDocument(hardware.source),owned=itemDocument(ice.source),syntheticItem=itemDocument(quick.source);
 const owner=actorDocument([owned],{'quickhack-short-circuit':copy(quick.source)}),synthetic=actorDocument([syntheticItem]);
 globalThis.game={user:{id:'gm',isGM:true},users:[{id:'gm',isGM:true,active:true}],items:[world],actors:[owner],scenes:[{tokens:[{actorLink:true,actor:owner},{actorLink:false,actor:synthetic}]}],modules:new Map([[MOD,{api:{other:true}}]])};
 const report=await migrateItemIcons();
 assert.equal(report.failed,0);assert.equal(world.img,hardware.expected.img);assert.equal(owned.img,ice.expected.img);assert.equal(syntheticItem.img,quick.expected.img);
 assert.equal(owner.flags[MOD].virtualQuickhackSources['quickhack-short-circuit'].img,quick.expected.img);
 assert.equal(owner.img,'worlds/portrait.webp');assert.equal(synthetic.prototypeToken.texture.src,'worlds/token.webp');
 assert.equal(owner.flags[MOD].virtualQuickhackStates.a,1);assert.equal(game.modules.get(MOD).api.other,true);
 assert.ok(world.updates.every(update=>Object.keys(update).every(key=>key==='img')));
 const second=await migrateItemIcons();assert.equal(second.updated,0);assert.equal(second.actorsUpdated,0);
});
test('non-GMs and a secondary active GM never perform the migration',async()=>{
 const item=itemDocument(hardware.source);
 globalThis.game={user:{id:'z',isGM:false},users:[],items:[item],actors:[],scenes:[],modules:new Map()};
 assert.equal((await migrateItemIcons()).updated,0);assert.equal(item.updates.length,0);
 game.user.isGM=true;game.users=[{id:'a',active:true,isGM:true},{id:'z',active:true,isGM:true}];
 assert.equal((await migrateItemIcons()).updated,0);assert.equal(item.updates.length,0);
});
test('one failing document does not prevent later items from migrating',async()=>{
 const bad=itemDocument(hardware.source,true),good=itemDocument(quick.source);
 globalThis.game={user:{id:'gm',isGM:true},users:[{id:'gm',active:true,isGM:true}],items:[bad,good],actors:[],scenes:[],modules:new Map()};
 const warn=console.warn;console.warn=()=>{};
 try{const result=await migrateItemIcons();assert.equal(result.failed,1);assert.equal(good.img,quick.expected.img);}finally{console.warn=warn;}
});

let hookImport=0;
async function handlers(){
 const callbacks=new Map(),previous=globalThis.Hooks;
 globalThis.Hooks={on:(key,fn)=>callbacks.set(key,fn),once:(key,fn)=>callbacks.set(key,fn)};
 try{await import('../scripts/item-image-migration.mjs?test-hooks='+ ++hookImport);}finally{if(previous)globalThis.Hooks=previous;else delete globalThis.Hooks;}
 globalThis.game={user:{id:'gm',isGM:true},users:[{id:'gm',active:true,isGM:true}],items:[],actors:[],scenes:[],modules:new Map([[MOD,{api:{existing:'retained'}}]])};
 return callbacks;
}
function pendingDocument(source){return {_source:copy(source),updates:[],toObject(){return copy(this._source);},updateSource(update){this.updates.push(copy(update));for(const [key,value]of Object.entries(update))setPath(this._source,key,value);}};}

test('preCreateItem normalizes a legacy import and ignores a different client',async()=>{
 const hooks=await handlers(),item=pendingDocument(quick.source),remote=pendingDocument(hardware.source);
 hooks.get('preCreateItem')(item,{}, {},'gm');
 assert.deepEqual(item._source,quick.expected);
 hooks.get('preCreateItem')(remote,{}, {},'another-user');assert.deepEqual(remote._source,hardware.source);
});
test('preUpdateItem prevents an old template from restoring deleted paths and retains incoming data',async()=>{
 const hooks=await handlers(),changes={img:hardware.source.img,'system.quantity':7,'system.rules':[{key:'FlatModifier',value:9},{key:'TokenIcon',value:quick.source.img}]};
 hooks.get('preUpdateItem')(hardware.expected,changes,{},'gm');
 assert.equal(changes.img,hardware.expected.img);assert.equal(changes['system.quantity'],7);
 assert.deepEqual(changes['system.rules'],[{key:'FlatModifier',value:9},{key:'TokenIcon',value:quick.expected.img}]);
 const custom={img:'worlds/custom.png'};hooks.get('preUpdateItem')(hardware.expected,custom,{},'gm');assert.equal(custom.img,'worlds/custom.png');
});
test('preCreateActor migrates inventory and saved scripts without touching its portrait or prototype token',async()=>{
 const hooks=await handlers();
 const source={type:'npc',img:ice.source.img,prototypeToken:{texture:{src:ice.source.img}},items:[copy(ice.source),copy(hardware.source)],flags:{[MOD]:{virtualQuickhackSources:{'quickhack-short-circuit':copy(quick.source)},virtualQuickhackStates:{a:4}}}};
 const actor=pendingDocument(source);hooks.get('preCreateActor')(actor,{}, {},'gm');
 const expected=copy(source);expected.items[0].img=ice.expected.img;expected.items[1].img=hardware.expected.img;
 expected.flags[MOD].virtualQuickhackSources['quickhack-short-circuit'].img=quick.expected.img;
 assert.deepEqual(actor._source,expected);
 assert.ok(actor.updates.every(update=>!('img'in update)&&!('prototypeToken'in update)));
});
test('preUpdateActor covers saved-source maps and dotted image changes while preserving script states and artwork',async()=>{
 const hooks=await handlers(),field='flags.'+MOD+'.virtualQuickhackSources';
 const changes={[field]:{'quickhack-short-circuit':copy(quick.source)},['flags.'+MOD+'.virtualQuickhackStates']:{a:5},img:ice.source.img,'prototypeToken.texture.src':ice.source.img};
 hooks.get('preUpdateActor')({},changes,{},'gm');
 assert.equal(changes[field]['quickhack-short-circuit'].img,quick.expected.img);
 assert.deepEqual(changes['flags.'+MOD+'.virtualQuickhackStates'],{a:5});assert.equal(changes.img,ice.source.img);assert.equal(changes['prototypeToken.texture.src'],ice.source.img);
 const dotted={[field+'.quickhack-short-circuit.img']:quick.source.img};hooks.get('preUpdateActor')({},dotted,{},'gm');assert.equal(dotted[field+'.quickhack-short-circuit.img'],quick.expected.img);
 const nested={flags:{[MOD]:{virtualQuickhackSources:{'quickhack-short-circuit':copy(quick.source)},myValue:22}}};
 hooks.get('preUpdateActor')({},nested,{},'gm');assert.equal(nested.flags[MOD].virtualQuickhackSources['quickhack-short-circuit'].img,quick.expected.img);assert.equal(nested.flags[MOD].myValue,22);
});
test('preCreateToken patches only legacy delta items and saved sources, never token textures',async()=>{
 const hooks=await handlers();
 const source={texture:{src:ice.source.img},actorLink:false,delta:{img:ice.source.img,items:[copy(quick.source)],flags:{[MOD]:{virtualQuickhackSources:{'quickhack-short-circuit':copy(quick.source)},virtualQuickhackStates:{a:2}}}}};
 const token=pendingDocument(source);hooks.get('preCreateToken')(token,{}, {},'gm');
 const expected=copy(source);expected.delta.items[0].img=quick.expected.img;expected.delta.flags[MOD].virtualQuickhackSources['quickhack-short-circuit'].img=quick.expected.img;
 assert.deepEqual(token._source,expected);assert.ok(token.updates.every(update=>Object.keys(update).every(key=>key.startsWith('delta.'))));
});
test('ready exposes the migration API, preserves other APIs and automatically updates the world for the primary GM',async()=>{
 const hooks=await handlers(),item=itemDocument(hardware.source);game.items.push(item);
 await hooks.get('ready')();assert.equal(item.img,hardware.expected.img);
 const api=game.modules.get(MOD).api;assert.equal(api.existing,'retained');assert.equal(typeof api.migrateItemIcons,'function');assert.equal(api.lastIconMigration.updated,1);
});
