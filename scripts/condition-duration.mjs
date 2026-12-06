const FLAG='sf2e-netrunning';
export function conditionDuration(spec,{now=0,combatId=null,sourceActorUuid=null,targetActorUuid=null}={}){
 const value=Number(spec?.value);
 if(!Number.isInteger(value)||value<1||value>3600||!['turns','seconds'].includes(spec?.unit))return null;
 return {unit:spec.unit,value,combatId:spec.unit==='turns'?combatId:null,subjectActorUuid:spec.subject==='origin'?sourceActorUuid:targetActorUuid,
   expiry:spec.expiry==='turn-start'?'turn-start':'turn-end',remaining:value,armed:false,expiresAt:Number(now)+value*(spec.unit==='seconds'?1:6),awakenOnDamage:Boolean(spec.awakenOnDamage)};
}
export function advanceConditionDuration(state,event){
 const next=structuredClone(state);let expired=false;
 if(event.type==='time'){
  const live=state.unit==='turns'&&state.combatId&&(event.activeCombatIds??[]).includes(state.combatId);
  expired=!live&&Number(event.now)>=state.expiresAt;
 }else if(event.type==='combat-end'&&event.combatId===state.combatId)expired=true;
 else if(event.combatId===state.combatId&&event.actorUuid===state.subjectActorUuid){
  if(event.type==='subject-left')expired=true;
  if(event.type==='turn-start'){next.remaining=Math.max(0,next.remaining-1);if(next.remaining===0){next.armed=true;expired=next.expiry==='turn-start';}}
  if(event.type==='turn-end'&&state.armed)expired=true;
 }
 return {state:next,expired};
}
export function durationFromControl(element){
 const d=element?.dataset??{};
 if(!d.durationUnit)return null;
 return {unit:d.durationUnit,value:Number(d.durationValue),expiry:d.durationExpiry,subject:d.durationSubject,awakenOnDamage:d.awakenOnDamage==='true'};
}
export function conditionTimingSource(source,spec,context){
 const timed=conditionDuration(spec,context);if(!timed)return null;
 const copy=structuredClone(source);delete copy._id;
 copy.flags??={};copy.flags[FLAG]={...(copy.flags[FLAG]??{}),appliedByModule:true,timedCondition:timed};
 return copy;
}
export function combatForCondition(combats,actorUuid){
 for(const combat of list(combats))if(combat.started&&list(combat.combatants??combat.turns).some(c=>c.actor?.uuid===actorUuid))return combat.id;
 return null;
}
export function networkOnlyConditionSource(slug,spec,context){
 if(slug!=='off-guard')return null;
 const timing=conditionDuration(spec,context);
 return {name:'Эффект: Застигнут врасплох для цифровых атак',type:'effect',img:'icons/svg/eye.svg',
  system:{slug:'effect-netrunning-digital-off-guard',description:{value:'<p>Цель застигнута врасплох только для цифровых атак. Этот эффект не уменьшает КБ против обычных физических атак.</p>'},duration:{unit:'unlimited',value:-1,expiry:null,sustained:false},start:{value:Number(context?.now??0),initiative:null},rules:[],traits:{value:['tech']}},
  flags:{[FLAG]:{appliedByModule:true,networkOnlyCondition:slug,...(timing?{timedCondition:timing}:{})}}};
}
const list=collection=>Array.from(collection?.contents??collection??[]);
function primaryGM(){const gm=game.users?.activeGM??list(game.users).find(u=>u.active&&u.isGM);return game.user?.isGM&&(!gm||gm.id===game.user.id);}
function actors(){const values=[...list(game.actors)];for(const scene of list(game.scenes))for(const token of list(scene.tokens))if(!token.actorLink&&token.actor)values.push(token.actor);return [...new Set(values)];}
let queue=Promise.resolve();
function processEvent(event){
 if(!primaryGM())return Promise.resolve();
 queue=queue.catch(()=>{}).then(async()=>{
  for(const actor of actors())for(const item of list(actor.items)){
   const old=item.flags?.[FLAG]?.timedCondition;if(!old)continue;
   const next=advanceConditionDuration(old,event);
   if(next.expired)await actor.deleteEmbeddedDocuments('Item',[item.id]);
   else if(JSON.stringify(old)!==JSON.stringify(next.state))await item.update({[`flags.${FLAG}.timedCondition`]:next.state},{render:false});
  }
 });
 return queue.catch(error=>console.warn('Нетраннинг: не удалось завершить временное состояние',error));
}
const snapshots=new Map(),knownHp=new Map();
const rememberHp=actor=>{if(actor?.uuid)knownHp.set(actor.uuid,Number(actor.system?.attributes?.hp?.value));};
const snapshot=combat=>({round:combat.round,turn:combat.turn,actorUuid:combat.combatant?.actor?.uuid??null});
if(globalThis.Hooks?.on){
 Hooks.on('preUpdateCombat',combat=>{snapshots.set(combat.id,snapshot(combat));});
 Hooks.on('updateCombat',(combat,changes)=>{
  const previous=snapshots.get(combat.id),next=snapshot(combat);snapshots.set(combat.id,next);
  if(changes.started===false)return processEvent({type:'combat-end',combatId:combat.id});
  if(!previous||(previous.round===next.round&&previous.turn===next.turn))return;
  if(next.round<previous.round||(next.round===previous.round&&next.turn<previous.turn))return;
  if(previous.actorUuid)processEvent({type:'turn-end',combatId:combat.id,actorUuid:previous.actorUuid});
  if(next.actorUuid)return processEvent({type:'turn-start',combatId:combat.id,actorUuid:next.actorUuid});
 });
 Hooks.on('deleteCombat',combat=>processEvent({type:'combat-end',combatId:combat.id}));
 Hooks.on('updateWorldTime',now=>processEvent({type:'time',now,activeCombatIds:list(game.combats).filter(c=>c.started).map(c=>c.id)}));
 Hooks.on('updateActor',(actor,changes)=>{
  const before=knownHp.get(actor.uuid);rememberHp(actor);
  if(!primaryGM())return;
  const hp=changes['system.attributes.hp.value']??changes.system?.attributes?.hp?.value;
  if(hp==null||!Number.isFinite(before)||Number(hp)>=before)return;
  const expired=list(actor.items).filter(i=>i.flags?.[FLAG]?.timedCondition?.awakenOnDamage).map(i=>i.id);
  if(expired.length)return queue=queue.catch(()=>{}).then(()=>actor.deleteEmbeddedDocuments('Item',expired));
 });
 Hooks.on('createActor',rememberHp);
 Hooks.on('createToken',token=>rememberHp(token.actor));
 Hooks.on('createCombat',combat=>snapshots.set(combat.id,snapshot(combat)));
 Hooks.on('deleteCombatant',combatant=>processEvent({type:'subject-left',combatId:combatant.parent?.id,actorUuid:combatant.actor?.uuid}));
 Hooks.once('ready',()=>{
  for(const actor of actors())rememberHp(actor);
  for(const combat of list(game.combats))snapshots.set(combat.id,snapshot(combat));
  return processEvent({type:'time',now:Number(game.time?.worldTime??0),activeCombatIds:list(game.combats).filter(c=>c.started).map(c=>c.id)});
 });
}
