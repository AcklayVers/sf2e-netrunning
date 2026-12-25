/** Deterministic rules shared by the console, chat actions and NET//ARCH. */
import { actorHasNetrunnerCapability as has } from './netrunning-subclasses.mjs';
export { has };
export const NS = 'sf2e-netrunning';
export const flags = item => item?.flags?.[NS] ?? {};
export const slug = item => flags(item).slug ?? item?.system?.slug ?? '';
export const state = actor => flags(actor).runner ?? actor?.getFlag?.(NS, 'runner') ?? {};
export const level = a => Number(a?.level ?? a?.system?.details?.level?.value ?? 1);
export const now = () => Number(globalThis.game?.time?.worldTime ?? 0);
export const keyOf = target => String(target?.uuid ?? target?.id ?? target ?? '');
export function session(a) {
  const s = globalThis.game?.modules?.get?.('netrunner-net-architecture')?.api?.activeSession;
  return s && !s.finished && !s.options?.observer && s.options?.actor && keyOf(s.options.actor) === keyOf(a) ? s : null;
}
export function clock(a) {
  const c = globalThis.game?.combat, s = session(a);
  const init = s?.initiative?.rolled ? s.initiative : null;
  const id = init ? 'arch:' + (s.options.sessionId ?? s.architecture.id) : c?.started ? c.id : 'manual';
  const n = Number(init?.round ?? (c?.started ? c.round : state(a).round ?? 1));
  const r = id + ':' + n;
  return { id, n, round:r, turn:r + ':' + (init?.index ?? (c?.started ? c.turn : 0)), time: now() };
}
export const frequencies = {
  'ghost-protocol':600, 'emergency-exit':600, 'viral-propagation':600, 'hot-swap':600,
  'overclocked-upload':600, 'counter-intrusion-matrix':600, 'recursive-execution':600,
  'kill-process':'round', 'combat-link':'round', 'black-ice-swarm':'round', 'distributed-control':'round',
  'synaptic-overload':'round', 'immunity-bypass':'day', 'emergency-cold-start':'day',
  'lord-of-black-wall':'day', 'deus-ex-machina':'day', 'full-arsenal':'turn', reaction:'round',
  'master-repair':'day', 'extra-action':'turn', 'fast-connection':'encounter'
};
export function duration(a,k) {
  if (k==='overclocked-upload' && has(a,'perfect-overclock')) return 60;
  if (k==='emergency-exit' && has(a,'zero-latency-disconnect')) return 0;
  return frequencies[k] ?? 'round';
}
export function mark(a,k,period=duration(a,k),ctx=clock(a)) {
  const until = typeof period === 'number' ? ctx.time+period : period==='day' ? ctx.time+86400 : null;
  return {k,period,until,stamp:period==='encounter'?ctx.id:ctx[period],at:ctx.time};
}
export function live(m,ctx) {
  if (m.until!=null) return m.until>ctx.time;
  return m.stamp === (m.period==='encounter'?ctx.id:ctx[m.period]);
}
export function used(a,k,ctx=clock(a)) {
  return (state(a).marks ?? []).find(m=>m.k===k && live(m,ctx));
}
export function ready(a,k) {
  return has(a,k) && (!duration(a,k) || !used(a,k));
}
export function marksAfter(a,entries,ctx=clock(a)) {
  const next = (state(a).marks??[]).filter(m=>live(m,ctx) && !entries.some(([k])=>k===m.k));
  for (const [k,d=duration(a,k)] of entries) if (d) next.push(mark(a,k,d,ctx));
  return next;
}
export function rangeFor(a,base,upgrade) {
  if (!has(a,'long-range-intrusion')) return base+(upgrade?10:0);
  switch(state(a).rangeMode){
    case 'architecture': return Math.max(base,120);
    case 'port': return Math.max(base,300);
    default: return Math.max(base,60)+(upgrade?20:0);
  }
}
export function iceStats(a,item,base,prep=state(a).prep??{}) {
  const p = {...base}, id=item?.id;
  if (!id || !a) return p;
  const training = has(a,'black-ice-training') && prep.training===id;
  const apex = has(a,'apex-black-ice') && prep.apex===id;
  const mod = has(a,'ice-sculptor') && prep.sculpt===id ? prep.mod : null;
  const add=(k,n)=>p[k]=Number(p[k]??0)+n;
  // Circumstance bonuses of the same type don't stack.
  add('attack',Number(training || mod==='predator') + Number(apex) - Number(!apex && mod==='bastion'));
  add('defense',Number(mod==='bastion') + Number(apex) - Number(!apex && mod==='predator'));
  add('detection',Math.max(Number(has(a,'black-ice-master')),mod==='hound'?2:0));
  add('speed',-Number(!apex && mod==='living'));
  p.initiativeBonus = Number(training);
  p.hound = mod==='hound';
  p.protected = has(a,'neural-daemon') && prep.daemon===id;
  p.integrity = Math.max(1, Number(p.integrity??flags(item).software?.integrity??1)+Number(training)+2*Number(apex)+2*Number(mod==='living')-Number(!apex && mod==='compressed'));
  p.slots = p.protected?0:Math.max(1,Number(p.slots??flags(item).software?.slotCost??1)-Number(apex)-Number(mod==='compressed'));
  return p;
}
export function resistance(a,type,{feedback=false,armor=false}={}) {
  const half=Math.floor(level(a)/2), network=['mental','electricity','electric'].includes(type);
  return Math.max(feedback && has(a,'feedback-buffer')?2+half:0,
    network && armor?2+half:0, network && has(a,'neural-firewall')?half:0);
}
export function defenseBonus(a,kind,defense) {
  if (!has(a,'neural-firewall')) return 0;
  return Number((kind==='quickhack' && ['fortitude','will'].includes(defense)) ||
    (kind==='program' && ['owner-computers','computers'].includes(defense)) || kind==='feedback-save');
}
export function heatPenalty(a,deck,rank=0) {
  const heat=Number(deck?.overheat??0);
  return heat>=3 || (heat===2 && rank>=3) ? -1 : 0;
}
export function actionCost(a,k,base) {
  if(k==='launch-black-ice' && has(a,'black-ice-operator')) return 1;
  if(k==='install-virus' && has(a,'backdoor-architect')) return 2;
  if(k==='copy-data' && state(a).smallFile && has(a,'data-harvester')) return 0;
  if(k==='issue-command' && used(a,'free-command')) return 0;
  return Number(base??1);
}
const demonActions=['scan-network','pathfinder-net','cloak-net','digital-move','decrypt','safe-disconnect'];
export function extraAction(a,k,cost,{connected=!!session(a)||!!state(a).connected,architecture=!!session(a)||!!state(a).architecture,fast=false}={}) {
  if(cost!==1 || used(a,'extra-action') || a?.hasCondition?.('quickened')) return false;
  if(has(a,'living-network')) return connected && !fast;
  return !!(has(a,'combat-daemon') && architecture && (demonActions.includes(k) ||
    (state(a).dive && has(a,'distributed-mind') && !fast && k!=='install-virus')));
}
export function procedurePlan(a,id,free=false) {
  let reason='', heat=0;
  const count=Number(used(a,'ice-free')?.count??0), limit=has(a,'black-ice-master')?2:1;
  if(used(a,'procedure:'+id)) reason='Эта копия уже выполняла Процедуру в раунде.';
  if(free && used(a,'launched:'+id)) reason='Быстрый запуск исключает бесплатную Процедуру в этот ход.';
  if(free && count>=limit) {
    if(count===limit && ready(a,'black-ice-swarm')) heat=1;
    else reason='Бесплатные Процедуры исчерпаны.';
  }
  return {reason,heat,count,cost:free?0:1};
}
export function failureHeat(item){
  const failure=(flags(item).descriptionLayout?.resultHtml??'').split('Критический провал:').at(1)??'';
  return /class="sf2e-net-resource"[^>]+data-resource="overheat"[^>]+data-delta="1"/.test(failure);
}
export const immunityKey=(target,k)=>'immune:'+keyOf(target)+':'+k;
export function scriptPlan(a,item,deck,target,{fast=false,mass=false,spread=false}={}) {
  const data=flags(item).software??{}, rank=Number(data.interface??1), base=Number(data.actions??1), k=slug(item);
  const key=keyOf(target), last=state(a).lastScript, ctx=clock(a);
  const taken=!!key && !!used(a,'attempt:'+key,ctx);
  const retry=!!(taken && last?.target===key && last?.turn===ctx.turn && last?.slug===k && last.degree===1 &&
    ready(a,'recursive-execution') && !spread && !mass);
  const immune=used(a,immunityKey(key,k)) || used(a,immunityKey(key,'rank'+rank)) || (mass && used(a,immunityKey(key,'mass')));
  const bypass=!!immune && ready(a,'immunity-bypass') && !mass;
  const cold=state(a).cold, frozen=cold?.id===ctx.id && cold.through>=ctx.n;
  const canFast=!!(base>1 && ready(a,'overclocked-upload') && !retry && !mass && !spread && !frozen);
  const boosted=canFast && fast;
  const freeHeat=has(a,'perfect-overclock') && !state(a).firstBoost;
  const heat=Number(boosted && !freeHeat);
  const reason=!deck?'Нужна подключённая дека.':Number(deck.overheat)>=Number(deck.overheatMax??3)?'Дека перегрета.':
    taken && !retry?'Попытка быстрого взлома этой цели уже использована в этот ход.':
    immune && !bypass?'У цели временная невосприимчивость.':fast && !canFast?'Разгон сейчас недоступен.':'';
  const penalty=heatPenalty(a,deck,rank);
  return {k,rank,base,key,retry,bypass,canFast,boosted,heat,reason,penalty,
    cost:mass||spread?0:Math.max(1,base-Number(boosted)), modifier:penalty-(retry?2:0),
    vulnerable:!!used(a,'zero-dc:'+key), immune:!!immune };
}
export function accessPlan(a,{k,degree,access=0,direct=false,target}) {
  let root=false,zero=false,n=access;
  const firewall=k==='breach-firewall', breach=firewall||k==='breach-password';
  if(firewall && direct && degree>=2 && has(a,'perfect-direct-connection')) {
    root=degree===3 && !used(a,'root:'+target);
    n=Math.max(n,root?3:2);
  } else if(breach && degree===3){
    if(has(a,'legendary-interface')) n=Math.max(n,2);
    else if(firewall && has(a,'improved-interface')) n=Math.max(n,1);
  }
  if(breach && degree===3 && has(a,'zero-day-exploit') && !used(a,'exploit:'+target)){
    zero=true;n=Math.min(3,n+1);
  }
  return {access:n,root,zero};
}
export function dcDegree(total,dc,die) {
  const n=total>=dc+10?3:total>=dc?2:total<=dc-10?0:1;
  return Math.min(3,Math.max(0,n+Number(die===20)-Number(die===1)));
}
