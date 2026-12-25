import * as R from './runner-rules.mjs';
import { createAbilityActions } from './runner-abilities.mjs';
const {NS,has,flags,slug,state,used,ready,clock,now,keyOf,session}=R;
const esc=v=>foundry.utils.escapeHTML(String(v??''));
const warn=text=>{ui.notifications.warn(text);return false;};
const dialog=()=>foundry.applications.api.DialogV2;
const choices=(pairs,current)=>pairs.map(([v,t])=>`<option value="${esc(v)}" ${current===v?'selected':''}>${esc(t)}</option>`).join('');
export async function form(title,content,label='Применить'){
  return dialog().input({window:{title},content,ok:{label},modal:true,rejectClose:false});
}
export async function select(title,pairs,text=''){
  if(!pairs.length)return warn('Нет подходящих вариантов.');
  return (await form(title,`<p>${esc(text)}</p><select name="key">${choices(pairs)}</select>`))?.key;
}
export const confirm=(title,text)=>dialog().confirm({window:{title},content:`<p>${esc(text)}</p>`,rejectClose:false});
export function distance(origin,target) {
  if(!origin?.center || !target?.center)return null;
  const grid=globalThis.canvas?.grid;
  return grid?.measurePath?.([origin.center,target.center])?.distance??null;
}
export function createRunner(io){
  const writing=new WeakMap(), running=new WeakSet();
  const current=a=>io.deckDisplay(a,io.currentDeckItemId(a));
  const target=()=>[...(game.user?.targets??[])].filter(t=>t.actor);
  const emit=(a,title,text)=>ChatMessage.create({speaker:ChatMessage.getSpeaker({actor:a}),
    content:`<div class="sf2e-netrunning-card"><strong>${esc(title)}</strong><p>${esc(text)}</p></div>`});
  const refresh=a=>io.refresh(a);
  function save(a,data={},marks=[]){
    if(!a?.isOwner)throw Error('Нет прав изменять этого персонажа.');
    const task=(writing.get(a)??Promise.resolve()).catch(()=>{}).then(async()=>{
      const next={...state(a),...(typeof data==='function'?data(state(a)):data)};
      if(marks.length)next.marks=R.marksAfter(a,marks);
      await a.setFlag(NS,'runner',next);
      return next;
    });
    writing.set(a,task);
    return task;
  }
  async function exclusive(a,fn){
    if(!a?.isOwner)return warn('Выберите своего персонажа.');
    if(running.has(a))return warn('Завершите предыдущее действие.');
    running.add(a);
    try{return await fn();} finally {running.delete(a);refresh(a);}
  }
  async function flat(a,dc,label){
    const roll=await new Roll('1d20').evaluate();
    await roll.toMessage({speaker:ChatMessage.getSpeaker({actor:a}),flavor:`${esc(label)} · чистая проверка КС ${dc}`});
    return roll.total>=dc;
  }
  const resource=(a,delta,id)=>io.changeResource('overheat',delta,a,{chat:false,deckId:id});
  const assembled=a=>io.normalizedCompiledScriptIdsForDeck(a,io.currentDeckItemId(a));
  const installed=a=>io.installedSoftwareIdsForDeck(a,io.currentDeckItemId(a)).map(id=>a.items.get(id)).filter(Boolean);
  const active=a=>io.activeSoftwareIdsForDeck(a,io.currentDeckItemId(a));
  const origin=a=>globalThis.canvas?.tokens?.controlled?.find(t=>t.actor===a)??a.getActiveTokens?.()[0];
  const react=(a,k)=>ready(a,k)&&!used(a,'reaction');
  const decloak=async a=>{
    if(!io.cloakCheckState(a))return;
    if(has(a,'ghost-protocol'))await io.adjustCloakCheckValue(a,-2);
    else await io.clearCloakCheck(a);
  };
  async function defend(a,source,kind,defense,{detection=0}={}){
    const key=keyOf(source), dcBonus=R.defenseBonus(a,kind,defense);
    if(has(a,'digital-double') && io.cloakCheckState(a) && !(kind==='ice' && detection>=2)){
      if(!await flat(a,used(a,'weakened-double')?3:5,'Цифровой двойник'))return {miss:true,bonus:0};
    }
    const matrix=a?.isOwner && ['quickhack','program'].includes(kind) && react(a,'counter-intrusion-matrix') &&
      await confirm('Матрица контрвторжения','Потратить реакцию и получить +2 к КС против этой атаки?');
    if(matrix)await save(a,{},[['reaction'],['counter-intrusion-matrix']]);
    return {key,matrix,bonus:dcBonus+(matrix?2:0)};
  }
  async function afterDefense(a,source,plan,degree){
    if(degree>=2 || plan.miss)return;
    if(plan.matrix){
      await save(a,{connected:keyOf(source),matrixTarget:keyOf(source),matrixUntil:clock(a).n+1,matrixCombat:clock(a).id});
      await emit(a,'Матрица контрвторжения',`${source.name} · соединение установлено. Цель застигнута врасплох для следующей Сетевой атаки до конца следующего хода. Мастер раскрывает доступное местоположение.`);
    } else if(react(a,'counterhack'))await abilities.counter(a,source);
  }
  function attackMark(a,key){
    const f=state(a),ctx=clock(a);
    return f.matrixTarget===key && f.matrixCombat===ctx.id && f.matrixUntil>=ctx.n;
  }
  async function afterHostile(a,success){
    if(!session(a))await decloak(a);
    if(state(a).hiddenUntil!=null)await save(a,{hiddenUntil:null});
    if(has(a,'digital-double') && success)await save(a,{},[['weakened-double','round']]);
  }
  function scriptDamage(a,item,kind,type,persistent,compatible) {
    return !persistent && compatible && kind==='quickhack' && flags(item).category==='quickhacks' &&
      ['mental','electricity','electric','fire'].includes(type) && ready(a,'synaptic-overload');
  }
  const synapses=new WeakSet();
  async function synapse(a){
    if(!a?.isOwner || !ready(a,'synaptic-overload') || synapses.has(a))return false;
    synapses.add(a);
    try {return await save(a,{},[['synaptic-overload']]);}finally{synapses.delete(a);}
  }
  const vulnerable=(a,k)=>used(a,'zero-dc:'+k);
  async function cast(a,item,options={}){
    const {fast=false,mass=false,spread=false,arch=null}=options;
    const targets=target(),token=options.token??targets[0], victim=arch?.target??token?.actor;
    if(!arch && !options.token && targets.length!==1)return warn('Выберите ровно одну сетевую цель.');
    const deck=current(a), key=arch?.key??keyOf(victim), data=flags(item).software??{};
    if(!deck || !assembled(a).includes(slug(item)) || !io.quickhackIsAvailable(item,io.netrunnerInterfaceLevel(a)))return warn('Скрипт не подготовлен на текущей деке.');
    if(io.technologyDestroyed(item)||io.technologyIntegrityCurrent(item)<=0)return warn('Скрипт отключён или уничтожен.');
    let p=R.scriptPlan(a,item,deck,key,{fast,mass,spread});
    if(p.reason)return warn(p.reason);
    if((mass||spread) && p.rank>2)return warn('Подходят только простые и стандартные скрипты.');
    if(!arch){
      const relay=state(a).relay && has(a,'neural-bridge')?globalThis.canvas?.tokens?.get?.(state(a).relay):null;
      if(relay && distance(origin(a),relay)>300)return warn('Нейронный мост вне радиуса 300 футов.');
      const dist=distance(relay??origin(a),token);
      if(!mass && !spread && dist!=null && dist>deck.range && !await confirm('Дистанция превышена','Есть допустимый сетевой маршрут или прямое подключение?'))return false;
    }
    if(p.retry && !await confirm('Рекурсивное исполнение','Повторить проверку со штрафом −2 за полную стоимость? После попытки цель получит невосприимчивость.'))return false;
    if(p.bypass && !await confirm('Обход иммунитета','Игнорировать временную невосприимчивость на одну попытку? Абсолютную невосприимчивость обойти нельзя.'))return false;
    if(arch && !arch.can(p))return false;
    const def=data.defense??'computers';
    const canDefend=victim?.isOwner && victim!==a;
    const guard=victim!==a && (canDefend||has(victim,'digital-double'))?await defend(victim,a,'quickhack',def):{bonus:R.defenseBonus(victim,'quickhack',def)};
    const baseDc=arch?.dc??io.actorDefenseDc(victim,def);
    if(!Number.isFinite(baseDc))return warn('Невозможно определить КС цели.');
    const dc=Number(baseDc) + guard.bonus - Number(!!p.vulnerable);
    const counter=!!used(a,'counter:'+key);
    const modifier=p.modifier+(counter?2:0);
    const label=`${io.cleanModuleName(item.name)} · ${p.cost?'◆'.repeat(p.cost):'◇'}${p.boosted?' · Разгон':''}${p.retry?' · Повтор':''}${p.penalty?' · Перегрев −1':''}`;
    const rolled=guard.miss?{degree:1,total:0}:await io.check(a,{dc,label,defense:def,modifier,target:victim,rollOptions:['netrunning:check:quickhack','action:netrunning:quickhack','item:slug:'+p.k,...(arch?['action:net-architecture']:[])]});
    if(!rolled)return false;
    if(arch && !arch.spend(p))return false;
    let degree=rolled.degree;
    if(spread && degree===3)degree=2;
    if(mass && degree===2)degree=3;
    const ctx=clock(a), marks=[['attempt:'+key,'turn']];
    if(!arch && R.extraAction(a,p.k,p.cost,{fast:p.boosted}))marks.push(['extra-action']);
    if(p.k==='quickhack-short-circuit')marks.push([R.immunityKey(key,p.k),600]);
    if(p.retry)marks.push(['recursive-execution'],[R.immunityKey(key,p.k),p.k==='quickhack-short-circuit'?600:60]);
    if(p.boosted)marks.push(['overclocked-upload']);
    if(p.bypass)marks.push(['immunity-bypass'],[R.immunityKey(key,p.k),86400],[R.immunityKey(key,'rank'+p.rank),3600]);
    if(mass)marks.push([R.immunityKey(key,'mass'),86400]);
    if(spread)marks.push(['viral-propagation']);
    if(p.vulnerable)marks.push(['zero-dc:'+key,0]);
    if(counter)marks.push(['counter:'+key,0]);
    if(degree===0)marks.push(['critical-script']);
    await save(a,{lastScript:{target:key,slug:p.k,turn:ctx.turn,degree},...(p.boosted?{firstBoost:true}:{})},marks);
    const hostile=common.isHostile(p.k);
    if(hostile && !p.vulnerable)await afterHostile(a,degree>=2);
    if(canDefend)await afterDefense(victim,a,guard,degree);
    if(arch)await arch.resolve({...rolled,degree},p,hostile);
    if(!guard.miss){
      await io.outcome(a,item,victim,degree,{mass,spread,arch:!!arch});
      if(degree===0 && has(a,'synaptic-overload') && /sf2e-net-damage[^>]*data-damage-type="(?:mental|fire|electricity)"/.test(flags(item).descriptionLayout?.resultHtml??'')) {
        if(arch?.feedback)await arch.feedback();
        else await io.rollDamage({actor:a,targetActor:a,formula:'2d6',type:'mental',attackCompatible:false,flavor:'Синаптическая перегрузка · обратная связь'});
      }
    }
    if(!arch && p.cost)await abilities.follow(a,p.k,p.cost);
    if(!mass && !spread && degree===3 && p.rank<=2 && ready(a,'viral-propagation') && !['quickhack-puppet','quickhack-system-reset'].includes(p.k)){
      const nearby=(globalThis.canvas?.tokens?.placeables??[]).filter(t=>t.visible!==false && t.actor && t.actor!==a && t.actor!==victim && token && distance(token,t)!=null && distance(token,t)<=15);
      if(nearby.length && !arch){
        const id=await select('Вирусное распространение',nearby.map(t=>[t.id,t.name]),'Выберите вторую подключённую цель в пределах 15 футов либо отмените.');
        if(id)await cast(a,item,{spread:true,token:nearby.find(t=>t.id===id)});
      }else if(arch?.spread)await arch.spread();
    }
    const failureHeat=degree===0 && !guard.miss && R.failureHeat(item);
    const heat=p.heat+Number(failureHeat)-Number(p.boosted && degree===3 && has(a,'perfect-overclock'));
    if(heat && current(a)?.itemId===deck.itemId)await resource(a,heat,deck.itemId);
    return {degree,cost:p.cost};
  }
  async function script(a,item,opts={}){
    const s=session(a);
    if(!opts.arch && s?.runnerBridge)return s.useQuickhack(slug(item),opts);
    return exclusive(a,()=>cast(a,item,opts));
  }
  async function shutdown(a,id){
    const s=session(a), currentDeck=io.currentDeckItemId(a)===id;
    if(currentDeck && react(a,'emergency-cold-start') && await confirm('Аварийный холодный запуск','Сбросить Перегрев до 1, сохранить одну связь и защитную программу? Вы получите Ошеломлён 1.')){
      const list=installed(a).filter(i=>active(a).includes(i.id) && flags(i).software?.programType==='defender');
      const keep=list.length>1?await select('Сохранить программу',list.map(i=>[i.id,i.name])):list[0]?.id;
      for(const k of active(a))if(k!==keep)await io.setSoftwareActive(a,k,false,{silent:true});
      const c=clock(a);
      await save(a,{cold:{id:c.id,through:c.n+1}},[['reaction'],['emergency-cold-start']]);
      await resource(a,1-current(a).overheat,id);
      await io.applyCondition('stunned',1,[a],{origin:a});
      return;
    }
    if(currentDeck && s?.unsafeDisconnect)await s.unsafeDisconnect('overheat');
    else if(currentDeck){
      const f=state(a);
      const safe=await abilities.disconnect(a,'overheat');
      if(!safe && f.connected)await io.rollDamage({actor:a,targetActor:a,tier:f.direct&&has(a,'direct-intrusion')?'light':'standard',attackCompatible:false,flavor:'Перегрев · небезопасное отключение'});
    }
    await io.disconnectOwnedDeck(a,id,{chat:true});
    await emit(a,'Перегрев','Аварийное отключение кибердеки. Для повторного запуска требуется перезагрузка.');
  }
  async function procedure(a,id,free){
    const p=R.procedurePlan(a,id,free);
    if(p.reason)return warn(p.reason);
    const ctx=clock(a), marks=[['procedure:'+id]];
    if(free)marks.push(['ice-free','turn']);
    if(p.heat)marks.push(['black-ice-swarm']);
    await save(a,{},marks);
    if(free)await save(a,f=>({marks:f.marks.map(m=>m.k==='ice-free'?{...m,count:p.count+1}:m)}));
    if(p.heat)await resource(a,1);
    return true;
  }
  const common={isHostile:k=>!['quickhack-ping','quickhack-friendly-mode','quickhack-assistance-mode','quickhack-camera-control'].includes(k),save,emit,flat,resource,assembled,installed,active,current,origin,target,react,decloak,cast,refresh,warn,io,form,select,choices,confirm,esc};
  const abilities=createAbilityActions(common);
  return {...R,...common,...abilities,exclusive,defend,afterDefense,attackMark,afterHostile,scriptDamage,synapse,script,shutdown,procedure,
    ice:(a,i)=>R.iceStats(a,i,flags(i).iceProfile??{}),
    async launched(a,id){if(has(a,'black-ice-operator'))await save(a,{},[['launched:'+id,'turn']]);},
    compiled:assembled,
    async use(a,k){return exclusive(a,()=>abilities.perform(a,k));}
  };
}
