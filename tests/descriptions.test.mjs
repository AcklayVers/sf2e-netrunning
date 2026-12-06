import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const descriptions=await import('../scripts/item-descriptions.mjs').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;});
const migration=await import('../scripts/description-migration.mjs').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return {};throw e;});
const FLAG='sf2e-netrunning';
const root=new URL('../',import.meta.url);
const legacy=name=>fs.readFileSync(new URL('packs/'+name,root),'utf8').trim().split(/\r?\n/).map(JSON.parse);
const sword=legacy('netrunner-programs-v2-31542.db').find(d=>d.flags[FLAG].slug==='program-sword');
const deck=legacy('netrunner-cyberdecks-v2-31543.db').find(d=>d.flags[FLAG].slug==='deck-standard');
const ice=legacy('netrunner-black-ice-v2-31542.db')[0];

test('parameters use current owned statistics and identify ICE numbers as adjustments to a base',()=>{
 const d=structuredClone(ice);d.flags[FLAG].integrityCurrent=1;
 const rows=descriptions.descriptionParameters?.(d);
 assert.ok(Array.isArray(rows));
 assert.ok(rows.some(([name])=>name==='Поправка к атаке'));
 assert.ok(rows.some(([name,value])=>name==='Целостность'&&value.startsWith('1/')));
 assert.equal(rows.filter(([name])=>name==='Уровень').length,1);
});

test('legacy migration updates only standard descriptions and retains customized statistics artwork name and rules',()=>{
 const source=structuredClone(sword);source.name='Мой клинок';source.img='worlds/custom.webp';source.flags[FLAG].software.slotCost=3;
 const before=structuredClone(source),patch=migration.descriptionMigrationUpdate?.(source);
 assert.ok(patch?.['system.description.value']);
 assert.deepEqual(source,before);
 assert.ok(patch['system.description.value'].includes('Программные слоты'));
 assert.ok(!Object.keys(patch).some(k=>/img|\.rules|\.price|\.software/.test(k)));
 source.system.description.value='<p>Мои собственные правила.</p>';
 assert.equal(migration.descriptionMigrationUpdate(source),null);
});

test('migrated descriptions render modified deck range and never overwrite a later personal edit',()=>{
 const source=structuredClone(deck);source.flags[FLAG].deck.range=75;
 const patch=migration.descriptionMigrationUpdate?.(source);assert.ok(patch);
 source.system.description.value=patch['system.description.value'];
 source.flags[FLAG].descriptionLayout=patch[`flags.${FLAG}.descriptionLayout`];
 source.flags[FLAG].descriptionFingerprint=patch[`flags.${FLAG}.descriptionFingerprint`];
 assert.ok(descriptions.renderItemDescription(source).includes('75 футов'));
 assert.equal(migration.descriptionMigrationUpdate(source),null);
 source.flags[FLAG].deck.range=95;
 assert.ok(descriptions.renderItemDescription(source).includes('95 футов'));
 source.system.description.value='<p>Личная доработка деки.</p>';
 assert.equal(descriptions.renderItemDescription(source),source.system.description.value);
});

test('unknown items and actor/token documents are outside the description migration',()=>{
 assert.equal(migration.descriptionMigrationUpdate?.({...ice,type:'npc',items:[],prototypeToken:{}}),null);
 assert.equal(migration.descriptionMigrationUpdate?.({type:'equipment',system:{description:{value:'Мой предмет'}}}),null);
 const withoutMetadata=structuredClone(sword);delete withoutMetadata.flags[FLAG];withoutMetadata._stats={compendiumSource:'Compendium.sf2e-netrunning.netrunner-programs-v2.Item.'+sword._id};
 assert.equal(migration.descriptionMigrationUpdate(withoutMetadata),null);
});

test('catalog descriptions retain inline checks and separate requirements from results without technical boilerplate',()=>{
 const patch=migration.descriptionMigrationUpdate?.(sword);assert.ok(patch);
 const html=patch['system.description.value'];
 for(const title of ['Параметры','Применение','Результат','Ограничения'])assert.ok(html.includes(title));
 assert.match(html,/@Check\[computers\]/);
 assert.doesNotMatch(html,/Лоровая основа|Rule Elements|ConditionManager|управляемый эффект|Attacker Anti/);
});

test('editing an owned statistic refreshes the stored standard description while explicit prose edits remain intact',()=>{
 const source=structuredClone(deck),patch=migration.descriptionMigrationUpdate(source);
 source.system.description.value=patch['system.description.value'];source.flags[FLAG].descriptionLayout=patch[`flags.${FLAG}.descriptionLayout`];source.flags[FLAG].descriptionFingerprint=patch[`flags.${FLAG}.descriptionFingerprint`];
 const changes={'flags.sf2e-netrunning.deck.range':88};
 const update=descriptions.descriptionRefreshUpdate?.(source,changes);
 assert.ok(update?.['system.description.value'].includes('88 футов'));
 assert.equal(descriptions.descriptionRefreshUpdate(source,{'system.description.value':'<p>Мои правки</p>'}),null);
});
