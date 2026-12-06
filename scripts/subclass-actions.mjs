import {
  actorHasNetrunnerCapability, isNetrunnerSubclassActor,
  isTechnologicalNetrunningTarget, netrunnerModuleFlags, netrunnerSlug,
} from './netrunning-subclasses.mjs';

const FLAG = 'sf2e-netrunning';
const OFF_GUARD = 'Compendium.sf2e.conditions.Item.AJh5ex99aV6VTggg';
const STRATAGEM = 'Compendium.pf2e-anachronism.feat-effects.Item.XQpTyjXFYYNexyOk';
const clone = value => structuredClone(value);
const items = actor => Array.from(actor?.items ?? []);
const api = () => globalThis.game?.modules?.get(FLAG)?.api;
const state = actor => actor?.getFlag?.(FLAG, 'subclassActionUses') ?? netrunnerModuleFlags(actor).subclassActionUses ?? {};
const roundKey = () => globalThis.game?.combat?.started ? `${game.combat.id}:${game.combat.round}` : null;
const worldTime = () => Number(globalThis.game?.time?.worldTime ?? 0);

export const SUBCLASS_ACTIONS = Object.freeze({
  'digital-feint': { name: 'Цифровой финт', requires: ['digital-feint'], perRound: true, cost: '1 действие' },
  'defensive-reaction-glitch': { name: 'Сбой защитной реакции', requires: ['defensive-reaction-glitch'], perRound: true, cost: 'свободное действие' },
  'ghost-response': { name: 'Призрачный отклик', requires: ['ghost-response'], seconds: 600, cost: 'реакция' },
  'protocol-defense': { name: 'Протокольная защита', requires: ['digital-methodology-dedication'], cost: 'реакция' },
  'digital-stratagem': { name: 'Придумать стратагему', requires: ['digital-stratagem'], perRound: true, cost: '1 действие либо штатное свободное действие' },
  'identify-digital-target': { name: 'Отметить успешное изучение цели', requires: ['payload-analysis', 'digital-methodology-dedication'], cost: 'отметка после успешной проверки' },
  'counter-analysis': { name: 'Контрразбор', requires: ['counter-analysis'], seconds: 600, cost: 'реакция' },
  'setup-channel': { name: 'Завести канал', requires: ['setup-channel'], seconds: 600, cost: '1 действие' },
  'enhanced-network-exploit': { name: 'Улучшенный сетевой эксплойт', requires: ['enhanced-network-exploit'], perRound: true, cost: 'свободное действие после подходящего критического попадания' },
  'hardware-breach': { name: 'Аппаратный пролом', requires: ['hardware-breach'], perRound: true, cost: 'после подходящего Удара' },
  'counter-exploit': { name: 'Встречный эксплойт', requires: ['counter-exploit'], seconds: 600, cost: 'реакция' },
  'network-review': { name: 'Сетевой разбор', requires: ['network-coordinator'], perRound: true, cost: '1 или 2 действия' },
  'proxy-support': { name: 'Прокси поддержки', requires: ['proxy-support'], cost: 'подготовка 1 действие; Помощь — реакция' },
  'network-regroup': { name: 'Сетевая перегруппировка', requires: ['network-regroup'], seconds: 600, cost: 'после успешного Лидерства на примере; реакции союзников' },
});

export function subclassActionAvailability(actor, slug, { worldTime: now = 0, roundKey: key = null } = {}) {
  const spec = SUBCLASS_ACTIONS[slug];
  if (!spec || !spec.requires.some(s => actorHasNetrunnerCapability(actor, s))) return { available: false, reason: 'У персонажа нет этой способности.' };
  const last = state(actor)[slug];
  if (spec.perRound && key && last?.roundKey === key) return { available: false, reason: 'Способность уже использована в этом раунде.' };
  if (spec.seconds && Number.isFinite(last?.worldTime) && now - last.worldTime < spec.seconds) return { available: false, reason: 'Не прошло 10 минут игрового времени.' };
  return { available: true, reason: '' };
}

export function extendDigitalStratagem(source) {
  const result = clone(source);
  if (result.type !== 'effect' || result.system?.slug !== 'effect-devise-a-stratagem') return result;
  const rules = result.system.rules ??= [];
  if (!rules.some(r => r.key === 'SubstituteRoll' && r.selector === 'computers' && r.slug === 'devise-a-stratagem')) {
    rules.push({ key: 'SubstituteRoll', selector: 'computers', slug: 'devise-a-stratagem',
      label: 'Цифровая стратагема', value: '@item.badge.value', required: true, removeAfterRoll: 'if-enabled',
      predicate: ['netrunning:check:network-attack', 'devise-a-stratagem:attack', 'target:mark:devise-a-stratagem'],
    });
  }
  return result;
}

export function digitalStratagemState(actor, targetTokenUuid) {
  if (!actorHasNetrunnerCapability(actor, 'digital-stratagem') || !targetTokenUuid) return null;
  const effect = items(actor).find(item => item.type === 'effect' && !item.isExpired && item.system?.slug === 'effect-devise-a-stratagem' &&
    item.system.rules?.some(r => r.key === 'TokenMark' && r.slug === 'devise-a-stratagem' && r.uuid === targetTokenUuid));
  if (!effect) return null;
  const options = new Set(actor.getRollOptions?.(['all', 'computers']) ?? []);
  const mode = options.has('devise-a-stratagem:skill') ? 'skill' : options.has('devise-a-stratagem:defensive') ? 'defensive' : 'attack';
  return { effectId: effect.id ?? effect._id, mode, die: Number(effect.system.badge?.value), targetTokenUuid };
}

export function digitalFeintEffect({ targetTokenUuid, degree, worldTime: time = 0, initiative = null }) {
  if (![2, 3].includes(degree) || !targetTokenUuid) return null;
  return { name: 'Эффект: Цифровой финт', type: 'effect', img: 'icons/svg/eye.svg',
    system: { slug: 'effect-netrunner-digital-feint', description: { value: '<p>Выбранная цель застигнута врасплох только относительно ваших атак. При обычном успехе снимите эффект после следующей атаки; при критическом — в конце следующего хода.</p>' },
      duration: { value: degree === 3 ? 1 : 0, unit: 'rounds', expiry: 'turn-end', sustained: false },
      start: { value: time, initiative }, tokenIcon: { show: true }, traits: { value: [] },
      rules: [{ key: 'TokenMark', slug: 'netrunner-digital-feint', uuid: targetTokenUuid },
        { key: 'EphemeralEffect', selectors: ['attack-roll', 'strike-damage', 'netrunning-damage'],
          predicate: ['target:mark:netrunner-digital-feint'], uuid: OFF_GUARD }],
    }, flags: { [FLAG]: { slug: 'effect-netrunner-digital-feint', category: 'subclass-effects', oneAttack: degree === 2, targetTokenUuid } },
  };
}

export function subclassTargetRollOptions(actor, targetTokenUuid) {
  const marks = actor?.synthetics?.tokenMarks?.get?.(targetTokenUuid) ?? [];
  const result = marks.map(mark => `target:mark:${mark}`);
  const feint = items(actor).some(item => item.type === 'effect' && !item.isExpired &&
    netrunnerModuleFlags(item).slug === 'effect-netrunner-digital-feint' && netrunnerModuleFlags(item).targetTokenUuid === targetTokenUuid);
  if (feint) result.push('target:condition:off-guard');
  return result;
}

function selected() {
  const targets = Array.from(game.user?.targets ?? []).filter(t => t.actor);
  if (targets.length !== 1) throw Error('Выберите ровно одну цель.');
  return targets[0];
}

async function spend(actor, slug) {
  await actor.setFlag(FLAG, 'subclassActionUses', { ...state(actor), [slug]: { worldTime: worldTime(), roundKey: roundKey() } });
}

function speakerActor(element = null) {
  if (api()?.actorFromContext) return api().actorFromContext(element);
  const id = element?.closest?.('[data-actor-id]')?.dataset?.actorId;
  return game.actors.get(id) ?? canvas?.tokens?.controlled?.[0]?.actor ?? game.user.character ?? null;
}

async function card(actor, title, text) {
  return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="sf2e-netrunning-card" data-actor-id="${actor.id}" data-actor-uuid="${foundry.utils.escapeHTML(actor.uuid ?? '')}"><h3>${foundry.utils.escapeHTML(title)}</h3>${text}</div>`,
  });
}

async function rollAbilityCheck(actor, defense, label, extra = []) {
  if (!api()?.rollComputersCheck) throw Error('Проверки подклассов недоступны. Обновите полный модуль и перезапустите мир.');
  let result = null;
  const rolled = await api().rollComputersCheck(actor, { defense, label, rollOptions: extra,
    callback: (roll, outcome, message, context) => { result = { roll, outcome, message, context }; },
  });
  return rolled ? (result ?? { roll: rolled, context: {} }) : null;
}

function degree(result) {
  const raw = result?.roll?.options?.degreeOfSuccess;
  if (Number.isInteger(raw)) return raw;
  const named = { criticalFailure: 0, failure: 1, success: 2, criticalSuccess: 3 }[result?.outcome];
  if (Number.isInteger(named)) return named;
  const total = Number(result?.roll?.total ?? result?.roll?.rolls?.[0]?.total), dc = Number(result?.context?.dc?.value);
  if (!Number.isFinite(total) || !Number.isFinite(dc)) return null;
  let value = total >= dc + 10 ? 3 : total >= dc ? 2 : total <= dc - 10 ? 0 : 1;
  const die = result.roll?.dice?.find(d => d.faces === 20)?.total;
  if (die === 20) value++; if (die === 1) value--;
  return Math.max(0, Math.min(3, value));
}

async function originalAbility(actor, slug, fallbackUuid) {
  const system = game.sf2e ?? game.pf2e;
  const native = system?.actions?.get?.(slug);
  if (native?.use) return native.use({ actors: [actor] });
  const callable = system?.actions?.[slug];
  if (typeof callable === 'function') return callable({ actors: [actor] });
  const item = items(actor).find(i => i.system?.slug === slug) ?? (fallbackUuid ? await fromUuid(fallbackUuid) : null);
  if (slug === 'aim' && item?.system?.selfEffect?.uuid) {
    const target = selected();
    const template = await fromUuid(item.system.selfEffect.uuid);
    if (!template) throw Error('Не найден штатный эффект Прицеливания.');
    const source = template.toObject(); delete source._id; delete source._stats;
    source.name = 'Эффект: Прицеливание';
    for (const rule of source.system.rules ?? []) if (rule.key === 'TokenMark' && rule.slug === 'aim') rule.uuid = target.document.uuid;
    const old = items(actor).filter(i => i.type === 'effect' && i.system?.slug === template.system.slug);
    if (old.length) await actor.deleteEmbeddedDocuments('Item', old.map(i => i.id));
    return actor.createEmbeddedDocuments('Item', [source]);
  }
  if (item?.toMessage) return item.toMessage();
  throw Error('Штатное действие недоступно. Выполните его с листа персонажа.');
}

async function createDigitalPrediction(actor) {
  const target = selected();
  const Dialog = foundry.applications.api.DialogV2;
  const answer = await Dialog.input({ window: { title: 'Придумать стратагему' },
    content: '<p>Выберите режим до применения предсказанного броска.</p><select name="mode"><option value="attack">Атакующая стратагема</option><option value="skill">Стратагема навыка</option></select>',
    ok: { label: 'Придумать стратагему', callback: (_event, button) => ({ mode: button.form.elements.namedItem('mode').value }) }, rejectClose: false,
  });
  if (!answer) return false;
  const template = await fromUuid(STRATAGEM);
  if (!template) throw Error('Для стратагемы нужен включённый Pathfinder Anachronism с классом сыщика.');
  const source = extendDigitalStratagem(template.toObject());
  delete source._id; delete source._stats;
  source.name = 'Эффект: Придумать стратагему';
  for (const rule of source.system.rules) {
    if (rule.key === 'TokenMark') rule.uuid = target.document.uuid;
    if (rule.key === 'RollOption' && rule.option === 'devise-a-stratagem') rule.selection = answer.mode === 'skill' ? 'skill' : 'attack';
  }
  const old = items(actor).filter(i => i.system?.slug === 'effect-devise-a-stratagem');
  if (old.length) await actor.deleteEmbeddedDocuments('Item', old.map(i => i.id));
  await actor.createEmbeddedDocuments('Item', [source]);
  return true;
}

async function applyDigitalFeint(actor) {
  const target = selected();
  if (!isTechnologicalNetrunningTarget(target.actor)) throw Error('Для цифрового финта нужна допустимая технологическая цель.');
  const immunity = netrunnerModuleFlags(actor).feintImmunities?.[target.actor.uuid];
  if (Number.isFinite(immunity) && immunity > worldTime()) throw Error('Цель ещё невосприимчива к вашему цифровому финту.');
  const result = await rollAbilityCheck(actor, 'perception', 'Цифровой финт', ['netrunning:check:digital-feint']);
  if (!result) return false;
  const outcome = degree(result);
  const effect = digitalFeintEffect({ targetTokenUuid: target.document.uuid, degree: outcome, worldTime: worldTime(), initiative: game.combat?.combatant?.initiative ?? null });
  if (effect) {
    const old = items(actor).filter(i => netrunnerSlug(i) === 'effect-netrunner-digital-feint');
    if (old.length) await actor.deleteEmbeddedDocuments('Item', old.map(i => i.id));
    await actor.createEmbeddedDocuments('Item', [effect]);
  } else if (outcome === 0) {
    await actor.setFlag(FLAG, 'feintImmunities', { ...netrunnerModuleFlags(actor).feintImmunities, [target.actor.uuid]: worldTime() + 600 });
  }
  await card(actor, 'Цифровой финт', `<p>Результат: ${['критический провал', 'провал', 'успех', 'критический успех'][outcome] ?? 'определите степень успеха по проверке'}.</p>${outcome === 2 ? '<p>Цель застигнута врасплох для вашей следующей атаки. После неё снимите эффект финта.</p>' : ''}`);
  return true;
}

async function markKnowledge(actor) {
  const target = selected();
  if (!isTechnologicalNetrunningTarget(target.actor)) throw Error('Выберите изученную технологическую цель.');
  const confirmed = await foundry.applications.api.DialogV2.confirm({ window: { title: 'Изученная цель' }, content: '<p>Отметить, что вы уже успешно Вспомнили информацию о цели с помощью Компьютеров? Эта отметка не выполняет проверку и не заменяет решение мастера.</p>', rejectClose: false });
  if (!confirmed) return false;
  await actor.setFlag(FLAG, 'identifiedTargets', { ...netrunnerModuleFlags(actor).identifiedTargets,
    [target.actor.uuid]: { sceneId: canvas?.scene?.id ?? null, worldTime: worldTime() },
  });
  return true;
}

async function protocolDefense(actor) {
  const resistance = 2 + Math.ceil(Number(actor.level ?? actor.system?.details?.level?.value ?? 1) / 2);
  await card(actor, 'Протокольная защита — реакция', `<p>Примените сопротивление <strong>${resistance}</strong> только к вызвавшему реакцию сетевому эффекту известной вам технологической цели. Если есть иное применимое сопротивление, используйте большее.</p><p>Учитывается при применении урона; это не общее постоянное сопротивление ментальному или электрическому урону.</p>`);
  return true;
}

async function brief(actor, slug) {
  const owned = items(actor).find(i => netrunnerModuleFlags(i).runtimeAction === slug || netrunnerSlug(i) === slug);
  if (!owned) throw Error('Способность не найдена у персонажа.');
  await card(actor, SUBCLASS_ACTIONS[slug]?.name ?? owned.name, `<p><strong>Затраты:</strong> ${SUBCLASS_ACTIONS[slug]?.cost ?? 'по описанию'}.</p>${owned.system.description.value.replace(/<button\b[^>]*>[\s\S]*?<\/button>/g, '')}<p><em>Выполните перечисленные в правиле ситуативные решения на листе и поле боя; дополнительных действий автоматически не выдаётся.</em></p>`);
  return true;
}

async function runAbility(actor, slug) {
  if (slug === 'digital-feint') return applyDigitalFeint(actor);
  if (slug === 'digital-stratagem') return createDigitalPrediction(actor);
  if (slug === 'identify-digital-target') return markKnowledge(actor);
  if (slug === 'protocol-defense') return protocolDefense(actor);
  if (slug === 'ghost-response') return Boolean(await api().rollCloakCheck(actor));
  if (slug === 'proxy-support') {
    await card(actor, 'Прокси поддержки', '<p>Подготовка Помощи занимает действие, а сама Помощь — реакцию. Следующий бросок Компьютеров используется по штатным правилам Помощи.</p>');
    return Boolean(await rollAbilityCheck(actor, null, 'Прокси поддержки — Помощь', ['action:aid']));
  }
  if (slug === 'setup-channel') {
    selected();
    const result = await rollAbilityCheck(actor, 'will', 'Завести канал — Подключиться', ['netrunning:check:connect']);
    if (!result) return false;
    await originalAbility(actor, 'aim', 'Compendium.sf2e.actions.Item.sLikawnrJJzHMYeC');
    await card(actor, 'Завести канал', '<p>Подключение и Прицеливание входят в одно действие. Все степени результата подключения сохраняются: обычный провал подключает с обнаружением вторжения. Примените Прицеливание по обычным правилам.</p>');
    return true;
  }
  if (slug === 'counter-exploit') return Boolean(await originalAbility(actor, 'sabotage', 'Compendium.sf2e.actions.Item.qbyer2woEdGXZzoR'));
  return brief(actor, slug);
}

const activeUses = new WeakMap();
export async function useSubclassAbility(slug, actor = null) {
  actor ??= speakerActor();
  if (!actor?.isOwner) return ui.notifications.warn('Выберите своего персонажа.');
  if (activeUses.get(actor)) return ui.notifications.warn('Дождитесь завершения текущего действия подкласса.');
  const availability = subclassActionAvailability(actor, slug, { worldTime: worldTime(), roundKey: roundKey() });
  if (!availability.available) return ui.notifications.warn(availability.reason);
  activeUses.set(actor, true);
  try {
    const applied = await runAbility(actor, slug);
    if (applied) await spend(actor, slug);
    return applied;
  } catch (error) { ui.notifications.warn(error.message); return false; }
  finally { activeUses.delete(actor); }
}

export async function openNetrunnerSubclasses(actor = null) {
  actor ??= speakerActor();
  const options = Object.entries(SUBCLASS_ACTIONS).filter(([, spec]) => spec.requires.some(s => actorHasNetrunnerCapability(actor, s)))
    .map(([slug, spec]) => `<option value="${slug}">${foundry.utils.escapeHTML(spec.name)} — ${spec.cost}</option>`).join('');
  const answer = await foundry.applications.api.DialogV2.input({ window: { title: 'Подклассы нетраннера' },
    content: `<p>${actor ? foundry.utils.escapeHTML(actor.name) : 'Персонаж не выбран'}</p><select name="ability"><option value="rules">Полные правила четырёх подклассов</option>${options}</select><p>Персонажи плута и сыщика для SF2e доступны через включённый Pathfinder Anachronism. Специализацию выбирайте в обычном списке класса.</p>`,
    ok: { label: 'Открыть', callback: (_event, button) => ({ ability: button.form.elements.namedItem('ability').value }) }, rejectClose: false,
  });
  if (!answer) return;
  if (answer.ability === 'rules') {
    const pack = game.packs.get(`${FLAG}.netrunner-journals-v4`);
    const index = await pack.getIndex();
    const entry = index.find(i => i.name === 'Подклассы нетраннера — полные правила');
    if (entry) (await pack.getDocument(entry._id)).sheet.render(true);
    return;
  }
  return useSubclassAbility(answer.ability, actor);
}

async function repairStratagemEffects(actor) {
  if (!actor?.isOwner || !actorHasNetrunnerCapability(actor, 'digital-stratagem')) return;
  for (const effect of items(actor).filter(i => i.type === 'effect' && i.system.slug === 'effect-devise-a-stratagem')) {
    const extended = extendDigitalStratagem(effect.toObject());
    if (JSON.stringify(effect.system.rules) !== JSON.stringify(extended.system.rules)) await effect.update({ 'system.rules': extended.system.rules });
  }
}

if (globalThis.Hooks) {
  Hooks.once('setup', () => { Object.assign(api(), { openNetrunnerSubclasses, useSubclassAbility, digitalStratagemState }); });
  Hooks.once('ready', async () => {
    for (const actor of game.actors ?? []) await repairStratagemEffects(actor);
    document.addEventListener('click', async event => {
      const control = event.target?.closest?.('.sf2e-net-subclass');
      if (!control) return;
      event.preventDefault(); event.stopImmediatePropagation();
      const actor = speakerActor(control);
      if (control.dataset.netSubclass === 'open') await openNetrunnerSubclasses(actor);
      else await useSubclassAbility(control.dataset.netSubclass, actor);
    }, { capture: true });
  });
  Hooks.on('preCreateItem', (item) => {
    if (item.type === 'effect' && item.system?.slug === 'effect-devise-a-stratagem' && actorHasNetrunnerCapability(item.actor, 'digital-stratagem')) {
      item.updateSource({ 'system.rules': extendDigitalStratagem(item.toObject()).system.rules });
    }
  });
  Hooks.on('createItem', item => { if (netrunnerSlug(item) === 'digital-stratagem') return repairStratagemEffects(item.actor); });
}
