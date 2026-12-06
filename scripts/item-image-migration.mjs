import {ICON_MIGRATION_CATALOG as catalog} from './item-image-migration-data.mjs';

const MOD='sf2e-netrunning';
const ROOT='modules/'+MOD+'/';
const bySlug=new Map(catalog.map(row=>[row.slug,row]));
const bySource=new Map(catalog.map(row=>[row.pack+':'+row.id,row]));
const byId=new Map(catalog.map(row=>[row.id,row]));
const current=new Set(catalog.map(row=>row.img));
const removed=new Map();
const tokenImages=new Set();
for(const row of catalog)for(const legacy of row.legacy){
 if(row.removedLegacy)removed.set(legacy,row);
 else tokenImages.add(legacy);
}
const own=(object,key)=>Object.prototype.hasOwnProperty.call(object??{},key);
const clone=value=>globalThis.foundry?.utils?.deepClone?foundry.utils.deepClone(value):structuredClone(value);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const list=value=>Array.isArray(value?.contents)?value.contents:Array.isArray(value)?value:typeof value?.values==='function'?[...value.values()]:[];
const sourceOf=document=>document?.toObject?.(false)??document?._source??document??{};

function uri(value){
 if(typeof value!=='string')return '';
 let text=value.trim().replaceAll('\\','/').split(/[?#]/,1)[0];
 try{if(/^https?:\/\//i.test(text))text=new URL(text).pathname;}catch{return '';}
 try{text=decodeURIComponent(text);}catch{}
 const start=text.indexOf('/'+ROOT);
 return start>=0?text.slice(start+1):text.replace(/^(?:\.\/|\/)+/,'');
}
function identity(source,fallbackSlug=null){
 const slug=source?.flags?.[MOD]?.slug??fallbackSlug;
 if(bySlug.has(slug))return bySlug.get(slug);
 for(const value of [source?._stats?.compendiumSource,source?._stats?.duplicateSource,source?.flags?.core?.sourceId,source?.sourceId]){
  if(typeof value!=='string')continue;
  const parts=value.split('.');
  if(parts[0]!=='Compendium'||parts[1]!==MOD)continue;
  const entry=bySource.get(parts[2]+':'+(parts[3]==='Item'?parts[4]:parts[3]));
  if(entry)return entry;
 }
 if(source?.flags?.[MOD])return byId.get(source._id??source.id)??null;
 return null;
}
const actorSource=source=>Boolean(source?.prototypeToken)||['character','npc','familiar','hazard','vehicle','party'].includes(source?.type);
function replacement(value,entry=null,allowToken=false){
 const normalized=uri(value);
 if(current.has(normalized))return value;
 const old=removed.get(normalized);
 if(old)return (entry??old).img;
 if(allowToken&&entry?.category==='blackIce'&&tokenImages.has(normalized))return entry.img;
 return value;
}
function rulesImages(rules){
 if(!Array.isArray(rules))return;
 for(const rule of rules)if(['TokenIcon','TokenEffectIcon'].includes(rule?.key))rule.value=replacement(rule.value);
}
function patch(source,fallbackSlug=null){
 if(!source||typeof source!=='object'||actorSource(source)||source.flags?.[MOD]?.summonedProcedure)return source;
 const entry=identity(source,fallbackSlug);
 const allowToken=!['action','effect','feat'].includes(source.type);
 if(own(source,'img'))source.img=replacement(source.img,entry,allowToken);
 rulesImages(source.system?.rules);
 for(const namespace of [MOD,'cyberpunk-implant-creator']){
  const activation=source.flags?.[namespace]?.activation;
  if(activation&&own(activation,'effectImg'))activation.effectImg=replacement(activation.effectImg);
 }
 for(const child of source.system?.subitems??[])patch(child);
 return source;
}
/** Change only known legacy image references; keep all customized data and artwork. */
export function migrateIconSource(source,{fallbackSlug=null}={}){return patch(clone(source),fallbackSlug);}
function updateFor(before,after){
 const changes={};
 if(before.img!==after.img)changes.img=after.img;
 for(const key of ['rules','subitems'])if(!same(before.system?.[key],after.system?.[key]))changes['system.'+key]=after.system[key];
 for(const namespace of [MOD,'cyberpunk-implant-creator']){
  const old=before.flags?.[namespace]?.activation?.effectImg,next=after.flags?.[namespace]?.activation?.effectImg;
  if(old!==next)changes['flags.'+namespace+'.activation.effectImg']=next;
 }
 return Object.keys(changes).length?changes:null;
}
export function imageMigrationUpdate(document){
 const original=sourceOf(document);
 return updateFor(original,migrateIconSource(original));
}
function savedSources(sources){
 if(!sources||typeof sources!=='object'||Array.isArray(sources))return sources;
 return Object.fromEntries(Object.entries(sources).map(([slug,source])=>{
  const fallback=bySlug.get(slug)?.category==='quickhacks'?slug:null;
  return [slug,source&&typeof source==='object'?migrateIconSource(source,{fallbackSlug:fallback}):source];
 }));
}
/** Actor updates deliberately exclude img, prototypeToken, resources, and quickhack states. */
export function actorImageMigrationUpdate(document,{includeItems=false}={}){
 const original=sourceOf(document),changes={};
 const before=original.flags?.[MOD]?.virtualQuickhackSources,after=savedSources(before);
 if(!same(before,after))changes['flags.'+MOD+'.virtualQuickhackSources']=after;
 if(includeItems&&Array.isArray(original.items)){
  const items=original.items.map(item=>migrateIconSource(item));
  if(!same(original.items,items))changes.items=items;
 }
 return Object.keys(changes).length?changes:null;
}
function primaryGM(){
 const game=globalThis.game;if(!game?.user?.isGM)return false;
 const active=list(game.users).filter(user=>user?.active&&user?.isGM).map(user=>String(user.id)).sort();
 return !active.length||active[0]===String(game.user.id);
}
/** Existing compendia ship updated; migrate world, owned, synthetic and saved virtual Items. */
export async function migrateItemIcons(){
 const result={scanned:0,updated:0,actorsScanned:0,actorsUpdated:0,failed:0};
 if(!primaryGM())return result;
 const seenItems=new Set(),seenActors=new Set();
 async function visitItem(item){
  if(!item||seenItems.has(item))return;seenItems.add(item);result.scanned++;
  try{
   const changes=imageMigrationUpdate(item);if(!changes)return;
   if(typeof item.update!=='function')throw Error('Item document is not editable');
   await item.update(changes,{render:false,[MOD]:{imageMigration:true}});result.updated++;
  }catch(error){result.failed++;console.warn('['+MOD+'] item artwork migration failed',item.name??item.id,error);}
 }
 async function visitActor(actor){
  if(!actor||seenActors.has(actor))return;seenActors.add(actor);result.actorsScanned++;
  try{
   for(const item of list(actor.items))await visitItem(item);
   const changes=actorImageMigrationUpdate(actor);if(!changes)return;
   if(typeof actor.update!=='function')throw Error('Actor document is not editable');
   await actor.update(changes,{render:false,[MOD]:{imageMigration:true}});result.actorsUpdated++;
  }catch(error){result.failed++;console.warn('['+MOD+'] saved quickhack artwork migration failed',actor.name??actor.id,error);}
 }
 for(const item of list(globalThis.game.items))await visitItem(item);
 for(const actor of list(globalThis.game.actors))await visitActor(actor);
 for(const scene of list(globalThis.game.scenes))for(const token of list(scene.tokens)){
  if(token.actorLink===true||token._source?.actorLink===true)continue;
  try{await visitActor(token.actor??token.delta?.syntheticActor);}
  catch(error){result.failed++;console.warn('['+MOD+'] synthetic actor artwork migration failed',error);}
 }
 const module=globalThis.game.modules?.get?.(MOD);
 if(module?.api)module.api.lastIconMigration={...result};
 if(result.failed)globalThis.ui?.notifications?.warn?.('Нетраннинг: обновлено иконок '+result.updated+', ошибок '+result.failed+'. Подробности в консоли.');
 else if(result.updated||result.actorsUpdated)globalThis.ui?.notifications?.info?.('Нетраннинг: обновлено иконок '+result.updated+', архивов скриптов персонажей '+result.actorsUpdated+'.');
 return result;
}

function ownClient(userId){return !userId||!globalThis.game?.user?.id||userId===game.user.id;}
function pending(changes,path,transform){
 if(own(changes,path)){changes[path]=transform(changes[path]);return;}
 const parts=path.split('.');let object=changes;
 for(const part of parts.slice(0,-1)){object=object?.[part];if(!object)return;}
 const key=parts.at(-1);if(own(object,key))object[key]=transform(object[key]);
}
function itemChanges(source,changes){
 const entry=identity(source),allowToken=!actorSource(source)&&!['action','effect','feat'].includes(source.type)&&!source.flags?.[MOD]?.summonedProcedure;
 pending(changes,'img',value=>replacement(value,entry,allowToken));
 pending(changes,'system.rules',value=>{rulesImages(value);return value;});
 pending(changes,'system.subitems',value=>Array.isArray(value)?value.map(child=>migrateIconSource(child)):value);
 for(const namespace of [MOD,'cyberpunk-implant-creator'])pending(changes,'flags.'+namespace+'.activation.effectImg',value=>replacement(value));
}
function actorChanges(changes){
 const prefix='flags.'+MOD+'.virtualQuickhackSources';
 pending(changes,prefix,savedSources);
 pending(changes,'flags.'+MOD,value=>{
  if(value&&own(value,'virtualQuickhackSources'))value.virtualQuickhackSources=savedSources(value.virtualQuickhackSources);
  return value;
 });
 for(const key of Object.keys(changes))if(key.startsWith(prefix+'.')){
  const [slug,field,...rest]=key.slice(prefix.length+1).split('.');
  if(!field)changes[key]=migrateIconSource(changes[key],{fallbackSlug:bySlug.get(slug)?.category==='quickhacks'?slug:null});
  else if(field==='img'&&!rest.length)changes[key]=replacement(changes[key],bySlug.get(slug));
 }
 pending(changes,'items',value=>Array.isArray(value)?value.map(item=>migrateIconSource(item)):value);
}
if(globalThis.Hooks?.on){
 Hooks.on('preCreateItem',(item,_data,_options,userId)=>{
  if(!ownClient(userId))return;
  const update=imageMigrationUpdate(item);if(update&&typeof item.updateSource==='function')item.updateSource(update);
 });
 Hooks.on('preUpdateItem',(item,changes,_options,userId)=>{if(ownClient(userId))itemChanges(sourceOf(item),changes);});
 Hooks.on('preCreateActor',(actor,_data,_options,userId)=>{
  if(!ownClient(userId))return;
  const update=actorImageMigrationUpdate(actor,{includeItems:true});if(update&&typeof actor.updateSource==='function')actor.updateSource(update);
 });
 Hooks.on('preUpdateActor',(_actor,changes,_options,userId)=>{if(ownClient(userId))actorChanges(changes);});
 Hooks.on('preCreateToken',(token,_data,_options,userId)=>{
  if(!ownClient(userId))return;
  const delta=sourceOf(token).delta;if(!delta||typeof token.updateSource!=='function')return;
  const update=actorImageMigrationUpdate(delta,{includeItems:true});if(!update)return;
  token.updateSource(Object.fromEntries(Object.entries(update).map(([key,value])=>['delta.'+key,value])));
 });
}
if(globalThis.Hooks?.once)Hooks.once('ready',async()=>{
 const module=globalThis.game?.modules?.get?.(MOD);
 if(module)module.api={...(module.api??{}),migrateItemIcons};
 await migrateItemIcons();
});
