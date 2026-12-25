import {NS,has,slug,flags,state,keyOf,ready,used,now,clock,session,level,iceStats,accessPlan,actionCost,extraAction} from './runner-rules.mjs';

export const commands={
  'neural-firewall':'Спасбросок от обратной связи','immunity-bypass':'Обойти временную невосприимчивость',
  'fast-connection':'Инициатива · подключиться', 'hot-swap':'Заменить скрипт', 'full-arsenal':'Полный арсенал',
  'neural-bridge':'Выбрать источник сигнала', 'black-ice-operator':'Постоянный приказ', 'recovery-daemon':'Демон восстановления',
  'kill-process':'Убийство процесса', 'lord-of-black-wall':'Массовое заражение', counterhack:'Контрвзлом',
  'counter-intrusion-matrix':'Матрица контрвторжения', 'emergency-exit':'Аварийный выход',
  'ghost-in-machine':'Спрятаться / Красться', 'hardware-specialist':'Диагностика / установка',
  'distributed-control':'Команда второму узлу', 'node-tyrant':'Управление узлом',
  'zero-day-map':'Карта нулевого дня','backdoor-architect':'Установить бэкдор',
  'perfect-overclock':'Завершён отдых 10 минут','combat-link':'Боевая связка'
};
export const modifiers=[['predator','Хищник'],['bastion','Бастион'],['hound','Ищейка'],['compressed','Сжатый код'],['living','Живучий код']];
const systems=['hack','breach-firewall','breach-password','control-node','install-virus','decrypt'];
const idOf=(a,ref)=>session(a)?.architecture?.id??state(a).connected??ref;
export function createAbilityActions(api){
  const {save,emit,flat,resource,assembled,installed,active,current,origin,target,react,decloak,cast,warn,io,form,select,choices,confirm,esc}=api;
  const byId=(a,id)=>a.items.get(id);
  const names=items=>items.map((i,n)=>[i.id,`${n+1}. ${io.cleanModuleName(i.name)}`]);
  const payment=(a,k,cost,label)=>{
    const s=session(a);
    if(s?.runnerBridge)return s.runnerSpend(k,cost,label);
    return true;
  };
  async function prepare(a) {
    const prev=state(a).prep??{},decks=Array.from(a.items).filter(i=>flags(i).category==='cyberdecks');
    const ice=Array.from(a.items).filter(i=>flags(i).category==='blackIce' && i.system?.containerId && !io.technologyDestroyed(i));
    const field=(name,title,opts,val)=>`<label style="display:grid;gap:.25rem;margin-bottom:.6rem">${title}<select name="${name}">${choices(opts,val)}</select></label>`;
    let content='<p>Подтвердите новые ежедневные приготовления. Обновятся дневные способности и выбранные копии. Сроки невосприимчивости целей сохраняются.</p>';
    if(has(a,'neural-partition'))content+=field('deck','Нейронный раздел',names(decks),prev.deck??current(a)?.itemId);
    const options=[['','Без назначения'],...names(ice).map(([id,n])=>[id,n+' · '+(byId(a,byId(a,id).system.containerId)?.name??'')])];
    for(const [k,key,title] of [['black-ice-training','training','Тренировка'],['ice-sculptor','sculpt','Скульптор ЛЬДА'],['neural-daemon','daemon','Нейронный демон'],['apex-black-ice','apex','Вершина Чёрного ЛЬДА']]){
      if(has(a,k))content+=field(key,title,options,prev[key]);
      if(has(a,k)&&key==='sculpt')content+=field('mod','Модификация',modifiers,prev.mod);
    }
    const answer=await form('Ежедневные приготовления',content,'Подготовить');
    if(!answer)return;
    const prep={deck:null,training:null,sculpt:null,daemon:null,apex:null,mod:null,...answer};
    for(const d of decks){
      const deck=io.deckDisplay(a,d.id);
      const change=ice.filter(i=>i.system.containerId===d.id).reduce((n,i)=>n+iceStats(a,i,flags(i).iceProfile,prep).slots-iceStats(a,i,flags(i).iceProfile).slots,0);
      const capacity={...deck,programSlots:Number(flags(d).deck?.programSlots??0)+Number(prep.deck===d.id)};
      if(!io.slotCapacityState(capacity,io.programSlotsUsedForDeck(a,d.id)+change,io.hardwareSlotsUsedForDeck(a,d.id)).valid)
        return warn('Не хватает программных слотов · '+d.name+'. Освободите место до смены раздела.');
    }
    const updates=[];
    for(const item of ice){
      const before=io.technologyIntegrityMax(item), max=iceStats(a,item,flags(item).iceProfile,prep).integrity;
      if(before===max)continue;
      const hp=io.technologyIntegrityCurrent(item), value=hp>0?Math.max(1,hp+max-before):0;
      updates.push({_id:item.id,['flags.'+NS+'.integrityCurrent']:value,'system.hp.max':max,'system.hp.value':value});
    }
    await save(a,f=>({prep,firstBoost:false,firstDestroyed:null,marks:(f.marks??[]).filter(m=>m.period!=='day' && m.k!=='overclocked-upload')}));
    if(updates.length)await a.updateEmbeddedDocuments('Item',updates);
    await io.syncDeckRuntime(a);
    for(const item of ice)if(io.summonedBlackIceHasToken(io.summonedBlackIceActor(a,item)))await io.summonBlackIce({ownerActor:a,itemId:item.id});
    await emit(a,'Ежедневные приготовления','Назначения деки, характеристики ЛЬДА и дневные способности обновлены.');
  }
  async function hotSwap(a) {
    const deck=current(a),known=await io.visibleVirtualQuickhacks(a),list=assembled(a);
    if(!deck||has(a,'full-arsenal'))return warn('Требуется текущая дека с ограниченным набором скриптов.');
    const allowed=known.filter(i=>!list.includes(i.id)&&io.quickhackIsAvailable(i,io.netrunnerInterfaceLevel(a))&&!io.technologyDestroyed(i)&&io.technologyIntegrityCurrent(i)>0);
    const old=await select('Горячая замена · снять',names(known.filter(i=>list.includes(i.id))));
    if(!old)return;
    const next=await select('Горячая замена · установить',names(allowed));
    if(!next || !payment(a,'hot-swap',1,'Горячая замена'))return;
    await io.swapScripts(a,deck.itemId,old,next);
    await save(a,{},[['hot-swap']]);
    if(used(a,'critical-script') && state(a).lastScript?.degree===0)await resource(a,1);
  }
  async function arsenal(a){
    const option=await select('Полный арсенал',[['swap','Заменить обычную программу'],['convert','Меч ↔ Банхаммер'],['target','Переназначить цель ЛЬДА'],['reload','Подготовить атаку на следующий раунд']]);
    if(!option)return;
    if(option==='target'){
      if(!await order(a,true))return;
    }else{
      const list=installed(a).filter(i=>flags(i).category==='programs');
      const id=await select('Программа',names(list.filter(i=>option==='swap'||(option==='reload'?used(a,'program:'+i.id):['program-sword','program-banhammer'].includes(slug(i))))));
      if(!id)return;
      const item=byId(a,id);
      if(option==='reload'){
        await save(a,{reload:{id,round:clock(a).n+1,combat:clock(a).id}});
        await emit(a,'Полный арсенал',item.name+' · подготовлена к началу следующего раунда.');
      }
      else if(option==='convert'){
        const other=await io.findModuleItem(slug(item)==='program-sword'?'program-banhammer':'program-sword');
        if(!other)return warn('Шаблон программы не найден.');
        const raw=other.toObject(),f=flags(raw);
        await item.update({name:raw.name,img:raw.img,'system.description.value':raw.system.description.value,
          ...Object.fromEntries(['slug','software','descriptionLayout','descriptionFingerprint'].filter(k=>f[k]!=null).map(k=>['flags.'+NS+'.'+k,f[k]]))});
      }else{
        const possible=Array.from(a.items).filter(i=>flags(i).category==='programs'&&!i.system.containerId&&!io.technologyDestroyed(i)&&io.technologyIntegrityCurrent(i)>0);
        const next=await select('Взять из хранилища',names(possible));
        if(!next)return;
        const d=current(a),cost=io.programSlotsUsedForDeck(a,d.itemId)-io.softwareSlotCost(item)+io.softwareSlotCost(byId(a,next));
        if(!io.slotCapacityState(d,cost,io.hardwareSlotsUsedForDeck(a,d.itemId)).valid)return warn('Недостаточно слотов.');
        await io.setSoftwareInstalled(a,id,false);
        try{await io.setSoftwareInstalled(a,next,true,{free:true});}catch(error){await io.setSoftwareInstalled(a,id,true,{free:true});throw error;}
      }
    }
    await save(a,{},[['full-arsenal']]);
  }
  async function order(a,retarget=false){
    const id=await select('Чёрный ЛЁД',names(installed(a).filter(i=>flags(i).category==='blackIce'&&(!retarget||active(a).includes(i.id)))));
    if(!id)return;
    const kind=retarget?'Сменить цель':await select('Постоянная команда',['Охранять узел','Преследовать вторгшегося','Атаковать программу','Защищать союзника'].map(s=>[s,s]));
    if(!kind)return;
    const s=session(a),t=target()[0],dest=kind==='Охранять узел'&&s?s.currentNode():t?.actor??s?.currentHostile?.()??s?.currentNode?.();
    const data=await form(kind,`<label>Цель или условие<input name="name" value="${esc(dest?.name??'')}" required></label>`);
    if(!data?.name)return;
    await save(a,f=>({orders:[...(f.orders??[]).filter(x=>x.id!==id),{id,kind,name:data.name,key:keyOf(dest)}]}));
    await emit(a,byId(a,id).name,kind+' · '+data.name);return true;
  }
  async function restore(a,k){
    const kill=k==='kill-process',options=[],ids=active(a);
    if(!kill && !session(a)&&!state(a).connected)return warn('Нет соединения.');
    if(kill)options.push(['cloak','+1 к следующей проверке Плаща'],...(current(a)?.overheat>0?[['cool','Уменьшить Перегрев на 1']]:[]));
    for(const i of installed(a)){
      if(io.technologyDestroyed(i))continue;
      if(ids.includes(i.id) && (kill||flags(i).category==='blackIce'||flags(i).software?.programType==='defender') && io.technologyIntegrityCurrent(i)<io.technologyIntegrityMax(i))options.push(['hp:'+i.id,'+1 Целостность · '+i.name]);
      if(!ids.includes(i.id) && io.technologyIntegrityCurrent(i)>0 && io.softwareThreadCost(i)>0)options.push(['restore:'+i.id,'Вернуть временно отключённую · '+i.name]);
    }
    if(!kill)for(const i of a.items)if(flags(i).timedCondition)options.push(['time:'+i.id,'Сократить на раунд · '+i.name],['flat:'+i.id,'Чистая проверка КС 11 · '+i.name]);
    if(!options.length)return;
    const choice=await select(commands[k],options);
    if(!choice)return;
    const [kind,id]=choice.split(':'), i=byId(a,id);
    if(kind==='cool')await resource(a,-1);
    if(kind==='hp')await io.changeSoftwareIntegrity(a,id,1);
    if(kind==='restore'){
      await io.setSoftwareActive(a,id,true);
      if(!active(a).includes(id))return;
    }
    if(kind==='flat' && await flat(a,11,'Демон восстановления'))await a.deleteEmbeddedDocuments('Item',[id]);
    if(kind==='time'){
      const t={...flags(i).timedCondition};t.remaining-=t.unit==='turns'?1:6;t.expiresAt-=6;
      if(t.remaining<=0 || (!t.combatId&&t.expiresAt<=now()))await a.deleteEmbeddedDocuments('Item',[id]);
      else await i.update({['flags.'+NS+'.timedCondition']:t});
    }
    await save(a,kind==='cloak'?{cloakBonus:true}:{},[[k]]);
  }
  async function counter(a,enemy){
    if(!react(a,'counterhack')||!enemy)return warn('Для Контрвзлома нужны противник и доступная реакция.');
    const programs=installed(a).filter(i=>['program-sword','program-banhammer'].includes(slug(i))&&!used(a,'program:'+i.id) && io.technologyIntegrityCurrent(i)>0);
    const v=await select('Контрвзлом',[['hit','Лёгкий сетевой урон'],['connect','Установить соединение'],['bonus','+2 к следующей проверке'],...names(programs)],enemy.name);
    if(!v)return;
    const s=session(a), key=keyOf(enemy);
    if(v==='hit'){
      if(s&&enemy.type==='enemyNetrunner')await s.applyDamageToHostileNetrunner(enemy,{tier:'light',flavor:'Контрвзлом'});
      else await io.rollDamage({actor:a,targetActor:enemy,attackCompatible:false,flavor:'Контрвзлом'});
    }else if(v==='connect')await save(a,{connected:key});
    else if(v==='bonus')await save(a,{},[['counter:'+key,'encounter']]);
    else if(!await io.attackProgram(a,byId(a,v),enemy,true))return;
    await save(a,{},[['reaction']]);
    await emit(a,'Контрвзлом','Цифровое местоположение определено · '+enemy.name);
  }
  async function follow(a,k,cost){
    if(cost<2||!ready(a,'combat-link'))return;
    const choices=['Шаг','Укрыться','Сменить хват','Достать или убрать предмет','Функция брони'];
    if(has(a,'mobile-hack') && k.startsWith('quickhack-'))choices.push('Перемещение до '+Math.floor(Number(a.system?.attributes?.speed?.total??a.system?.attributes?.speed?.value??0)/2)+' фт. · Мобильный взлом');
    const name=await select('Боевая связка',choices.map(s=>[s,s]),'Свободное действие после сетевой активности. Можно отменить.');
    if(!name)return;
    await save(a,{},[['combat-link']]);
    await emit(a,'Боевая связка ◇',name);
    const action=game.pf2e?.actions?.get?.(name==='Шаг'?'step':name==='Укрыться'?'take-cover':'');
    if(action?.use)await action.use({actors:[a]});
  }
  async function disconnect(a,reason,{bypass=false}={}){
    const extra=['overheat','unconscious','forced-move','node-lost'].includes(reason);
    let safe=reason==='safe';
    if(!safe && (!extra||has(a,'zero-latency-disconnect')) && react(a,'emergency-exit') && await confirm('Аварийный выход','Потратить реакцию и безопасно закрыть соединение?')){
      await save(a,{},[['reaction'],['emergency-exit']]);
      safe=!bypass||await flat(a,11,'Аварийный выход');
    }
    if(safe && current(a))await io.changeResource('threads',-99,a,{chat:false});
    await save(a,{connected:null,architecture:false,access:0,dive:false,direct:false,relay:null,temporaryRoot:null,smallFile:false});
    return safe;
  }
  async function beforeNode(a,k,key,{systemLevel,ordinary=false,direct=state(a).direct}={}){
    const f=state(a),context=idOf(a,key),fire=k==='breach-firewall',gate=k==='breach-password';
    const door=(f.doors??[]).find(d=>d.context===context)??f.backdoor;
    if((gate||k==='hack') && has(a,'backdoor-architect') && door?.context===context && door.key===key && door.run!==(session(a)?.options?.sessionId??Number(f.linkSequence??0))){
      await io.setCloakCheckValue(a,10+io.getComputers(a));
      await save(a,{access:Math.max(1,Number(f.access??0))});
      return {degree:2,backdoor:true};
    }
    if(ordinary && fire && (has(a,'deep-interface')||direct&&has(a,'direct-intrusion')))return {degree:2};
    if(ordinary && direct && gate && (has(a,'perfect-direct-connection')||has(a,'direct-intrusion')&&!used(a,'first-gate:'+context))){
      await save(a,{},[['first-gate:'+context,'encounter']]);return {degree:2};
    }
    if(systems.includes(k) && ready(a,'deus-ex-machina') && await confirm('Deus Ex Machina','Применить способность до броска и получить критический успех против системы не выше вашего уровня?')){
      let n=systemLevel;
      if(n==null){const r=await form('Уровень системы','<input type="number" name="n" min="-1" max="30" required>');if(!r)return null;n=Number(r.n);}
      await save(a,{},[['deus-ex-machina']]);return {degree:Number(n)>level(a)?2:3};
    }
    return null;
  }
  async function chooseGate(a,backdoor=false,key=null){
    const s=session(a),context=idOf(a,key??'local');
    const nodes=s?.architecture?.nodes?.filter(n=>n.type==='password'&&s.discovered?.has(n.id));
    const dest=key??(s?await select('Обнаруженный Заслон',nodes.map(n=>[n.id,n.name])):keyOf(target()[0]?.actor));
    if(!dest)return warn('Выберите обнаруженный Заслон.');
    if(!backdoor && (state(a).maps??[state(a).map]).some(m=>m?.context===context))return warn('Карта этой архитектуры уже подготовлена.');
    const record={context,key:dest,run:session(a)?.options?.sessionId??Number(state(a).linkSequence??0)};
    await save(a,f=>backdoor?{doors:[...(f.doors??[]).filter(d=>d.context!==context),record]}:{maps:[...(f.maps??[]).filter(m=>m.context!==context),record]});
    await emit(a,backdoor?'Бэкдор':'Карта нулевого дня','Заслон отмечен.');
  }
  async function afterNode(a,k,key,degree,{direct=state(a).direct,access=state(a).access??0,arch=false}={}){
    const context=idOf(a,key), f=state(a), changes={}, marks=[];
    const map=(f.maps??[f.map]).find(m=>m?.context===context);
    if(k==='breach-password' && map?.key===key && has(a,'zero-day-map')){
      degree=Math.min(3,degree+1);changes.maps=(f.maps??[]).filter(m=>m.context!==context);changes.map=null;
      await emit(a,'Карта нулевого дня','Степень результата повышена на одну.');
    }
    if(degree>=2 && ['connect','direct-connect'].includes(k)){
      Object.assign(changes,{linkSequence:Number(f.linkSequence??0)+1,connected:key,direct:k==='direct-connect',architecture:arch||f.architecture,access:0});
      if(ready(a,'ghost-protocol') && await confirm('Призрачный протокол','Цель не знает о подключении? Выполнить Плащ свободным действием?')){
        if(await io.rollCloakCheck(a))marks.push(['ghost-protocol']);
      }
    }
    const plan=accessPlan(a,{k,degree,target:key,access,direct});
    if(['breach-firewall','breach-password'].includes(k)){
      changes.access=plan.access;
      if(plan.root){marks.push(['root:'+key,86400]);changes.temporaryRoot={id:clock(a).id,through:clock(a).n+1};}
      if(plan.zero && !arch && plan.access===3 && !plan.root)changes.temporaryRoot={id:clock(a).id,through:clock(a).n};
      if(plan.zero){marks.push(['exploit:'+key,'day'],['zero-dc:'+key,'encounter']);await emit(a,'Эксплойт нулевого дня','Доступ '+plan.access+' · −1 к КС против следующего скрипта. Он не раскроет местоположение.');}
      if(degree===3&&k==='breach-password'&&has(a,'backdoor-architect')&&await confirm('Архитектор бэкдоров','Сохранить скрытый бэкдор на этом Заслоне?'))await chooseGate(a,true,key);
    }
    if(k==='hack' && degree===3 && has(a,'backdoor-architect') && await confirm('Архитектор бэкдоров','Оставить скрытый бэкдор?'))await chooseGate(a,true,key);
    if(degree===3 && k==='control-node'&&has(a,'node-tyrant'))marks.push(['free-command','turn']);
    if(degree===3 && ['decrypt','pathfinder-net','hack'].includes(k)&&has(a,'data-harvester')){
      changes.smallFile=true;
      await emit(a,'Сборщик данных','Мастер сообщает доступные данные о создателе, изменениях, резервных копиях, скрытых файлах и стоимости. Копирование небольшого файла бесплатно.');
    }
    if(degree===3 && k==='pathfinder-net'&&has(a,'zero-day-map')&&await confirm('Карта нулевого дня','Отметить один обнаруженный Заслон?'))await chooseGate(a);
    if(k==='issue-command'){
      marks.push(['free-command',0]);
      if(ready(a,'distributed-control'))await secondCommand(a);
    }
    if(k==='copy-data')changes.smallFile=false;
    if(Object.keys(changes).length||marks.length)await save(a,changes,marks);
    return {...plan,degree};
  }
  async function secondCommand(a){
    const s=session(a);
    const nodes=s?s.architecture.nodes.filter(n=>s.controls.has(n.id)&&n.id!==s.currentNodeId):target().map(t=>t.actor);
    if(!nodes.length)return;
    const next=await select('Распределённое управление',nodes.map(n=>[n.id,n.name]),'Второй подконтрольный узел');
    if(!next)return;
    const cmd=await select('Простая команда',['Шаг','Перемещение','Открыть','Закрыть','Передать информацию','Свет или сенсоры','Взаимодействовать'].map(s=>[s,s]));
    if(!cmd)return;
    await save(a,{secondCommand:{node:next,cmd}},[['distributed-control']]);
    await emit(a,'Распределённое управление ◇',nodes.find(n=>n.id===next).name+' · '+cmd);
    s?.addLog?.('Вторая команда · '+cmd,'action');
  }
  async function action(a,k,free=false){
    const s=session(a), item=await io.findModuleItem(k);
    if(s?.runnerBridge && !free && k!=='hack')return s.useNetrunnerAction(k);
    if(k==='network-attack')return io.rollNetworkAttack(a,item);
    if(k==='cloak-net')return io.rollCloakCheck(a);
    if(k==='safe-disconnect')return disconnect(a,'safe');
    if(k==='reboot-cyberdeck')return reboot(a);
    if(k==='deep-dive'||k==='end-deep-dive'){
      await io.applyManagedEffect({actor:a,slug:'effect-deep-dive',mode:k==='deep-dive'?'apply':'remove'});
      await save(a,{dive:k==='deep-dive',architecture:k==='deep-dive'});return io.postModuleDescription(k,a);
    }
    const t=target()[0]?.actor, key=keyOf(t)||state(a).connected||'local', label=item?.name??'Взлом';
    const cost=free?0:actionCost(a,k,item?.system?.actions?.value);
    let outcome;
    if(['issue-command','copy-data','digital-move','deactivate-program'].includes(k))outcome={degree:2};
    else {
      const kind=io.actionMeta(k)?.defense;
      let dc=kind&&kind!=='scan-guard'&&t?io.actorDefenseDc(t,kind):null;
      const gate=['breach-password','breach-firewall'].includes(k);
      let ordinary=false;
      if(gate || (!dc && !(kind==='scan-guard'&&t))){
        const r=await form(label,`<label>КС<input type="number" min="1" required name="dc" value="${dc??''}"></label>${gate?'<label><input name="ordinary" type="checkbox"> Базовая защита обычного нейропорта</label>':''}`);
        if(!r)return;dc=Number(r.dc);ordinary=!!r.ordinary;
      }
      outcome=await beforeNode(a,k,key,{systemLevel:t?.level,ordinary});
      if(outcome?.backdoor)await emit(a,'Бэкдор','Получен пользовательский доступ.');
      if(!outcome)outcome=await io.check(a,{target:t,dc,label,defense:kind,rollOptions:[io.actionMeta(k)?.option??'netrunning:check:'+k],modifier:(used(a,'counter:'+key)?2:0)+(k==='direct-connect'||state(a).direct&&systems.includes(k)?2:0)});
      if(!outcome)return;
      if(used(a,'counter:'+key))await save(a,{},[['counter:'+key,0]]);
    }
    const plan=await afterNode(a,k,key,outcome.degree);
    const bonus=extraAction(a,k,cost);
    if(bonus)await save(a,{},[['extra-action']]);
    await emit(a,label,`${io.degreeLabel(plan.degree)} · ${bonus?'Дополнительное действие':cost?'◆'.repeat(cost):'◇'} · Доступ ${plan.access}`);
    if(['install-virus','control-node','breach-firewall','breach-password'].includes(k))await decloak(a);
    await follow(a,k,cost);
    return plan;
  }
  async function reboot(a){
    if(!current(a))return warn('Выберите деку.');
    const keep=has(a,'safe-overclock') && (session(a)||state(a).connected) && await confirm('Безопасный разгон','Сохранить текущее соединение без временного доступа?');
    await io.changeResource('threads',-99,a,{chat:false});await resource(a,-99);
    await save(a,{access:0,temporaryRoot:null,...(keep?{}:{connected:null,direct:false,architecture:false,dive:false})});
    return !!keep;
  }
  async function start(a,initiative=false){
    if(!a?.isOwner)return;
    const c=clock(a);
    const reload=state(a).reload;
    if(reload?.combat===c.id && reload.round===c.n){
      const item=byId(a,reload.id);
      if(item && !io.technologyDestroyed(item) && io.technologyIntegrityCurrent(item)>0)await save(a,{reload:null},[['program:'+reload.id,0]]);
    }
    if(state(a).temporaryRoot && (state(a).temporaryRoot.id!==c.id||state(a).temporaryRoot.through<c.n))await save(a,{access:2,temporaryRoot:null});
    if(initiative && ready(a,'fast-connection') && (target().length===1||session(a)) && await confirm('Быстрое соединение','Видна допустимая цель в радиусе деки? Подключиться свободным действием?'))await perform(a,'fast-connection');
    if(!initiative && (state(a).connected||session(a)) && ready(a,'recovery-daemon') && !used(a,'recovery-prompt')){
      await save(a,{},[['recovery-prompt']]);await restore(a,'recovery-daemon');
    }
  }
  async function perform(a,k){
    const s=session(a),t=target()[0],enemy=t?.actor??s?.currentHostile?.();
    if(k==='prepare')return prepare(a);
    if(k==='turn' && clock(a).id==='manual'){await save(a,{round:clock(a).n+1});return start(a);}
    if(k==='range'){
      if(!has(a,'long-range-intrusion'))return;
      const mode=await select('Дальнее вторжение',[['external','Внешняя дека · 60 фт.'],['architecture','Встроенная · архитектура · 120 фт.'],['port','Встроенная · нейропорт · 300 фт.']]);
      if(mode)await save(a,{rangeMode:mode});return;
    }
    if(k==='unsafe'||k==='emergency-exit'){
      if(s?.runnerBridge)return s.unsafeDisconnect('unsafe-disconnect');
      const reason=await select('Разрыв соединения',[['unsafe','Обычный разрыв'],['bypass','Великан или обход защиты'],['forced-move','Принудительное перемещение'],['node-lost','Уничтожение узла'],['unconscious','Без сознания']]);
      if(!reason)return;
      const direct=state(a).direct&&has(a,'direct-intrusion');
      if(!await disconnect(a,reason,{bypass:reason==='bypass'})){
        if(current(a))await io.changeResource('threads',-99,a,{chat:false});
        await io.rollDamage({actor:a,targetActor:a,tier:direct?'light':'standard',attackCompatible:false,flavor:'Небезопасное отключение'});
      }
      return;
    }
    if(k==='hack')return action(a,k);
    if(!Object.hasOwn(commands,k)||!ready(a,k))return warn('Способность недоступна или уже использована.');
    switch(k){
      case 'neural-firewall':{
        const answer=await form('Технологическая обратная связь','<label>Спасбросок<select name="stat"><option value="fortitude">Стойкость</option><option value="will">Воля</option><option value="reflex">Рефлекс</option></select></label><label>КС<input type="number" name="dc" min="1" required></label>','Бросок');
        if(!answer)return;
        const stat=a.getStatistic?.(answer.stat)??a.saves?.[answer.stat];
        if(!stat)return warn('Нет такого спасброска.');
        const Modifier=game.pf2e?.Modifier??game.sf2e?.Modifier;
        const bonus=Modifier?new Modifier({slug:'neural-firewall',label:'Нейронный брандмауэр',modifier:1,type:'status'}):null;
        const check=stat.check??stat;
        return check.roll({dc:{value:Number(answer.dc)-Number(!bonus)},modifiers:bonus?[bonus]:[],extraRollOptions:['netrunning:feedback-save'],label:'Нейронный брандмауэр · обратная связь'});
      }
      case 'immunity-bypass':{
        const context=s?.runnerBridge?s.combatTargetContext():null;
        const key=keyOf(context?.actor??context?.hostile??(context?s?.currentNodeId:null)??t?.actor);
        if(!key || (!context&&target().length!==1))return warn('Выберите одну цель с временной невосприимчивостью.');
        const list=(await io.visibleVirtualQuickhacks(a)).filter(i=>assembled(a).includes(i.id));
        const id=await select('Временная невосприимчивость',names(list),'Выберите скрипт, к которому у цели есть временная невосприимчивость от внешнего эффекта.');
        if(!id)return;
        const result=await form('Срок эффекта','<label>Осталось минут<input type="number" name="minutes" min="1" max="1440" value="1" required></label>','Записать');
        if(!result)return;
        await save(a,{},[['immune:'+key+':'+id,Number(result.minutes)*60]]);
        await emit(a,'Обход иммунитета','Выберите этот скрипт в Интерфейсе. Подтверждение и расход способности произойдут перед отправкой.');
        return;
      }
      case 'fast-connection':{
        if(!s&&(!t || t.visible===false || (io.distance(origin(a),t)??0)>current(a)?.range))return warn('Выберите видимую цель в радиусе деки.');
        const result=s?.runnerBridge?await s.performNodeCheck('connect',{sourceSlug:'connect'}):await action(a,'connect',true);
        if(result)await save(a,result.degree>=2?{hiddenUntil:clock(a).n,hiddenIn:clock(a).id}:{},[[k]]);return;
      }
      case 'hot-swap':return hotSwap(a);
      case 'full-arsenal':return arsenal(a);
      case 'black-ice-operator':return order(a);
      case 'recovery-daemon':case 'kill-process':return restore(a,k);
      case 'counterhack':return counter(a,enemy);
      case 'combat-link':return follow(a,'quickhack-confirmed',2);
      case 'counter-intrusion-matrix':
        if(!react(a,k))return warn('Реакция уже использована.');
        await save(a,{},[['reaction'],[k]]);await emit(a,commands[k],'+2 к КС против вызвавшего реакцию эффекта.');
        if(enemy && await confirm(commands[k],'Противник провалил проверку?'))await save(a,{connected:keyOf(enemy),matrixTarget:keyOf(enemy),matrixUntil:clock(a).n+1,matrixCombat:clock(a).id});
        return;
      case 'zero-day-map':return chooseGate(a);
      case 'backdoor-architect':return chooseGate(a,true);
      case 'perfect-overclock':
        if(await confirm('Отдых','Подтвердить завершение десятиминутного отдыха?'))await save(a,{firstBoost:false},[['overclocked-upload',0]]);return;
      case 'distributed-control':return secondCommand(a);
      case 'node-tyrant':{
        const choice=await select('Тиран узлов',[['turret','Первая атака турели'],['drone','Команда дрону'],['door','Заблокировать дверь']]);
        if(!choice)return;
        if(choice==='turret'){
          const key='turret:'+keyOf(s?.currentNode?.()??enemy);
          if(used(a,key))return warn('Бонус этой турели уже использован.');
          const r=await form('Турель','<label>Базовая атака<input name="mod" type="number" required></label>');
          if(!r)return;
          const roll=await new Roll('1d20 + '+Number(r.mod)+' + 1').evaluate();
          await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:a}),flavor:'Тиран узлов · атака турели +1'});
          await save(a,{},[[key]]);
        }else await emit(a,commands[k],choice==='door'?'Вскрытие · Атлетика или Компьютеры, КС '+(10+io.getComputers(a)):'Скорость дрона +10 футов на время команды.');
        return;
      }
      case 'neural-bridge':{
        const list=(globalThis.canvas?.tokens?.placeables??[]).filter(v=>v.actor && v.actor!==a && v.visible!==false && (io.distance(origin(a),v)??Infinity)<=300);
        const id=await select('Нейронный мост',[['off','Собственный нейропорт'],...names(list)],'Выберите согласного союзника или контролируемое устройство с защищённым каналом и видимостью цели.');
        if(id)await save(a,{relay:id==='off'?null:id});return;
      }
      case 'hardware-specialist':return io.rollComputersCheck(a,{label:'Аппаратный специалист · диагностика или установка',rollOptions:['action:repair-technology']});
      case 'ghost-in-machine':{
        if(!io.cloakCheckState(a))return warn('Требуется активный Плащ.');
        if(!s&&!enemy)return warn('Выберите противника или войдите в архитектуру.');
        if(!payment(a,k,1,commands[k]))return;
        const result=await io.check(a,{label:'Призрак в машине · Скрытность через Компьютеры',dc:Number(s?.currentNode?.()?.dv??io.actorDefenseDc(enemy,'computers')??0),target:enemy});
        if(!result)return;
        if(result.degree===0)await io.clearCloakCheck(a);
        if(result.degree>=2 && s)for(const n of s.activeHostilesAt(s.currentNodeId))if(n.type==='blackIce')Object.assign(s.hostileState(n.id),{detected:false,mode:'guard',targetUserId:null});
        await emit(a,commands[k],result.degree===0?'Истинное местоположение раскрыто.':result.degree>=2?'Чёрный ЛЁД теряет след.':'Позиция не изменилась.');return;
      }
      case 'lord-of-black-wall':{
        const library=(await io.visibleVirtualQuickhacks(a)).filter(i=>assembled(a).includes(i.id)&&flags(i).software?.interface<=2);
        const id=await select('Массовое заражение',names(library),'Отметьте допустимые технологические цели в прямой видимости до 60 футов или в общей архитектуре.');
        const item=library.find(i=>i.id===id);
        if(!item)return;
        const tokens=target().filter(t=>t.actor!==a && t.visible!==false && (s || (io.distance(origin(a),t)??Infinity)<=60));
        if(s?.runnerBridge)return s.runnerMass(item,tokens);
        if(!item||!tokens.length)return warn('Выберите готовый скрипт и допустимые цели.');
        if(!payment(a,k,3,commands[k]))return;
        let count=0;
        for(const token of tokens)if(await cast(a,item,{mass:true,token}))count++;
        if(count){await save(a,{},[[k]]);await resource(a,2);await follow(a,k,3);}return;
      }
    }
  }
  return {perform,prepare,beforeNode,afterNode,action,reboot,disconnect,start,restore,follow,counter,secondCommand};
}
