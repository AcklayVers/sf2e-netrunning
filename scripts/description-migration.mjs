import {DESCRIPTION_MIGRATIONS} from './description-migration-data.mjs';
import {composeItemDescription,descriptionFingerprint,isStandardStructuredDescription,descriptionRefreshUpdate} from './item-descriptions.mjs';
const FLAG='sf2e-netrunning';
const bySlug=new Map(DESCRIPTION_MIGRATIONS.map(row=>[row.slug,row]));
const byUuid=new Map(DESCRIPTION_MIGRATIONS.map(row=>[`Compendium.${FLAG}.${row.pack}.Item.${row.id}`,row]));
const sourceOf=doc=>doc?.toObject?.()??structuredClone(doc);
function identity(source){
 if(['npc','character','vehicle','hazard','familiar','actor'].includes(source?.type)||source?.prototypeToken||source?.items)return null;
 const slug=source?.flags?.[FLAG]?.slug;
 return bySlug.get(slug)??byUuid.get(source?._stats?.compendiumSource??source?.flags?.core?.sourceId)??null;
}
export function descriptionMigrationUpdate(document){
 const source=sourceOf(document),row=identity(source);if(!row||isStandardStructuredDescription(source))return null;
  if(!source.flags?.[FLAG]?.category)return null;
 const old=String(source?.system?.description?.value??'');
 if(!row.previous.includes(descriptionFingerprint(old)))return null;
 const layout=structuredClone(row.layout),html=composeItemDescription(source,layout);
 return {'system.description.value':html,[`flags.${FLAG}.descriptionLayout`]:layout,[`flags.${FLAG}.descriptionFingerprint`]:descriptionFingerprint(html)};
}
function patchedSource(source,patch){
 const copy=structuredClone(source);
 for(const [path,value]of Object.entries(patch)){const parts=path.split('.');let object=copy;for(const part of parts.slice(0,-1))object=object[part]??={};object[parts.at(-1)]=value;}
 return copy;
}
export function migrateDescriptionSource(source){const patch=descriptionMigrationUpdate(source);return patch?patchedSource(source,patch):structuredClone(source);}
const list=collection=>Array.from(collection?.contents??collection??[]);
export async function migrateDescriptions(){
 const result={items:0,savedScripts:0,preserved:0,failed:0};
 const activeGM=game.users?.activeGM??list(game.users).find(user=>user.isGM&&user.active);
 if(!game.user?.isGM||(activeGM&&activeGM.id!==game.user.id))return result;
 const actors=new Set(),items=new Set();
 async function visitItem(item){if(items.has(item))return;items.add(item);try{const patch=descriptionMigrationUpdate(item);if(patch){await item.update(patch,{render:false});result.items++;}else result.preserved++;}catch(error){result.failed++;console.warn('Нетраннинг: не удалось обновить описание',item.uuid,error);}}
 async function visitActor(actor){
  if(!actor||actors.has(actor))return;actors.add(actor);
  for(const item of list(actor.items))await visitItem(item);
  const saved=actor.getFlag?.(FLAG,'virtualQuickhackSources')??actor.flags?.[FLAG]?.virtualQuickhackSources;
  if(!saved)return;
  const next=structuredClone(saved);let changed=false;
  for(const [slug,source]of Object.entries(next)){const patch=descriptionMigrationUpdate(source);if(patch){next[slug]=patchedSource(source,patch);changed=true;result.savedScripts++;}}
  if(changed)await actor.setFlag(FLAG,'virtualQuickhackSources',next);
 }
 for(const item of list(game.items))await visitItem(item);
 for(const actor of list(game.actors))await visitActor(actor);
 for(const scene of list(game.scenes))for(const token of list(scene.tokens))if(!token.actorLink)await visitActor(token.actor??token.delta?.syntheticActor);
 const module=game.modules?.get(FLAG);if(module?.api)module.api.lastDescriptionMigration=result;
 return result;
}
if(globalThis.Hooks?.on){
 Hooks.on('preCreateItem',(item,_data,_options,userId)=>{if(userId&&userId!==game.user.id)return;const patch=descriptionMigrationUpdate(item);if(patch)item.updateSource(patch);});
 Hooks.on('preUpdateItem',(item,changes,_options,userId)=>{if(userId&&userId!==game.user.id)return;const patch=descriptionRefreshUpdate(sourceOf(item),changes);if(patch)Object.assign(changes,patch);});
 Hooks.once('ready',async()=>{const module=game.modules?.get(FLAG);if(module?.api)Object.assign(module.api,{migrateDescriptions});await migrateDescriptions();});
}
