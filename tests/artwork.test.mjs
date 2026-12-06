import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const source=fs.readFileSync(path.join(root,'scripts/main.mjs'),'utf8').replaceAll('\r\n','\n');
const factory=source.match(/function summonedBlackIceActorSource\([^]*?\n}\n/)[0];
const artwork=source.match(/const BLACK_ICE_ACTOR_ARTWORK = Object\.freeze\(([^]*?)\);/);
const fixtures=JSON.parse(fs.readFileSync(path.join(root,'tests/ice-artwork-fixtures.json'),'utf8'));
const actor={id:'owner',name:'Owner'};
// Foundry-dependent stat/description helpers are outside the artwork contract.
const build=vm.runInNewContext('('+factory+')',{
 BLACK_ICE_ACTOR_ARTWORK:artwork?JSON.parse(artwork[1]):{},
 iceProfile:item=>item.flags['sf2e-netrunning'].iceProfile,
 getComputers:()=>12,
 summonedBlackIceDescription:()=>'<p>Retained description</p>',
 cleanModuleName:name=>name,
 itemAssignedDeckId:()=>null,
 assignmentMap:()=>({}),
 moduleSlug:item=>item.flags['sf2e-netrunning'].slug,
 blackIceActorSystem:values=>values,
 summonedBlackIceActionSource:item=>({name:item.name,img:item.img}),
 game:{user:{id:'gm'}},FLAG:'sf2e-netrunning',VERSION:'3.15.49',
});
const plain=value=>JSON.parse(JSON.stringify(value));
const itemFor=row=>({...structuredClone(row.doc),id:row.doc._id});

test('new inventory pictograms retain original actor portraits and token textures for all 20 ICE models',()=>{
 assert.equal(fixtures.length,20);
 for(const row of fixtures){
  const original=itemFor(row),baseline=plain(build(actor,original));
  const updated=plain(build(actor,{...original,img:row.newIcon}));
  assert.equal(updated.img,row.originalActorImage,row.doc.name);
  assert.equal(updated.prototypeToken.texture.src,row.originalActorImage,row.doc.name);
  assert.deepEqual(updated.system,baseline.system);
  assert.deepEqual(updated.flags,baseline.flags);
  assert.deepEqual(updated.ownership,baseline.ownership);
 }
});

test('legacy inventory artwork still yields the original portraits and tokens',()=>{
 for(const row of fixtures){
  const result=build(actor,itemFor(row));
  assert.equal(result.img,row.originalActorImage);
  assert.equal(result.prototypeToken.texture.src,row.originalActorImage);
 }
});

test('custom user artwork is preserved when summoning known ICE models',()=>{
 for(const row of fixtures){
  const custom='worlds/my-world/art/'+row.doc._id+'.webp';
  const result=build(actor,{...itemFor(row),img:custom});
  assert.equal(result.img,custom);
  assert.equal(result.prototypeToken.texture.src,custom);
 }
});

test('homebrew ICE with an unknown slug keeps its own artwork',()=>{
 const item=itemFor(fixtures[0]);
 item.flags['sf2e-netrunning'].slug='homebrew-ice';item.img='worlds/custom.webp';
 const result=build(actor,item);
 assert.equal(result.img,item.img);
 assert.equal(result.prototypeToken.texture.src,item.img);
});
