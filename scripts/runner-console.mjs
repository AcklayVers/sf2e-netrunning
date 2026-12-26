import {commands} from './runner-abilities.mjs';
import {has,flags,slug,state,session,used,live,clock,ready,keyOf,scriptPlan,procedurePlan,actionCost,extraAction,heatPenalty,now} from './runner-rules.mjs';
const esc=s=>foundry.utils.escapeHTML(String(s??''));
const clean=html=>esc(String(html??'').replace(/<[^>]*>/g,' ').replace(/@UUID\[.*?\]\{(.*?)\}/g,'$1').replace(/\s+/g,' ').replace(/\s+([.,!?])/g,'$1').trim());
const labels=['Скрипты','Чёрный ЛЁД','Программы','Действия'];
const button=(act,label,data='',cls='')=>`<button type="button" class="${cls}" data-nr="${act}" ${data}>${label}</button>`;
const tab=(key,label)=>`<button type="button" data-net-action="tab" data-tab="${key}">${label}</button>`;
function gauge(label,v,n,color){
  const count=Math.max(1,Math.min(n,12));
  return `<div><small>${label}</small><b style="color:${color}">${v}/${n}</b><div class="gauge" style="--c:${color}">${Array.from({length:count},(_,j)=>`<i class="${j<Math.round(count*v/Math.max(1,n))?'on':''}"></i>`).join('')}</div></div>`;
}
export async function consoleHtml(app,a,r) {
  if(!Number.isInteger(app.consoleGroup) || !labels[app.consoleGroup])app.consoleGroup=0;
  const io=r.io, group=app.consoleGroup, deck=r.current(a), s=session(a);
  const ctx=s?.runnerBridge?s.combatTargetContext():null;
  const selected=r.target(), token=selected[0], victim=ctx?.actor??ctx?.hostile??token?.actor;
  const name=ctx?.name??(selected.length>1?'Целей · '+selected.length:victim?.name??'Выберите цель (T)');
  const dist=r.io.distance(globalThis.canvas?.tokens?.get?.(state(a).relay)??r.origin(a),token);
  const rank=io.netrunnerInterfaceLevel(a), compiled=r.assembled(a), active=r.active(a);
  const ids=new Set(compiled),running=new Set(active),tid=ctx?keyOf(ctx.actor??ctx.hostile??s.currentNodeId):keyOf(victim);
  const [library,actions]=await Promise.all([io.visibleVirtualQuickhacks(a),io.actions()]);
  const all=r.installed(a), feats=Array.from(a.items).filter(i=>flags(i).category==='feats'&&!i.suppressed&&Object.hasOwn(commands,slug(i)))
    .sort((i,j)=>i.system.level.value-j.system.level.value);
  const groups=[library.filter(i=>ids.has(i.id)),all.filter(i=>flags(i).category==='blackIce'),all.filter(i=>flags(i).category==='programs'),[...feats,...actions]];
  const list=groups[group], item=list.find(i=>i.id===app.consoleId)??list[0], info=state(a);
  const cat=i=>flags(i).category, sw=i=>flags(i).software??{}, hp=i=>io.technologyIntegrityCurrent(i)+'/'+io.technologyIntegrityMax(i);
  const title=i=>esc(io.cleanModuleName(i.name)), img=i=>`<img src="${esc(i.img||'icons/svg/book.svg')}" alt="">`;
  const plan=i=>scriptPlan(a,i,deck,tid,{fast:i===item && !!app.fast});
  const cost=i=>{
    if(group===0)return plan(i).cost;
    if(group===1)return running.has(i.id)?1:actionCost(a,'launch-black-ice',2);
    if(group===2)return running.has(i.id)?0:Number(sw(i).actions??1);
    return actionCost(a,slug(i),i.system.actions?.value??0);
  };
  const glyph=i=>i.system?.actionType?.value==='reaction'?'↺':cat(i)==='feats'&&i.system?.actionType?.value==='passive'?'':cost(i)?'◆'.repeat(Math.min(3,cost(i))):'◇';
  const caption=i=>{
    const k=slug(i);
    if(!group)return `Интерфейс ${sw(i).interface??1}　·　${esc(io.defense(sw(i).defense))}`;
    if(group===1)return running.has(i.id)?'Активен · Процедура':'Запуск · '+io.softwareThreadCost(i)+' поток';
    if(group===2)return running.has(i.id)?'Активна':(io.softwareThreadCost(i)?'Установлена · '+io.softwareThreadCost(i)+' поток':'Атакующая программа');
    if(cat(i)!=='feats')return extraAction(a,k,cost(i))?'Доступно дополнительное действие':'Основное действие';
    const u=used(a,k);
    return 'Ур. '+i.system.level.value+' · '+(u?(u.until?'Осталось '+Math.ceil((u.until-now())/60)+' мин.':'Использовано'):'Способность');
  };
  const rows=list.map(i=>`<button type="button" class="row ${item===i?'sel':''}" data-nr="select" data-id="${esc(i.id)}" aria-pressed="${item===i}" data-search="${title(i)} ${caption(i)}">${img(i)}<span class="grow"><b>${title(i)}</b><small>${caption(i)}</small></span><span class="cost">${glyph(i)}<small>${group<3?hp(i):''}</small></span></button>`).join('');
  const empty=['Готовых скриптов пока нет. Выберите деку и скомпилируйте скрипты из библиотеки Интерфейса.','Установите ЛЁД в выбранную деку.','Установите программы в выбранную деку.','Проверьте наличие компендиума действий.'];
  const prep=tab(['quickhacks','blackice','programs','actions'][group],'Подготовка');
  let panel=`<h2>${labels[group]}</h2><p class="msg">${empty[group]}</p>${prep}`;
  if(item){
    const k=slug(item),data=flags(item),layout=data.descriptionLayout??{},isOn=running.has(item.id),p=group===0?plan(item):null;
    const ice=group===1?r.ice(a,item):null, proc=procedurePlan(a,item.id,true);
    const result=String(layout.resultHtml??'').split(/<\/p>/i).find(l=>/<strong>Успех:/i.test(l))?.replace(/^.*?<strong>Успех:<\/strong>/i,'');
    let reason=!a.isOwner?'Нет права управлять персонажем.':group<3 && (!deck || io.technologyDestroyed(item)||io.technologyIntegrityCurrent(item)<=0)?'Требуется исправная дека и программа.':'';
    let run='', extras='', summary='', note='';
    if(p){
      if(ctx)reason ||=s.quickhackActionStatus(item,ctx,undefined,{fast:!!app.fast}).reason;
      reason ||=p.reason||(!ctx&&selected.length!==1?'Выберите одну цель.':'');
      run=p.retry?'Повторить проверку':p.bypass?'Обойти иммунитет':'Отправить скрипт';
      if(has(a,'overclocked-upload'))extras+=`<div class="slide"><div><b>Разогнанная загрузка</b><p>${p.canFast?'−1 действие · '+(has(a,'perfect-overclock')&&!info.firstBoost?'первый разгон без Перегрева':'+1 Перегрев после применения'):p.base===1?'Цена уже минимальна':'Разгон недоступен'}</p></div>${button('boost','',`aria-pressed="${!!app.fast}" aria-label="Разогнанная загрузка" ${p.canFast||app.fast?'':'disabled'}`,'switch')}</div>`;
      const cloak=io.cloakCheckState(a)?.value;
      if(cloak!=null && has(a,'ghost-protocol') && r.isHostile(k))extras+=`<div class="slide"><div><b>Призрачный протокол</b><p>Враждебное действие снизит КС Плаща.</p></div><b class="mini">${cloak} → ${Math.max(0,cloak-2)}</b></div>`;
      note=p.modifier?'Итоговая поправка к проверке '+io.signed(p.modifier):'Одна попытка быстрого взлома цели за ход.';
      summary=`Перегрев ${deck?.overheat??0} → ${(deck?.overheat??0)+p.heat}`;
    }else if(ice){
      reason ||=isOn?procedurePlan(a,item.id).reason:'';
      run=isOn?'Выполнить Процедуру':'Запустить ЛЁД';
      const base=io.getComputers(a);
      summary='Потоки · '+io.softwareThreadCost(item);
      extras=`<div class="g2">${[['Атака',io.signed(base+Number(ice.attack??0))],['КС защиты',10+base+Number(ice.defense??0)],['Обнаружение',io.signed(base+Number(ice.detection??0))],['Инициатива',io.signed(base+Number(ice.speed??0)+ice.initiativeBonus)]].map(([n,v])=>`<div><small>${n}</small><strong>${v}</strong></div>`).join('')}</div>`;
      if(isOn)extras+=button('free',proc.heat?'Рой · Процедура за Перегрев 1':'◇ Процедура в конце хода',proc.reason?'disabled':'');
      const order=info.orders?.find(o=>o.id===item.id);
      note=[isOn?proc.reason:has(a,'black-ice-operator')?'Быстрый запуск без бесплатной Процедуры в этот ход.':'',ice.protected?'Нейронный демон':null,order?order.kind+' · '+order.name:''].filter(Boolean).join(' ');
    }else if(group===2){
      const attack=!io.softwareThreadCost(item);
      run=isOn?'Остановить программу':attack?'Атаковать':'Запустить программу';
      if(attack&&used(a,'program:'+item.id))reason='Эта копия уже использована.';
      summary=attack?'Атакующая программа':isOn?'Освободится поток':'Потоки · '+io.softwareThreadCost(item);
      if(ctx && attack)reason ||=s.programActionStatus(item,ctx).reason;
      note=sw(item).frequency;
    }else if(cat(item)!=='feats'){
      if(ctx)reason ||=s.playerActionStatus(s.netrunnerActionEntry(k),ctx).reason;
      run='Выполнить';
      summary=extraAction(a,k,cost(item))?'Дополнительное действие':'Основное действие';
    }else{
      run=commands[k]??'';
      if(k==='full-arsenal'&&used(a,k))reason='Арсенал уже использован в этот ход.';
      if(!ready(a,k))reason='Способность уже использована.';
      summary=caption(item);
    }
    const description=await io.enrichDescription(item,a);
    const desc=`<details ${group>=3?'open':''}><summary>Описание и правила</summary><div class="nr-description" data-item-id="${esc(item.id)}" data-net-slug="${esc(k)}">${description}</div></details>`;
    panel=`<div class="line"><span class="mono">${labels[group].toUpperCase()}</span><small>${group<3?'ЦЕЛОСТНОСТЬ '+hp(item):''}</small>${io.chatDescriptionButton(k)}</div>
      <div class="face">${img(item)}<div><h2>${title(item)}</h2><p>${esc(layout.summary??'')}</p></div></div>
      ${result?`<div class="summary detail"><b>При успехе</b>　${clean(result)}</div>`:''}
      ${extras}<div class="predict"><span>${esc(summary)}</span><b>${p?.boosted?'◆'.repeat(p.base)+' → ':''}${glyph(item)}</b></div>
      ${run?button('run',run,`data-id="${esc(item.id)}" ${reason?'disabled':''}`,'run'):''}
      <div class="msg ${reason?'warn':''}">${esc(reason||note)}</div>${desc}`;
  }
  const c=clock(a), bonus=heatPenalty(a,deck);
  const turnInfo=s?.initiative?.rolled?' · Действий '+(s.localParticipant?.()?.actionsRemaining??0):'';
  const manualTurn=c.id==='manual' && (
    (info.marks??[]).some(m=>['turn','round'].includes(m.period)&&live(m,c)) ||
    (info.reload?.combat===c.id && info.reload.round>c.n) || info.temporaryRoot?.id===c.id ||
    (info.cold?.id===c.id && info.cold.through>=c.n) || flags(a).subclassPrecision?.sneakRound===c.round ||
    ((info.connected||s) && has(a,'recovery-daemon'))
  );
  const time=c.id==='manual'?(manualTurn?button('turn','Следующий ход →','title="Вне боя обновить ограничения хода и раунда Нетраннера"'):'')
    :`<small>Раунд ${c.n} · Ход ${(s?.initiative?.index??game.combat?.turn??0)+1}${turnInfo}</small>`;
  const inUse=all.filter(i=>running.has(i.id)).map(i=>button('focus',img(i)+title(i),`data-id="${esc(i.id)}" data-group="${cat(i)==='programs'?2:1}"`)).join('');
  const threads=io.threadUsageBreakdownForDeck(a,deck?.itemId).total;
  return `<div class="nr317" data-actor-id="${esc(a.id)}"><div class="terminal">
  <header><div class="title"><svg width="44" height="44" viewBox="0 0 46 46" fill="none" stroke="#68e2ff" stroke-width="3" aria-hidden="true"><path d="M2 19V9L10 2H33L43 11V26M43 31V36L36 44H12L2 36V26M10 32V13L24 32V13M32 13V31"/><path stroke="#ff656d" d="M30 33H37"/></svg><div><h1>НЕТ<em>//</em>РАННЕР</h1><small class="id">${esc(a.name)}　/　ИНТЕРФЕЙС ${rank}</small></div></div>
  <div class="meters">${gauge('СКРИПТЫ',compiled.length,io.compiledScriptLimit(a),'var(--a)')}${gauge('ПОТОКИ',threads,deck?.threads??0,'var(--lime)')}${gauge('ПЕРЕГРЕВ',deck?.overheat??0,deck?.overheatMax??3,bonus?'var(--red)':'var(--gold)')}</div><div class="nr-controls">${time}${prep}</div></header>
  <div class="bar"><div class="group"><svg class="cross" viewBox="0 0 30 30" stroke="currentColor" fill="none" stroke-width="2"><circle cx="15" cy="15" r="10"/><path d="M0 15H9M21 15H30M15 0V9M15 21V30M13 15H17"/></svg><strong>${esc(name)}</strong><span class="id">${dist!=null&&!ctx?Math.round(dist)+' фт.':''}</span>
  <div class="badge">${s?'NET//ARCH':info.connected===tid&&tid?'СВЯЗЬ ЕСТЬ':'ДОСТУП'} · ${s?.accessLevel??info.access??0}</div></div>
  <div class="group"><span>${esc(deck?.name??'Нет деки')} ${deck?'· '+deck.range+' фт.':''}</span><button type="button" data-net-action="roll-computers">Компьютеры ${io.signed(io.getComputers(a))}</button><button type="button" data-net-action="roll-cloak">Плащ ${io.cloakCheckState(a)?.value??'—'}</button></div></div>
  <main class="${group===0?'':group===1?'ice':'prg'}"><section class="list"><nav>${labels.map((n,j)=>button('group',n+`<span class="count">${groups[j].length}</span>`,`data-group="${j}" aria-pressed="${group===j}"`,group===j?'sel':'')).join('')}</nav>
  <div class="tools"><input type="search" aria-label="Поиск" data-filter value="${esc(app.consoleFilter)}" placeholder="Поиск · ${labels[group]}">${button('clear','✕','aria-label="Очистить поиск"')}</div>
  ${group===3?`<div class="nr-connection">${button('hack','Взлом')}${button('unsafe','Небезопасное отключение')}</div>`:''}
  <div class="nr-rows">${rows||`<p class="msg">${empty[group]}</p>`}<p data-absent hidden>Совпадений нет</p></div>
  ${inUse?`<div class="running"><small>В РАБОТЕ</small>${inUse}</div>`:''}</section>
  <aside>${panel}</aside></main></div></div>`;
}
export function bindConsole(app,r){
  const root=app.element.querySelector('.nr317');
  if(!root)return;
  const input=root.querySelector('[data-filter]');
  function filter(){
    const norm=v=>v.toLowerCase().replaceAll('ё','е').trim();
    const q=norm(input.value);app.consoleFilter=input.value;
    const rows=[...root.querySelectorAll('[data-search]')];
    for(const row of rows)row.hidden=!norm(row.dataset.search).includes(q);
    root.querySelector('[data-absent]').hidden=!q||rows.some(row=>!row.hidden);
  }
  input.addEventListener('input',filter);filter();
  const list=root.querySelector('.nr-rows'), selectedRow=list.querySelector('.sel');
  if(selectedRow && !selectedRow.hidden){
    const rect=list.getBoundingClientRect(), row=selectedRow.getBoundingClientRect();
    if(row.bottom>rect.bottom)list.scrollTop+=row.top-rect.top-(rect.height-row.height)/2;
  }
  root.querySelectorAll('[data-nr]').forEach(b=>b.addEventListener('click',async e=>{
    e.preventDefault();
    const a=game.actors.get(root.dataset.actorId), {nr,id,group}=b.dataset;
    if(app.nrPending)return;
    if(nr==='clear'){input.value='';filter();input.focus();return;}
    app.nrPending=true;
    try{
      if(nr==='boost')app.fast=!app.fast;
      else if(['select','group','focus'].includes(nr)){
        if(group!=null){app.consoleGroup=Number(group);app.consoleFilter='';}
        app.consoleId=id;app.fast=false;
      }else{
        if(!a?.isOwner)return;
        if(nr==='run'||nr==='free'){
          const i=a.items.get(id);
          switch(app.consoleGroup??0){
            case 0:await r.script(a,await r.io.virtualQuickhackBySlug(a,id),{fast:!!app.fast});break;
            case 1:case 2:await r.io.software(a,i,nr==='free');break;
            case 3:{
              if(flags(i).category==='feats' && Object.hasOwn(commands,slug(i))){
                await r.use(a,slug(i));
                break;
              }
              const k=slug((await r.io.actions()).find(x=>x.id===id));
              const next={'run-program':2,'deactivate-program':2,'launch-black-ice':1,'command-black-ice':1}[k];
              if(next!=null){app.consoleGroup=next;app.consoleFilter='';app.consoleId=null;}
              else if(['switch-cyberdeck','connect-cyberdeck','replace-cyberdeck'].includes(k))app.activeTab='deck';
              else await r.action(a,k);
              break;
            }
          }
        }else if(nr==='unsafe'&&session(a)?.runnerBridge)await session(a).useNetrunnerAction('unsafe-disconnect');
        else await r.use(a,nr);
        app.fast=false;
      }
    }catch(err){console.error(err);ui.notifications.error(err.message);}
    finally{app.nrPending=false;await app.render({force:true});}
  }));
}
