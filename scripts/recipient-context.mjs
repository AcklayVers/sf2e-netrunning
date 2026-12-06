const FLAG='sf2e-netrunning';
const list=value=>Array.from(value?.contents??value??[]);
async function choose(title,text,options){
 if(!options.length){ui.notifications.warn('Нет подходящих адресатов. Выберите нужный токен или владельца программы.');return null;}
 const escape=foundry.utils.escapeHTML;
 const answer=await foundry.applications.api.DialogV2.input({window:{title},content:`<p>${text}</p><select name="recipient"><option value="">Выберите адресата</option>${options.map((o,i)=>`<option value="${i}">${escape(o.label)}</option>`).join('')}</select>`,ok:{label:'Выбрать',callback:(_event,button)=>button.form.elements.namedItem('recipient').value},rejectClose:false});
 if(answer==null||answer===false||answer==='')return null;
 return options[Number(answer)]??null;
}
export async function selectSecondaryDamageTarget(element){
 const primary=new Set((element?.closest?.('[data-net-primary-target]')?.dataset?.netPrimaryTarget??'').split(',').filter(Boolean));
 const options=list(canvas?.tokens?.placeables).filter(t=>t.actor&&(game.user.isGM||t.visible)&&!primary.has(t.document?.uuid)).map(t=>({label:t.name??t.actor.name,actor:t.actor,tokenId:t.id??t.document?.id}));
 const choice=await choose('Вторичный урон','Выберите связанную вторичную цель в пределах указанной в правиле дальности от основной. Она получает только вторичный урон.',options);
 if(choice?.tokenId)canvas.tokens.setTargets([choice.tokenId],{mode:'replace'});
 return choice?.actor??null;
}
function currentDeckId(actor){const f=actor?.flags?.[FLAG]??{};return f.multiDeck?.currentDeckId??f.cyberdeck?.itemId??null;}
export async function selectResourceRecipient(element,origin){
 const role=element?.dataset?.resourceTarget??'self';
 if(role==='self')return origin?{actor:origin,deckId:element.dataset.deckId??null}:null;
 const targets=list(game.user?.targets).filter(t=>t.actor);
 if(targets.length!==1){ui.notifications.warn('Для изменения ресурса выберите ровно одного получателя.');return null;}
 const actor=targets[0].actor;
 if(role==='target')return {actor,deckId:currentDeckId(actor)};
 const ownerId=actor.flags?.[FLAG]?.summonedBlackIce?.ownerActorId;
 const owner=ownerId?game.actors.get(ownerId):null;
 if(owner)return {actor:owner,deckId:currentDeckId(owner)};
 const pool=new Map([...list(game.actors),...list(canvas?.tokens?.placeables).map(t=>t.actor)].filter(Boolean).map(a=>[a.uuid,a]));
 const options=[];
 for(const a of pool.values())for(const item of list(a.items))if(item.flags?.[FLAG]?.category==='cyberdecks')options.push({actor:a,deckId:item.id,label:`${a.name} — ${item.name}`});
 return choose('Кибердека владельца программы','Выберите владельца повреждённой программы и деку, которая получает Перегрев.',options);
}
