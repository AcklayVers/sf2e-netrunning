import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const root=new URL('../',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('module.json',root),'utf8'));
const docs=manifest.packs.filter(p=>p.type==='Item').flatMap(p=>{try{return fs.readFileSync(new URL(p.path+'.db',root),'utf8').trim().split(/\r?\n/).map(JSON.parse);}catch{return [];}});
const get=slug=>docs.find(d=>d.flags?.['sf2e-netrunning']?.slug===slug);
const prose=doc=>doc.system.description.value.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
test('all 118 item descriptions have one standard structure and retain their native inline checks',()=>{
 const edited=docs.filter(d=>d.flags?.['sf2e-netrunning']?.descriptionLayout);assert.equal(edited.length,118);
 for(const doc of edited){for(const title of ['Параметры','Применение','Результат','Ограничения'])assert.equal((doc.system.description.value.match(new RegExp('>'+title+'<','g'))??[]).length,1,doc.name);assert.doesNotMatch(prose(doc),/Лоровая основа|Механика SF2e|ConditionManager|Rule Elements|управляемый эффект|Attacker Anti/);}
});
test('Flak Eraser and Shield keep mechanics that originally shared their type and slot paragraph',()=>{
 assert.match(prose(get('program-flak')),/\+2 обстоятельственный бонус к КС Компьютеров/);
 assert.match(prose(get('program-eraser')),/\+2 обстоятельственный бонус к Плащу/);
 assert.match(prose(get('program-shield')),/Реакцией отмените урон/);
});
test('feedback secondary and timed condition controls carry explicit gameplay context',()=>{
 const sonic=get('quickhack-sonic-shock').system.description.value;
 assert.match(sonic,/data-target="self"/);assert.match(sonic,/data-attack-compatible="false"/);assert.match(sonic,/data-duration-value="60"/);
 assert.match(get('quickhack-blackwall-breach').system.description.value,/data-damage-role="secondary"/);
});
test('mixed technical paragraphs keep no-stacking and adjacent unrelated deadlines never become timers',()=>{
 assert.match(prose(get('program-speedy-gonzalvez')),/Бонусы нескольких копий не складываются/);
 for(const slug of ['quickhack-short-circuit','black-ice-queue-breaker'])assert.doesNotMatch(get(slug).system.description.value,/data-duration-unit/);
 assert.match(get('black-ice-proxy-hunter').system.description.value,/data-condition-scope="network"/);
 assert.match(get('black-ice-memory-leech').system.description.value,/data-resource-target="target"/);
 assert.match(get('black-ice-rabid-seed').system.description.value,/data-resource-target="owner"/);
});
