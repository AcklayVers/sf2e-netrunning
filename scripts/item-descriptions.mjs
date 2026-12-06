import { repairDcByLevel } from './netrunning-core.mjs';
const FLAG='sf2e-netrunning';
export const DESCRIPTION_VERSION='3.16.1';
export const MANAGED_DESCRIPTION_CATEGORIES=Object.freeze(['programs','quickhacks','blackIce','cyberdecks','hardware','implants']);
export function isManagedDescriptionItem(document){return MANAGED_DESCRIPTION_CATEGORIES.includes(document?.flags?.[FLAG]?.category);}
export function networkTargetOptions(actor){return Array.from(actor?.items??[]).some(i=>!i.isExpired&&i.flags?.[FLAG]?.networkOnlyCondition==='off-guard')?['target:condition:off-guard']:[];}
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const signed=value=>`${Number(value)>=0?'+':''}${Number(value)||0}`;
const labels={computers:'Компьютеров',fortitude:'Стойкости',reflex:'Рефлекса',will:'Воли',perception:'Восприятия','owner-computers':'Компьютеров владельца программы',program:'защиты программы'};
const programTypes={antiNetrunner:'атака нетраннера',antiProgram:'атака программы',booster:'усилитель',defender:'защитная программа',utility:'служебная программа'};
export function descriptionFingerprint(value){
 let a=0x811c9dc5,b=0x9747b28c;const text=String(value??'');
 for(let i=0;i<text.length;i++){a=Math.imul(a^text.charCodeAt(i),0x01000193);b=Math.imul(b^text.charCodeAt(i),0x5bd1e995);}
 return `${text.length}:${(a>>>0).toString(16)}:${(b>>>0).toString(16)}`;
}

export function descriptionParameters(document){
 const f=document?.flags?.[FLAG]??{},s=f.software??{},d=f.deck??{},h=f.hardware??{},p=f.iceProfile??{},category=f.category;
 const level=Number(document?.system?.level?.value??0),rows=[];
 if(category==='quickhacks')rows.push(['Интерфейс',String(s.interface??1)]);else rows.push(['Уровень',String(level)]);
 if(category==='programs')rows.push(['Тип',programTypes[s.programType]??'программа'],['Программные слоты',String(s.slotCost??1)],['Потоки',String(s.threadCost??0)]);
 if(category==='quickhacks')rows.push(['Защита цели',`КС ${labels[s.defense]??'указанной защиты'}`]);
 if(category==='hardware')rows.push(['Аппаратные слоты',String(h.slotCost??f.hardwareSlots??1)]);
 if(category==='blackIce')rows.push(['Программные слоты',String(p.slots??s.slotCost??1)],['Потоки',String(s.threadCost??1)],['Поправка к обнаружению',signed(p.detection)],['Поправка к скорости',signed(p.speed)],['Поправка к атаке',signed(p.attack)]);
 if(category==='cyberdecks')rows.push(['Программные слоты',String(d.programSlots??d.slots??0)],['Аппаратные слоты',String(d.hardwareSlots??0)],['Универсальные слоты',String(d.universalSlots??0)],['Потоки',String(d.threads??0)],['Дальность',`${Number(d.range??30)} футов`],['Бонус к Компьютерам',signed(d.bonus)],['Предел Перегрева',String(d.overheatMax??3)]);
 const max=Number(p.integrity??s.integrity??h.integrity??d.integrity??f.integrity??document?.system?.hp?.max??4);
 const current=Math.max(0,Math.min(max,Number(f.integrityCurrent??max)));
 if(max>0)rows.push(['Целостность',`${current}/${max}`]);
 const defense=p.defense??(category==='quickhacks'?s.programDefense:s.defense)??h.defense??d.defense??f.defense??0;
 rows.push(['Поправка к защите',signed(defense)]);
 const freq=category==='blackIce'?p.frequency??s.frequency:s.frequency;
 if(freq)rows.push(['Частота',freq.replace(/\.$/,'')]);
 if(f.economy){const price=f.economy.grantedFree?'часть Интерфейса; отдельно не покупается':`${Number(f.economy.priceEddies??0).toLocaleString('ru-RU')} €$`;rows.push(['Цена',price]);}
 const repair=repairDcByLevel(level);rows.push(['Ремонт',`10 минут; Компьютеры, КС ${repair.dc} без уровня`]);
 return rows;
}

export function composeItemDescription(document,layout=document?.flags?.[FLAG]?.descriptionLayout){
 if(!layout)return String(document?.system?.description?.value??'');
 const parameters=descriptionParameters(document).map(([key,value])=>`<tr><th scope="row">${escape(key)}</th><td>${escape(value)}</td></tr>`).join('');
 const section=(name,body,cls)=>`<section class="net-description-section ${cls}"><h2>${name}</h2>${body}</section>`;
 return `<div class="net-item-description" data-net-description-version="${DESCRIPTION_VERSION}"><p class="net-item-summary">${escape(layout.summary)}</p>${section('Параметры',`<table class="net-description-parameters"><tbody>${parameters}</tbody></table>`,'net-item-parameters')}${section('Применение',layout.useHtml,'net-item-use')}${section('Результат',layout.resultHtml,'net-item-result')}${section('Ограничения',layout.limitsHtml,'net-item-limits')}</div>`;
}

export function isStandardStructuredDescription(document){
 const f=document?.flags?.[FLAG]??{},text=String(document?.system?.description?.value??'');
 return Boolean(f.descriptionLayout&&f.descriptionFingerprint===descriptionFingerprint(text));
}

export function renderItemDescription(document){
 return isStandardStructuredDescription(document)?composeItemDescription(document):String(document?.system?.description?.value??'');
}

export function chatDescriptionWithoutParameters(html){
 const source=String(html??'');
 const template=globalThis.document?.createElement?.('template');
 if(template){
  template.innerHTML=source;
  const parameters=template.content.querySelectorAll('.net-item-parameters');
  if(!parameters.length)return source;
  parameters.forEach(node=>node.remove());
  return template.innerHTML.trim();
 }
 // Standard parameter sections contain a table and no nested sections.
 return source.replace(/<section\b[^>]*class=(["'])[^"']*\bnet-item-parameters\b[^"']*\1[^>]*>[\s\S]*?<\/section>\s*/gi,'').trim();
}

export function descriptionRefreshUpdate(source,changes){
 if(!isStandardStructuredDescription(source)||Object.hasOwn(changes,'system.description.value')||changes.system?.description)return null;
 const copy=structuredClone(source);
 function merge(target,data){for(const [key,value]of Object.entries(data)){
   const parts=key.split('.');if(parts.some(p=>['__proto__','prototype','constructor'].includes(p)))continue;
   let object=target;for(const part of parts.slice(0,-1))object=object[part]??={};const last=parts.at(-1);
   if(value&&typeof value==='object'&&!Array.isArray(value)){object[last]??={};merge(object[last],value);}else object[last]=value;
 }}
 merge(copy,changes);const html=composeItemDescription(copy);
 return html===source.system.description.value?null:{'system.description.value':html,[`flags.${FLAG}.descriptionFingerprint`]:descriptionFingerprint(html)};
}

export function controlDamageContext(element){
 const role=element?.dataset?.damageRole??(element?.dataset?.target==='self'?'feedback':'direct');
 return { role,attackCompatible:element?.dataset?.attackCompatible!=='false'&&role==='direct',
   self:element?.dataset?.target==='self',persistent:element?.dataset?.persistent==='true'||/продолж/i.test(element?.textContent??'') };
}
