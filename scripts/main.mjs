import { createRunner, distance, select as runnerSelect } from './runner-engine.mjs';
import { consoleHtml, bindConsole } from './runner-console.mjs';
import * as rules from './runner-rules.mjs';
import {
  builderTypeSupportsDegreeResults,
  computeInterfaceScaleMetrics,
  localizeNetrunningSystemTerms,
  normalizeNetrunningItemDescription,
  normalizeActionPresets,
  normalizeCloakValue,
  repairDcByLevel,
  resolveNetrunningBuilderType,
  selectHighestScanDefense,
  normalizeMultiDeckState,
  connectDeckState,
  disconnectDeckState,
  switchCurrentDeckState,
  updateDeckRuntimeState,
  deleteExistingDocumentIds,
  parseCyberdeckRange,
} from './netrunning-core.mjs';
import {
  augmentNetrunningDamage,
  netrunningDamageOptions,
  netrunningDamageSelectors,
  evaluateNetrunningDamage,
} from './netrunning-damage.mjs';
import {
  canonicalNetrunnerCapability,
  netrunnerFeatCategory,
  controlsSubclassPrecision,
  withPrecisionBudget,
  withPrecisionFormula,
} from './netrunning-subclasses.mjs';
import { remapQuickhackReferences, planQuickhackCompileAction, compiledQuickhackFlagPatch, selectCompiledQuickhackCards } from './virtual-quickhacks.mjs';
import { digitalStratagemState, subclassTargetRollOptions } from './subclass-actions.mjs';
import { renderItemDescription, isStandardStructuredDescription, controlDamageContext, isManagedDescriptionItem, networkTargetOptions, chatDescriptionWithoutParameters } from './item-descriptions.mjs';
import { conditionDuration, durationFromControl, combatForCondition, networkOnlyConditionSource } from './condition-duration.mjs';
import { selectSecondaryDamageTarget, selectResourceRecipient } from './recipient-context.mjs';
import {
  networkAttackDamagePlan,
  networkAttackMapPenalty,
} from './netrunning-actions.mjs';

const MODULE_ID = "sf2e-netrunning";
const VERSION = "3.17.1";
const BLACK_ICE_ACTOR_ARTWORK = Object.freeze({"black-ice-asp":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-asp.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/black-ice-asp.webp"},"black-ice-blackwall-harrower":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-blackwall-harrower.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/2070/black-ice-blackwall-harrower.webp"},"black-ice-blackwall-sentinel":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-blackwall-sentinel.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/2070/black-ice-blackwall-sentinel.webp"},"black-ice-dragon":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-dragon.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/black-ice-dragon.webp"},"black-ice-giant":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-giant.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/black-ice-giant.webp"},"black-ice-hellhound":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-hellhound.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/black-ice-hellhound.webp"},"black-ice-killer":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-killer.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/black-ice-killer.webp"},"black-ice-kraken":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-kraken.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/black-ice-kraken.webp"},"black-ice-liche":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-liche.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/black-ice-liche.webp"},"black-ice-memory-leech":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-memory-leech.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/2070/black-ice-memory-leech.webp"},"black-ice-overclock-hound":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-overclock-hound.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/2070/black-ice-overclock-hound.webp"},"black-ice-proxy-hunter":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-proxy-hunter.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/2070/black-ice-proxy-hunter.webp"},"black-ice-queue-breaker":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-queue-breaker.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/2070/black-ice-queue-breaker.webp"},"black-ice-rabid-seed":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-rabid-seed.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/2070/black-ice-rabid-seed.webp"},"black-ice-rabid-swarm":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-rabid-swarm.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/2070/black-ice-rabid-swarm.webp"},"black-ice-raven":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-raven.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/black-ice-raven.webp"},"black-ice-sabertooth":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-sabertooth.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/black-ice-sabertooth.webp"},"black-ice-scorpion":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-scorpion.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/black-ice-scorpion.webp"},"black-ice-skunk":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-skunk.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/black-ice-skunk.webp"},"black-ice-wisp":{"icon":"modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-wisp.webp","actor":"modules/sf2e-netrunning/assets/tokens/digital-actors/black-ice-wisp.webp"}});
const ACTOR_MIGRATION_VERSION = "3.15.42";
const VIRTUAL_QUICKHACK_MIGRATION = "3.15.44";
const FLAG = MODULE_ID;
const OFFICIAL_SF2E_CONDITION_UUIDS = Object.freeze({
  clumsy: "Compendium.sf2e.conditions.Item.i3OJZU2nk64Df3xm",
  deafened: "Compendium.sf2e.conditions.Item.9PR9y0bi4JPKnHPR",
  glitching: "Compendium.sf2e.conditions.Item.6A2QDy8wRGCVQsSd",
  immobilized: "Compendium.sf2e.conditions.Item.eIcWbB5o3pP6OIMe",
  "off-guard": "Compendium.sf2e.conditions.Item.AJh5ex99aV6VTggg",
  prone: "Compendium.sf2e.conditions.Item.j91X7x0XSomq8d60",
  quickened: "Compendium.sf2e.conditions.Item.nlCjDvLMf2EkV2dl",
  slowed: "Compendium.sf2e.conditions.Item.xYTAsEpcJE1Ccni3",
  stunned: "Compendium.sf2e.conditions.Item.dfCMdR4wnpbYNTix",
  stupefied: "Compendium.sf2e.conditions.Item.e1XGnhKNSQIm5IXg",
  unconscious: "Compendium.sf2e.conditions.Item.fBnFDH2MTzgFijKf",
});
const RUSSIAN_SF2E_CONDITIONS = Object.freeze({
  clumsy: { name: "Неуклюжесть", valued: true },
  deafened: { name: "Глухота", valued: false },
  glitching: { name: "Сбоящий", valued: true },
  immobilized: { name: "Обездвижен", valued: false },
  "off-guard": { name: "Застигнут врасплох", valued: false },
  prone: { name: "Ничком", valued: false },
  quickened: { name: "Ускорен", valued: false },
  slowed: { name: "Замедлен", valued: true },
  stunned: { name: "Ошеломлён", valued: true },
  stupefied: { name: "Одурманен", valued: true },
  unconscious: { name: "Без сознания", valued: false },
});
const REQUIRED_CORE_BUILD = 361;
const VERIFIED_CORE_BUILD = 365;
const MIN_SYSTEM_VERSION = "1.6.0";
const VERIFIED_SYSTEM_VERSION = "1.6.1";
const JOURNAL_PACK = `${MODULE_ID}.netrunner-journals-v4`;
const DIGITAL_ACTOR_PACK = `${MODULE_ID}.netrunner-digital-actors-v1`;
const DIGITAL_ACTOR_2070_PACK = `${MODULE_ID}.netrunner-digital-actors-2070-v1`;
const ITEM_PACKS = [
  "netrunner-actions",
  "netrunner-quickhacks-v2",
  "netrunner-programs-v2",
  "netrunner-programs-2070-v1",
  "netrunner-black-ice-v2",
  "netrunner-black-ice-2070-v1",
  "netrunner-cyberdecks-v2",
  "netrunner-hardware-v2",
  "netrunner-implants-v2",
  "netrunner-effects",
  "netrunner-feats-v2",
  "netrunner-subclasses",
  "netrunner-subclass-feats",
  "netrunner-subclass-actions",
].map((name) => `${MODULE_ID}.${name}`);

const PUBLICATION = {
  license: "ORC",
  remaster: true,
  title: "Нетраннинг для Starfinder 2e (homebrew)",
};

const fu = foundry.utils;

async function deleteExistingActorItems(actor, ids, options = {}) {
  if (!actor?.deleteEmbeddedDocuments) return { removed: 0, skipped: Array.from(ids ?? []).length };
  return deleteExistingDocumentIds(ids, {
    exists: (id) => Boolean(actor.items?.get?.(id)),
    deleteOne: async (id) => {
      await actor.deleteEmbeddedDocuments("Item", [id], options);
    },
  });
}
const compendiumCache = new Map();
const SOCKET_CHANNEL = `module.${MODULE_ID}`;
const gmRelayPending = new Map();
const clickHandlerDocuments = new WeakSet();
let mainSocketHandlersInstalled = false;

function systemApi() {
  return game.sf2e ?? game.pf2e ?? null;
}

function currentCoreBuild() {
  return Number(game.release?.build ?? game.version?.split(".").at(-1) ?? 0);
}

function isSystemVersionSupported() {
  return !fu.isNewerVersion(MIN_SYSTEM_VERSION, game.system.version);
}

function environmentStatus() {
  const build = currentCoreBuild();
  const systemVersion = String(game.system?.version ?? "0");
  return {
    correctSystem: game.system?.id === "sf2e",
    coreSupported: build >= REQUIRED_CORE_BUILD && Number(game.release?.generation) === 14,
    coreVerified: build === VERIFIED_CORE_BUILD,
    systemSupported: game.system?.id === "sf2e" && isSystemVersionSupported(),
    systemVerified: systemVersion === VERIFIED_SYSTEM_VERSION,
    build,
    systemVersion,
  };
}

function assertEnvironment({ notify = true } = {}) {
  const status = environmentStatus();
  if (!status.correctSystem) {
    if (notify) ui.notifications.error("Нетраннинг предназначен только для системы Starfinder Second Edition (sf2e).");
    return false;
  }
  if (!status.coreSupported) {
    if (notify) ui.notifications.error(`Требуется Foundry VTT 14 build ${REQUIRED_CORE_BUILD} или новее. Обнаружен build ${status.build || "неизвестный"}.`);
    return false;
  }
  if (!status.systemSupported) {
    if (notify) ui.notifications.error(`Требуется Starfinder Second Edition ${MIN_SYSTEM_VERSION} или новее. Обнаружена версия ${status.systemVersion}.`);
    return false;
  }
  if (notify && (!status.coreVerified || !status.systemVerified)) {
    ui.notifications.warn(`Модуль проверен для Foundry 14.${VERIFIED_CORE_BUILD} и SF2e ${VERIFIED_SYSTEM_VERSION}. Текущая среда: Foundry 14.${status.build}, SF2e ${status.systemVersion}.`);
  }
  return true;
}

function activeRelayGm() {
  return game.users?.find?.((user) => user?.active && user?.isGM) ?? [...(game.users ?? [])].find((user) => user?.active && user?.isGM) ?? null;
}

function userOwnsActor(user, actor) {
  if (!user || !actor) return false;
  if (user.isGM) return true;
  const ownerLevel = globalThis.CONST?.DOCUMENT_OWNERSHIP_LEVELS?.OWNER ?? 3;
  return Boolean(actor.testUserPermission?.(user, ownerLevel));
}

async function upsertBlackIceActorForUser({ ownerActorId, itemId, requesterUserId, persistent = false } = {}) {
  const requester = game.users?.get?.(requesterUserId) ?? game.users?.find?.((user) => user.id === requesterUserId);
  const ownerActor = game.actors.get(ownerActorId);
  const item = ownerActor?.items?.get?.(itemId);
  if (!requester || !ownerActor || !item || moduleCategory(item) !== "blackIce") throw new Error("Некорректный запрос цифрового Actor Чёрного ЛЬДА.");
  if (!userOwnsActor(requester, ownerActor)) throw new Error("Пользователь не владеет персонажем-владельцем Чёрного ЛЬДА.");

  const source = summonedBlackIceActorSource(ownerActor, item);
  source.ownership = { default: 0, [requester.id]: 3 };
  if (persistent) {
    source.flags[FLAG].summonedBlackIce.persistentActor = true;
    source.flags[FLAG].summonedBlackIce.createdByBuilder = true;
    source.flags[FLAG].builderBlackIceActor = {
      ownerActorId: ownerActor.id,
      itemId: item.id,
      slug: moduleSlug(item),
      version: VERSION,
    };
  }

  let linked = summonedBlackIceActor(ownerActor, item);
  if (linked) {
    const procedureIds = linked.items
      .filter((owned) => owned.getFlag?.(FLAG, "summonedProcedure"))
      .map((owned) => owned.id);
    if (procedureIds.length) await deleteExistingActorItems(linked, procedureIds);
    const update = {
      name: source.name,
      img: source.img,
      system: source.system,
      prototypeToken: source.prototypeToken,
      ownership: { ...(linked.ownership ?? {}), [requester.id]: 3 },
      [`flags.${FLAG}.summonedBlackIce`]: source.flags[FLAG].summonedBlackIce,
    };
    if (persistent) update[`flags.${FLAG}.builderBlackIceActor`] = source.flags[FLAG].builderBlackIceActor;
    await linked.update(update);
    await linked.createEmbeddedDocuments("Item", source.items);
  } else {
    linked = await Actor.create(source, { renderSheet: false });
  }
  if (!linked) throw new Error("Не удалось создать цифрового Actor Чёрного ЛЬДА.");
  return { actorId: linked.id, actorUuid: linked.uuid, name: linked.name };
}

async function createBlackIceTokenForUser({ actorId, sceneId, x = 0, y = 0, requesterUserId } = {}) {
  const requester = game.users?.get?.(requesterUserId) ?? game.users?.find?.((user) => user.id === requesterUserId);
  const summoned = game.actors.get(actorId);
  const summonData = summoned?.getFlag?.(FLAG, "summonedBlackIce") ?? summoned?.flags?.[FLAG]?.summonedBlackIce;
  const ownerActor = game.actors.get(summonData?.ownerActorId);
  const scene = game.scenes.get?.(sceneId) ?? game.scenes.find?.((entry) => entry.id === sceneId);
  if (!requester || !summoned || !summonData || !ownerActor || !scene) throw new Error("Некорректный запрос токена Чёрного ЛЬДА.");
  if (!userOwnsActor(requester, ownerActor)) throw new Error("Пользователь не владеет персонажем-владельцем Чёрного ЛЬДА.");
  const existing = scene.tokens?.find?.((token) => token.actorId === summoned.id);
  if (existing) return { tokenId: existing.id, created: false };
  const tokenSource = summoned.getTokenDocument
    ? (await summoned.getTokenDocument({ x: Number(x), y: Number(y) })).toObject()
    : { actorId: summoned.id, actorLink: true, name: summoned.name, x: Number(x), y: Number(y), texture: { src: summoned.img } };
  tokenSource.x = Number(x); tokenSource.y = Number(y); tokenSource.actorId = summoned.id; tokenSource.actorLink = true;
  const [created] = await scene.createEmbeddedDocuments("Token", [tokenSource]);
  return { tokenId: created?.id ?? null, created: true };
}

async function dismissBlackIceTokensForUser({ actorId, requesterUserId } = {}) {
  const requester = game.users?.get?.(requesterUserId) ?? game.users?.find?.((user) => user.id === requesterUserId);
  const summoned = game.actors.get(actorId);
  const summonData = summoned?.getFlag?.(FLAG, "summonedBlackIce") ?? summoned?.flags?.[FLAG]?.summonedBlackIce;
  const ownerActor = game.actors.get(summonData?.ownerActorId);
  if (!requester || !summoned || !summonData || !ownerActor) throw new Error("Некорректный запрос отзыва Чёрного ЛЬДА.");
  if (!userOwnsActor(requester, ownerActor)) throw new Error("Пользователь не владеет персонажем-владельцем Чёрного ЛЬДА.");
  let removed = 0;
  for (const scene of game.scenes) {
    const ids = scene.tokens.filter((token) => token.actorId === summoned.id).map((token) => token.id);
    if (!ids.length) continue;
    const deleted = await scene.deleteEmbeddedDocuments("Token", ids);
    removed += deleted?.length ?? ids.length;
  }
  return { removed };
}

async function performGmRelayOperation(operation, payload, requesterUserId) {
  if (operation === "upsert-black-ice-actor") return upsertBlackIceActorForUser({ ...payload, requesterUserId });
  if (operation === "create-black-ice-token") return createBlackIceTokenForUser({ ...payload, requesterUserId });
  if (operation === "dismiss-black-ice-tokens") return dismissBlackIceTokensForUser({ ...payload, requesterUserId });
  throw new Error(`Неизвестная операция Нетраннинга: ${operation}`);
}

function installNetrunnerSocketHandlers() {
  if (mainSocketHandlersInstalled || !game.socket) return;
  mainSocketHandlersInstalled = true;
  game.socket.on(SOCKET_CHANNEL, async (message) => {
    if (!message || message.scope !== "netrunning-gm-relay") return;
    if (message.action === "response" && message.targetUserId === game.user.id) {
      const pending = gmRelayPending.get(message.requestId);
      if (!pending) return;
      gmRelayPending.delete(message.requestId);
      clearTimeout(pending.timer);
      if (message.ok) pending.resolve(message.result ?? null);
      else pending.reject(new Error(message.error || "Операция мастера не выполнена."));
      return;
    }
    if (message.action !== "request" || !game.user.isGM || message.targetGmId !== game.user.id) return;
    try {
      const result = await performGmRelayOperation(message.operation, message.payload ?? {}, message.sourceUserId);
      game.socket.emit(SOCKET_CHANNEL, { scope: "netrunning-gm-relay", action: "response", requestId: message.requestId, targetUserId: message.sourceUserId, ok: true, result });
    } catch (error) {
      console.error(`${MODULE_ID} | GM relay ${message.operation}`, error);
      game.socket.emit(SOCKET_CHANNEL, { scope: "netrunning-gm-relay", action: "response", requestId: message.requestId, targetUserId: message.sourceUserId, ok: false, error: error?.message ?? String(error) });
    }
  });
}

async function requestGmRelay(operation, payload = {}, { timeout = 12000 } = {}) {
  if (game.user.isGM) return performGmRelayOperation(operation, payload, game.user.id);
  const gm = activeRelayGm();
  if (!gm) throw new Error("Для этой операции нужен активный мастер.");
  const requestId = fu.randomID(16);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      gmRelayPending.delete(requestId);
      reject(new Error("Мастер не ответил на запрос Нетраннинга."));
    }, timeout);
    gmRelayPending.set(requestId, { resolve, reject, timer });
    game.socket.emit(SOCKET_CHANNEL, {
      scope: "netrunning-gm-relay",
      action: "request",
      requestId,
      sourceUserId: game.user.id,
      targetGmId: gm.id,
      operation,
      payload,
    });
  });
}

function registerNetrunnerTrait() {
  const config = CONFIG.SF2E ?? CONFIG.PF2E;
  if (!config) return;

  const addConfigEntry = (key, slug, label) => {
    const current = config[key];
    if (!current || Object.prototype.hasOwnProperty.call(current, slug)) return;
    try {
      current[slug] = label;
    } catch (_error) {
      try { config[key] = { ...current, [slug]: label }; } catch (_ignored) { /* readonly config */ }
    }
  };

  addConfigEntry("featTraits", "overclock", "SF2ENET.TraitOverclock");
  addConfigEntry("traitDescriptions", "overclock", "SF2ENET.TraitDescriptionOverclock");
  addConfigEntry("featTraits", "netrunner", "SF2ENET.TraitNetrunner");
  addConfigEntry("traitDescriptions", "netrunner", "SF2ENET.TraitDescriptionNetrunner");
}

Hooks.once("init", () => {
  registerNetrunnerTrait();
  game.settings.register(MODULE_ID, "interfaceTheme", {
    name: "Тема интерфейса Нетраннера",
    hint: "Клиентская тема макроса «Интерфейс Нетраннера и Кибердеки».",
    scope: "client",
    config: true,
    type: String,
    choices: Object.fromEntries(Object.entries(NETRUNNER_INTERFACE_THEMES).map(([id, theme]) => [id, theme.label])),
    default: "classic",
  });
  game.settings.register(MODULE_ID, "collapsedInterfaceBlocks", {
    name: "Свёрнутые блоки интерфейса Нетраннера",
    hint: "Внутреннее клиентское состояние свёрнутых панелей интерфейса.",
    scope: "client",
    config: false,
    type: String,
    default: "{}",
  });
  game.modules.get(MODULE_ID).api = {
    runner,
    openRulesJournal,
    openQuickReferenceJournal,
    openArchetypeJournal,
    openBlackIceJournal,
    cleanupLegacyWorldContent,
    showControlPanel,
    openNetrunnerInterface,
    openNetrunnerArchiveInterface,
    openNetrunnerBuilder,
    openNpcCyberdeck,
    showCompatibilityReport,
    rollDamage,
    actorFromContext,
    rollComputersCheck,
    rollNetworkAttack,
    applyCondition,
    applyManagedEffect,
    activateDeck,
    changeResource,
    rollBlackIce,
    rollCloakCheck,
    summonBlackIce,
    dismissBlackIce,
    openDigitalActors,
    findModuleItem,
  };
});

Hooks.once("setup", () => {
  registerNetrunnerTrait();
});

Hooks.once("ready", async () => {
  if (!assertEnvironment()) return;
  registerNetrunnerTrait();
  installClickHandlers();
  installNetrunnerSocketHandlers();

  if (game.user.isGM) {
    const removed = await cleanupLegacyWorldContent({ notify: false });
    await restoreLegacyUniversalDeckSlots();
    const cleanedDescriptions = await cleanupExistingNetrunningDescriptions({ notify: false });
    let refreshedInterfaceFeats = 0;
    let repairedGrantedQuickhacks = 0;
    for (const actor of game.actors ?? []) {
      if (!["character", "npc"].includes(actor.type)) continue;
      refreshedInterfaceFeats += await refreshOwnedInterfaceFeatTemplates(actor);
      await migrateEmbeddedQuickhacks(actor);
      const grants = await ensureGrantedQuickhacks(actor, { notify: false });
      repairedGrantedQuickhacks += Number(grants?.created ?? 0);
    }
    if (removed > 0) {
      ui.notifications.info(`Нетраннинг ${VERSION}: удалено ${removed} устаревших мировых копий. Контент теперь находится только в библиотеке компедиумов.`);
    }
    if (cleanedDescriptions > 0) {
      ui.notifications.info(`Нетраннинг ${VERSION}: очищены повторяющиеся строки стоимости действий в ${cleanedDescriptions} существующих предметах.`);
    }
    if (refreshedInterfaceFeats > 0 || repairedGrantedQuickhacks > 0) {
      ui.notifications.info(`Нетраннинг ${VERSION}: обновлено способностей Интерфейса ${refreshedInterfaceFeats}; добавлено недостающих быстрых скриптов ${repairedGrantedQuickhacks}.`);
    }
  }
});

const pendingQuickhackItemMigrations = new WeakSet();
Hooks.on("createItem", async (item) => {
  const actor = item?.actor;
  if (!actor?.isOwner) return;
  if (moduleCategory(item) === "quickhacks") {
    // Includes a direct compendium drop. Wait for the containing creation
    // transaction (and any GrantItem chain) to finish before removing Items.
    if (pendingQuickhackItemMigrations.has(actor)) return;
    pendingQuickhackItemMigrations.add(actor);
    setTimeout(async () => {
      try {
        await refreshOwnedInterfaceFeatTemplates(actor);
        await migrateEmbeddedQuickhacks(actor);
        if (netrunnerInterfaceApp?.actorId === actor.id) await netrunnerInterfaceApp.render({ force: true });
      } catch (error) {
        console.error(`${MODULE_ID} | quickhack inventory-to-interface migration`, error);
      } finally {
        pendingQuickhackItemMigrations.delete(actor);
      }
    }, 0);
    return;
  }
  const capability=canonicalNetrunnerCapability(item);
  if(!Object.hasOwn(QUICKHACK_GRANTS_BY_FEAT,capability))return;
  await ensureGrantedQuickhacks(actor, { notify: true });
});

Hooks.on("updateItem", async (item, changes) => {
  const actor = item?.actor;
  if (!actor || moduleCategory(item) !== "cyberdecks" || changes?.name === undefined) return;
  if (netrunnerInterfaceApp?.actorId === actor.id) await netrunnerInterfaceApp.render({ force: true });
  if (npcCyberdeckApp && npcCyberdeckApp !== netrunnerInterfaceApp && npcCyberdeckApp.actorId === actor.id) {
    await npcCyberdeckApp.render({ force: true });
  }
});

function markNetrunningItemSheet(app, html) {
  const root = app?.element ?? (html instanceof HTMLElement ? html : html?.[0]);
  installClickHandlers(root?.ownerDocument ?? globalThis.document);

  const document = app?.item ?? app?.document ?? app?.object;
  if (!document || document.documentName !== "Item" || !moduleSlug(document)) return;
  root?.classList?.add("sf2e-netrunning-item-sheet");
  root?.closest?.(".window-app, .application")?.classList?.add("sf2e-netrunning-item-sheet");
}

// SF2e 1.4.0 может отрисовывать листы через legacy Sheet или ApplicationV2.
Hooks.on("renderItemSheet", markNetrunningItemSheet);
Hooks.on("renderApplicationV2", markNetrunningItemSheet);

function modulePacks(documentName = null) {
  return [...game.packs.values()].filter((pack) =>
    pack.collection?.startsWith(`${MODULE_ID}.`) && (!documentName || pack.documentName === documentName)
  );
}

async function findPackDocumentBySlug(pack, slug) {
  const cacheKey = `${pack.collection}:${slug}`;
  if (compendiumCache.has(cacheKey)) return compendiumCache.get(cacheKey);

  const index = await pack.getIndex({ fields: [`flags.${FLAG}.slug`] });
  const match = index.find((entry) => fu.getProperty(entry, `flags.${FLAG}.slug`) === slug);
  if (!match) return null;
  const document = await pack.getDocument(match._id);
  if (document) compendiumCache.set(cacheKey, document);
  return document;
}

export async function findModuleItem(slug) {
  for (const collection of ITEM_PACKS) {
    const pack = game.packs.get(collection);
    if (!pack) continue;
    const document = await findPackDocumentBySlug(pack, slug);
    if (document) return document;
  }
  return null;
}

async function openPackJournal(slug) {
  const pack = game.packs.get(JOURNAL_PACK);
  if (!pack) return ui.notifications.error("Компедиум журналов Нетраннинга не найден. Проверьте, что модуль включён.");
  const journal = await findPackDocumentBySlug(pack, slug);
  if (!journal) return ui.notifications.warn(`Журнал «${slug}» не найден в компедиуме.`);
  journal.sheet.render(true);
  return journal;
}

export function openRulesJournal() {
  return openPackJournal("netrunning-rules-journal");
}

export function openQuickReferenceJournal() {
  return openPackJournal("netrunner-quick-reference-journal");
}

export function openArchetypeJournal() {
  return openPackJournal("netrunner-archetype-journal");
}

export function openBlackIceJournal() {
  return openPackJournal("black-ice-full-journal");
}

async function cleanupExistingNetrunningDescriptions({ notify = true } = {}) {
  if (!game.user.isGM) return 0;

  let changed = 0;
  for (const actor of game.actors ?? []) {
    const updates = [];
    for (const item of actor.items ?? []) {
      if (!moduleSlug(item)) continue;
      if (isManagedDescriptionItem(item)) continue;
      const current = rawDescription(item);
      if (!current) continue;
      const normalized = normalizeNetrunningItemDescription(current);
      if (normalized === current) continue;
      updates.push({ _id: item.id, "system.description.value": normalized });
    }
    if (!updates.length) continue;
    await actor.updateEmbeddedDocuments("Item", updates, { render: false });
    changed += updates.length;
  }

  for (const item of game.items ?? []) {
    if (!moduleSlug(item) || item.actor) continue;
    if (isManagedDescriptionItem(item)) continue;
    const current = rawDescription(item);
    if (!current) continue;
    const normalized = normalizeNetrunningItemDescription(current);
    if (normalized === current) continue;
    await item.update({ "system.description.value": normalized }, { render: false });
    changed += 1;
  }

  if (notify && changed > 0) {
    ui.notifications.info(`Очищены повторяющиеся строки стоимости действий в ${changed} предметах Нетраннинга.`);
  }
  return changed;
}

export async function cleanupLegacyWorldContent({ notify = true } = {}) {
  if (!game.user.isGM) {
    if (notify) ui.notifications.warn("Удалять устаревшие мировые копии может только GM.");
    return 0;
  }

  const documents = [
    ...game.items.filter((document) => document.getFlag(FLAG, "managed") === true),
    ...game.journal.filter((document) => document.getFlag(FLAG, "managed") === true),
    ...game.macros.filter((document) => document.getFlag(FLAG, "managed") === true),
  ];

  let removed = 0;
  for (const document of documents) {
    try {
      await document.delete();
      removed += 1;
    } catch (error) {
      console.warn(`${MODULE_ID} | legacy document cleanup`, error);
    }
  }

  const folders = game.folders
    .filter((folder) => folder.getFlag(FLAG, "managed") === true)
    .sort((a, b) => b.depth - a.depth);
  for (const folder of folders) {
    try {
      await folder.delete();
      removed += 1;
    } catch (error) {
      console.warn(`${MODULE_ID} | legacy folder cleanup`, error);
    }
  }

  if (notify) {
    ui.notifications.info(removed
      ? `Удалено устаревших мировых документов и папок: ${removed}.`
      : "Устаревшие мировые копии Нетраннинга не найдены."
    );
  }
  return removed;
}

export async function showCompatibilityReport() {
  const status = environmentStatus();
  const api = systemApi();
  const packs = modulePacks();
  let documents = 0;
  for (const pack of packs) {
    try {
      const index = await pack.getIndex();
      documents += index.size;
    } catch (error) {
      console.warn(`${MODULE_ID} | pack index`, pack.collection, error);
    }
  }
  const worldCopies = [
    ...game.items.filter((document) => document.getFlag(FLAG, "managed") === true),
    ...game.journal.filter((document) => document.getFlag(FLAG, "managed") === true),
    ...game.macros.filter((document) => document.getFlag(FLAG, "managed") === true),
  ].length;
  const rows = [
    ["Foundry VTT", `14.${status.build}`, status.coreSupported, `минимум 14.${REQUIRED_CORE_BUILD}; проверено 14.${VERIFIED_CORE_BUILD}`],
    ["Starfinder Second Edition", status.systemVersion, status.systemSupported, `минимум и проверено ${VERIFIED_SYSTEM_VERSION}`],
    ["Системный API", api ? "доступен" : "резервный режим", Boolean(api), "game.sf2e или совместимый общий API"],
    ["Компедиумы модуля", `${packs.length}`, packs.length === 12, "12 компедиумов"],
    ["Документы в библиотеке", `${documents}`, documents === 189, "164 Item + 15 Actor + 4 JournalEntry + 6 Macro"],
    ["Устаревшие мировые копии", `${worldCopies}`, worldCopies === 0, "0"],
  ];
  const body = rows.map(([name, value, ok, expected]) => `<tr><td>${name}</td><td>${value}</td><td>${ok ? "✅" : "⚠️"}</td><td>${expected}</td></tr>`).join("");
  return ChatMessage.create({
    content: `<div class="sf2e-netrunning-journal"><h2>Диагностика Нетраннинга ${VERSION}</h2><table><thead><tr><th>Проверка</th><th>Текущее значение</th><th></th><th>Ожидается</th></tr></thead><tbody>${body}</tbody></table><p>Контент модуля должен находиться во вкладке «Компедиумы» и не должен автоматически появляться в мировых каталогах предметов, журналов или макросов.</p></div>`,
  });
}

function actorFromContext(element = null) {
  const actorUuid = element?.closest?.('[data-actor-uuid]')?.dataset?.actorUuid;
  if (actorUuid) {
    try {
      const resolved = globalThis.fromUuidSync?.(actorUuid);
      if (resolved?.documentName === 'Actor') return resolved;
    } catch (_error) { /* A synthetic Actor may be resolved through its Token instead. */ }
    try {
      const tokenUuid = actorUuid.includes('.Actor.') ? actorUuid.split('.Actor.')[0] : actorUuid;
      const token = globalThis.fromUuidSync?.(tokenUuid);
      if (token?.actor) return token.actor;
    } catch (_error) { /* Source token may have been removed since the card was posted. */ }
    return null;
  }
  const messageId = element?.closest?.('[data-message-id]')?.dataset?.messageId;
  const sourceSpeaker = messageId ? game.messages?.get?.(messageId)?.speaker : null;
  if (sourceSpeaker?.scene && sourceSpeaker?.token) {
    return game.scenes?.get?.(sourceSpeaker.scene)?.tokens?.get?.(sourceSpeaker.token)?.actor ?? null;
  }
  const interfaceActorId = element?.closest?.("[data-actor-id]")?.dataset?.actorId;
  if (interfaceActorId) {
    const interfaceActor = game.actors.get(interfaceActorId);
    if (interfaceActor) return interfaceActor;
  }
  const itemId = element?.closest?.("[data-item-id]")?.dataset?.itemId;
  if (itemId) {
    for (const actor of game.actors) {
      const owned = actor.items.get(itemId);
      if (owned) return actor;
    }
  }
  const controlled = canvas?.tokens?.controlled?.[0]?.actor;
  if (controlled) return controlled;
  if (game.user.character) return game.user.character;
  const speaker = ChatMessage.getSpeaker();
  return speaker.actor ? game.actors.get(speaker.actor) : null;
}

async function itemFromDamageContext(element, actor) {
  const itemId = element?.closest?.('[data-item-id]')?.dataset?.itemId ?? null;
  if (itemId && actor?.items?.get) {
    const owned = actor.items.get(itemId);
    if (owned) return owned;
  }

  const itemUuid = element?.closest?.('[data-item-uuid]')?.dataset?.itemUuid ?? null;
  if (itemUuid && typeof fromUuidSync === 'function') {
    try {
      const resolved = fromUuidSync(itemUuid);
      if (resolved?.actor === actor) return resolved;
    } catch (_error) { /* Virtual scripts do not have an embedded Item UUID. */ }
  }
  const slug = element?.closest?.('[data-net-slug]')?.dataset?.netSlug ?? itemId;
  if (slug && actor) return virtualQuickhackBySlug(actor, slug);
  return null;
}

function selectedDamageTargetContext(actor = null) {
  const targets = [...(game.user?.targets ?? [])]
    .map((token) => token?.actor)
    .filter(Boolean);

  if (targets.length !== 1) {
    return { targetActor: null, targetOptions: [], ambiguous: targets.length > 1 };
  }

  const targetActor = targets[0];
  return {
    targetActor,
    targetOptions: [...(targetActor.getSelfRollOptions?.('target') ?? []), ...subclassTargetRollOptions(actor, [...game.user.targets][0]?.document?.uuid), ...networkTargetOptions(targetActor)],
    ambiguous: false,
  };
}

function targetActors(fallbackActor = null) {
  const targets = [...game.user.targets].map((target) => target.actor).filter(Boolean);
  if (targets.length) return targets;
  const controlled = canvas?.tokens?.controlled?.map((token) => token.actor).filter(Boolean) ?? [];
  if (controlled.length) return controlled;
  return fallbackActor ? [fallbackActor] : [];
}

function actorLevel(actor) {
  return Number(actor?.level ?? actor?.system?.details?.level?.value ?? 1);
}

function damageDice(level, tier) {
  const band = level <= 4 ? 0 : level <= 8 ? 1 : level <= 14 ? 2 : 3;
  const table = {
    light: [1, 2, 3, 4],
    standard: [2, 4, 6, 8],
    heavy: [3, 6, 9, 12],
  };
  return table[tier]?.[band] ?? 1;
}

export async function rollDamage({
  actor = null,
  sourceItem = null,
  targetActor = null,
  targetOptions = [],
  targetAmbiguous = false,
  tier = "light",
  type = "mental",
  formula = null,
  persistent = false,
  attackCompatible = true,
  damageKind = null,
  strategic = null,
  multiplier = 1,
  flavor = null,
} = {}) {
  actor ??= actorFromContext();
  const damageMultiplier = Math.max(1, Math.trunc(Number(multiplier) || 1));
  let resolved = formula || `${damageDice(actorLevel(actor), tier)}d6`;
  const category = moduleCategory(sourceItem);
  const kind = damageKind ?? (category === 'quickhacks' ? 'quickhack' : moduleSlug(sourceItem) === 'network-attack' ? 'network-attack' : category);
  if(typeof runner!=="undefined" && runner.scriptDamage(actor,sourceItem,kind,type,persistent,attackCompatible) && await runner.synapse(actor)){
    resolved=`(${resolved} + 2d6)`;flavor+=" · Синаптическая перегрузка";
  }
  if(typeof runner!=="undefined" && targetActor && !persistent){
    const self=targetActor===actor && !attackCompatible;
    const armor=runner.active(targetActor).some(id=>moduleSlug(targetActor.items?.get?.(id))==="program-armor");
    const reduction=rules.resistance(targetActor,type,{feedback:self,armor});
    if(reduction){
      resolved=`(${resolved} - ${reduction/damageMultiplier})`;
      flavor+=" · сопротивление "+reduction;
    }
  }
  const roundKey = typeof runner!=="undefined" ? runner.clock(actor).round : game.combat?.started ? `${game.combat.id}:${Number(game.combat.round ?? 0)}` : null;
  return withPrecisionBudget(actor, {
    targetActor, targetOptions, kind, persistent, attackCompatible,
    targetCount: targetAmbiguous ? 2 : targetActor ? 1 : 0, roundKey, strategic, sceneId: globalThis.canvas?.scene?.id ?? null,
  }, async (precisionPlan) => {
  const baseFormula = persistent && type
    ? `${resolved}[persistent,${type}]`
    : withPrecisionFormula(resolved, type, precisionPlan);

  const selectors = netrunningDamageSelectors({ persistent, attackCompatible });
  const actorOptions = actor?.getRollOptions?.(selectors) ?? [];
  const itemOptions = sourceItem?.getRollOptions?.('item') ?? [];
  const options = netrunningDamageOptions({
    tier: formula ? 'formula' : (tier || 'light'),
    type,
    persistent,
    attackCompatible,
    manualPrecision: controlsSubclassPrecision(actor),
    actorOptions,
    itemOptions,
    targetOptions,
  });

  if (targetAmbiguous) {
    ui.notifications.warn('Выбрано несколько целей: условные бонусы сетевого урона по цели не применяются. Выберите одну цель.');
  }

  const augmented = await augmentNetrunningDamage({
    textEditor: systemApi()?.TextEditor ?? game.pf2e?.TextEditor,
    actor,
    sourceItem,
    baseFormula,
    selectors,
    options,
    label: flavor || 'Сетевой урон',
  }).catch((error) => {
    console.warn('sf2e-netrunning | failed to augment netrunning damage; using base roll', error);
    return null;
  });

  const finalFormula = augmented?.formula ?? baseFormula;
  const RollClass = systemApi()?.DamageRoll
    ?? CONFIG.Dice.rolls?.find?.((RollType) => RollType.name === 'DamageRoll')
    ?? Roll;
  const roll = await evaluateNetrunningDamage(RollClass, finalFormula, actor?.getRollData?.() ?? {}, {
    multiplier: damageMultiplier,
    critRule: game.settings.get('sf2e', 'critRule'),
  });
  return roll.toMessage({
    speaker: ChatMessage.getSpeaker({ actor }),
    flavor: `${flavor || 'Нетраннинг: сетевой урон'}${targetActor?.name ? ` — ${fu.escapeHTML(targetActor.name)}` : ''}`,
    flags: { [FLAG]: { damageTargetActorUuid: targetActor?.uuid ?? null } },
  });
  });
}

function conditionDocumentSlug(condition) {
  return String(
    condition?.slug
      ?? condition?.system?.slug
      ?? condition?._source?.system?.slug
      ?? ""
  ).trim().toLowerCase();
}

function russianConditionLabel(slug, value = 1) {
  const normalizedSlug = String(slug ?? "").trim().toLowerCase();
  const translation = RUSSIAN_SF2E_CONDITIONS[normalizedSlug];
  if (!translation) return normalizedSlug || "Состояние";
  const numericValue = Math.max(1, Number(value) || 1);
  return `${translation.name}${translation.valued ? ` ${numericValue}` : ""}`;
}

function conditionDocumentValue(condition) {
  const candidates = [
    condition?.system?.badge?.value,
    condition?.system?.value?.value,
    condition?.system?.value,
    condition?._source?.system?.badge?.value,
    condition?._source?.system?.value?.value,
    condition?._source?.system?.value,
  ];
  for (const candidate of candidates) {
    const numeric = Number(candidate);
    if (Number.isFinite(numeric) && numeric > 0) return numeric;
  }
  return 1;
}

function conditionValuePath(condition) {
  if (condition?.system?.badge && typeof condition.system.badge === "object" && "value" in condition.system.badge) {
    return "system.badge.value";
  }
  if (condition?.system?.value && typeof condition.system.value === "object" && "value" in condition.system.value) {
    return "system.value.value";
  }
  if (typeof condition?.system?.value === "number") return "system.value";
  return null;
}

function setConditionSourceValue(source, slug, value) {
  const numericValue = Math.max(1, Number(value) || 1);
  const hasBadge = source?.system?.badge && typeof source.system.badge === "object";
  const hasObjectValue = source?.system?.value && typeof source.system.value === "object";
  const hasNumericValue = typeof source?.system?.value === "number";

  // Glitching из системного компедиума является valued condition и хранит
  // величину в system.badge.value. Дополнительные ветки сохраняют
  // совместимость с другими официальными состояниями SF2e.
  if (slug === "glitching" || hasBadge) fu.setProperty(source, "system.badge.value", numericValue);
  if (hasObjectValue) fu.setProperty(source, "system.value.value", numericValue);
  else if (hasNumericValue) fu.setProperty(source, "system.value", numericValue);
}

async function loadOfficialSf2eCondition(slug) {
  const uuid = OFFICIAL_SF2E_CONDITION_UUIDS[slug];
  if (uuid) {
    try {
      const document = await globalThis.fromUuid?.(uuid);
      if (document) return { document, uuid, source: "uuid" };

      // Резервный путь для клиента, где fromUuid ещё не проиндексировал pack.
      const pack = game.packs.get("sf2e.conditions");
      const documentId = uuid.split(".").at(-1);
      const packedDocument = await pack?.getDocument?.(documentId);
      if (packedDocument) return { document: packedDocument, uuid, source: "pack" };
    } catch (error) {
      console.error(`${MODULE_ID} | failed to load official condition ${slug} by UUID`, error);
    }
  }

  const manager = systemApi()?.ConditionManager;
  const document = manager?.getCondition?.(slug) ?? null;
  return document ? { document, uuid: document.uuid ?? null, source: "manager" } : null;
}

export async function applyCondition(slug, value = 1, actors = null, options = {}) {
  const origin = options.origin ?? actorFromContext();
  actors ??= targetActors(origin);
  if (!actors.length) return ui.notifications.warn("Выберите хотя бы один токен-цель.");

  const normalizedSlug = String(slug ?? "").trim().toLowerCase();
  const official = await loadOfficialSf2eCondition(normalizedSlug);
  if (!official?.document) {
    const uuid = OFFICIAL_SF2E_CONDITION_UUIDS[normalizedSlug];
    const detail = uuid ? ` по UUID ${uuid}` : "";
    return ui.notifications.warn(`Официальное состояние SF2e «${slug}» не найдено${detail}.`);
  }

  const numericValue = Math.max(1, Number(value) || 1);
  for (const actor of actors) {
    try {
      const context = {
        now: Number(game.time?.worldTime ?? 0), combatId: combatForCondition(game.combats ?? (game.combat ? [game.combat] : []), options.duration?.subject === 'origin' ? origin?.uuid : actor.uuid),
        sourceActorUuid: origin?.uuid, targetActorUuid: actor.uuid,
      };
      if (options.scope === 'network' && normalizedSlug === 'off-guard') {
        await actor.createEmbeddedDocuments('Item', [networkOnlyConditionSource(normalizedSlug, options.duration, context)]);
        continue;
      }
      const timing = options.duration ? conditionDuration(options.duration, context) : null;
      const existing = !timing && actor.items.find((item) => item.type === "condition" && conditionDocumentSlug(item) === normalizedSlug && !item.flags?.[FLAG]?.timedCondition);
      if (existing) {
        const path = conditionValuePath(existing) ?? (normalizedSlug === "glitching" ? "system.badge.value" : null);
        const update = {
          name: russianConditionLabel(normalizedSlug, numericValue),
          [`flags.${FLAG}.appliedByModule`]: true,
          [`flags.${FLAG}.officialSf2eCondition`]: normalizedSlug,
          [`flags.${FLAG}.officialSf2eConditionUuid`]: official.uuid,
          [`flags.${FLAG}.requestedValue`]: numericValue,
        };
        if (path) {
          const nextValue = Math.max(conditionDocumentValue(existing), numericValue);
          update[path] = nextValue;
          update.name = russianConditionLabel(normalizedSlug, nextValue);
        }
        await existing.update(update);
        continue;
      }

      const source = official.document.toObject();
      delete source._id;
      setConditionSourceValue(source, normalizedSlug, numericValue);
      source.name = russianConditionLabel(normalizedSlug, numericValue);
      source.flags ??= {};
      source.flags[FLAG] = {
        ...(source.flags[FLAG] ?? {}),
        appliedByModule: true,
        officialSf2eCondition: normalizedSlug,
        officialSf2eConditionUuid: official.uuid,
        requestedValue: numericValue,
        ...(timing ? { timedCondition: timing } : {}),
      };
      await actor.createEmbeddedDocuments("Item", [source]);
    } catch (error) {
      console.error(`${MODULE_ID} | official SF2e condition ${normalizedSlug}`, error);
      ui.notifications.warn(`Не удалось применить состояние «${russianConditionLabel(normalizedSlug, numericValue)}» к ${actor.name}.`);
    }
  }
}

export async function applyManagedEffect({ slug, mode = "apply", target = "self", actor = null, sourceDeckId = null } = {}) {
  actor ??= actorFromContext();
  if (!actor) return ui.notifications.warn("Выберите персонажа или токен.");

  const recipients = target === "targets" ? targetActors(actor) : [actor];
  if (!recipients.length) return ui.notifications.warn("Выберите хотя бы один токен-цель.");

  for (const recipient of recipients) {
    const existing = recipient.itemTypes?.effect?.filter((item) => item.getFlag(FLAG, "appliedEffect") === slug) ?? [];
    if (mode === "remove") {
      if (existing.length) await deleteExistingActorItems(recipient, existing.map((item) => item.id));
      continue;
    }

    const template = await findModuleItem(slug);
    if (!template || template.type !== "effect") {
      ui.notifications.warn(`Эффект «${slug}» не найден в компедиуме модуля.`);
      continue;
    }

    if (existing.length) await deleteExistingActorItems(recipient, existing.map((item) => item.id));
    const source = template.toObject();
    delete source._id;
    delete source.folder;
    delete source.sort;
    delete source.ownership;
    source.flags ??= {};
    source.flags[FLAG] = {
      ...(source.flags[FLAG] ?? {}),
      compendium: false,
      appliedEffect: slug,
      ...(sourceDeckId ? { sourceDeckId } : {}),
      version: VERSION,
    };
    await recipient.createEmbeddedDocuments("Item", [source]);
  }
}

function getComputers(actor) {
  const stat = actor?.getStatistic?.("computers") ?? actor?.skills?.computers ?? actor?.system?.skills?.computers;
  return Number(stat?.mod ?? stat?.check?.mod ?? stat?.modifier ?? 0);
}


const QUICKHACK_INTERFACE = [
  {
    "slug": "quickhack-movement-degradation",
    "interface": 1,
    "defense": "fortitude",
    "actions": 1
  },
  {
    "slug": "quickhack-sonic-shock",
    "interface": 1,
    "defense": "will",
    "actions": 2
  },
  {
    "slug": "quickhack-friendly-mode",
    "interface": 1,
    "defense": "will",
    "actions": 1
  },
  {
    "slug": "quickhack-ping",
    "interface": 1,
    "defense": "will",
    "actions": 1
  },
  {
    "slug": "quickhack-camera-control",
    "interface": 1,
    "defense": "will",
    "actions": 1
  },
  {
    "slug": "quickhack-distract-enemies",
    "interface": 1,
    "defense": "will",
    "actions": 1
  },
  {
    "slug": "quickhack-device-overload",
    "interface": 1,
    "defense": "fortitude",
    "actions": 1
  },
  {
    "slug": "quickhack-assistance-mode",
    "interface": 1,
    "defense": "will",
    "actions": 1
  },
  {
    "slug": "quickhack-remote-deactivation",
    "interface": 1,
    "defense": "fortitude",
    "actions": 1
  },
  {
    "slug": "quickhack-overheat",
    "interface": 2,
    "defense": "fortitude",
    "actions": 2
  },
  {
    "slug": "quickhack-short-circuit",
    "interface": 2,
    "defense": "fortitude",
    "actions": 2
  },
  {
    "slug": "quickhack-request-backup",
    "interface": 2,
    "defense": "will",
    "actions": 2
  },
  {
    "slug": "quickhack-contagion",
    "interface": 2,
    "defense": "fortitude",
    "actions": 2
  },
  {
    "slug": "quickhack-reboot-optics",
    "interface": 2,
    "defense": "fortitude",
    "actions": 2
  },
  {
    "slug": "quickhack-take-control",
    "interface": 2,
    "defense": "will",
    "actions": 2
  },
  {
    "slug": "quickhack-vehicle-overdrive",
    "interface": 2,
    "defense": "fortitude",
    "actions": 1
  },
  {
    "slug": "quickhack-weapon-glitch",
    "interface": 2,
    "defense": "fortitude",
    "actions": 2
  },
  {
    "slug": "quickhack-vehicle-brake",
    "interface": 2,
    "defense": "reflex",
    "actions": 2
  },
  {
    "slug": "quickhack-cyberware-malfunction",
    "interface": 3,
    "defense": "fortitude",
    "actions": 2
  },
  {
    "slug": "quickhack-bait",
    "interface": 3,
    "defense": "will",
    "actions": 1
  },
  {
    "slug": "quickhack-slow",
    "interface": 3,
    "defense": "fortitude",
    "actions": 2
  },
  {
    "slug": "quickhack-synapse-burnout",
    "interface": 3,
    "defense": "will",
    "actions": 2
  },
  {
    "slug": "quickhack-memory-wipe",
    "interface": 3,
    "defense": "will",
    "actions": 2
  },
  {
    "slug": "quickhack-puppet",
    "interface": 4,
    "defense": "will",
    "actions": 3
  },
  {
    "slug": "quickhack-chip-eject",
    "interface": 4,
    "defense": "fortitude",
    "actions": 1
  },
  {
    "slug": "quickhack-system-reset",
    "interface": 4,
    "defense": "fortitude",
    "actions": 3
  },
  {
    "slug": "quickhack-blackwall-breach",
    "interface": 4,
    "defense": "fortitude",
    "actions": 3
  },
  {
    "slug": "quickhack-grenade-detonation",
    "interface": 4,
    "defense": "reflex",
    "actions": 3
  },
  {
    "slug": "quickhack-cyberpsychosis",
    "interface": 4,
    "defense": "will",
    "actions": 3
  },
  {
    "slug": "quickhack-suicide",
    "interface": 4,
    "defense": "will",
    "actions": 3
  },
  {
    "slug": "quickhack-vehicle-self-destruct",
    "interface": 4,
    "defense": "fortitude",
    "actions": 3
  }
];

const QUICKHACK_GRANTS_BY_FEAT = {
  "netrunner-dedication": [
    "quickhack-movement-degradation",
    "quickhack-sonic-shock",
    "quickhack-friendly-mode",
    "quickhack-ping",
    "quickhack-camera-control",
    "quickhack-distract-enemies",
    "quickhack-device-overload",
    "quickhack-assistance-mode",
    "quickhack-remote-deactivation"
  ],
  "improved-interface": [
    "quickhack-overheat",
    "quickhack-short-circuit",
    "quickhack-request-backup",
    "quickhack-contagion",
    "quickhack-reboot-optics",
    "quickhack-take-control",
    "quickhack-vehicle-overdrive",
    "quickhack-weapon-glitch",
    "quickhack-vehicle-brake"
  ],
  "deep-interface": [
    "quickhack-cyberware-malfunction",
    "quickhack-bait",
    "quickhack-slow",
    "quickhack-synapse-burnout",
    "quickhack-memory-wipe"
  ],
  "legendary-interface": [
    "quickhack-puppet",
    "quickhack-chip-eject",
    "quickhack-system-reset",
    "quickhack-blackwall-breach",
    "quickhack-grenade-detonation",
    "quickhack-cyberpsychosis",
    "quickhack-suicide",
    "quickhack-vehicle-self-destruct"
  ]
};

const INTERFACE_FEATS = [
  [4, "legendary-interface"],
  [3, "deep-interface"],
  [2, "improved-interface"],
  [1, "netrunner-dedication"],
];

const DEFENSE_LABELS = {
  fortitude: "КС Стойкости",
  reflex: "КС Рефлекса",
  will: "КС Воли",
  computers: "КС Компьютеров",
  "owner-computers": "КС Компьютеров владельца",
  program: "КС защиты программы",
  deception: "КС Обмана",
  stealth: "КС Скрытности",
  "scan-guard": "большая из КС Обмана и КС Скрытности",
};

const PROGRAM_EFFECTS = new Map([
  ["program-eraser", "effect-program-eraser"],
  ["program-see-ya", "effect-program-see-ya"],
  ["program-speedy-gonzalvez", "effect-program-speedy-gonzalvez"],
  ["program-worm", "effect-program-worm"],
  ["program-armor", "effect-program-armor"],
  ["program-flak", "effect-program-flak"],
  ["program-shield", "effect-program-shield"],
]);

const HARDWARE_EFFECTS = new Map([
  ["hardware-whirlwind", "effect-hardware-whirlwind"],
  ["hardware-bushido-accelerator", "effect-hardware-bushido-accelerator"],
  ["hardware-combat-recorder", "effect-hardware-combat-recorder"],
  ["hardware-defense-sequencer", "effect-hardware-defense-sequencer"],
  ["hardware-cats-instinct", "effect-hardware-cats-instinct"],
  ["hardware-hungry-dragon", "effect-hardware-hungry-dragon"],
  ["hardware-perfume-shop", "effect-hardware-perfume-shop"],
  ["hardware-forge", "effect-hardware-forge"],
  ["hardware-snake-trap", "effect-hardware-snake-trap"],
  ["hardware-swamp-mist", "effect-hardware-swamp-mist"],
  ["hardware-speed-washer", "effect-hardware-speed-washer"],
  ["hardware-backup-drive", "effect-hardware-backup-drive"],
  ["hardware-dna-lock", "effect-hardware-dna-lock"],
  ["hardware-hardened-circuitry", "effect-hardware-hardened-circuitry"],
  ["hardware-insulated-wiring", "effect-hardware-insulated-wiring"],
  ["hardware-krash-barrier", "effect-hardware-krash-barrier"],
  ["hardware-range-upgrade", "effect-hardware-range-upgrade"],
]);

const ACTION_ROLL_META = new Map([
  ["connect", { defense: "will", option: "netrunning:check:connect" }],
  ["cloak-net", { defense: null, option: "netrunning:check:cloak", record: "cloak" }],
  ["scan-network", { defense: "scan-guard", option: "netrunning:check:detect-hidden-nodes" }],
  ["network-attack", { defense: "computers", option: "netrunning:check:network-attack" }],
  ["breach-firewall", { defense: "fortitude", option: "netrunning:check:breach-firewall" }],
  ["breach-password", { defense: null, option: "netrunning:check:breach-password" }],
  ["pathfinder-net", { defense: null, option: "netrunning:check:pathfinder" }],
  ["evade-ice", { defense: null, option: "netrunning:check:evade" }],
  ["install-virus", { defense: null, option: "netrunning:check:create-backdoor" }],
]);

const NET_TABS = [
  ["combat", "Боевой режим"],
  ["deck", "Кибердека"],
  ["actions", "Основные действия"],
  ["presets", "Пресеты"],
  ["quickhacks", "Скрипты Интерфейса"],
  ["compiled", "Скомпилированные"],
  ["programs", "Программы"],
  ["blackice", "Профили Чёрного ЛЬДА"],
  ["hardware", "Аппаратные модули"],
];

const NET_TAB_ICONS = Object.freeze({
  combat: "fa-crosshairs",
  deck: "fa-laptop-code",
  actions: "fa-bolt",
  presets: "fa-layer-group",
  quickhacks: "fa-code",
  compiled: "fa-circle-check",
  programs: "fa-cubes",
  blackice: "fa-skull",
  hardware: "fa-screwdriver-wrench",
});

const NETRUNNER_INTERFACE_THEMES = Object.freeze({
  classic: {
    label: "Классический RED",
    className: "is-classic-interface",
    kicker: "EDGE//NET",
    title: "Интерфейс Нетраннера и Кибердеки",
    icon: "fa-microchip",
  },
  archive: {
    label: "Нейро-архив",
    className: "is-neuro-archive",
    kicker: "НЕЙРО-АРХИВ // RED",
    title: "Нейро-архив Нетраннера",
    icon: "fa-brain",
  },
  ghostline: {
    label: "Ледяной призрак",
    className: "is-ghostline",
    kicker: "GHOSTLINE // ICEBLUE",
    title: "Линия ледяного призрака",
    icon: "fa-ghost",
  },
  tactical: {
    label: "Тактическая сетка",
    className: "is-tactical-grid",
    kicker: "HARDENED OPS // GRID",
    title: "Тактический терминал вторжения",
    icon: "fa-crosshairs",
  },
  synthwave: {
    label: "Неоновый синтвейв",
    className: "is-synthwave",
    kicker: "NIGHT//DRIVE 2088",
    title: "Неоновый контур Нетраннера",
    icon: "fa-wave-square",
  },
  datavault: {
    label: "Хранилище данных",
    className: "is-data-vault",
    kicker: "VAULT://INDEX",
    title: "Хранилище данных Нетраннера",
    icon: "fa-database",
  },
  blacksite: {
    label: "Чёрный узел",
    className: "is-blacksite",
    kicker: "BLACKSITE // СЕКТОР-7 // AIRGAP",
    title: "Автономный узел вторжения",
    icon: "fa-shield-halved",
    tabLabels: {
      deck: "Сейф деки",
      actions: "Директивы",
      presets: "Пакеты приказов",
      quickhacks: "Контейнер скриптов",
      programs: "Белый список ПО",
      blackice: "Изолятор ЛЬДА",
      hardware: "Шина модулей",
    },
    summaryLabels: {
      interface: "Допуск",
      compiled: "Арсенал",
      deck: "Активный сейф",
      software: "Белый список",
      hardware: "Шина",
      threads: "Закрытые каналы",
      overheat: "Уровень тревоги",
    },
  },
  holoswarm: {
    label: "Голографический рой",
    className: "is-holo-swarm",
    kicker: "HOLOSWARM // PRISM",
    title: "Голографический рой",
    icon: "fa-cubes-stacked",
  },
  dossier: {
    label: "Полевое досье",
    className: "is-field-dossier",
    kicker: "CASE FILE // N-77",
    title: "Полевое досье Нетраннера",
    icon: "fa-folder-open",
  },
  biosignal: {
    label: "Биосигнальный контур",
    className: "is-biosignal",
    kicker: "BIO//SYNC ACTIVE",
    title: "Биосигнальный контур",
    icon: "fa-heart-pulse",
  },
});

function normalizeInterfaceView(value) {
  return Object.hasOwn(NETRUNNER_INTERFACE_THEMES, value) ? value : "classic";
}

function preferredInterfaceTheme() {
  try {
    return normalizeInterfaceView(game.settings.get(MODULE_ID, "interfaceTheme"));
  } catch (_error) {
    return "classic";
  }
}

function nextInterfaceTheme(value) {
  const ids = Object.keys(NETRUNNER_INTERFACE_THEMES);
  const index = ids.indexOf(normalizeInterfaceView(value));
  return ids[(index + 1) % ids.length];
}

function interfaceThemeOptions(selected) {
  return Object.entries(NETRUNNER_INTERFACE_THEMES)
    .map(([id, theme]) => `<option value="${id}" ${id === selected ? "selected" : ""}>${fu.escapeHTML(theme.label)}</option>`)
    .join("");
}

function interfaceCollapsedBlocks() {
  try {
    const raw = game.settings.get(MODULE_ID, "collapsedInterfaceBlocks");
    const parsed = JSON.parse(String(raw || "{}"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch (_error) {
    return {};
  }
}

async function toggleInterfaceCollapsedBlock(blockId) {
  const id = String(blockId ?? "").trim();
  if (!id) return;
  const state = interfaceCollapsedBlocks();
  state[id] = !Boolean(state[id]);
  await game.settings.set(MODULE_ID, "collapsedInterfaceBlocks", JSON.stringify(state));
  return state[id];
}

function collapsibleBlockClass(blockId, extra = "") {
  const collapsed = Boolean(interfaceCollapsedBlocks()[blockId]);
  return `net-ui-collapsible ${collapsed ? "is-collapsed" : "is-expanded"}${extra ? ` ${extra}` : ""}`;
}

function collapseToggleButton(blockId, label) {
  const collapsed = Boolean(interfaceCollapsedBlocks()[blockId]);
  return `<button type="button" class="net-ui-collapse-toggle" data-net-action="toggle-interface-block" data-block-id="${fu.escapeHTML(blockId)}" aria-expanded="${collapsed ? "false" : "true"}" title="${collapsed ? "Развернуть" : "Свернуть"}: ${fu.escapeHTML(label)}"><i class="fa-solid ${collapsed ? "fa-chevron-down" : "fa-chevron-up"}" aria-hidden="true"></i><span>${collapsed ? "Показать" : "Скрыть"}</span></button>`;
}

const MODULE_ITEM_NAMES = new Map([
  ["netrunner-dedication", "Посвящение Нетраннера"],
  ["improved-interface", "Улучшенный интерфейс"],
  ["deep-interface", "Глубокий интерфейс"],
  ["legendary-interface", "Легендарный интерфейс"],
  ["expanded-cache", "Расширенный кэш"],
  ["ghost-protocol", "Призрачный протокол"],
  ["hardware-specialist", "Аппаратный специалист"],
  ["data-harvester", "Сборщик данных"],
  ["hot-swap", "Горячая замена"],
  ["zero-day-map", "Карта нулевого дня"],
  ["backdoor-architect", "Архитектор бэкдоров"],
  ["neural-partition", "Нейронный раздел"],
  ["parallel-threads", "Параллельные потоки"],
  ["safe-overclock", "Безопасный разгон"],
  ["full-arsenal", "Полный арсенал"],
  ["black-ice-master", "Владыка Чёрного ЛЬДА"],
]);

let netrunnerInterfaceApp = null;
let npcCyberdeckApp = null;
const packDocumentsCache = new Map();

function moduleSlug(document) {
  // ВАЖНО: document.slug является штатным slug любого предмета SF2e.
  // Использование его как признака нашего модуля приводило к тому, что
  // Class Features и Ancestry Features ошибочно обрабатывались как способности
  // Нетраннера и меняли категорию на class/bonus. Считаем документ модульным
  // только по собственному флагу sf2e-netrunning.slug.
  return document?.getFlag?.(FLAG, "slug")
    ?? document?.flags?.[FLAG]?.slug
    ?? document?._source?.flags?.[FLAG]?.slug
    ?? "";
}

function moduleCategory(document) {
  return document?.getFlag?.(FLAG, "category") ?? document?.flags?.[FLAG]?.category ?? "";
}

function softwareData(document) {
  return fu.deepClone(document?.getFlag?.(FLAG, "software") ?? document?.flags?.[FLAG]?.software ?? {});
}

function iceProfile(document) {
  const raw=fu.deepClone(document?.getFlag?.(FLAG,"iceProfile") ?? document?.flags?.[FLAG]?.iceProfile ?? {});
  return moduleCategory(document)==="blackIce" && document.actor ? rules.iceStats(document.actor,document,raw) : raw;
}

function hardwareData(document) {
  const direct = document?.getFlag?.(FLAG, "hardware") ?? document?.flags?.[FLAG]?.hardware ?? {};
  const legacy = document?.getFlag?.(FLAG, "hardwareSlots") ?? document?.flags?.[FLAG]?.hardwareSlots;
  return { ...fu.deepClone(direct), slotCost: Number(direct.slotCost ?? legacy ?? 1) };
}

function softwareSlotCost(document) {
  const data = softwareData(document);
  const profile = iceProfile(document);
  return Math.max(0, Number(data.slotCost ?? profile.slots ?? (moduleCategory(document) === "programs" ? 1 : 0)));
}

function softwareThreadCost(document) {
  return Math.max(0, Number(softwareData(document).threadCost ?? (moduleCategory(document) === "blackIce" ? 1 : 0)));
}

function hardwareSlotCost(document) {
  return Math.max(0, Number(hardwareData(document).slotCost ?? 1));
}

function moduleItemMatches(item, slug) {
  if (!item || item.suppressed) return false;
  if (moduleSlug(item) === slug || canonicalNetrunnerCapability(item) === slug) return true;
  const expectedName = MODULE_ITEM_NAMES.get(slug);
  return Boolean(expectedName && cleanModuleName(item.name) === expectedName);
}

function actorHasModuleItem(actor, slug) {
  return actor?.items?.some?.((item) => moduleItemMatches(item, slug)) ?? false;
}

function actorModuleItems(actor, category) {
  return actor?.items?.filter?.((item) => moduleCategory(item) === category) ?? [];
}

function actorModuleItem(actor, slug) {
  return actor?.items?.find?.((item) => moduleItemMatches(item, slug)) ?? null;
}

function isBuilderCustomItem(item) {
  const custom = item?.getFlag?.(FLAG, "custom") ?? item?.flags?.[FLAG]?.custom;
  const createdByBuilder = item?.getFlag?.(FLAG, "createdByBuilder") ?? item?.flags?.[FLAG]?.createdByBuilder;
  return custom === true || createdByBuilder === true;
}

function archetypeBonuses(actor) {
  return fu.deepClone(actor?.flags?.[FLAG]?.bonuses ?? actor?.getFlag?.(FLAG, "bonuses") ?? {});
}

function featCount(actor, slug) {
  return actor?.items?.filter?.((item) => moduleItemMatches(item, slug)).length ?? 0;
}

function netrunnerInterfaceLevel(actor) {
  for (const [level, slug] of INTERFACE_FEATS) if (actorHasModuleItem(actor, slug)) return level;
  if (actor?.type === "npc" && game.user?.isGM) {
    const configured = Number(actor.getFlag?.(FLAG, "npcInterfaceLevel") ?? actor.flags?.[FLAG]?.npcInterfaceLevel ?? 4);
    return Math.max(0, Math.min(4, Math.trunc(configured)));
  }
  return 0;
}

function compiledScriptLimit(actor, interfaceLevel = netrunnerInterfaceLevel(actor)) {
  const bonuses = archetypeBonuses(actor);
  const totalKnown = new Set([...QUICKHACK_INTERFACE.map(i=>i.slug),...Object.keys(quickhackSavedSources(actor))]).size;
  if (bonuses.compileAll || actorHasModuleItem(actor, "full-arsenal")) return quickhackOwnedSlugs(actor).size;
  const base = [0, 2, 4, 5, 6][interfaceLevel] ?? 0;
  const rank = actor?.getStatistic?.("computers")?.rank ?? actor?.skills?.computers?.rank;
  const level = Number(actor?.level ?? actor?.system?.details?.level?.value ?? 0);
  const allowed = level && rank!=null ? Number(level>=4)+Number(level>=10 && rank>=2)+Number(level>=16 && rank>=4) : 3;
  const expanded = Math.min(allowed,Number(bonuses.compiledSlots ?? 0) || featCount(actor, "expanded-cache"));
  return Math.min(totalKnown, base + expanded);
}

function availableQuickhackSlugs(interfaceLevel) {
  return QUICKHACK_INTERFACE.filter((entry) => entry.interface <= interfaceLevel).map((entry) => entry.slug);
}

function actorQuickhackItems(actor) { // pre-3.15.44 legacy items; only read during migration
  return actorModuleItems(actor, "quickhacks");
}

function quickhackSavedSources(actor) {
  return fu.deepClone(actor?.getFlag?.(FLAG, "virtualQuickhackSources") ?? {});
}

function quickhackOwnedSlugs(actor) {
  const saved = quickhackSavedSources(actor);
  const slugs = new Set(Object.entries(saved)
    .filter(([slug, source]) => source?.flags?.[FLAG]?.virtualManual === true
      || !QUICKHACK_INTERFACE.some((entry) => entry.slug === slug))
    .map(([slug]) => slug));
  for (const [featSlug, scripts] of Object.entries(QUICKHACK_GRANTS_BY_FEAT)) {
    if (actorHasModuleItem(actor, featSlug)) for (const slug of scripts) slugs.add(slug);
  }
  return slugs;
}

function quickhackIsAvailable(item, interfaceLevel) {
  const standard = QUICKHACK_INTERFACE.find((entry) => entry.slug === moduleSlug(item));
  const required = Number(standard?.interface ?? softwareData(item).interface ?? 1);
  return required <= interfaceLevel;
}

function quickhackStates(actor) {
  return fu.deepClone(actor?.getFlag?.(FLAG, "virtualQuickhackStates") ?? {});
}

/** A compendium-backed, flag-persisted script (never embedded in the actor inventory). */
function virtualQuickhackDocument(actor, source, slug, relativeTo = null) {
  const itemSource = typeof source?.toObject === "function" ? source.toObject() : fu.deepClone(source);
  const state = quickhackStates(actor)[slug] ?? {};
  const baseFlags = fu.deepClone(itemSource.flags?.[FLAG] ?? {});
  const flags = { ...fu.deepClone(itemSource.flags ?? {}), [FLAG]: { ...baseFlags, ...state, slug, category: "quickhacks" } };
  return {
    id: slug, uuid: relativeTo?.uuid ?? `virtual-quickhack.${actor.id}.${slug}`,
    name: itemSource.name, img: itemSource.img, type: itemSource.type ?? "equipment",
    system: fu.deepClone(itemSource.system ?? {}), flags, _virtualQuickhack: true,
    _relativeTo: relativeTo ?? null,
    getFlag(namespace, key) { return this.flags?.[namespace]?.[key]; },
    async update(changes) {
      const updated = quickhackStates(actor);
      const current = { ...(updated[slug] ?? {}) };
      for (const [path, value] of Object.entries(changes ?? {})) {
        const prefix = `flags.${FLAG}.`;
        if (!path.startsWith(prefix)) continue;
        const name = path.slice(prefix.length);
        if (name.startsWith("-=")) delete current[name.slice(2)];
        else current[name] = value;
      }
      updated[slug] = current;
      await updateActorModuleFlags(actor, { virtualQuickhackStates: updated });
      Object.assign(this.flags[FLAG], current);
    },
    async setFlag(namespace, key, value) { if (namespace === FLAG) await this.update({ [`flags.${FLAG}.${key}`]: value }); },
    async unsetFlag(namespace, key) { if (namespace === FLAG) await this.update({ [`flags.${FLAG}.-=${key}`]: null }); },
    toObject() { return fu.deepClone(itemSource); },
  };
}

async function visibleVirtualQuickhacks(actor) {
  const owned = quickhackOwnedSlugs(actor);
  if (!owned.size) return [];
  const templates = await getPackDocuments(`${MODULE_ID}.netrunner-quickhacks-v2`);
  const bySlug = new Map(templates.map((doc) => [moduleSlug(doc), doc]));
  const saved = quickhackSavedSources(actor);
  return [...owned].map((slug) => {
    const template = bySlug.get(slug) ?? null;
    const source = saved[slug] ?? template;
    return source ? virtualQuickhackDocument(actor, source, slug, template) : null;
  }).filter(Boolean);
}

async function virtualQuickhackBySlug(actor, slug) {
  const normalized = String(slug ?? "");
  if (!quickhackOwnedSlugs(actor).has(normalized)) return null;
  const saved = quickhackSavedSources(actor);
  if (saved[normalized]) return virtualQuickhackDocument(actor, saved[normalized], normalized);
  const template = await findModuleItem(normalized);
  return template && moduleCategory(template) === "quickhacks" ? virtualQuickhackDocument(actor, template, normalized, template) : null;
}

async function registerVirtualQuickhack(actor, source) {
  const slug = moduleSlug(source);
  if (!slug) throw new Error("У виртуального скрипта не задан slug.");
  const snapshot = typeof source?.toObject === "function" ? source.toObject() : fu.deepClone(source);
  delete snapshot._id; delete snapshot._stats; delete snapshot.folder;
  snapshot.flags ??= {};
  snapshot.flags[FLAG] ??= {};
  snapshot.flags[FLAG].virtualManual = true;
  const sources = quickhackSavedSources(actor);
  sources[slug] = snapshot;
  await updateActorModuleFlags(actor, { virtualQuickhackSources: sources });
  return virtualQuickhackDocument(actor, snapshot, slug);
}

function normalizedCompiledScriptIdsForDeck(actor, deckId, interfaceLevel = netrunnerInterfaceLevel(actor)) {
  if (!deckId) return [];
  const available = quickhackOwnedSlugs(actor);
  const limit = compiledScriptLimit(actor, interfaceLevel);
  const all = actorHasModuleItem(actor,"full-arsenal");
  if(all && deckId!==currentDeckItemId(actor))return [];
  const runtime = deckRuntime(actor, deckId);
  const stored = Array.isArray(runtime.compiledQuickhackIds) ? runtime.compiledQuickhackIds : [];
  const assigned = Object.entries(assignmentMap(actor, "quickhackAssignments"))
    .filter(([slug, assignedDeck]) => assignedDeck === deckId && available.has(slug))
    .map(([slug]) => slug);
  const requirements = new Map(QUICKHACK_INTERFACE.map(({ slug, interface: required }) => [slug, required]));
  for (const [k,v] of Object.entries(quickhackSavedSources(actor)))if(!requirements.has(k))requirements.set(k,Number(softwareData(v).interface??1));
  return [...new Set(all?[...available]:[...stored, ...assigned])]
    .filter((slug) => available.has(slug) && (requirements.get(slug) ?? 1) <= interfaceLevel)
    .slice(0, limit);
}

function normalizedCompiledScriptIds(actor, interfaceLevel = netrunnerInterfaceLevel(actor)) {
  return normalizedCompiledScriptIdsForDeck(actor, currentDeckItemId(actor), interfaceLevel);
}

async function setCompiledScript(actor, slug, compiled) {
  if(actorHasModuleItem(actor,"full-arsenal"))return ui.notifications.info("Полный арсенал · все скрипты уже подготовлены.");
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const item = await virtualQuickhackBySlug(actor, slug);
  if (!item) return ui.notifications.warn("Скрипт не найден в библиотеке Интерфейса.");
  const level = netrunnerInterfaceLevel(actor);
  if (compiled && !quickhackIsAvailable(item, level)) return ui.notifications.warn("Этот скрипт недоступен текущему Интерфейсу.");
  if (compiled && technologyDestroyed(item)) return ui.notifications.warn("Этот скрипт уничтожен. Сначала отремонтируйте его.");
  if (compiled && technologyIntegrityCurrent(item) <= 0) return ui.notifications.warn("Целостность скрипта равна 0. Сначала отремонтируйте его.");

  if (compiled) {
    const deckId = currentDeckItemId(actor);
    const deck = deckDisplay(actor, deckId);
    if (!deckId || !deck) return ui.notifications.warn("Сначала подключите и выберите текущую кибердеку.");
    const current = normalizedCompiledScriptIdsForDeck(actor, deckId, level);
    const limit = compiledScriptLimit(actor, level);
    const next = [...new Set([...current, slug])];
    if (next.length > limit) return ui.notifications.warn(`Для ${deck.name} доступно только ${limit} слотов компиляции.`);
    // One script may only be compiled in one deck at a time.
    let state = await ensureMultiDeckState(actor);
    for (const otherId of Object.keys(state.decks ?? {})) {
      if (otherId === deckId) continue;
      const runtime = state.decks[otherId] ?? {};
      if ((runtime.compiledQuickhackIds ?? []).includes(slug)) state = updateDeckRuntimeState(state, otherId, {
        ...runtime, compiledQuickhackIds: runtime.compiledQuickhackIds.filter((key) => key !== slug),
      });
    }
    state = updateDeckRuntimeState(state, deckId, { ...state.decks?.[deckId], compiledQuickhackIds: next });
    // Assign one slug and persist its runtime in a single atomic document update.
    await actor.update(compiledQuickhackFlagPatch({ namespace: FLAG, slug, compiled: true, deckId, multiDeck: state }), { render: false });
    ui.notifications.info(`${cleanModuleName(item.name)}: скомпилирован в ${deck.name}.`);
    return;
  }
  let state = await ensureMultiDeckState(actor);
  for (const otherId of Object.keys(state.decks ?? {})) {
    const runtime = state.decks[otherId] ?? {};
    if ((runtime.compiledQuickhackIds ?? []).includes(slug)) state = updateDeckRuntimeState(state, otherId, {
      ...runtime, compiledQuickhackIds: runtime.compiledQuickhackIds.filter((key) => key !== slug),
    });
  }
  // Never save a shortened map via a regular flag update: Foundry deep-merges
  // objects and would silently keep the removed assignment, making the card
  // appear compiled again on the next render.
  await actor.update(compiledQuickhackFlagPatch({ namespace: FLAG, slug, compiled: false, multiDeck: state }), { render: false });
  ui.notifications.info(`${cleanModuleName(item.name)}: снят из кибердеки.`);
}

/** Connect a selected owned deck before compiling, without creating script Items. */
async function connectAndCompileQuickhack(actor, deckId, slug) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const deck = actor.items.get(deckId);
  if (!deck || moduleCategory(deck) !== "cyberdecks" || technologyDestroyed(deck) || technologyIntegrityCurrent(deck) <= 0) {
    return ui.notifications.warn("Выберите исправную кибердеку персонажа для компиляции скрипта.");
  }
  await connectOwnedDeck(actor, deckId, { chat: true });
  // Do not compile into a deck that failed to connect (or select).
  if (currentDeckItemId(actor) !== deckId) return false;
  await setCompiledScript(actor, slug, true);
  return true;
}

async function ensureGrantedQuickhacks(actor, { notify = false } = {}) {
  if (!actor?.isOwner) return { created: 0, compiled: 0, attached: 0 };
  const hasDedication = actorHasModuleItem(actor, "netrunner-dedication");
  if (!hasDedication || actorHasModuleItem(actor,"full-arsenal") || actor.getFlag(FLAG, "starterQuickhacksInitialized")) return { created: 0, compiled: 0, attached: 0 };
  const deckId = currentDeckItemId(actor);
  if (!deckId) return { created: 0, compiled: 0, attached: 0 };
  const starterSlugs = QUICKHACK_GRANTS_BY_FEAT["netrunner-dedication"] ?? [];
  const current = normalizedCompiledScriptIdsForDeck(actor, deckId);
  const next = [...new Set([...current, ...starterSlugs.slice(0,2)])].slice(0, compiledScriptLimit(actor));
  const assignments = assignmentMap(actor, "quickhackAssignments");
  for (const slug of next) assignments[slug] = deckId;
  let state = await ensureMultiDeckState(actor);
  state = updateDeckRuntimeState(state, deckId, { ...state.decks?.[deckId], compiledQuickhackIds: next });
  await updateActorModuleFlags(actor, {
    quickhackAssignments: assignments,
    starterQuickhacksInitialized: true,
  });
  await writeMultiDeckState(actor, state);
  if (notify) ui.notifications.info(`Начальные скрипты Интерфейса доступны только в окне Нетраннинга: скомпилировано ${next.length - current.length}.`);
  return { created: 0, compiled: next.length - current.length, attached: next.length };
}

async function migrateEmbeddedQuickhacks(actor) {
  if (!actor?.isOwner) return 0;
  const originals = actorQuickhackItems(actor);
  if (!originals.length) return 0;
  // Preserve every owned script (including homebrew and damaged copies) before deletion.
  const sources = quickhackSavedSources(actor);
  const states = quickhackStates(actor);
  const idToSlug = {};
  const assignments = assignmentMap(actor, "quickhackAssignments");
  const legacyState = actor.getFlag(FLAG, "multiDeck") ?? multiDeckState(actor);
  for (const item of originals) {
    const slug = moduleSlug(item);
    if (!slug) continue; // Never delete unidentified foreign documents.
    idToSlug[item.id] = slug;
    const snapshot = item.toObject();
    delete snapshot._id; delete snapshot._stats; delete snapshot.folder;
    snapshot.flags ??= {};
    snapshot.flags[FLAG] ??= {};
    const grantedByFeat = Object.entries(QUICKHACK_GRANTS_BY_FEAT).some(([feat, list]) =>
      actorHasModuleItem(actor, feat) && list.includes(slug));
    snapshot.flags[FLAG].virtualManual = !grantedByFeat;
    sources[slug] = snapshot;
    const flags = item.flags?.[FLAG] ?? {};
    states[slug] = {
      ...(states[slug] ?? {}),
      integrityCurrent: technologyIntegrityCurrent(item),
      destroyed: technologyDestroyed(item),
      ...(flags.repairRetryAfter != null ? { repairRetryAfter: flags.repairRetryAfter } : {}),
      ...(flags.replacementCostRequired != null ? { replacementCostRequired: flags.replacementCostRequired } : {}),
    };
    const physicalDeck = item.system?.containerId ?? flags.attachedDeck?.id;
    if (physicalDeck && !assignments[item.id]) assignments[item.id] = physicalDeck;
  }
  const mapped = remapQuickhackReferences(assignments, legacyState, actor.getFlag(FLAG, "compiledQuickhacks"), idToSlug);
  // Write data before removing the Item documents; never risk losing custom descriptions.
  await updateActorModuleFlags(actor, {
    virtualQuickhackSources: sources,
    virtualQuickhackStates: states,
    quickhackAssignments: mapped.assignments,
    multiDeck: mapped.multiDeck,
    compiledQuickhacks: mapped.legacyCompiled,
    virtualQuickhackMigration: VIRTUAL_QUICKHACK_MIGRATION,
  });
  // Disconnect PF2e GrantItem ownership to prevent deleting a quickhack
  // from cascading into its granting class feat.
  const grantsUpdates = [];
  for (const feat of actor.itemTypes?.feat ?? []) {
    const original = feat.flags?.pf2e?.itemGrants;
    if (!original || typeof original !== "object") continue;
    const filtered = Object.fromEntries(Object.entries(original).filter(([, grant]) => !idToSlug[grant?.id]));
    if (Object.keys(filtered).length !== Object.keys(original).length) {
      grantsUpdates.push({ _id: feat.id, "flags.pf2e.itemGrants": filtered });
    }
  }
  if (grantsUpdates.length) await actor.updateEmbeddedDocuments("Item", grantsUpdates, { render: false });
  const ungrantUpdates = originals.filter((item) => item.flags?.pf2e?.grantedBy)
    .map((item) => ({ _id: item.id, "flags.pf2e.-=grantedBy": null }));
  if (ungrantUpdates.length) await actor.updateEmbeddedDocuments("Item", ungrantUpdates, { render: false });

  const ids = originals.filter((item) => Boolean(idToSlug[item.id])).map((item) => item.id);
  const result = await deleteExistingActorItems(actor, ids, { render: false });
  return result.removed;
}

function isQuickhackGrantRule(rule) {
  return rule?.key === "GrantItem" && String(rule?.uuid ?? "").includes(`${MODULE_ID}.netrunner-quickhacks-v2`);
}

async function refreshOwnedInterfaceFeatTemplates(actor) {
  if (!actor?.isOwner && !game.user?.isGM) return 0;
  let updated = 0;
  for (const featSlug of Object.keys(QUICKHACK_GRANTS_BY_FEAT)) {
    const owned = actorModuleItem(actor, featSlug);
    if (!owned || moduleCategory(owned) !== "feats") continue;
    const template = await findModuleItem(featSlug);
    if (!template) continue;
    const nextRules = (template.system?.rules ?? []).filter((rule) => !isQuickhackGrantRule(rule)).map((rule) => fu.deepClone(rule));
    const nextDescription = String(template.system?.description?.value ?? "");
    const currentRules = owned.system?.rules ?? [];
    const currentDescription = String(owned.system?.description?.value ?? "");
    const revised = currentDescription.replace("Автоматически добавляются в инвентарь:", "В библиотеке Интерфейса открываются следующие быстрые скрипты:");
    const safeDescription = revised===nextDescription || !currentDescription ? nextDescription : revised;
    if (JSON.stringify(currentRules) === JSON.stringify(nextRules) && currentDescription === safeDescription) continue;
    await owned.update({
      "system.rules": nextRules,
      "system.description.value": safeDescription,
      [`flags.${FLAG}.version`]: VERSION,
    }, { render: false });
    updated += 1;
  }
  return updated;
}

function ownedNetrunnerActors() {
  return game.actors
    .filter((actor) => ["character", "npc"].includes(actor.type) && !actor.getFlag?.(FLAG, "summonedBlackIce") && !actor.getFlag?.(FLAG, "digitalActorTemplate") && (game.user.isGM || actor.isOwner))
    .sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
}

function selectedTargetActor() {
  return [...game.user.targets]?.[0]?.actor ?? null;
}

function statisticDcValue(statistic) {
  const dc = statistic?.dc;
  if (typeof dc === "number") return dc;
  if (typeof dc?.value === "number") return dc.value;
  return Number(dc?.value?.value ?? 0) || null;
}

async function rollComputersCheck(actor, { defense = null, label = "Проверка Компьютеров", rollOptions = [], modifier = 0, callback = null, target: chosen, dc: explicitDC, includesHeat=false } = {}) {
  if (!actor) return ui.notifications.warn("Выберите персонажа.");
  const statistic = actor.getStatistic?.("computers") ?? actor.skills?.computers ?? actor.system?.skills?.computers;
  const target = chosen===undefined?selectedTargetActor():chosen;
  const targetTokens = [...(game.user?.targets ?? [])].filter(t => t.actor);
  const markedOptions = targetTokens.length === 1 && targetTokens[0].actor===target ? subclassTargetRollOptions(actor, targetTokens[0].document?.uuid) : [];
  let dc = null;
  let resolvedDefense = defense;
  if (defense && target) {
    if (defense === "scan-guard") {
      const deception = target.getStatistic?.("deception") ?? target.skills?.deception ?? target.system?.skills?.deception;
      const stealth = target.getStatistic?.("stealth") ?? target.skills?.stealth ?? target.system?.skills?.stealth;
      const selected = selectHighestScanDefense({ deception: statisticDcValue(deception), stealth: statisticDcValue(stealth) });
      if (selected) {
        resolvedDefense = selected.defense;
        dc = { value: selected.value, label: `${target.name}: ${DEFENSE_LABELS[selected.defense]}` };
      } else {
        resolvedDefense = null;
        ui.notifications.warn(`${target.name}: не удалось определить КС Обмана или КС Скрытности; бросок выполняется без автоматической КС.`);
      }
    } else {
      const targetStatistic = target.getStatistic?.(defense) ?? target.saves?.[defense] ?? target.system?.saves?.[defense];
      const value = statisticDcValue(targetStatistic);
      if (value) dc = { value, label: `${target.name}: ${DEFENSE_LABELS[defense] ?? defense}` };
    }
  }

  if(explicitDC!=null&&Number.isFinite(Number(explicitDC)))dc={value:Number(explicitDC),label:target?.name??label};
  let rollStatistic = statistic;
  const heat=includesHeat||typeof runner==="undefined"?0:rules.heatPenalty(actor,runner.current(actor));
  const numericModifier = (Number(modifier) || 0)+heat;
  const modifierClass = game.pf2e?.Modifier ?? game.sf2e?.Modifier;
  if (numericModifier && statistic?.clone && modifierClass) {
    const mapModifier = new modifierClass({
      slug: "netrunning-map",
      label: "Поправка сетевой проверки",
      modifier: numericModifier,
      type: "untyped",
    });
    rollStatistic = statistic.clone({ check: { modifiers: [mapModifier] } });
  }

  if(numericModifier && rollStatistic===statistic && dc){
    dc={...dc,value:dc.value-numericModifier,label:dc.label+" · с учётом поправки "+formatSigned(numericModifier)};
  }
  const roller = rollStatistic?.check?.roll ?? rollStatistic?.roll;
  if (typeof roller === "function") {
    return roller.call(rollStatistic.check ?? rollStatistic, {
      dc,
      label,
      extraRollOptions: ["action:netrunning", resolvedDefense ? `target:defense:${resolvedDefense}` : "target:defense:none", ...rollOptions, ...markedOptions],
      ...(typeof callback === "function" ? { callback: (roll, outcome, message) => callback(roll, outcome, message, { dc, target, resolvedDefense }) } : {}),
    });
  }

  const checkModifier = getComputers(actor) + (dc && rollStatistic===statistic?0:numericModifier);
  const roll = await new Roll(`1d20 + ${checkModifier}`).evaluate();
  const message = await roll.toMessage({
    speaker: ChatMessage.getSpeaker({ actor }),
    flavor: `${label}${dc ? ` против КС ${dc.value}` : ""}`,
  });
  if (typeof callback === "function") await callback(roll, null, message, { dc, target, resolvedDefense });
  return message;
}

function extractRollTotal(result) {
  const candidates = [
    result?.total,
    result?._total,
    result?.roll?.total,
    result?.check?.total,
    result?.rolls?.[0]?.total,
    result?.message?.rolls?.[0]?.total,
  ];
  for (const candidate of candidates) {
    const value = Number(candidate);
    if (Number.isFinite(value)) return value;
  }
  return null;
}


function networkAttackTurnKey(actor) {
  const combat = game.combat;
  if (!combat?.started || !actor) return null;
  return `${combat.id}:${Number(combat.round ?? 0)}:${Number(combat.turn ?? -1)}:${actor.id}`;
}

function networkAttackTracker(actor) {
  const key = networkAttackTurnKey(actor);
  if (!key) return { key: null, count: 0 };
  const stored = actor.getFlag?.(FLAG, "networkAttackTracker") ?? {};
  return { key, count: stored.key === key ? Math.max(0, Number(stored.count) || 0) : 0 };
}

async function recordNetworkAttackUse(actor, tracker) {
  if (!tracker?.key || !actor?.setFlag) return;
  await actor.setFlag(FLAG, "networkAttackTracker", { key: tracker.key, count: tracker.count + 1 });
}

async function rollNetworkAttack(actor, sourceItem = null) {
  if (!actor) return ui.notifications.warn("Выберите персонажа.");
  const targetTokens = [...(game.user?.targets ?? [])].filter((token) => token?.actor);
  if (targetTokens.length !== 1) return ui.notifications.warn("Для Сетевой Атаки выберите ровно одну цель.");
  const targetActor = targetTokens[0].actor;
  const prediction = digitalStratagemState(actor, targetTokens[0].document?.uuid);
  if (prediction && prediction.mode !== 'attack') return ui.notifications.warn('Стратагема навыка запрещает Сетевую атаку против отмеченной цели. Выберите другую цель или используйте разрешённый режим.');
  if (prediction && typeof actor.getStatistic?.('computers')?.check?.roll !== 'function') return ui.notifications.warn('Для применения предсказанного кубика нужен штатный бросок Компьютеров системы.');
  const attackTargetOptions = [...(targetActor.getSelfRollOptions?.('target') ?? []), ...subclassTargetRollOptions(actor, targetTokens[0].document?.uuid), ...networkTargetOptions(targetActor)];
  let strategic = null;
  const targetComputers = targetActor.getStatistic?.("computers") ?? targetActor.skills?.computers ?? targetActor.system?.skills?.computers;
  const dcValue = statisticDcValue(targetComputers);
  if (!dcValue) return ui.notifications.warn(`${targetActor.name}: не удалось определить КС Компьютеров.`);

  if(typeof runner!=="undefined" && (targetActor.isOwner||rules.has(targetActor,'digital-double')) && targetActor!==actor && (await runner.defend(targetActor,actor,"attack","computers")).miss)return;
  const matrix=typeof runner!=="undefined"&&runner.attackMark(actor,targetActor.uuid);
  if(matrix)attackTargetOptions.push('target:condition:off-guard');
  const tracker = networkAttackTracker(actor);
  const mapPenalty = networkAttackMapPenalty(tracker.count);
  let damagePromise = null;
  const resolveDamage = (roll, context = {}) => {
    if (damagePromise) return damagePromise;
    const degree = degreeFromCheckRoll(roll, Number(context.dc?.value ?? dcValue));
    const plan = networkAttackDamagePlan(degree);
    if (!plan) return null;
    const recipient = plan.recipient === "self" ? actor : targetActor;
    const targetOptions = plan.recipient === "target" ? attackTargetOptions : [];
    damagePromise = rollDamage({
      actor,
      sourceItem: plan.attackCompatible ? sourceItem : null,
      targetActor: recipient,
      targetOptions,
      targetAmbiguous: false,
      tier: plan.tier,
      type: "mental",
      attackCompatible: plan.attackCompatible,
      damageKind: 'network-attack',
      strategic: plan.recipient === 'target' ? strategic : null,
      multiplier: plan.multiplier,
      flavor: plan.recipient === "self"
        ? "Сетевая Атака — обратная связь"
        : degree === 3
          ? "Сетевая Атака — критический успех"
          : "Сетевая Атака — успех",
    });
    return damagePromise;
  };

  const result = await rollComputersCheck(actor, {
    defense: "computers",
    label: "Сетевая Атака",
    modifier: mapPenalty,
    rollOptions: [
      "netrunning:check:network-attack",
      "trait:attack",
      `netrunning:map:${Math.min(tracker.count, 2)}`,
    ],
    callback: async (roll, _outcome, message, context) => {
      const check = message?.flags?.sf2e?.context ?? message?.flags?.pf2e?.context;
      if (prediction && check?.substitutions?.some(s => s.slug === 'devise-a-stratagem' && s.selected)) {
        strategic = { substituted: true, checkId: message.uuid ?? message.id, targetUuid: targetActor.uuid };
      }
      await resolveDamage(roll ?? message, context);
    },
  });
  if (!result) return result;
  await recordNetworkAttackUse(actor, tracker);
  if(typeof runner!=="undefined"){
    if(matrix)await runner.save(actor,{matrixTarget:null});
    await runner.afterHostile(actor,false);
  }
  await (damagePromise ?? resolveDamage(result, { dc: { value: dcValue }, target: targetActor, resolvedDefense: "computers" }));
  return result;
}

function cloakCheckState(actor) {
  const stored = actor?.getFlag?.(FLAG, "cloakCheck");
  const rawValue = stored && typeof stored === "object" ? (stored.value ?? stored.total) : stored;
  const value = Number(rawValue);
  if (!Number.isFinite(value)) return null;
  return {
    value,
    recordedAt: Number(stored?.recordedAt ?? stored?.timestamp ?? 0) || null,
    userId: stored?.userId ?? null,
  };
}

async function recordCloakCheck(actor, rollResult) {
  if (!actor) return ui.notifications.warn("Выберите персонажа для броска Плаща.");
  if (!actor.isOwner) return ui.notifications.warn("У вас нет прав изменять КС Плаща этого персонажа.");
  const value = extractRollTotal(rollResult);
  if (!Number.isFinite(value)) {
    ui.notifications.warn("Бросок Плаща выполнен, но итог не удалось прочитать автоматически.");
    return null;
  }
  await actor.setFlag(FLAG, "cloakCheck", {
    value,
    recordedAt: Date.now(),
    userId: game.user.id,
  });
  ui.notifications.info(`КС Плаща записана: ${value}.`);
  return value;
}

export async function rollCloakCheck(actor = null) {
  actor ??= actorFromContext();
  if (!actor) return ui.notifications.warn("Выберите персонажа или токен.");

  let recordPromise = null;
  const recordOnce = (source) => {
    if (recordPromise) return recordPromise;
    if (!Number.isFinite(extractRollTotal(source))) return null;
    recordPromise = recordCloakCheck(actor, source);
    return recordPromise;
  };

  const result = await rollComputersCheck(actor, {
    label: "Плащ",
    modifier: Number(!!rules.state(actor).cloakBonus),
    rollOptions: ["netrunning:check:cloak"],
    callback: async (roll, _outcome, message) => {
      await recordOnce(roll ?? message);
    },
  });
  await (recordPromise ?? recordOnce(result));
  if(recordPromise && rules.state(actor).cloakBonus)await runner.save(actor,{cloakBonus:false});
  if (!recordPromise) ui.notifications.warn("Бросок Плаща выполнен, но итог не удалось записать автоматически.");
  if (netrunnerInterfaceApp?.rendered && netrunnerInterfaceApp.actorId === actor.id) {
    await netrunnerInterfaceApp.render({ force: true });
  }
  return result;
}

async function clearCloakCheck(actor) {
  if (!actor) return ui.notifications.warn("Выберите персонажа.");
  if (!actor.isOwner) return ui.notifications.warn("У вас нет прав изменять КС Плаща этого персонажа.");
  await actor.unsetFlag(FLAG, "cloakCheck");
}

async function setCloakCheckValue(actor, value) {
  if (!actor) return ui.notifications.warn("Выберите персонажа.");
  if (!actor.isOwner) return ui.notifications.warn("У вас нет прав изменять КС Плаща этого персонажа.");
  const normalized = normalizeCloakValue(value);
  if (normalized === null) return ui.notifications.warn("Введите числовое значение КС Плаща от 0 до 99.");
  await actor.setFlag(FLAG, "cloakCheck", { value: normalized, recordedAt: Date.now(), userId: game.user.id, manual: true });
  ui.notifications.info(`КС Плаща установлена: ${normalized}.`);
  return normalized;
}

async function adjustCloakCheckValue(actor, delta) {
  const current = cloakCheckState(actor)?.value;
  if (!Number.isFinite(current)) return ui.notifications.warn("Сначала выполните бросок Плаща или задайте его КС вручную.");
  return setCloakCheckValue(actor, current + Number(delta ?? 0));
}

function actorActionPresets(actor) {
  return normalizeActionPresets(actor?.getFlag?.(FLAG, "actionPresets") ?? actor?.flags?.[FLAG]?.actionPresets);
}

async function saveActionPresets(actor, presets) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав изменять пресеты этого персонажа.");
  const normalized = normalizeActionPresets(presets);
  await actor.setFlag(FLAG, "actionPresets", normalized);
  return normalized;
}

async function createActionPreset(actor, name) {
  const normalizedName = String(name ?? "").trim().slice(0, 80);
  if (!normalizedName) return ui.notifications.warn("Введите название пресета.");
  const presets = actorActionPresets(actor);
  const preset = { id: fu.randomID(12), name: normalizedName, entries: [] };
  await saveActionPresets(actor, [...presets, preset]);
  return preset;
}

async function promptPresetName(title, current = "") {
  const DialogV2 = foundry.applications?.api?.DialogV2;
  if (!DialogV2?.input) return null;
  const result = await DialogV2.input({
    window: { title },
    content: `<div class="sf2e-netrunning-journal"><div class="form-group"><label>Название</label><input type="text" name="name" maxlength="80" value="${fu.escapeHTML(current)}" autofocus></div></div>`,
    ok: { label: "Сохранить" },
    rejectClose: false,
    modal: true,
  });
  return result ? String(result.name ?? "").trim() : null;
}

async function renameActionPreset(actor, presetId) {
  const presets = actorActionPresets(actor);
  const preset = presets.find((entry) => entry.id === presetId);
  if (!preset) return ui.notifications.warn("Пресет не найден.");
  const name = await promptPresetName("Переименовать пресет", preset.name);
  if (!name) return;
  preset.name = name;
  await saveActionPresets(actor, presets);
}

async function deleteActionPreset(actor, presetId) {
  const presets = actorActionPresets(actor);
  const preset = presets.find((entry) => entry.id === presetId);
  if (!preset) return;
  const DialogV2 = foundry.applications?.api?.DialogV2;
  const confirmed = DialogV2?.confirm ? await DialogV2.confirm({
    window: { title: "Удалить пресет" },
    content: `<p>Удалить подкатегорию «<strong>${fu.escapeHTML(preset.name)}</strong>» и все ссылки внутри неё?</p>`,
    yes: { label: "Удалить" },
    no: { label: "Отмена" },
  }) : false;
  if (!confirmed) return;
  await saveActionPresets(actor, presets.filter((entry) => entry.id !== presetId));
}

async function addEntryToPreset(actor, kind, ref) {
  if (kind !== "action" || !ref) return ui.notifications.warn("В пресет можно добавлять только основные действия.");
  let presets = actorActionPresets(actor);
  const DialogV2 = foundry.applications?.api?.DialogV2;
  if (!DialogV2?.input) return ui.notifications.warn("Диалог Foundry VTT недоступен.");
  const options = presets.map((preset) => `<option value="${preset.id}">${fu.escapeHTML(preset.name)}</option>`).join("");
  const result = await DialogV2.input({
    window: { title: "Добавить в пресет действий" },
    content: `<div class="sf2e-netrunning-journal"><div class="form-group"><label>Подкатегория</label><select name="presetId"><option value="__new__">+ Новый пресет</option>${options}</select></div><div class="form-group"><label>Название нового пресета</label><input name="newName" maxlength="80" placeholder="Например: Подключение"></div></div>`,
    ok: { label: "Добавить" },
    rejectClose: false,
    modal: true,
  });
  if (!result) return;
  let presetId = String(result.presetId ?? "__new__");
  if (presetId === "__new__") {
    const created = await createActionPreset(actor, result.newName || "Новый пресет");
    if (!created) return;
    presetId = created.id;
    presets = actorActionPresets(actor);
  }
  const preset = presets.find((entry) => entry.id === presetId);
  if (!preset) return ui.notifications.warn("Пресет не найден.");
  if (!preset.entries.some((entry) => entry.kind === kind && entry.ref === ref)) preset.entries.push({ kind, ref });
  await saveActionPresets(actor, presets);
  ui.notifications.info(`Добавлено в пресет «${preset.name}».`);
  return preset.id;
}

async function removeEntryFromPreset(actor, presetId, kind, ref) {
  const presets = actorActionPresets(actor);
  const preset = presets.find((entry) => entry.id === presetId);
  if (!preset) return;
  preset.entries = preset.entries.filter((entry) => !(entry.kind === kind && entry.ref === ref));
  await saveActionPresets(actor, presets);
}

async function rollOwnedQuickhack(actor, item) {
  if (!item || moduleCategory(item) !== "quickhacks") return ui.notifications.warn("Быстрый скрипт недоступен в Интерфейсе.");
  if (technologyDestroyed(item)) return ui.notifications.warn("Этот скрипт уничтожен. Сначала отремонтируйте его.");
  if (technologyIntegrityCurrent(item) <= 0) return ui.notifications.warn("Целостность скрипта равна 0. Сначала отремонтируйте его.");
  if (!quickhackIsAvailable(item, netrunnerInterfaceLevel(actor))) return ui.notifications.warn("Этот скрипт недоступен текущему уровню Интерфейса.");
  const slug = moduleSlug(item);
  const current=currentDeckItemId(actor);
  if(!current||!normalizedCompiledScriptIdsForDeck(actor,current).includes(slug))return ui.notifications.warn("Скрипт не подготовлен на текущей кибердеке.");
  return runner.script(actor,item);
}

async function getPackDocuments(collection) {
  if (packDocumentsCache.has(collection)) return packDocumentsCache.get(collection);
  const pack = game.packs.get(collection);
  if (!pack) return [];
  const fields = [`flags.${FLAG}.slug`, `flags.${FLAG}.iceProfile`, `flags.${FLAG}.deck`, `flags.${FLAG}.software`, `flags.${FLAG}.hardware`, `flags.${FLAG}.hardwareSlots`];
  const index = await pack.getIndex({ fields });
  const documents = (await Promise.all(index.map((entry) => pack.getDocument(entry._id)))).filter(Boolean);
  packDocumentsCache.set(collection, documents);
  return documents;
}

async function getPackDocumentsMany(collections = []) {
  const groups = await Promise.all(collections.map((collection) => getPackDocuments(collection)));
  return groups.flat();
}


// v3.15.43: Restore the original shared-capacity slots for built-in decks.
// Only update legacy split layouts; player-customized layouts stay untouched.
const RESTORED_UNIVERSAL_DECKS = Object.freeze({
  "deck-poor": { old: [3, 2, 0], restored: [0, 0, 5] },
  "deck-standard": { old: [4, 3, 0], restored: [0, 0, 7] },
  "deck-excellent": { old: [5, 4, 0], restored: [0, 0, 9] },
  "deck-kirama-advanced": { old: [4, 1, 0], restored: [0, 0, 5] },
  "deck-microtech-scout": { old: [3, 2, 0], restored: [0, 0, 5] },
  "deck-raven-phoenix": { old: [4, 2, 0], restored: [0, 0, 6] },
  "deck-sgi-spellbook": { old: [6, 0, 0], restored: [0, 0, 6] },
  "deck-zetatech-kaliya": { old: [6, 3, 0], restored: [3, 0, 6] },
  "deck-zetatech-micromat": { old: [7, 2, 0], restored: [0, 0, 9] },
});

function restoredDeckUpdate(item) {
  const flags = item?.flags?.[FLAG] ?? {};
  if (flags.category !== "cyberdecks") return null;
  const rule = RESTORED_UNIVERSAL_DECKS[flags.slug];
  if (!rule) return null;
  const slots = flags.deck ?? {};
  const actual = [Number(slots.programSlots ?? 0), Number(slots.hardwareSlots ?? 0), Number(slots.universalSlots ?? 0)];
  if (actual.some((n, i) => n !== rule.old[i])) return null;
  const [programSlots, hardwareSlots, universalSlots] = rule.restored;
  const slotText = flags.slug === "deck-zetatech-kaliya"
    ? "3 специальных Зенитки + 6 универсальных"
    : `${universalSlots} универсальных`;
  const description = item.system?.description?.value;
  let repairedDescription = description;
  if (typeof description === "string") {
    repairedDescription = description.replace(
      /(<strong>слоты:<\/strong>\s*)[^;<]+(?=;\s*<strong>потоки:<\/strong>)/i,
      (_, prefix) => `${prefix}${slotText}`,
    );
    repairedDescription = repairedDescription.replace(
      /(data-slots=")[0-9]+("\s+data-threads=)/,
      (_, prefix, suffix) => `${prefix}${programSlots + universalSlots}${suffix}`,
    );
  }
  const update = {
    _id: item.id,
    [`flags.${FLAG}.deck.programSlots`]: programSlots,
    [`flags.${FLAG}.deck.hardwareSlots`]: hardwareSlots,
    [`flags.${FLAG}.deck.universalSlots`]: universalSlots,
    [`flags.${FLAG}.deck.slots`]: programSlots + universalSlots,
    [`flags.${FLAG}.deck.hardwareCapacity`]: hardwareSlots + universalSlots,
    [`flags.${FLAG}.version`]: VERSION,
  };
  if (repairedDescription !== description) update["system.description.value"] = repairedDescription;
  return update;
}

async function restoreLegacyUniversalDeckSlots() {
  if (!game.user?.isGM) return 0;
  let restored = 0;
  for (const actor of game.actors ?? []) {
    const changes = actor.items?.filter?.((item) => restoredDeckUpdate(item))
      .map((item) => restoredDeckUpdate(item)) ?? [];
    if (!changes.length) continue;
    try {
      await actor.updateEmbeddedDocuments("Item", changes, { render: false });
      restored += changes.length;
    } catch (error) {
      console.error(`${MODULE_ID} | universal deck slot migration: actor ${actor.name}`, error);
    }
  }
  for (const item of game.items ?? []) {
    const update = restoredDeckUpdate(item);
    if (!update) continue;
    try {
      const { _id, ...changes } = update;
      await item.update(changes, { render: false });
      restored += 1;
    } catch (error) {
      console.error(`${MODULE_ID} | universal deck slot migration: item ${item.name}`, error);
    }
  }
  if (restored > 0) ui.notifications.info(`Нетраннинг ${VERSION}: восстановлены универсальные слоты у ${restored} ранее выданных кибердек.`);
  return restored;
}

function deckDataFromItem(item) {
  const base = fu.deepClone(item?.getFlag?.(FLAG, "deck") ?? item?.flags?.[FLAG]?.deck ?? {});
  const description = item?.system?.description?.value ?? "";
  const range = Number(base.range ?? description.match(/data-range=["'](\d+)["']/)?.[1] ?? 30);
  const universalSlots = Number(base.universalSlots ?? 0);
  const programSlots = Number(base.programSlots ?? (base.slots ?? 0));
  const hardwareSlots = Number(base.hardwareSlots ?? 0);
  return {
    slug: moduleSlug(item),
    name: item?.name ?? "Кибердека",
    programSlots,
    hardwareSlots,
    universalSlots,
    slots: Number(base.slots ?? (programSlots + universalSlots)),
    hardwareCapacity: Number(base.hardwareCapacity ?? (hardwareSlots + universalSlots)),
    threads: Number(base.threads ?? 0),
    range,
    bonus: Number(base.bonus ?? 0),
    overheatMax: Number(base.overheatMax ?? 3),
    integrity: Number(base.integrity ?? item?.system?.hp?.max ?? 0),
    defense: Number(base.defense ?? 0),
    itemId: item?.id ?? null,
  };
}

function ownedCyberdeckIds(actor) {
  return actorModuleItems(actor, "cyberdecks").map((item) => item.id);
}

function moduleFlagValuesEqual(left, right) {
  if (left === right) return true;
  try { return JSON.stringify(left) === JSON.stringify(right); }
  catch (_error) { return false; }
}

/**
 * Persist several sf2e-netrunning actor flags in a single document update.
 * Unchanged values are skipped so SF2e does not re-run prepareData needlessly.
 * This is especially important with localization modules that wrap physical
 * item name generation on every actor preparation pass.
 */
async function updateActorModuleFlags(actor, values = {}, { unset = [] } = {}) {
  if (!actor?.isOwner) return false;
  const current = actor?.flags?.[FLAG] ?? {};
  const update = {};

  for (const [key, value] of Object.entries(values ?? {})) {
    if (!moduleFlagValuesEqual(current?.[key], value)) update[`flags.${FLAG}.${key}`] = value;
  }
  for (const rawKey of unset ?? []) {
    const key = String(rawKey ?? "").trim();
    if (key && Object.prototype.hasOwnProperty.call(current, key)) update[`flags.${FLAG}.-=${key}`] = null;
  }

  if (!Object.keys(update).length) return false;
  await actor.update(update, { render: false });
  return true;
}

function legacyMultiDeckState(actor) {
  const oldDeck = fu.deepClone(actor?.getFlag?.(FLAG, "cyberdeck") ?? {});
  const deckId = String(oldDeck?.itemId ?? "").trim() || null;
  let state = normalizeMultiDeckState({}, ownedCyberdeckIds(actor));
  if (!deckId || !actor?.items?.get?.(deckId)) return state;
  state = connectDeckState(state, deckId);

  const legacyActive = Array.isArray(actor?.getFlag?.(FLAG, "activeSoftware")) ? actor.getFlag(FLAG, "activeSoftware") : [];
  const legacyCompiled = Array.isArray(actor?.getFlag?.(FLAG, "compiledQuickhacks")) ? actor.getFlag(FLAG, "compiledQuickhacks") : [];
  const activeSoftwareIds = legacyActive.filter((id) => actor?.items?.get?.(id)?.system?.containerId === deckId);
  const compiledQuickhackIds = legacyCompiled.map((entry) =>
    actorQuickhackItems(actor).find((item) => item.id === entry)?.getFlag(FLAG, "slug") ?? entry
  ).filter((slug) => quickhackOwnedSlugs(actor).has(slug));
  state = updateDeckRuntimeState(state, deckId, {
    overheat: Number(oldDeck.overheat ?? 0),
    threadsUsed: Number(oldDeck.threadsUsed ?? 0),
    activeSoftwareIds,
    activeBlackIceIds: activeSoftwareIds.filter((id) => moduleCategory(actor?.items?.get?.(id)) === "blackIce"),
    compiledQuickhackIds,
  });
  return state;
}

function multiDeckState(actor) {
  const raw = actor?.getFlag?.(FLAG, "multiDeck");
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? normalizeMultiDeckState(raw, ownedCyberdeckIds(actor))
    : legacyMultiDeckState(actor);
}

async function syncLegacyCurrentDeckMirrors(actor, state = multiDeckState(actor)) {
  if (!actor?.isOwner) return;
  const currentId = state.currentDeckId;
  if (!currentId) {
    await updateActorModuleFlags(actor, {
      activeSoftware: [],
      compiledQuickhacks: [],
    }, { unset: ["cyberdeck"] });
    return;
  }
  const deck = deckDisplay(actor, currentId);
  const runtime = state.decks?.[currentId] ?? {};
  const values = {
    activeSoftware: [...(runtime.activeSoftwareIds ?? [])],
    compiledQuickhacks: [...(runtime.compiledQuickhackIds ?? [])],
  };
  if (deck) values.cyberdeck = deck;
  await updateActorModuleFlags(actor, values);
}

async function writeMultiDeckState(actor, state, { syncLegacy = true } = {}) {
  const normalized = normalizeMultiDeckState(state, ownedCyberdeckIds(actor));
  await updateActorModuleFlags(actor, { multiDeck: normalized });
  if (syncLegacy) await syncLegacyCurrentDeckMirrors(actor, normalized);
  return normalized;
}

async function ensureMultiDeckState(actor) {
  if (!actor?.isOwner) return multiDeckState(actor);
  const existing = actor?.getFlag?.(FLAG, "multiDeck");
  const normalized = existing && typeof existing === "object" && !Array.isArray(existing)
    ? normalizeMultiDeckState(existing, ownedCyberdeckIds(actor))
    : legacyMultiDeckState(actor);
  if (!existing || JSON.stringify(existing) !== JSON.stringify(normalized)) {
    return writeMultiDeckState(actor, normalized);
  }
  return normalized;
}

function connectedDeckIds(actor) {
  return multiDeckState(actor).connectedDeckIds.slice(0, 3);
}

function currentDeckItemId(actor) {
  return multiDeckState(actor).currentDeckId ?? null;
}

function connectedDeckItems(actor) {
  return connectedDeckIds(actor).map((id) => actor?.items?.get?.(id)).filter(Boolean);
}

function deckRuntime(actor, deckId) {
  const id = String(deckId ?? "").trim();
  if (!id) return { overheat: 0, threadsUsed: 0, activeSoftwareIds: [], activeBlackIceIds: [], compiledQuickhackIds: [] };
  return fu.deepClone(multiDeckState(actor).decks?.[id] ?? { overheat: 0, threadsUsed: 0, activeSoftwareIds: [], activeBlackIceIds: [], compiledQuickhackIds: [] });
}

function adjustDeckForActor(actor, deck, deckId = deck?.itemId ?? currentDeckItemId(actor)) {
  const result = fu.deepClone(deck);
  const bonuses = archetypeBonuses(actor);
  const home = rules.state(actor).prep?.deck ?? actor.getFlag?.(FLAG,'multiDeck')?.connectedDeckIds?.[0] ?? ownedCyberdeckIds(actor)[0];
  const programBonus = home===deckId ? Number(bonuses.programSlots ?? 0) || Number(actorHasModuleItem(actor,"neural-partition")) : 0;
  const threadFallback = (actorHasModuleItem(actor, "parallel-threads") ? 1 : 0) + (actorHasModuleItem(actor, "black-ice-master") ? 1 : 0);
  const threadBonus = Number(bonuses.threads ?? 0) || threadFallback;
  const overheatBonus = Number(bonuses.overheatMax ?? 0) || (actorHasModuleItem(actor, "safe-overclock") ? 4 : 0);

  result.programSlots = Number(result.programSlots ?? 0) + programBonus;
  result.threads = Number(result.threads ?? 0) + threadBonus;
  result.overheatMax = Math.max(Number(result.overheatMax ?? 3), overheatBonus || 3);
  result.range=rules.rangeFor(actor,result.range,deckId && hasInstalledHardware(actor,"hardware-range-upgrade",deckId));
  result.slots = Number(result.programSlots ?? 0) + Number(result.universalSlots ?? 0);
  result.hardwareCapacity = Number(result.hardwareSlots ?? 0) + Number(result.universalSlots ?? 0);
  return result;
}

function deckDisplay(actor, deckId) {
  const id = String(deckId ?? "").trim();
  if (!id) return null;
  const ownedDeck = actor?.items?.get?.(id);
  if (!ownedDeck || moduleCategory(ownedDeck) !== "cyberdecks") return null;
  const runtime = deckRuntime(actor, id);
  const state = adjustDeckForActor(actor, deckDataFromItem(ownedDeck), id);
  state.overheat = Number(runtime.overheat ?? 0);
  state.threadsUsed = Number(runtime.threadsUsed ?? 0);
  state.itemId = id;
  state.slug ??= moduleSlug(ownedDeck);
  state.name ??= ownedDeck.name;
  state.programSlots = Number(state.programSlots ?? state.slots ?? 0);
  state.hardwareSlots = Number(state.hardwareSlots ?? 0);
  state.universalSlots = Number(state.universalSlots ?? 0);
  state.slots = Number(state.programSlots + state.universalSlots);
  state.hardwareCapacity = Number(state.hardwareSlots + state.universalSlots);
  state.threads = Number(state.threads ?? 0);
  state.overheatMax = Number(state.overheatMax ?? 3);
  return state;
}

// Deck distance is an owned-item setting, not a global actor flag. Changes to
// one deck must not overwrite compendium originals or any other owned decks.
async function setOwnedDeckRange(actor, deckId, rawRange) {
  if (!actor?.isOwner) {
    ui.notifications.warn("Нет прав на редактирование кибердеки.");
    return false;
  }
  const item = actor.items?.get?.(String(deckId ?? ""));
  if (!item || moduleCategory(item) !== "cyberdecks") {
    ui.notifications.warn("Кибердека не найдена у персонажа.");
    return false;
  }
  const range = parseCyberdeckRange(rawRange);
  if (range === null) {
    ui.notifications.warn("Введите целую дистанцию от 0 до 9999 футов.");
    return false;
  }
  if (deckDataFromItem(item).range === range) return true;

  await actor.updateEmbeddedDocuments("Item", [{ _id: item.id, [`flags.${FLAG}.deck.range`]: range }]);
  // The current-deck mirror is used by legacy macros and needs the new value.
  if (currentDeckItemId(actor) === item.id) {
    await syncLegacyCurrentDeckMirrors(actor);
    const deck = deckDisplay(actor, item.id);
    const effect = actor.itemTypes?.effect?.find((entry) => entry.getFlag?.(FLAG, "activeDeckEffect"));
    const effectDeckId = effect?.getFlag?.(FLAG, "deck")?.itemId ?? effect?.flags?.[FLAG]?.deck?.itemId;
    if (deck && effect && effectDeckId === item.id) {
      await actor.updateEmbeddedDocuments("Item", [{
        _id: effect.id,
        [`flags.${FLAG}.deck.range`]: deck.range,
        "system.description.value": activeDeckEffectDescription(deck),
      }]);
    }
  }
  const effective = deckDisplay(actor, item.id)?.range ?? range;
  ui.notifications.info(`Дальность «${item.name}»: ${range} фт.${effective !== range ? ` С оборудованием: ${effective} фт.` : ""}`);
  return true;
}

function activeDeckDisplay(actor) {
  return deckDisplay(actor, currentDeckItemId(actor));
}

function assignmentMap(actor, flagName) {
  const stored = actor?.getFlag?.(FLAG, flagName);
  return stored && typeof stored === "object" && !Array.isArray(stored) ? fu.deepClone(stored) : {};
}

function storedActiveDeckItemId(actor) {
  const rawMulti = actor?.getFlag?.(FLAG, "multiDeck") ?? {};
  const current = String(rawMulti?.currentDeckId ?? "").trim();
  if (current) return current;
  const stored = actor?.getFlag?.(FLAG, "cyberdeck") ?? {};
  const storedItemId = String(stored?.itemId ?? "").trim();
  if (storedItemId) return storedItemId;
  const storedSlug = String(stored?.slug ?? "").trim();
  if (!storedSlug) return null;
  return actorModuleItem(actor, storedSlug)?.id ?? null;
}

function activeDeckItemId(actor) {
  return currentDeckItemId(actor) ?? storedActiveDeckItemId(actor);
}

async function postCyberdeckEventToChat(actor, kind, { deck = null, fromDeck = null, toDeck = null } = {}) {
  if (!actor) return;
  const names = {
    deck: deck?.name ?? "Кибердека",
    from: fromDeck?.name ?? "Кибердека",
    to: toDeck?.name ?? "Кибердека",
  };
  const contentByKind = {
    switch: `<strong>Переключение кибердеки — 1 действие:</strong> текущая дека → <b>${fu.escapeHTML(names.deck)}</b>.`,
    connect: `<strong>Подключение кибердеки — 1 действие:</strong> <b>${fu.escapeHTML(names.deck)}</b> подключена.`,
    replace: `<strong>Смена кибердеки — 3 действия:</strong> <b>${fu.escapeHTML(names.from)}</b> отключена и заменена на <b>${fu.escapeHTML(names.to)}</b>.`,
    disconnect: `<strong>Отключение кибердеки:</strong> <b>${fu.escapeHTML(names.deck)}</b> отключена; её запущенное ПО остановлено.`,
  };
  const content = contentByKind[kind];
  if (!content) return;
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="sf2e-net-panel sf2e-net-deck-event" data-deck-event="${fu.escapeHTML(kind)}">${content}</div>`,
  });
}

async function setCurrentDeck(actor, deckId, { chat = false } = {}) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const item = actor?.items?.get?.(deckId);
  if (!item || moduleCategory(item) !== "cyberdecks") return ui.notifications.warn("Кибердека не найдена на персонаже.");
  if (technologyDestroyed(item) || technologyIntegrityCurrent(item) <= 0) return ui.notifications.warn("Эта кибердека неработоспособна.");
  let state = await ensureMultiDeckState(actor);
  if (!state.connectedDeckIds.includes(deckId)) return ui.notifications.warn("Эта кибердека не подключена. Подключите её за 1 действие, если есть свободное место; иначе смените одну из подключённых дек за 3 действия.");
  if (state.currentDeckId === deckId) return state;
  state = switchCurrentDeckState(state, deckId);
  await writeMultiDeckState(actor, state);
  await syncDeckRuntime(actor);
  const deck = deckDisplay(actor, deckId);
  if (deck) await createActiveDeckEffect(actor, deck);
  ui.notifications.info(`${actor.name}: ${item.name} выбрана текущей кибердекой — 1 действие.`);
  if (chat) await postCyberdeckEventToChat(actor, "switch", { deck: item });
  return state;
}

async function dismissBlackIceForDeck(actor, deckId) {
  const ids = activeSoftwareIdsForDeck(actor, deckId);
  for (const id of ids) {
    const item = actor?.items?.get?.(id);
    if (moduleCategory(item) === "blackIce") await dismissBlackIce({ ownerActor: actor, itemId: id, silent: true });
  }
}

async function disconnectOwnedDeck(actor, deckId, { silent = false, chat = false } = {}) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  let state = await ensureMultiDeckState(actor);
  if (!state.connectedDeckIds.includes(deckId)) return state;
  await dismissBlackIceForDeck(actor, deckId);
  state = disconnectDeckState(state, deckId);
  await writeMultiDeckState(actor, state);
  await syncDeckRuntime(actor);
  const disconnectedItem = actor.items.get(deckId);
  if (!silent) ui.notifications.info(`${disconnectedItem?.name ?? "Кибердека"}: отключена. Запущенное ПО этой деки остановлено.`);
  if (chat) await postCyberdeckEventToChat(actor, "disconnect", { deck: disconnectedItem });
  return state;
}

async function connectOwnedDeck(actor, deckId, { chat = false } = {}) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const item = actor?.items?.get?.(deckId);
  if (!item || moduleCategory(item) !== "cyberdecks") return ui.notifications.warn("Кибердека не найдена на персонаже.");
  if (technologyDestroyed(item) || technologyIntegrityCurrent(item) <= 0) return ui.notifications.warn("Эта кибердека неработоспособна. Сначала отремонтируйте её.");
  let state = await ensureMultiDeckState(actor);
  if (state.connectedDeckIds.includes(deckId)) return setCurrentDeck(actor, deckId, { chat });
  if (state.connectedDeckIds.length >= 3) {
    return ui.notifications.warn("Все 3 места заняты. Используйте «Сменить кибердеку» — 3 действия.");
  }
  state = connectDeckState(state, deckId);
  await writeMultiDeckState(actor, state);
  await migrateActorAssignments(actor);
  await syncDeckRuntime(actor);
  const deck = deckDisplay(actor, deckId);
  if (state.currentDeckId === deckId && deck) await createActiveDeckEffect(actor, deck);
  ui.notifications.info(`${actor.name}: ${item.name} подключена — 1 действие.${state.currentDeckId === deckId ? " Она выбрана текущей." : ""}`);
  if (chat) await postCyberdeckEventToChat(actor, "connect", { deck: item });
  return state;
}

async function replaceOwnedDeck(actor, deckId, replaceDeckId, { chat = false } = {}) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const item = actor?.items?.get?.(deckId);
  const replaced = actor?.items?.get?.(replaceDeckId);
  if (!item || moduleCategory(item) !== "cyberdecks") return ui.notifications.warn("Новая кибердека не найдена на персонаже.");
  if (!replaced || moduleCategory(replaced) !== "cyberdecks") return ui.notifications.warn("Выберите подключённую кибердеку для замены.");
  if (technologyDestroyed(item) || technologyIntegrityCurrent(item) <= 0) return ui.notifications.warn("Новая кибердека неработоспособна. Сначала отремонтируйте её.");
  let state = await ensureMultiDeckState(actor);
  if (state.connectedDeckIds.includes(deckId)) return ui.notifications.warn("Эта кибердека уже подключена. Для смены текущей используйте «Переключиться» — 1 действие.");
  if (!state.connectedDeckIds.includes(replaceDeckId)) return ui.notifications.warn("Выбранная для замены кибердека сейчас не подключена.");
  const replacedWasCurrent = state.currentDeckId === replaceDeckId;
  await dismissBlackIceForDeck(actor, replaceDeckId);
  state = disconnectDeckState(state, replaceDeckId);
  state = connectDeckState(state, deckId);
  if (replacedWasCurrent) state = switchCurrentDeckState(state, deckId);
  await writeMultiDeckState(actor, state);
  await migrateActorAssignments(actor);
  await syncDeckRuntime(actor);
  const deck = deckDisplay(actor, deckId);
  if (state.currentDeckId === deckId && deck) await createActiveDeckEffect(actor, deck);
  ui.notifications.info(`${actor.name}: ${replaced.name} заменена на ${item.name} — 3 действия.${state.currentDeckId === deckId ? " Новая дека выбрана текущей." : ""}`);
  if (chat) await postCyberdeckEventToChat(actor, "replace", { fromDeck: replaced, toDeck: item });
  return state;
}

function actorSoftwareItems(actor) {
  return [...actorModuleItems(actor, "programs"), ...actorModuleItems(actor, "blackIce")];
}

function actorHardwareItems(actor) {
  return actorModuleItems(actor, "hardware");
}

function snapshotNetrunnerFeatPlacement(actor) {
  const placement = {};
  for (const feat of actor?.itemTypes?.feat ?? []) {
    if (!moduleSlug(feat)) continue;
    placement[feat.id] = {
      location: feat.system?.location ?? null,
      levelTaken: feat.system?.level?.taken ?? null,
    };
  }
  return placement;
}

async function restoreNetrunnerFeatPlacement(actor, placement = {}) {
  if (!actor?.isOwner) return 0;
  const updates = [];
  for (const [id, saved] of Object.entries(placement)) {
    const feat = actor.items.get(id);
    if (!feat || feat.type !== "feat") continue;
    const currentLocation = feat.system?.location ?? null;
    const currentTaken = feat.system?.level?.taken ?? null;
    if (currentLocation !== saved.location || currentTaken !== saved.levelTaken) {
      updates.push({
        _id: id,
        "system.location": saved.location,
        "system.level.taken": saved.levelTaken,
      });
    }
  }
  if (updates.length) await actor.updateEmbeddedDocuments("Item", updates, { render: false });
  return updates.length;
}

function originalItemSourceUuid(item) {
  return item?.sourceId
    ?? item?.getFlag?.("core", "sourceId")
    ?? item?.flags?.core?.sourceId
    ?? item?._stats?.compendiumSource
    ?? null;
}

async function restoreForeignFeatCategories(actor) {
  if (!actor?.isOwner) return 0;
  const updates = [];

  for (const feat of actor.itemTypes?.feat ?? []) {
    // Никогда не меняем здесь способности самого модуля: для них существует
    // отдельная точечная проверка repairActorFeatCategories.
    if (moduleSlug(feat)) continue;

    const sourceUuid = originalItemSourceUuid(feat);
    if (!sourceUuid || !String(sourceUuid).startsWith("Compendium.")) continue;

    try {
      const source = await fromUuid(sourceUuid);
      const expected = source?.type === "feat" ? source.system?.category : null;
      if (!expected || feat.system?.category === expected) continue;
      updates.push({ _id: feat.id, "system.category": expected });
    } catch (error) {
      console.warn(`${MODULE_ID} | не удалось восстановить категорию ${feat.name}`, error);
    }
  }

  if (updates.length) await actor.updateEmbeddedDocuments("Item", updates, { render: false });
  return updates.length;
}

function itemAssignedDeckId(item, map = {}) {
  // Для физических предметов SF2e поле containerId является единственным актуальным
  // источником истины. Значение null означает, что предмет уже извлечён из деки;
  // устаревшие карты и флаги не должны снова помечать его установленным.
  const containerId = item?.system?.containerId ?? item?._source?.system?.containerId ?? null;
  if (typeof containerId === "string" && containerId.trim()) return containerId;

  const hasPhysicalContainerField = ["equipment", "backpack", "armor", "weapon", "consumable", "treasure"].includes(item?.type)
    || Object.prototype.hasOwnProperty.call(item?._source?.system ?? {}, "containerId");
  if (hasPhysicalContainerField) return null;

  // Резерв оставлен только для действительно старых непредметных документов,
  // которые ещё не прошли миграцию в системное снаряжение.
  return item?.getFlag?.(FLAG, "attachedDeck")?.id ?? map[item?.id] ?? null;
}

function assignedIdsForDeck(actor, flagName, validItems, deckId) {
  if (!deckId) return [];
  const map = assignmentMap(actor, flagName);
  return validItems.filter((item) => itemAssignedDeckId(item, map) === deckId).map((item) => item.id);
}

function assignedIds(actor, flagName, validItems, deckId = currentDeckItemId(actor)) {
  return assignedIdsForDeck(actor, flagName, validItems, deckId);
}

function installedQuickhackIdsForDeck(actor, deckId) {
  if (!deckId) return [];
  const owned = quickhackOwnedSlugs(actor);
  return Object.entries(assignmentMap(actor, "quickhackAssignments"))
    .filter(([slug, assignedDeck]) => assignedDeck === deckId && owned.has(slug))
    .map(([slug]) => slug);
}

function installedSoftwareIdsForDeck(actor, deckId) {
  return assignedIdsForDeck(actor, "softwareAssignments", actorSoftwareItems(actor), deckId);
}

function installedHardwareIdsForDeck(actor, deckId) {
  return assignedIdsForDeck(actor, "hardwareAssignments", actorHardwareItems(actor), deckId);
}

function installedQuickhackIds(actor) {
  return installedQuickhackIdsForDeck(actor, currentDeckItemId(actor));
}

function installedSoftwareIds(actor) {
  return installedSoftwareIdsForDeck(actor, currentDeckItemId(actor));
}

function installedHardwareIds(actor) {
  return installedHardwareIdsForDeck(actor, currentDeckItemId(actor));
}

function installedHardwareItems(actor, deckId = currentDeckItemId(actor)) {
  return installedHardwareIdsForDeck(actor, deckId).map((id) => actor?.items?.get?.(id)).filter(Boolean);
}

function installedHardwareCount(actor, slug, deckId = currentDeckItemId(actor)) {
  return installedHardwareItems(actor, deckId).filter((item) => moduleSlug(item) === slug).length;
}

function hasInstalledHardware(actor, slug, deckId = currentDeckItemId(actor)) {
  return installedHardwareCount(actor, slug, deckId) > 0;
}

function effectiveSoftwareSlotCost(actor, document, deckId = currentDeckItemId(actor)) {
  const base = moduleCategory(document)==="blackIce" ? rules.iceStats(actor,document,document.flags?.[FLAG]?.iceProfile??{}).slots : softwareSlotCost(document);
  if (moduleSlug(document) === "black-ice-skunk" && hasInstalledHardware(actor, "hardware-perfume-shop", deckId)) return Math.min(base, 1);
  return base;
}

function activeSoftwareIdsForDeck(actor, deckId) {
  if (!deckId) return [];
  const installed = new Set(installedSoftwareIdsForDeck(actor, deckId));
  const stored = deckRuntime(actor, deckId).activeSoftwareIds;
  return Array.isArray(stored) ? [...new Set(stored.filter((id) => installed.has(id)))] : [];
}

function activeSoftwareIds(actor) {
  return activeSoftwareIdsForDeck(actor, currentDeckItemId(actor));
}

function allActiveSoftwareIds(actor) {
  return [...new Set(connectedDeckIds(actor).flatMap((deckId) => activeSoftwareIdsForDeck(actor, deckId)))];
}

async function syncActiveProgramEffects(actor) {
  if (!actor?.isOwner) return;
  const activeSlugs = new Set(allActiveSoftwareIds(actor).map((id) => moduleSlug(actor.items.get(id))).filter(Boolean));
  for (const [programSlug, effectSlug] of PROGRAM_EFFECTS) {
    const shouldBeActive = activeSlugs.has(programSlug);
    const existing = actor.itemTypes?.effect?.filter((item) => item.getFlag(FLAG, "appliedEffect") === effectSlug) ?? [];
    if (shouldBeActive && !existing.length) {
      await applyManagedEffect({ slug: effectSlug, mode: "apply", target: "self", actor });
    } else if (!shouldBeActive && existing.length) {
      await deleteExistingActorItems(actor, existing.map((item) => item.id));
    }
  }
}

async function syncInstalledHardwareEffects(actor) {
  if (!actor?.isOwner) return;
  const deckId = currentDeckItemId(actor);
  const installedSlugs = new Set(installedHardwareItems(actor, deckId).map((item) => moduleSlug(item)).filter(Boolean));
  for (const [hardwareSlug, effectSlug] of HARDWARE_EFFECTS) {
    const shouldBeActive = Boolean(deckId) && installedSlugs.has(hardwareSlug);
    const existing = actor.itemTypes?.effect?.filter((item) => item.getFlag(FLAG, "appliedEffect") === effectSlug) ?? [];
    const matching = existing.filter((item) => item.getFlag(FLAG, "sourceDeckId") === deckId);
    if (shouldBeActive && !matching.length) {
      if (existing.length) await deleteExistingActorItems(actor, existing.map((item) => item.id));
      await applyManagedEffect({ slug: effectSlug, mode: "apply", target: "self", actor, sourceDeckId: deckId });
    } else if (!shouldBeActive && existing.length) {
      await deleteExistingActorItems(actor, existing.map((item) => item.id));
    } else if (shouldBeActive && existing.length > matching.length) {
      await deleteExistingActorItems(actor, existing.filter((item) => item.getFlag(FLAG, "sourceDeckId") !== deckId).map((item) => item.id));
    }
  }
}

const REPAIRABLE_CATEGORIES = new Set(["quickhacks", "programs", "blackIce", "hardware", "cyberdecks", "implants"]);

function isRepairableTechnology(item) {
  return Boolean(item && REPAIRABLE_CATEGORIES.has(moduleCategory(item)));
}

function technologyIntegrityMax(item) {
  const category = moduleCategory(item);
  const configuredHp = Number(item?.system?.hp?.max ?? 0);
  if (category === "blackIce") return Math.max(1, Number(iceProfile(item).integrity ?? softwareData(item).integrity ?? configuredHp ?? 1));
  if (category === "programs") {
    const configured = Number(softwareData(item).integrity ?? 0);
    if (configured > 0) return configured;
    return softwareData(item).programType === "defender" ? 4 : 3;
  }
  if (category === "quickhacks") return Math.max(1, Number(softwareData(item).integrity ?? configuredHp ?? 2) || 2);
  if (category === "hardware") return Math.max(1, Number(hardwareData(item).integrity ?? configuredHp ?? 4) || 4);
  if (category === "cyberdecks") {
    const deck = deckDataFromItem(item);
    const configured = Number(deck.integrity ?? configuredHp ?? 0);
    if (configured > 0) return configured;
    const level = Number(item?.system?.level?.value ?? 0);
    return level <= 1 ? 4 : level <= 5 ? 5 : level <= 10 ? 6 : 7;
  }
  if (category === "implants") return Math.max(1, Number(item?.getFlag?.(FLAG, "integrity") ?? item?.flags?.[FLAG]?.integrity ?? configuredHp ?? 4) || 4);
  return Math.max(0, configuredHp);
}

function technologyIntegrityCurrent(item) {
  const max = technologyIntegrityMax(item);
  const value = item?.getFlag?.(FLAG, "integrityCurrent") ?? item?.flags?.[FLAG]?.integrityCurrent ?? item?.system?.hp?.value;
  return Math.min(max, Math.max(0, Number(value ?? max)));
}

function technologyDefenseModifier(item) {
  const category = moduleCategory(item);
  if (category === "blackIce") return Number(iceProfile(item).defense ?? softwareData(item).defense ?? 0);
  if (category === "programs") return Number(softwareData(item).defense ?? 0);
  if (category === "quickhacks") return Number(softwareData(item).programDefense ?? 0);
  if (category === "hardware") return Number(hardwareData(item).defense ?? 0);
  if (category === "cyberdecks") return Number(deckDataFromItem(item).defense ?? 0);
  return Number(item?.getFlag?.(FLAG, "defense") ?? item?.flags?.[FLAG]?.defense ?? 0);
}

function technologyDestroyed(item) {
  return item?.getFlag?.(FLAG, "destroyed") === true || item?.flags?.[FLAG]?.destroyed === true;
}

function repairableTechnologyLabel(item) {
  return ({ quickhacks: "скрипт", programs: "программа", blackIce: "Чёрный ЛЁД", hardware: "аппаратный модуль", cyberdecks: "кибердека", implants: "киберимплант" })[moduleCategory(item)] ?? "технологический предмет";
}

function softwareIntegrityMax(item) { return technologyIntegrityMax(item); }
function softwareIntegrityCurrent(item) { return technologyIntegrityCurrent(item); }
function softwareDefenseModifier(item) { return technologyDefenseModifier(item); }
function softwareDestroyed(item) { return technologyDestroyed(item); }
function iceIntegrityMax(item) { return technologyIntegrityMax(item); }
function iceIntegrityCurrent(item) { return technologyIntegrityCurrent(item); }

function programSlotsUsedForDeck(actor, deckId) {
  return installedSoftwareIdsForDeck(actor, deckId).reduce((total, id) => total + effectiveSoftwareSlotCost(actor, actor.items.get(id), deckId), 0);
}

function hardwareSlotsUsedForDeck(actor, deckId) {
  return installedHardwareIdsForDeck(actor, deckId).reduce((total, id) => total + hardwareSlotCost(actor.items.get(id)), 0);
}

function programSlotsUsed(actor) {
  return programSlotsUsedForDeck(actor, currentDeckItemId(actor));
}

function hardwareSlotsUsed(actor) {
  return hardwareSlotsUsedForDeck(actor, currentDeckItemId(actor));
}

function slotCapacityState(deck, programUsed = 0, hardwareUsed = 0) {
  deck ??= {};
  const programDedicated = Number(deck.programSlots ?? deck.slots ?? 0);
  const hardwareDedicated = Number(deck.hardwareSlots ?? 0);
  const universal = Number(deck.universalSlots ?? 0);
  const programOverflow = Math.max(0, programUsed - programDedicated);
  const hardwareOverflow = Math.max(0, hardwareUsed - hardwareDedicated);
  const universalUsed = programOverflow + hardwareOverflow;
  return {
    programDedicated,
    hardwareDedicated,
    universal,
    programUsed,
    hardwareUsed,
    programOverflow,
    hardwareOverflow,
    universalUsed,
    universalFree: Math.max(0, universal - universalUsed),
    programMaxNow: programDedicated + Math.max(0, universal - hardwareOverflow),
    hardwareMaxNow: hardwareDedicated + Math.max(0, universal - programOverflow),
    valid: universalUsed <= universal,
  };
}

function threadUsageForIds(actor, ids) {
  let programs = 0;
  let blackIce = 0;
  for (const id of ids) {
    const item = actor.items.get(id);
    if (!item) continue;
    const cost = softwareThreadCost(item);
    if (moduleCategory(item) === "blackIce") blackIce += cost;
    else programs += cost;
  }
  return { programs, blackIce, total: programs + blackIce };
}

function threadUsageBreakdownForDeck(actor, deckId) {
  return threadUsageForIds(actor, activeSoftwareIdsForDeck(actor, deckId));
}

function threadUsageBreakdown(actor) {
  return threadUsageBreakdownForDeck(actor, currentDeckItemId(actor));
}

async function syncDeckRuntime(actor) {
  let state = await ensureMultiDeckState(actor);
  let nextState = state;

  for (const deckId of state.connectedDeckIds) {
    const deckItem = actor?.items?.get?.(deckId);
    if (!deckItem || moduleCategory(deckItem) !== "cyberdecks") {
      nextState = disconnectDeckState(nextState, deckId);
      continue;
    }

    const installed = new Set(installedSoftwareIdsForDeck(actor, deckId));
    const runtime = nextState.decks?.[deckId] ?? {};
    const validActive = [...new Set(runtime.activeSoftwareIds ?? [])].filter((id) => {
      const item = actor.items.get(id);
      return installed.has(id) && item && softwareIntegrityCurrent(item) > 0 && !softwareDestroyed(item);
    });
    const usage = threadUsageForIds(actor, validActive);
    nextState = updateDeckRuntimeState(nextState, deckId, {
      ...runtime,
      activeSoftwareIds: validActive,
      activeBlackIceIds: validActive.filter((id) => moduleCategory(actor.items.get(id)) === "blackIce"),
      threadsUsed: usage.total,
      compiledQuickhackIds: [...new Set(runtime.compiledQuickhackIds ?? [])].filter((id) => installedQuickhackIdsForDeck(actor, deckId).includes(id)),
    });
  }

  if (JSON.stringify(nextState) !== JSON.stringify(state)) state = await writeMultiDeckState(actor, nextState);
  else state = nextState;

  await syncInstalledHardwareEffects(actor);
  await syncActiveProgramEffects(actor);

  const currentDeck = deckDisplay(actor, state.currentDeckId);
  if (currentDeck) {
    const usage = threadUsageBreakdownForDeck(actor, state.currentDeckId);
    await syncSystemResource(actor, "netrunning-threads", Math.max(0, Number(currentDeck.threads ?? 0) - usage.total));
    await syncSystemResource(actor, "netrunning-overheat", Number(currentDeck.overheat ?? 0));
    const effect = actor.itemTypes?.effect?.find((item) => item.getFlag(FLAG, "activeDeckEffect"));
    const effectDeckId = effect?.getFlag?.(FLAG, "deck")?.itemId ?? effect?.flags?.[FLAG]?.deck?.itemId ?? null;
    const oldDeck=effect?.flags?.[FLAG]?.deck;
    if (!effect || effectDeckId !== currentDeck.itemId || ['threads','overheatMax','range','programSlots'].some(k=>oldDeck?.[k]!==currentDeck[k])) await createActiveDeckEffect(actor, currentDeck);
  } else {
    await syncSystemResource(actor, "netrunning-threads", 0);
    await syncSystemResource(actor, "netrunning-overheat", 0);
    const old = actor.itemTypes?.effect?.filter((item) => item.getFlag(FLAG, "activeDeckEffect")) ?? [];
    if (old.length) await deleteExistingActorItems(actor, old.map((item) => item.id));
  }
}

async function migrateActorAssignments(actor) {
  if (!actor?.isOwner) return;
  await ensureMultiDeckState(actor);
  const currentDeckId = currentDeckItemId(actor);
  const deckIds = new Set(ownedCyberdeckIds(actor));
  const oldSoftware = actor.getFlag(FLAG, "installedSoftware");
  const maps = {
    softwareAssignments: assignmentMap(actor, "softwareAssignments"),
    hardwareAssignments: assignmentMap(actor, "hardwareAssignments"),
    quickhackAssignments: assignmentMap(actor, "quickhackAssignments"),
  };
  let changed = false;
  if (Array.isArray(oldSoftware) && currentDeckId) {
    for (const id of oldSoftware) if (actor.items.get(id) && !maps.softwareAssignments[id]) { maps.softwareAssignments[id] = currentDeckId; changed = true; }
    await actor.unsetFlag(FLAG, "installedSoftware");
  }

  for (const item of actor.items) {
    const category = moduleCategory(item);
    const flagName = category === "hardware" ? "hardwareAssignments" : category === "quickhacks" ? "quickhackAssignments" : ["programs", "blackIce"].includes(category) ? "softwareAssignments" : null;
    if (!flagName) continue;
    const physical = item.system?.containerId ?? item.getFlag(FLAG, "attachedDeck")?.id ?? maps[flagName][item.id] ?? null;
    if (physical && deckIds.has(physical)) {
      if (maps[flagName][item.id] !== physical) { maps[flagName][item.id] = physical; changed = true; }
      const deckItem = actor.items.get(physical);
      if (deckItem?.type === "backpack" && item.system?.containerId !== physical) {
        await item.update({ "system.containerId": physical, "system.equipped.carryType": deckItem.system?.stowing ? "stowed" : "worn", "system.equipped.handsHeld": 0, "system.equipped.inSlot": false });
        await item.setFlag(FLAG, "attachedDeck", { id: physical, name: deckItem.name, assignment: flagName });
      }
    } else if (maps[flagName][item.id] && !deckIds.has(maps[flagName][item.id])) {
      delete maps[flagName][item.id];
      changed = true;
    }
  }

  if (changed) {
    await updateActorModuleFlags(actor, {
      softwareAssignments: maps.softwareAssignments,
      hardwareAssignments: maps.hardwareAssignments,
      quickhackAssignments: maps.quickhackAssignments,
    });
  }
}

async function migrateActorCyberdecks(actor, { notify = false } = {}) {
  if (!actor?.isOwner) return 0;
  const legacy = actor.items.filter((item) => moduleCategory(item) === "cyberdecks" && item.type !== "backpack");
  let migrated = 0;
  for (const oldItem of legacy) {
    const template = await findModuleItem(moduleSlug(oldItem));
    if (!template || template.type !== "backpack") continue;
    const backup = oldItem.toObject();
    const source = template.toObject();
    source._id = oldItem.id;
    delete source.folder; delete source.sort; delete source.ownership;
    source.flags = fu.mergeObject(backup.flags ?? {}, source.flags ?? {}, { inplace: false, recursive: true, overwrite: true });
    source.system.equipped = fu.deepClone(backup.system?.equipped ?? source.system.equipped);
    try {
      const deletion = await deleteExistingActorItems(actor, [oldItem.id], { render: false });
      if (!deletion.removed) continue;
      await actor.createEmbeddedDocuments("Item", [source], { keepId: true, render: false });
      migrated += 1;
    } catch (error) {
      console.error(`${MODULE_ID} | cyberdeck migration`, oldItem.name, error);
      if (!actor.items.get(backup._id)) await actor.createEmbeddedDocuments("Item", [backup], { keepId: true });
    }
  }
  if (notify && migrated) ui.notifications.info(`Кибердеки преобразованы в системные контейнеры: ${migrated}.`);
  return migrated;
}

async function detachPhysicalItemFromDeck(actor, item, allMaps) {
  // Сначала удаляем все вспомогательные назначения. Даже при наличии старых
  // данных интерфейс после снятия должен опираться на containerId: null.
  for (const map of Object.values(allMaps)) delete map[item.id];
  await updateActorModuleFlags(actor, {
    softwareAssignments: allMaps.softwareAssignments,
    hardwareAssignments: allMaps.hardwareAssignments,
    quickhackAssignments: allMaps.quickhackAssignments,
  });

  const update = {
    _id: item.id,
    "system.containerId": null,
    "system.equipped.carryType": "worn",
    "system.equipped.handsHeld": 0,
    "system.equipped.inSlot": false,
  };

  // Обновление через владельца гарантирует немедленное обновление embedded Item
  // и внутреннего кэша контейнеров SF2e.
  await actor.updateEmbeddedDocuments("Item", [update], { render: false });
  let refreshed = actor.items.get(item.id);

  // attachedDeck является только наследием старых версий. Удаляем его отдельным
  // вызовом, потому что синтаксис -= не во всех сборках Foundry одинаково
  // обновляет подготовленные данные документа.
  if (refreshed?.getFlag?.(FLAG, "attachedDeck") != null) {
    await refreshed.unsetFlag(FLAG, "attachedDeck");
    refreshed = actor.items.get(item.id);
  }

  // Повторная жёсткая очистка для предметов, мигрированных из ранних выпусков.
  if (refreshed?.system?.containerId) {
    await refreshed.update({ "system.containerId": null }, { render: false });
    refreshed = actor.items.get(item.id);
  }

  if (refreshed?.system?.containerId) {
    throw new Error(`Не удалось извлечь «${cleanModuleName(refreshed.name)}» из контейнера ${refreshed.system.containerId}.`);
  }
}

async function setAssignment(actor, flagName, itemId, install, { silent = false, deckId = null } = {}) {
  const item = actor?.items?.get(itemId);
  if (!item) return ui.notifications.warn("Предмет не найден в инвентаре персонажа.");

  const allMaps = {
    softwareAssignments: assignmentMap(actor, "softwareAssignments"),
    hardwareAssignments: assignmentMap(actor, "hardwareAssignments"),
    quickhackAssignments: assignmentMap(actor, "quickhackAssignments"),
  };

  if (install) {
    if (softwareDestroyed(item)) return ui.notifications.warn("Уничтоженную программу нельзя установить до ремонта.");
    deckId ??= currentDeckItemId(actor);
    const deck = deckDisplay(actor, deckId);
    const deckItem = deckId ? actor?.items?.get(deckId) : null;
    if (!deckId || !deck || !deckItem) return ui.notifications.warn("Сначала подключите и выберите текущую кибердеку.");

    for (const map of Object.values(allMaps)) delete map[itemId];
    allMaps[flagName][itemId] = deckId;

    await item.update({
      "system.containerId": deckId,
      "system.equipped.carryType": deckItem.system?.stowing ? "stowed" : "worn",
      "system.equipped.handsHeld": 0,
      "system.equipped.inSlot": false,
      [`flags.${FLAG}.attachedDeck`]: { id: deckId, name: deck.name, assignment: flagName },
    }, { render: false });

    await updateActorModuleFlags(actor, {
      softwareAssignments: allMaps.softwareAssignments,
      hardwareAssignments: allMaps.hardwareAssignments,
      quickhackAssignments: allMaps.quickhackAssignments,
    });
  } else {
    await detachPhysicalItemFromDeck(actor, item, allMaps);
  }

  actor.sheet?.render?.(false);
  if (!silent) ui.notifications.info(`${cleanModuleName(item.name)}: ${install ? `установлен в ${deckDisplay(actor, deckId)?.name ?? "текущую кибердеку"}` : "снят и возвращён в основной инвентарь"}.`);
}

async function forceDeactivateSoftware(actor, itemId) {
  if (!actor?.isOwner) return;
  const item = actor.items.get(itemId);
  if (moduleCategory(item) === "blackIce") await dismissBlackIce({ ownerActor: actor, itemId, silent: true });
  let state = await ensureMultiDeckState(actor);
  let changed = false;
  for (const deckId of Object.keys(state.decks ?? {})) {
    const runtime = state.decks[deckId] ?? {};
    if (!(runtime.activeSoftwareIds ?? []).includes(itemId)) continue;
    state = updateDeckRuntimeState(state, deckId, {
      ...runtime,
      activeSoftwareIds: (runtime.activeSoftwareIds ?? []).filter((id) => id !== itemId),
      activeBlackIceIds: (runtime.activeBlackIceIds ?? []).filter((id) => id !== itemId),
    });
    changed = true;
  }
  if (changed) await writeMultiDeckState(actor, state);
}

async function setSoftwareInstalled(actor, itemId, install, options={}) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const item = actor.items.get(itemId);
  if (!item || !["programs", "blackIce"].includes(moduleCategory(item))) return ui.notifications.warn("Программный предмет не найден на листе.");

  if (install) {
    if (technologyDestroyed(item)) return ui.notifications.warn("Этот предмет уничтожен. Сначала отремонтируйте его.");
    if (technologyIntegrityCurrent(item) <= 0) return ui.notifications.warn("Целостность предмета равна 0. Сначала отремонтируйте его.");
    const deckId = currentDeckItemId(actor);
    const deck = deckDisplay(actor, deckId);
    if (!deckId || !deck) return ui.notifications.warn("Сначала подключите и выберите текущую кибердеку.");
    const assignedDeckId = itemAssignedDeckId(item, assignmentMap(actor, "softwareAssignments"));
    if (assignedDeckId === deckId) return ui.notifications.info(`${cleanModuleName(item.name)} уже установлен в ${deck.name}.`);
    const pUsed = programSlotsUsedForDeck(actor, deckId);
    const hUsed = hardwareSlotsUsedForDeck(actor, deckId);
    const cost = effectiveSoftwareSlotCost(actor, item, deckId);
    const projected = slotCapacityState(deck, pUsed + cost, hUsed);
    if (!projected.valid) return ui.notifications.warn(`Недостаточно слотов в ${deck.name}: требуется ${cost}, свободно ${Math.max(0, projected.programMaxNow - pUsed)}.`);
    if(moduleCategory(item)==="programs" && rules.has(actor,"hardware-specialist") && !options.free){
      const legend=Number(actor.getStatistic?.("computers")?.rank??actor.skills?.computers?.rank)>=4;
      let time="1 минута";
      if(legend){
        const method=await runner.select("Аппаратный специалист",[["minute","За 1 минуту"],["actions","За 3 действия"]]);
        if(!method)return;
        if(method==="actions"){
          const session=rules.session(actor);
          if(session?.runnerBridge && !session.runnerSpend("hardware-specialist",3,"Установить программу"))return;
          time="◆◆◆";
        }
      }
      await runner.emit(actor,"Аппаратный специалист",item.name+" · установка · "+time);
    }
    await forceDeactivateSoftware(actor, itemId);
    await setAssignment(actor, "softwareAssignments", itemId, true, { deckId });
  } else {
    if (moduleCategory(item) === "blackIce") await dismissBlackIce({ ownerActor: actor, itemId, silent: true });
    await forceDeactivateSoftware(actor, itemId);
    await setAssignment(actor, "softwareAssignments", itemId, false);
  }
  await syncDeckRuntime(actor);
}

async function setHardwareInstalled(actor, itemId, install) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const item = actor.items.get(itemId);
  if (!item || moduleCategory(item) !== "hardware") return ui.notifications.warn("Аппаратный модуль не найден на листе.");

  if (install) {
    if (technologyDestroyed(item)) return ui.notifications.warn("Этот аппаратный модуль уничтожен. Сначала отремонтируйте его.");
    if (technologyIntegrityCurrent(item) <= 0) return ui.notifications.warn("Целостность аппаратного модуля равна 0. Сначала отремонтируйте его.");
    const deckId = currentDeckItemId(actor);
    const deck = deckDisplay(actor, deckId);
    if (!deckId || !deck) return ui.notifications.warn("Сначала подключите и выберите текущую кибердеку.");
    const assignedDeckId = itemAssignedDeckId(item, assignmentMap(actor, "hardwareAssignments"));
    if (assignedDeckId === deckId) return ui.notifications.info(`${cleanModuleName(item.name)} уже установлен в ${deck.name}.`);
    const pUsed = programSlotsUsedForDeck(actor, deckId);
    const hUsed = hardwareSlotsUsedForDeck(actor, deckId);
    const projected = slotCapacityState(deck, pUsed, hUsed + hardwareSlotCost(item));
    if (!projected.valid) return ui.notifications.warn(`Недостаточно аппаратных или универсальных слотов в ${deck.name}: требуется ${hardwareSlotCost(item)}.`);
    await setAssignment(actor, "hardwareAssignments", itemId, true, { deckId });
  } else {
    await setAssignment(actor, "hardwareAssignments", itemId, false);
  }
  await syncDeckRuntime(actor);
}

async function setSoftwareActive(actor, itemId, active, { silent = false } = {}) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const item = actor.items.get(itemId);
  if (!item) return;
  const assignedDeckId = itemAssignedDeckId(item, assignmentMap(actor, "softwareAssignments"));
  if (!assignedDeckId) return ui.notifications.warn("Сначала установите программу в кибердеку.");
  const state = await ensureMultiDeckState(actor);
  if (active && !state.connectedDeckIds.includes(assignedDeckId)) return ui.notifications.warn("Кибердека с этой программой сейчас не подключена. Подключите её за 1 действие при свободном месте или смените подключённую деку за 3 действия.");
  if (active && state.currentDeckId !== assignedDeckId) {
    const deckName = actor.items.get(assignedDeckId)?.name ?? "другую кибердеку";
    return ui.notifications.warn(`Переключитесь на ${deckName} — 1 действие — и затем запустите программу.`);
  }
  const deck = deckDisplay(actor, assignedDeckId);
  if (!deck) return ui.notifications.warn("Кибердека программы недоступна.");
  if (active && softwareDestroyed(item)) return ui.notifications.warn("Эта программа уничтожена. Сначала отремонтируйте её.");
  if (active && softwareIntegrityCurrent(item) <= 0) return ui.notifications.warn("Целостность программы равна 0. Она отключена и не может быть запущена до восстановления.");
  const current = activeSoftwareIdsForDeck(actor, assignedDeckId);
  let nextActive = current;
  if (active) {
    if (current.includes(itemId)) return;
    const usage = threadUsageBreakdownForDeck(actor, assignedDeckId);
    const cost = softwareThreadCost(item);
    if (usage.total + cost > Number(deck.threads ?? 0)) return ui.notifications.warn(`Недостаточно свободных потоков в ${deck.name}.`);
    nextActive = [...current, itemId];
  } else {
    if (!current.includes(itemId)) return;
    if (moduleCategory(item) === "blackIce") await dismissBlackIce({ ownerActor: actor, itemId, silent: true });
    nextActive = current.filter((id) => id !== itemId);
  }
  let nextState = await ensureMultiDeckState(actor);
  nextState = updateDeckRuntimeState(nextState, assignedDeckId, {
    ...nextState.decks?.[assignedDeckId],
    activeSoftwareIds: nextActive,
    activeBlackIceIds: nextActive.filter((id) => moduleCategory(actor.items.get(id)) === "blackIce"),
  });
  await writeMultiDeckState(actor, nextState);
  await syncDeckRuntime(actor);
  if (active && moduleCategory(item)==="blackIce") await runner.launched(actor,itemId);
  if (!silent) ui.notifications.info(`${cleanModuleName(item.name)} (${deck.name}): ${active ? "запущен" : "остановлен"}.`);
}

function repairDcForWorld(level) {
  return repairDcByLevel(level);
}

function itemPriceInEddies(item) {
  const flagged = Number(item?.flags?.[FLAG]?.economy?.priceEddies);
  if (Number.isFinite(flagged) && flagged >= 0) return flagged;
  // Для старых копий предметов до миграции используем числовое значение sp как
  // внутренний прокси 1:1 для €$. После «Синхронизировать предметы» точная цена
  // всегда хранится в flags.sf2e-netrunning.economy.priceEddies.
  const value = item?.system?.price?.value ?? {};
  return Number(value.pp ?? 0) * 100 + Number(value.gp ?? 0) * 10 + Number(value.sp ?? 0) + Number(value.cp ?? 0) / 10;
}

function formatEddies(value) {
  const amount = Math.max(0, Math.round(Number(value ?? 0)));
  if (amount <= 0) return "примерно 10% цены предмета";
  return `${amount.toLocaleString("ru-RU").replace(/\u00a0/g, " ")} €$`;
}

function degreeFromCheckRoll(roll, dc) {
  const direct = roll?.degreeOfSuccess;
  if (direct!=null && Number.isFinite(Number(direct))) return Number(direct);
  const outcome = roll?.options?.degreeOfSuccess ?? roll?.flags?.sf2e?.context?.outcome ?? roll?.flags?.pf2e?.context?.outcome;
  const names = { criticalFailure: 0, failure: 1, success: 2, criticalSuccess: 3, "critical-failure": 0, "critical-success": 3 };
  if (typeof outcome === "string" && outcome in names) return names[outcome];
  const total = Number(extractRollTotal(roll) ?? 0);
  let degree = total >= dc + 10 ? 3 : total >= dc ? 2 : total <= dc - 10 ? 0 : 1;
  const die = Number(roll?.dice?.[0]?.total ?? roll?.terms?.find?.((term) => term?.faces === 20)?.total ?? 0);
  if (die === 20) degree = Math.min(3, degree + 1);
  if (die === 1) degree = Math.max(0, degree - 1);
  return degree;
}

async function disableTechnologyAtZero(actor, item) {
  const category = moduleCategory(item);
  if (["programs", "blackIce"].includes(category)) {
    await forceDeactivateSoftware(actor, item.id);
  } else if (category === "cyberdecks" && connectedDeckIds(actor).includes(item.id)) {
    await disconnectOwnedDeck(actor, item.id, { silent: true });
  }
  await syncDeckRuntime(actor);
}

async function detachDestroyedTechnology(actor, item) {
  const category = moduleCategory(item);
  if (["programs", "blackIce"].includes(category)) await forceDeactivateSoftware(actor, item.id);
  if (category === "quickhacks") {
    await setCompiledScript(actor, moduleSlug(item), false);
  }
  if (category === "cyberdecks" && connectedDeckIds(actor).includes(item.id)) await disconnectOwnedDeck(actor, item.id, { silent: true });

  if (!item?._virtualQuickhack && ["quickhacks", "programs", "blackIce", "hardware"].includes(category)) {
    const allMaps = {
      softwareAssignments: assignmentMap(actor, "softwareAssignments"),
      hardwareAssignments: assignmentMap(actor, "hardwareAssignments"),
      quickhackAssignments: assignmentMap(actor, "quickhackAssignments"),
    };
    await detachPhysicalItemFromDeck(actor, item, allMaps);
  }
}

async function changeSoftwareIntegrity(actor, itemId, delta) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const item = actor.items.get(itemId) ?? await virtualQuickhackBySlug(actor, itemId);
  if (!isRepairableTechnology(item)) return ui.notifications.warn("Ремонтируемый технологический предмет не найден.");
  const max = technologyIntegrityMax(item);
  if (technologyDestroyed(item) && Number(delta) > 0) return ui.notifications.warn("Уничтоженный предмет можно восстановить только действием Ремонт.");
  const next = Math.min(max, Math.max(0, technologyIntegrityCurrent(item) + Number(delta)));
  await item.update({ [`flags.${FLAG}.integrityCurrent`]: next, "system.hp.max": max, "system.hp.value": next });
  if (next <= 0) {
    await disableTechnologyAtZero(actor, item);
    ui.notifications.warn(`${cleanModuleName(item.name)} потерял всю Целостность и отключён.`);
  }
}

async function destroyOwnedSoftware(actor, itemId) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const item = actor.items.get(itemId) ?? await virtualQuickhackBySlug(actor, itemId);
  if (!isRepairableTechnology(item)) return ui.notifications.warn("Ремонтируемый технологический предмет не найден.");
  if(moduleCategory(item)==="blackIce" && rules.has(actor,"black-ice-master") && !rules.used(actor,"master-repair") && !rules.state(actor).firstDestroyed)
    await runner.save(actor,{firstDestroyed:itemId});
  if (moduleCategory(item) === "blackIce") await dismissBlackIce({ ownerActor: actor, itemId, silent: true });
  await detachDestroyedTechnology(actor, item);
  const refreshed = actor.items.get(itemId) ?? item;
  const max = technologyIntegrityMax(refreshed);
  await refreshed.update({
    [`flags.${FLAG}.integrityCurrent`]: 0,
    [`flags.${FLAG}.destroyed`]: true,
    [`flags.${FLAG}.-=repairRetryAfter`]: null,
    "system.hp.max": max,
    "system.hp.value": 0,
  });
  await syncDeckRuntime(actor);
  ui.notifications.warn(`${cleanModuleName(item.name)} уничтожен и требует ремонта.`);
}

async function repairOwnedSoftware(actor, itemId) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const item = actor.items.get(itemId) ?? await virtualQuickhackBySlug(actor, itemId);
  if (!isRepairableTechnology(item)) return ui.notifications.warn("Ремонтируемый технологический предмет не найден.");
  const now = Number(game.time?.worldTime ?? 0);
  const level = Number(item.system?.level?.value ?? 0);
  const max = technologyIntegrityMax(item);
  if (!technologyDestroyed(item) && technologyIntegrityCurrent(item) >= max) return ui.notifications.info("Предмет уже имеет полную Целостность.");

  if(technologyDestroyed(item)&&moduleCategory(item)==="blackIce" && rules.has(actor,"black-ice-master") && rules.state(actor).firstDestroyed===itemId && !rules.used(actor,"master-repair") && await runner.confirm("Владыка Чёрного ЛЬДА","Завершить 10 минут ремонта без проверки?")){
    await item.update({["flags."+FLAG+".integrityCurrent"]:max,["flags."+FLAG+".destroyed"]:false,["flags."+FLAG+".-=replacementCostRequired"]:null,["flags."+FLAG+".-=repairRetryAfter"]:null,"system.hp.max":max,"system.hp.value":max});
    await runner.save(actor,{firstDestroyed:null},[["master-repair"]]);
    return runner.emit(actor,"Владыка Чёрного ЛЬДА",item.name+" · 10 минут ремонта, Целостность восстановлена.");
  }
  const criticalBonus = actor.getFlag?.(FLAG, "repairCriticalBonus") ?? null;
  if (criticalBonus && Number(criticalBonus.expiresAt ?? 0) > 0 && now > Number(criticalBonus.expiresAt)) {
    await actor.unsetFlag(FLAG, "repairCriticalBonus");
  } else if (criticalBonus && level <= Number(criticalBonus.maxLevel ?? -1)) {
    await item.update({
      [`flags.${FLAG}.integrityCurrent`]: max,
      [`flags.${FLAG}.destroyed`]: false,
      [`flags.${FLAG}.-=repairRetryAfter`]: null,
      [`flags.${FLAG}.-=replacementCostRequired`]: null,
      "system.hp.max": max,
      "system.hp.value": max,
    });
    await actor.unsetFlag(FLAG, "repairCriticalBonus");
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="sf2e-netrunning-journal"><h3>Дополнительный ремонт</h3><p>Бонус критического успеха использован: ${fu.escapeHTML(cleanModuleName(item.name))} восстановлен до ${max}/${max} Целостности без новой проверки.</p></div>`,
    });
    return;
  }

  const replacementRequired = item.getFlag(FLAG, "replacementCostRequired");
  if (replacementRequired) return ui.notifications.warn("Сначала отметьте замену повреждённых компонентов, затем повторите ремонт.");
  const retryAfter = Number(item.getFlag(FLAG, "repairRetryAfter") ?? 0);
  if (retryAfter > now) {
    const minutes = Math.ceil((retryAfter - now) / 60);
    return ui.notifications.warn(`Повторить ремонт можно примерно через ${minutes} мин. игрового времени.`);
  }

  const repair = repairDcByLevel(level);
  const dcValue = repair.dc;
  const variantLabel = "PWL";
  const statistic = actor.getStatistic?.("computers") ?? actor.skills?.computers ?? actor.system?.skills?.computers;
  const roller = statistic?.check?.roll ?? statistic?.roll;
  const duration = 10;
  let roll;
  if (typeof roller === "function") {
    roll = await roller.call(statistic.check ?? statistic, {
      dc: { value: dcValue, label: `КС ремонта (${variantLabel}) уровня ${level}` },
      label: `Ремонт: ${cleanModuleName(item.name)} — ${duration} минут`,
      extraRollOptions: ["action:netrunning", "action:repair-technology", `item:category:${moduleCategory(item)}`, "variant:proficiency-without-level"],
    });
  } else {
    roll = await new Roll(`1d20 + ${getComputers(actor)}`).evaluate();
    await roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor }), flavor: `Ремонт (${variantLabel}): ${cleanModuleName(item.name)} против КС ${dcValue}` });
  }
  if (!roll) return;
  const degree = degreeFromCheckRoll(roll, dcValue);
  if (degree >= 2) {
    await item.update({
      [`flags.${FLAG}.integrityCurrent`]: max,
      [`flags.${FLAG}.destroyed`]: false,
      [`flags.${FLAG}.-=repairRetryAfter`]: null,
      [`flags.${FLAG}.-=replacementCostRequired`]: null,
      "system.hp.max": max,
      "system.hp.value": max,
    });
    if (degree === 3) await actor.setFlag(FLAG, "repairCriticalBonus", { maxLevel: level, expiresAt: now + 600, sourceItemId: item.id });
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="sf2e-netrunning-journal"><h3>Ремонт: ${fu.escapeHTML(cleanModuleName(item.name))}</h3><p><strong>${degree === 3 ? "Критический успех" : "Успех"}.</strong> ${fu.escapeHTML(repairableTechnologyLabel(item))} восстановлен до ${max}/${max} Целостности.${degree === 3 ? ` Вы можете нажать «Ремонт» у ещё одного технологического предмета того же или меньшего уровня: он восстановится без новой проверки.` : ""}</p><p><strong>КС ${fu.escapeHTML(variantLabel)}:</strong> ${dcValue} = стандартная КС уровня ${level} (${repair.standard}) − уровень ${level}.</p></div>`,
    });
  } else if (degree === 1) {
    await item.setFlag(FLAG, "repairRetryAfter", now + 3600);
    ui.notifications.warn("Провал ремонта: повторить попытку можно через 1 час игрового времени.");
  } else {
    const replacementEddies = Math.max(0, Math.ceil(itemPriceInEddies(item) * 0.1));
    await item.setFlag(FLAG, "replacementCostRequired", replacementEddies || "ten-percent");
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="sf2e-netrunning-journal"><h3>Критический провал ремонта</h3><p>Компоненты «${fu.escapeHTML(cleanModuleName(item.name))}» требуют замены стоимостью <strong>${formatEddies(replacementEddies)}</strong>.</p><p>После замены компонентов повторите проверку Компьютеров против КС ${dcValue} (${fu.escapeHTML(variantLabel)}).</p></div>`,
    });
  }
}

async function acknowledgeReplacement(actor, itemId) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const item = actor.items.get(itemId) ?? await virtualQuickhackBySlug(actor, itemId);
  if (!isRepairableTechnology(item)) return ui.notifications.warn("Ремонтируемый технологический предмет не найден.");
  const required = item.getFlag(FLAG, "replacementCostRequired");
  if (!required) return ui.notifications.info("Замена компонентов для этого предмета не требуется.");
  await item.unsetFlag(FLAG, "replacementCostRequired");
  ui.notifications.info(`${cleanModuleName(item.name)}: замена компонентов отмечена. Теперь можно повторить ремонт.`);
}

async function deleteOwnedSoftware(actor, itemId) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const item = actor.items.get(itemId);
  if (!item || !["programs", "blackIce"].includes(moduleCategory(item))) return ui.notifications.warn("Программный предмет не найден.");
  const DialogV2 = foundry.applications?.api?.DialogV2;
  let confirmed = false;
  if (DialogV2?.confirm) {
    confirmed = await DialogV2.confirm({
      window: { title: "Удалить программный предмет" },
      content: `<p>Полностью удалить «<strong>${fu.escapeHTML(cleanModuleName(item.name))}</strong>» с листа персонажа? Это не ремонт и не снятие из кибердеки.</p>`,
      yes: { label: "Удалить" },
      no: { label: "Отмена" },
    });
  } else if (globalThis.Dialog?.confirm) {
    confirmed = await globalThis.Dialog.confirm({ title: "Удалить программный предмет", content: `<p>Удалить «${fu.escapeHTML(cleanModuleName(item.name))}» с листа?</p>` });
  } else {
    confirmed = globalThis.confirm?.(`Удалить «${cleanModuleName(item.name)}» с листа персонажа?`) ?? false;
  }
  if (!confirmed) return;
  if (moduleCategory(item) === "blackIce") await dismissBlackIce({ ownerActor: actor, itemId, silent: true });
  await forceDeactivateSoftware(actor, itemId);
  const maps = {
    softwareAssignments: assignmentMap(actor, "softwareAssignments"),
    hardwareAssignments: assignmentMap(actor, "hardwareAssignments"),
    quickhackAssignments: assignmentMap(actor, "quickhackAssignments"),
  };
  for (const map of Object.values(maps)) delete map[itemId];
  await updateActorModuleFlags(actor, {
    softwareAssignments: maps.softwareAssignments,
    hardwareAssignments: maps.hardwareAssignments,
    quickhackAssignments: maps.quickhackAssignments,
  });
  await deleteExistingActorItems(actor, [itemId]);
  await syncDeckRuntime(actor);
  ui.notifications.info(`${cleanModuleName(item.name)} полностью удалён с листа персонажа.`);
}

async function addModuleItemToActor(actor, slug) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const existing = actorModuleItem(actor, slug);
  if (existing) return existing;
  const template = await findModuleItem(slug);
  if (!template) return ui.notifications.warn("Предмет не найден в компедиуме модуля.");
  if (moduleCategory(template) === "quickhacks") {
    const virtual = await registerVirtualQuickhack(actor, template);
    ui.notifications.info(`${cleanModuleName(virtual.name)} доступен в Интерфейсе без добавления в инвентарь.`);
    return virtual;
  }
  const source = template.toObject();
  delete source._id; delete source.folder; delete source.sort; delete source.ownership;
  source.flags ??= {};
  source.flags[FLAG] = { ...(source.flags[FLAG] ?? {}), compendium: false, version: VERSION };
  if (isRepairableTechnology(template)) source.flags[FLAG].integrityCurrent = technologyIntegrityMax(template);
  const [created] = await actor.createEmbeddedDocuments("Item", [source]);
  ui.notifications.info(`${cleanModuleName(template.name)} добавлен на лист ${actor.name}.`);
  return created;
}

async function repairOwnedProgramLevels(actor) {
  if (!actor?.isOwner) return 0;
  const updates = [];
  for (const item of actorModuleItems(actor, "programs").filter((entry) => !isBuilderCustomItem(entry))) {
    const template = await findModuleItem(moduleSlug(item));
    if (!template || moduleCategory(template) !== "programs") continue;
    const expectedLevel = Number(template.system?.level?.value ?? 0);
    const expectedDescription = template.system?.description?.value ?? item.system?.description?.value ?? "";
    const expectedSoftware = softwareData(template);
    const patch = { _id: item.id };
    let changed = false;
    if (Number(item.system?.level?.value ?? 0) !== expectedLevel) {
      patch["system.level.value"] = expectedLevel;
      changed = true;
    }
    if (item.system?.description?.value !== expectedDescription) {
      patch["system.description.value"] = expectedDescription;
      changed = true;
    }
    if (JSON.stringify(softwareData(item)) !== JSON.stringify(expectedSoftware)) {
      patch[`flags.${FLAG}.software`] = expectedSoftware;
      changed = true;
    }
    const expectedIntegrity = softwareIntegrityMax(template);
    const currentIntegrity = Math.min(expectedIntegrity, softwareIntegrityCurrent(item));
    if (Number(item.system?.hp?.max ?? 0) !== expectedIntegrity || Number(item.system?.hp?.value ?? 0) !== currentIntegrity) {
      patch["system.hp.max"] = expectedIntegrity;
      patch["system.hp.value"] = currentIntegrity;
      patch[`flags.${FLAG}.integrityCurrent`] = currentIntegrity;
      changed = true;
    }
    if (changed) updates.push(patch);
  }
  if (updates.length) await actor.updateEmbeddedDocuments("Item", updates, { render: false });
  return updates.length;
}

async function repairOwnedTechnologyIntegrity(actor) {
  if (!actor?.isOwner) return 0;
  const updates = [];
  for (const item of actor.items.filter(isRepairableTechnology)) {
    const max = technologyIntegrityMax(item);
    const storedFlagCurrent = item.getFlag?.(FLAG, "integrityCurrent") ?? item.flags?.[FLAG]?.integrityCurrent;
    const hpMax = Number(item.system?.hp?.max ?? 0);
    const hpValue = Number(item.system?.hp?.value ?? 0);
    const hasStoredFlag = storedFlagCurrent !== null && storedFlagCurrent !== undefined && Number.isFinite(Number(storedFlagCurrent));
    const hasLegacyHp = hpMax > 0 && Number.isFinite(hpValue);
    const current = technologyDestroyed(item)
      ? 0
      : Math.min(max, Math.max(0, hasStoredFlag ? Number(storedFlagCurrent) : hasLegacyHp ? hpValue : max));
    const patch = { _id: item.id };
    let changed = false;
    if (Number(item.system?.hp?.max ?? 0) !== max) {
      patch["system.hp.max"] = max;
      changed = true;
    }
    if (Number(item.system?.hp?.value ?? 0) !== current) {
      patch["system.hp.value"] = current;
      changed = true;
    }
    if (Number(item.getFlag?.(FLAG, "integrityCurrent") ?? item.flags?.[FLAG]?.integrityCurrent ?? -1) !== current) {
      patch[`flags.${FLAG}.integrityCurrent`] = current;
      changed = true;
    }
    if (changed) updates.push(patch);
  }
  if (updates.length) await actor.updateEmbeddedDocuments("Item", updates, { render: false });
  return updates.length;
}

async function migrateActorSoftwareItems(actor, { notify = false } = {}) {
  if (!actor?.isOwner) return 0;
  const legacy = actor.items.filter((item) => ["quickhacks", "programs", "blackIce"].includes(moduleCategory(item)) && item.type !== "equipment");
  let migrated = 0;
  for (const oldItem of legacy) {
    const template = await findModuleItem(moduleSlug(oldItem));
    if (!template || template.type !== "equipment") continue;
    const backup = oldItem.toObject();
    const source = template.toObject();
    source._id = oldItem.id;
    delete source.folder; delete source.sort; delete source.ownership;
    source.flags = fu.mergeObject(backup.flags ?? {}, source.flags ?? {}, { inplace: false, recursive: true, overwrite: true });
    if (isRepairableTechnology(template)) source.flags[FLAG].integrityCurrent ??= technologyIntegrityMax(template);
    const grantorId = backup.flags?.pf2e?.grantedBy?.id ?? null;
    const grantor = grantorId ? actor.items.get(grantorId) : null;
    const grants = grantor ? fu.deepClone(grantor.flags?.pf2e?.itemGrants ?? null) : null;
    try {
      const deletion = await deleteExistingActorItems(actor, [oldItem.id]);
      if (!deletion.removed) continue;
      await actor.createEmbeddedDocuments("Item", [source], { keepId: true });
      if (grantor && grants) await grantor.update({ "flags.pf2e.itemGrants": grants });
      migrated += 1;
    } catch (error) {
      console.error(`${MODULE_ID} | software migration`, oldItem.name, error);
      if (!actor.items.get(backup._id)) await actor.createEmbeddedDocuments("Item", [backup], { keepId: true });
    }
  }
  if (notify && migrated) ui.notifications.info(`Обновлено программных предметов: ${migrated}.`);
  return migrated;
}

async function repairActorFeatCategories(actor) {
  if (!actor?.isOwner) return 0;
  const updates = [];
  for (const item of actor.itemTypes?.feat ?? []) {
    if (!moduleSlug(item) && ![...MODULE_ITEM_NAMES.values()].includes(cleanModuleName(item.name))) continue;
    const traits = item.system?.traits?.value instanceof Set
      ? [...item.system.traits.value]
      : Array.from(item.system?.traits?.value ?? []);
    const expected = netrunnerFeatCategory(item);
    if (item.system?.category !== expected) updates.push({ _id: item.id, "system.category": expected });
  }
  if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
  return updates.length;
}

async function removeLegacyNetrunnerActions(actor) {
  if (!actor?.isOwner) return { removed: 0, repairedFeats: 0 };

  const actionIds = actor.items
    .filter((item) => moduleCategory(item) === "actions")
    .map((item) => item.id);
  const deletion = actionIds.length
    ? await deleteExistingActorItems(actor, actionIds)
    : { removed: 0, skipped: 0 };

  const featUpdates = [];
  for (const feat of actor.itemTypes?.feat ?? []) {
    if (!moduleSlug(feat)) continue;
    const rules = Array.from(feat.system?.rules ?? []);
    const filtered = rules.filter((rule) => !(rule?.key === "GrantItem" && String(rule?.uuid ?? "").includes(`.${MODULE_ID}.netrunner-actions.`)));
    // Совместимость с обычным полным UUID Compendium.sf2e-netrunning.netrunner-actions.Item...
    const finalRules = filtered.filter((rule) => !(rule?.key === "GrantItem" && String(rule?.uuid ?? "").includes(`${MODULE_ID}.netrunner-actions`)));
    if (finalRules.length !== rules.length) featUpdates.push({ _id: feat.id, "system.rules": finalRules });
  }
  if (featUpdates.length) await actor.updateEmbeddedDocuments("Item", featUpdates);
  return { removed: deletion.removed, repairedFeats: featUpdates.length };
}

async function synchronizeActorModuleItems(actor) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const featPlacement = snapshotNetrunnerFeatPlacement(actor);
  const legacyActions = await removeLegacyNetrunnerActions(actor);
  await refreshOwnedInterfaceFeatTemplates(actor);
  await migrateEmbeddedQuickhacks(actor);
  await migrateActorCyberdecks(actor);
  await migrateActorSoftwareItems(actor);
  await migrateActorAssignments(actor);
  const restoredForeignCategories = await restoreForeignFeatCategories(actor);
  const repairedCategories = await repairActorFeatCategories(actor);
  const repairedProgramLevels = await repairOwnedProgramLevels(actor);
  const updates = [];
  for (const item of actor.items.filter((entry) => moduleSlug(entry) && !isBuilderCustomItem(entry))) {
    const template = await findModuleItem(moduleSlug(item));
    if (!template || template.type !== item.type) continue;
    const source = template.toObject();
    const runtime = fu.deepClone(item.flags?.[FLAG] ?? {});
    const pf2eFlags = fu.deepClone(item.flags?.pf2e ?? {});
    const equipped = fu.deepClone(item.system?.equipped ?? null);
    const containerId = item.system?.containerId ?? null;
    const hp = isRepairableTechnology(item) ? fu.deepClone(item.system?.hp ?? source.system?.hp) : null;
    const system = { ...source.system, containerId, ...(equipped ? { equipped } : {}), ...(hp ? { hp } : {}) };
    if (item.type === "feat") {
      system.location = item.system?.location ?? null;
      system.level = {
        ...(source.system?.level ?? {}),
        taken: item.system?.level?.taken ?? null,
      };
    }
    updates.push({
      _id: item.id,
      name: source.name,
      img: source.img,
      system,
      flags: {
        ...(source.flags ?? {}),
        pf2e: pf2eFlags,
        [FLAG]: { ...(source.flags?.[FLAG] ?? {}), ...runtime, version: VERSION, compendium: false },
      },
    });
  }
  if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
  const repairedIntegrity = await repairOwnedTechnologyIntegrity(actor);
  const grants = await ensureGrantedQuickhacks(actor, { notify: false });
  const repairedImages = await repairOwnedModuleImages(actor);
  await migrateActorAssignments(actor);
  await syncDeckRuntime(actor);
  const restoredPlacements = await restoreNetrunnerFeatPlacement(actor, featPlacement);
  ui.notifications.info(`Синхронизировано элементов Нетраннинга: ${updates.length}; восстановлено системных Class/Ancestry Features: ${restoredForeignCategories}; исправлено категорий способностей Нетраннера: ${repairedCategories}; обновлено уровней программ: ${repairedProgramLevels}; обновлено показателей Целостности: ${repairedIntegrity}; сохранено расположений способностей: ${restoredPlacements}; добавлено быстрых скриптов: ${grants.created}; обновлено изображений: ${repairedImages}; удалено старых действий с листа: ${legacyActions.removed}.`);
}

async function repairOwnedModuleImages(actor) {
  if (!actor?.isOwner) return 0;
  const updates = [];
  for (const item of actor.items.filter((entry) => moduleSlug(entry) && !isBuilderCustomItem(entry))) {
    const template = await findModuleItem(moduleSlug(item));
    if (!template?.img || item.img === template.img) continue;
    updates.push({ _id: item.id, img: template.img });
  }
  if (updates.length) await actor.updateEmbeddedDocuments("Item", updates, { render: false });
  return updates.length;
}

async function deactivateDeck(actor) {
  if (!actor?.isOwner) return ui.notifications.warn("У вас нет прав на изменение этого персонажа.");
  const deckId = currentDeckItemId(actor);
  if (!deckId) return ui.notifications.info(`${actor.name}: текущая кибердека не выбрана.`);
  return disconnectOwnedDeck(actor, deckId);
}

const enrichedDescriptionCache = new Map();

function rawDescription(document) {
  return renderItemDescription(document).trim();
}

function stripBlackIceNamedBox(raw, heading) {
  const escapedHeading = String(heading).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `<div\\b[^>]*class=([\'\"])[^\'\"]*\\bnet-box\\b[^\'\"]*\\1[^>]*>\\s*<h2>\\s*${escapedHeading}\\s*<\\/h2>[\\s\\S]*?<\\/div>\\s*`,
    "gi",
  );
  return String(raw ?? "").replace(pattern, "").trim();
}

function interfaceDescriptionRaw(document) {
  const raw = normalizeNetrunningItemDescription(rawDescription(document));
  if (!raw || moduleCategory(document) !== "blackIce") return raw;

  // В раскрытом описании Интерфейса Нетраннера сохраняем обычное описание и
  // Процедуру, но скрываем служебный блок «Особые правила». Исходный Item и
  // все Actor-документы Чёрного ЛЬДА не изменяются.
  return stripBlackIceNamedBox(raw, "Особые правила");
}

function extractBlackIceSection(raw, selector, className) {
  const source = String(raw ?? "").trim();
  if (!source) return "";

  // В клиенте Foundry извлекаем нужный блок через DOM. Это сохраняет полную
  // разметку стандартных и пользовательских профилей без изменения Item/Actor.
  const template = globalThis.document?.createElement?.("template");
  if (template) {
    template.innerHTML = source;
    const section = template.content.querySelector(selector);
    if (section) return section.outerHTML.trim();
  }

  // Резервный путь для статической проверки вне браузера. Блоки Процедуры и
  // степеней успеха не содержат вложенных div, поэтому выражение безопасно.
  const escapedClass = String(className).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `<div\\b[^>]*class=([\'"])[^\'"]*\\b${escapedClass}\\b[^\'"]*\\1[^>]*>[\\s\\S]*?<\\/div>`,
    "i",
  );
  return source.match(pattern)?.[0]?.trim() ?? "";
}

function extractBlackIceProcedure(raw) {
  return extractBlackIceSection(raw, ".net-ice-procedure", "net-ice-procedure");
}

function extractBlackIceResults(raw) {
  return extractBlackIceSection(raw, ".net-builder-results", "net-builder-results");
}

function chatDescriptionRaw(document) {
  const raw = interfaceDescriptionRaw(document);
  if (!raw) return raw;
  const compact = chatDescriptionWithoutParameters(raw);
  if (isStandardStructuredDescription(document) || compact !== raw) return compact;

  if (moduleCategory(document) !== "blackIce") {
    const template = globalThis.document?.createElement?.("template");
    if (template) {
      template.innerHTML = raw;
      template.content.querySelectorAll(".net-activation-meta, .net-economy-meta").forEach((node) => node.remove());
      return template.innerHTML.trim();
    }
    return raw
      .replace(/<div\b[^>]*class=(["'])[^"']*\bnet-(?:activation|economy)-meta\b[^"']*\1[^>]*>[\s\S]*?<\/div>\s*/gi, "")
      .trim();
  }

  // Для Чёрного ЛЬДА кнопка «В чат» публикует полную Процедуру и четыре
  // степени успеха. Отдельный блок «Описание» остаётся только в Интерфейсе.
  // Исходные Item и Actor-документы при этом не изменяются.
  const procedure = extractBlackIceProcedure(raw);
  const results = extractBlackIceResults(raw)
    || '<div class="net-builder-results"><h2>Степени успеха</h2><p>Результаты для этого профиля не заданы.</p></div>';
  return `${procedure}${procedure ? "<hr>" : ""}${results}`;
}

function descriptionDeckContextId(document, actor) {
  if (!document || !actor) return null;
  if (document._virtualQuickhack && actorHasModuleItem(actor,"full-arsenal"))return currentDeckItemId(actor);
  if (document._virtualQuickhack) return assignmentMap(actor, "quickhackAssignments")[moduleSlug(document)] ?? null;
  if (!actor?.items?.get?.(document.id)) return null;
  const category = moduleCategory(document);
  if (category === "cyberdecks") return document.id;
  const flagName = category === "quickhacks"
    ? "quickhackAssignments"
    : (["programs", "blackIce"].includes(category) ? "softwareAssignments" : (category === "hardware" ? "hardwareAssignments" : null));
  if (!flagName) return null;
  return itemAssignedDeckId(document, assignmentMap(actor, flagName));
}

function injectDeckContextIntoDescription(html, deckId) {
  if (!deckId || !html) return html;
  const escapedDeckId = fu.escapeHTML(String(deckId));
  return String(html).replace(/<([a-z][\\w-]*)([^>]*\\bclass=["'][^"']*\\bsf2e-net-resource\\b[^"']*["'][^>]*)>/giu, (match, tag, attrs) => {
    if (/\\bdata-deck-id\\s*=/iu.test(attrs)) return match;
    return `<${tag}${attrs} data-deck-id="${escapedDeckId}">`;
  });
}

async function enrichDescription(document, actor = null, { context = "interface" } = {}) {
  const raw = context === "chat" ? chatDescriptionRaw(document) : interfaceDescriptionRaw(document);
  if (!raw) return '<p class="net-ui-muted">Описание отсутствует.</p>';
  const cacheKey = `${context}:${document?.uuid ?? moduleSlug(document) ?? document?.id ?? document?.name}:${actor?.id ?? "none"}:${raw.length}`;
  const deckId = descriptionDeckContextId(document, actor);
  if (enrichedDescriptionCache.has(cacheKey)) return injectDeckContextIntoDescription(enrichedDescriptionCache.get(cacheKey), deckId);

  const editor = foundry.applications?.ux?.TextEditor?.implementation ?? globalThis.TextEditor;
  let enriched = raw;
  try {
    if (typeof editor?.enrichHTML === "function") {
      enriched = await editor.enrichHTML(raw, {
        async: true,
        secrets: game.user.isGM,
        rollData: actor?.getRollData?.() ?? {},
        relativeTo: document?._relativeTo ?? (document?._virtualQuickhack ? undefined : document),
      });
    }
  } catch (error) {
    console.warn(`${MODULE_ID} | description enrichment`, document?.name, error);
  }
  enrichedDescriptionCache.set(cacheKey, enriched);
  return injectDeckContextIntoDescription(enriched, deckId);
}

async function postModuleDescription(slug, actor = null) {
  actor ??= actorFromContext();
  const document = actorModuleItem(actor, slug) ?? await virtualQuickhackBySlug(actor, slug) ?? await findModuleItem(slug);
  if (!document) return ui.notifications.warn("Элемент модуля не найден.");

  const description = await enrichDescription(document, actor, { context: "chat" });
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: buildModuleChatCard(document, description, actor),
    flags: { [FLAG]: { descriptionSlug: slug, itemUuid: document.uuid ?? null, version: VERSION } },
  });
}

async function postModuleItem(slug, actor = null) {
  return postModuleDescription(slug, actor);
}

function actionGlyph(actions, actionType = "action") {
  if (actionType === "reaction") return "↺";
  if (actionType === "free") return "◇";
  if (actionType === "passive") return "";
  const value = Number(actions ?? 1);
  return value === 0 ? "◇" : "◆".repeat(Math.max(1, Math.min(3, value)));
}

function actionCountText(actions, actionType = "action") {
  if (actionType === "reaction") return "реакция";
  if (actionType === "free") return "свободное действие";
  if (actionType === "passive") return "пассивно";
  const value = Number(actions ?? 1);
  if (value === 0) return "свободное действие";
  if (value === 1) return "1 действие";
  if (value >= 2 && value <= 4) return `${value} действия`;
  return `${value} действий`;
}

function actionIconPath(actions, actionType = "action") {
  if (actionType === "reaction") return "systems/sf2e/icons/actions/Reaction.webp";
  if (actionType === "free") return "systems/sf2e/icons/actions/FreeAction.webp";
  if (actionType === "passive") return "systems/sf2e/icons/actions/Passive.webp";
  const names = { 0: "FreeAction.webp", 1: "OneAction.webp", 2: "TwoActions.webp", 3: "ThreeActions.webp" };
  return `systems/sf2e/icons/actions/${names[Number(actions)] ?? "OneAction.webp"}`;
}

function formatSystemFrequency(frequency) {
  if (!frequency) return null;
  if (typeof frequency === "string") return frequency;
  const max = Math.max(1, Number(frequency.max ?? 1));
  const amount = max === 1 ? "1 раз" : `${max} раза`;
  const per = String(frequency.per ?? "");
  const periods = {
    round: "за раунд",
    turn: "за ход",
    day: "в день",
    PT1M: "в минуту",
    PT10M: "в 10 минут",
    PT1H: "в час",
  };
  return `${amount} ${periods[per] ?? `за ${per}`}`;
}

function moduleActivationMetadata(document) {
  const category = moduleCategory(document);
  let actions = 1;
  let actionType = "action";
  let label = "Действия";
  let frequency = null;
  let launchActions = null;

  if (category === "actions") {
    actionType = document.system?.actionType?.value ?? "action";
    actions = actionType === "action" ? Number(document.system?.actions?.value ?? 1) : null;
  } else if (category === "feats") {
    actionType = document.system?.actionType?.value ?? "passive";
    actions = actionType === "action" ? Number(document.system?.actions?.value ?? 1) : null;
    frequency = formatSystemFrequency(document.system?.frequency);
    label = actionType === "reaction" ? "Реакция" : actionType === "free" ? "Активация" : "Действия";
    if (actionType === "passive" && !frequency) return null;
  } else if (category === "quickhacks") {
    actions = Number(softwareData(document).actions ?? 1);
    frequency = softwareData(document).frequency ?? "одна попытка быстрого взлома одной цели за ход";
  } else if (category === "programs") {
    const software = softwareData(document);
    const slug = moduleSlug(document);
    const oncePerRun = new Set(["program-armor", "program-flak", "program-shield", "program-superglue"]);
    actions = Number(software.actions ?? 1);
    frequency = software.frequency
      ?? (oncePerRun.has(slug)
        ? "каждая копия один раз за забег"
        : software.programType === "booster"
          ? "постоянная; действует, пока активна и занимает 1 поток"
          : "каждая установленная копия — один запуск за раунд");
  } else if (category === "blackIce") {
    const profile = iceProfile(document);
    actions = Number(profile.actions ?? softwareData(document).actions ?? 1);
    launchActions = Number(profile.launchActions ?? 2);
    frequency = profile.frequency ?? softwareData(document).frequency ?? "каждая активная копия — одна Процедура за раунд";
    label = "Процедура";
  } else if (["hardware", "cyberdecks"].includes(category)) {
    const activation = document?.getFlag?.(FLAG, "activation") ?? document?.flags?.[FLAG]?.activation;
    if (!activation) return null;
    actions = Number(activation.actions ?? 1);
    frequency = activation.frequency ?? null;
    label = activation.label ?? "Действия";
  } else {
    return null;
  }

  return { category, actions, actionType, label, frequency, launchActions };
}

function chatActivationHeader(document) {
  const metadata = moduleActivationMetadata(document);
  if (!metadata) return "";
  const actionLine = metadata.actionType === "passive"
    ? ""
    : `<div class="net-chat-activation-line"><img src="${actionIconPath(metadata.actions, metadata.actionType)}" alt="${actionGlyph(metadata.actions, metadata.actionType)}"><strong>${metadata.label}:</strong></div>`;
  const launchLine = metadata.launchActions == null ? "" : `<div class="net-chat-activation-line"><img src="${actionIconPath(metadata.launchActions)}" alt="${actionGlyph(metadata.launchActions)}"><strong>Запуск профиля:</strong></div>`;
  const frequencyLine = metadata.frequency ? `<div class="net-chat-frequency"><strong>Частота:</strong> ${fu.escapeHTML(metadata.frequency)}.</div>` : "";
  return `<div class="net-chat-activation">${actionLine}${launchLine}${frequencyLine}</div>`;
}

const MODULE_CATEGORY_LABELS = Object.freeze({
  actions: "Действие Нетраннера",
  quickhacks: "Быстрый скрипт",
  programs: "Программа",
  blackIce: "Чёрный ЛЁД",
  cyberdecks: "Кибердека",
  hardware: "Аппаратный модуль",
  implants: "Киберимплант",
  effects: "Эффект",
  feats: "Способность архетипа",
});

const MODULE_TRAIT_LABELS = Object.freeze({
  archetype: "Архетип",
  attack: "Атака",
  augmentation: "Аугментация",
  concentrate: "Концентрация",
  dedication: "Посвящение",
  illusion: "Иллюзия",
  incapacitation: "Недееспособность",
  manipulate: "Манипуляция",
  mental: "Ментальный",
  move: "Движение",
  netrunner: "Нетраннер",
  overclock: "Разгон",
  secret: "Секрет",
  skill: "Навык",
  tech: "Технологический",
  technological: "Технологический",
});

const MODULE_RARITY_LABELS = Object.freeze({
  common: "Обычный",
  uncommon: "Необычный",
  rare: "Редкий",
  unique: "Уникальный",
});

function localizedConfigLabel(value) {
  const label = typeof value === "string" ? value : value?.label;
  if (!label) return null;
  try { return game.i18n.localize(label); } catch (_error) { return label; }
}

function moduleTraitLabel(slug) {
  if (MODULE_TRAIT_LABELS[slug]) return MODULE_TRAIT_LABELS[slug];
  const config = CONFIG.SF2E ?? CONFIG.PF2E ?? {};
  for (const collection of [config.featTraits, config.actionTraits, config.equipmentTraits, config.traits]) {
    const label = localizedConfigLabel(collection?.[slug]);
    if (label) return label;
  }
  return String(slug ?? "").replaceAll("-", " ");
}

function moduleChatLevelLabel(document) {
  const category = moduleCategory(document);
  const level = Number(document.system?.level?.value ?? 0);
  if (category === "actions") return MODULE_CATEGORY_LABELS.actions;
  if (category === "effects") return "Эффект Нетраннинга";
  if (category === "feats") return `Способность ${level}`;
  if (category === "quickhacks") return `Интерфейс ${Number(softwareData(document).interface ?? 1)}`;
  return `Предмет ${level}`;
}

function moduleChatFacts(document) {
  const category = moduleCategory(document);
  const flags = document.flags?.[FLAG] ?? {};
  const software = softwareData(document);
  const facts = [];
  if (category === "quickhacks") {
    facts.push(["Интерфейс", software.interface ?? 1], ["Защита цели", DEFENSE_LABELS[software.defense] ?? software.defense]);
  } else if (category === "programs") {
    facts.push(["Программные слоты", software.slotCost ?? 1], ["Потоки", software.threadCost ?? 0]);
  } else if (category === "blackIce") {
    const profile = iceProfile(document);
    facts.push(["Размер", profile.slots ?? software.slotCost ?? 1], ["Потоки", software.threadCost ?? 1], ["КС цели", profile.targetDefenseLabel ?? DEFENSE_LABELS[profile.targetDefense] ?? profile.targetDefense]);
  } else if (category === "cyberdecks") {
    const deck = flags.deck ?? {};
    facts.push(["Слоты", deck.slots ?? 0], ["Потоки", deck.threads ?? 0], ["Дальность", `${deck.range ?? 30} футов`], ["Computers", formatSigned(deck.bonus ?? 0)]);
  } else if (category === "hardware") {
    facts.push(["Аппаратные слоты", flags.hardware?.slotCost ?? flags.hardwareSlots ?? 1]);
  }
  if (["quickhacks", "programs", "blackIce", "cyberdecks", "hardware", "implants"].includes(category)) {
    facts.push(["Целостность", technologyIntegrityMax(document)], ["Защита", formatSigned(technologyDefenseModifier(document))]);
  }
  return facts.filter(([, value]) => value !== null && value !== undefined && value !== "");
}

export function buildModuleChatCard(document, description, actor = null) {
  const category = moduleCategory(document);
  const standardDescription = isStandardStructuredDescription(document);
  const activation = standardDescription ? null : moduleActivationMetadata(document);
  const actionMark = activation && activation.actionType !== "passive"
    ? `<span class="action-glyph net-chat-action-glyph">${actionGlyph(activation.actions, activation.actionType)}</span>`
    : "";
  const rarity = document.system?.traits?.rarity;
  const rarityTag = rarity
    ? `<span class="tag rarity ${fu.escapeHTML(rarity)}" data-trait="${fu.escapeHTML(rarity)}">${fu.escapeHTML(MODULE_RARITY_LABELS[rarity] ?? rarity)}</span>`
    : "";
  const traits = (document.system?.traits?.value ?? [])
    .map((trait) => `<span class="tag" data-trait="${fu.escapeHTML(trait)}">${fu.escapeHTML(moduleTraitLabel(trait))}</span>`)
    .join("");
  const facts = (standardDescription ? [] : moduleChatFacts(document))
    .map(([label, value]) => `<div><span>${fu.escapeHTML(label)}</span><strong>${fu.escapeHTML(String(value))}</strong></div>`)
    .join("");
  const economy = document.flags?.[FLAG]?.economy ?? {};
  const price = Number(economy.priceEddies ?? document.system?.price?.value?.sp ?? 0);
  const priceLabel = economy.grantedFree ? "Бесплатно (архетип)" : `${formatEddies(price)}`;
  const footer = standardDescription ? [MODULE_CATEGORY_LABELS[category] ?? document.type] : [...new Set([
    moduleChatLevelLabel(document),
    MODULE_CATEGORY_LABELS[category] ?? document.type,
    ...(economy.currency ? [`Цена: ${priceLabel}`] : []),
    ...(economy.marketClass ? [economy.marketClass] : []),
  ])];
  const publication = document.system?.publication?.title ?? PUBLICATION.title;
  const itemId = fu.escapeHTML(document.id ?? "");
  const actorId = fu.escapeHTML(actor?.id ?? document.actor?.id ?? "");
  const actorUuid = fu.escapeHTML(actor?.uuid ?? document.actor?.uuid ?? '');
  const primaryTarget = fu.escapeHTML([...(game.user?.targets ?? [])].map(t => t.document?.uuid).filter(Boolean).join(','));
  const uuid = fu.escapeHTML(document.uuid ?? "");
  return `<div class="pf2e chat-card item-card sf2e-netrunning-card" data-actor-id="${actorId}" data-actor-uuid="${actorUuid}" data-net-primary-target="${primaryTarget}" data-item-id="${itemId}" data-item-uuid="${uuid}" data-net-slug="${fu.escapeHTML(moduleSlug(document))}" data-net-category="${fu.escapeHTML(category ?? "")}">
    <header class="card-header flexrow">
      <img src="${fu.escapeHTML(document.img || "icons/svg/item-bag.svg")}" alt="${fu.escapeHTML(document.name)}">
      <h3>${fu.escapeHTML(document.name)} ${actionMark}</h3>
      <h4 class="level">${fu.escapeHTML(moduleChatLevelLabel(document))}</h4>
      <div class="tags paizo-style" data-tooltip-class="pf2e">${rarityTag}${traits}</div>
    </header>
    ${activation ? `<section class="net-chat-activation-block">${chatActivationHeader(document)}</section>` : ""}
    ${facts ? `<section class="net-chat-facts">${facts}</section>` : ""}
    <section class="card-content sf2e-netrunning-journal net-chat-description">${description}</section>
    <footer>${footer.map((value) => `<span>${fu.escapeHTML(String(value))}</span>`).join("")}<span class="net-chat-source">${fu.escapeHTML(publication)}</span></footer>
  </div>`;
}

function cleanModuleName(name) {
  return String(name ?? "").replace(/^Скрипт:\s*/i, "").replace(/^Чёрный ЛЁД:\s*/i, "").replace(/^Программа:\s*/i, "");
}

function formatSigned(value) {
  const number = Number(value ?? 0);
  return `${number >= 0 ? "+" : ""}${number}`;
}

function actorPortrait(actor) {
  return actor?.img || "icons/svg/mystery-man.svg";
}

function descriptionDetails(slug, description, { label = "Описание", open = false, allowChat = true } = {}) {
  const chatAction = allowChat
    ? `<div class="net-ui-description-actions"><button type="button" data-net-action="post-description" data-slug="${slug}"><i class="fa-solid fa-message"></i> Отправить в чат</button></div>`
    : "";
  return `<details class="net-ui-description" ${open ? "open" : ""}>
    <summary><i class="fa-solid fa-circle-info"></i> ${label}</summary>
    <div class="net-ui-description-body">${description}${chatAction}</div>
  </details>`;
}

function chatDescriptionButton(slug, label = "В чат") {
  return `<button type="button" data-net-action="post-description" data-slug="${slug}"><i class="fa-solid fa-message"></i> ${label}</button>`;
}

function packButton(packName, label = "Открыть библиотеку") {
  return `<button type="button" data-net-action="open-pack" data-pack="${packName}"><i class="fa-solid fa-box-archive"></i> ${label}</button>`;
}

function inventoryEmpty(packName, label) {
  return `<div class="net-ui-empty-list"><p>В инвентаре персонажа нет предметов категории «${label}».</p><p>Перетащите нужные предметы из компедиума на лист персонажа, затем установите их в текущую кибердеку.</p>${packButton(packName)}</div>`;
}

function gmLibraryBlock(category, documents, actor, label) {
  const ownedSlugs = new Set(actorModuleItems(actor, category).map(moduleSlug));
  const rows = documents.map((item) => {
    const slug = moduleSlug(item);
    const owned = ownedSlugs.has(slug);
    return `<article class="net-ui-gm-library-row"><img src="${fu.escapeHTML(item.img || "icons/svg/item-bag.svg")}" alt=""><div><strong>${fu.escapeHTML(cleanModuleName(item.name))}</strong><small>Уровень ${Number(item.system?.level?.value ?? 0)}</small></div><button type="button" data-net-action="add-item" data-slug="${slug}" ${owned ? "disabled" : ""}>${owned ? "Уже у NPC" : "+ Добавить NPC"}</button></article>`;
  }).join("");
  return `<details class="net-ui-gm-library" open><summary><i class="fa-solid fa-box-archive"></i> Библиотека GM: ${fu.escapeHTML(label)}</summary><div class="net-ui-gm-library-scroll">${rows}</div></details>`;
}

function searchToolbar(scope, label, value = "") {
  return `<div class="net-ui-searchbar">
    <label for="net-search-${scope}"><i class="fa-solid fa-magnifying-glass"></i><span>${label}</span></label>
    <input id="net-search-${scope}" type="search" data-net-search="${scope}" value="${fu.escapeHTML(value)}" placeholder="Введите название или часть названия…" autocomplete="off" spellcheck="false">
  </div><div class="net-ui-search-empty" data-net-search-empty="${scope}" hidden>Ничего не найдено.</div>`;
}

async function renderActionCard(item, { actor, disabled = "", presetId = null, searchable = false } = {}) {
  const slug = moduleSlug(item);
  const actions = rules.actionCost(actor,slug,Number(item.system?.actions?.value ?? (item.system?.actionType?.value === "free" ? 0 : 1)));
  const category = item.system?.category ?? "interaction";
  const description = await enrichDescription(item, actor);
  const rollMeta = ACTION_ROLL_META.get(slug);
  const rollButton = rollMeta || ["direct-connect","decrypt","control-node","issue-command","copy-data","reboot-cyberdeck","safe-disconnect","deep-dive","end-deep-dive","digital-move"].includes(slug)
    ? `<button type="button" data-net-action="roll-action" data-slug="${slug}"><i class="fa-solid fa-dice-d20"></i> Проверка</button>`
    : "";
  const presetControl = presetId
    ? ""
    : `<button type="button" data-net-action="add-to-preset" data-kind="action" data-ref="${fu.escapeHTML(slug)}" ${disabled}><i class="fa-solid fa-layer-group"></i> В пресет</button>`;
  const presetRemove = presetId
    ? `<button type="button" class="net-ui-preset-remove" data-net-action="remove-preset-entry" data-preset-id="${fu.escapeHTML(presetId)}" data-kind="action" data-ref="${fu.escapeHTML(slug)}" title="Убрать из пресета" aria-label="Убрать ${fu.escapeHTML(cleanModuleName(item.name))} из пресета" ${disabled}><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>`
    : "";
  const searchAttributes = searchable
    ? ` data-net-search-item data-net-search-text="${fu.escapeHTML(`${cleanModuleName(item.name)} ${slug}`)}"`
    : "";
  return `<article class="net-ui-action-card net-ui-item-card${presetId ? " net-ui-preset-entry" : ""}"${searchAttributes}>${presetRemove}
    <div class="net-ui-item-head"><div><strong>${fu.escapeHTML(cleanModuleName(item.name))} <span class="net-ui-actions">${actionGlyph(actions)}</span></strong><small>${actionCountText(actions)} · Основное действие · ${fu.escapeHTML(category)} · выполняется из макроса и не добавляется на лист персонажа</small></div><div class="net-ui-software-controls">${rollButton}${presetControl}${chatDescriptionButton(slug)}</div></div>
    ${descriptionDetails(slug, description)}
  </article>`;
}

function programControls(item, installed, active, canEdit, { installedInActiveDeck = installed, assignedDeckId = null, assignedDeckConnected = false } = {}) {
  const disabled = canEdit ? "" : "disabled";
  const unusable = softwareDestroyed(item) || softwareIntegrityCurrent(item) <= 0;
  const install = installed
    ? `<button type="button" data-net-action="uninstall-software" data-item-id="${item.id}" ${disabled}>Снять из деки</button>`
    : `<button type="button" data-net-action="install-software" data-item-id="${item.id}" ${disabled}>Установить в текущую</button>`;
  const cost = softwareThreadCost(item);
  const toggle = installed && cost > 0
    ? installedInActiveDeck
      ? active
        ? `<button type="button" data-net-action="deactivate-software" data-item-id="${item.id}" ${disabled}>Остановить</button>`
        : `<button type="button" data-net-action="activate-software" data-item-id="${item.id}" ${unusable ? "disabled" : disabled}>Запустить</button>`
      : assignedDeckConnected
        ? `<button type="button" data-net-action="switch-deck" data-deck-id="${fu.escapeHTML(assignedDeckId ?? "")}" ${disabled}>◆ Переключиться — 1 действие</button>`
        : `<span class="net-ui-lock">Дека не подключена · подключить 1 действие / сменить 3 действия</span>`
    : "";
  return `${install}${toggle}`;
}

function integrityControls(item, canEdit, { allowDelete = ["programs", "blackIce"].includes(moduleCategory(item)) } = {}) {
  const disabled = canEdit ? "" : "disabled";
  const current = technologyIntegrityCurrent(item);
  const max = technologyIntegrityMax(item);
  const destroyed = technologyDestroyed(item);
  const replacement = item?.getFlag?.(FLAG, "replacementCostRequired") ?? item?.flags?.[FLAG]?.replacementCostRequired;
  const level = Number(item?.system?.level?.value ?? 0);
  const repair = repairDcForWorld(level);
  const variantLabel = "PWL";
  return `<div class="net-ui-integrity ${destroyed ? "is-destroyed" : ""}">
    <button type="button" data-net-action="software-integrity" data-item-id="${item.id}" data-delta="-1" ${disabled}>−</button>
    <strong>${current}/${max}</strong>
    <button type="button" data-net-action="software-integrity" data-item-id="${item.id}" data-delta="1" ${destroyed ? "disabled" : disabled}>+</button>
    <button type="button" data-net-action="repair-software" data-item-id="${item.id}" title="10 минут; Компьютеры против КС ${repair.dc} (${variantLabel})" ${disabled}>Ремонт КС ${repair.dc}</button>
    <button type="button" data-net-action="destroy-software" data-item-id="${item.id}" ${disabled}>Уничтожить</button>
    ${replacement ? `<button type="button" data-net-action="replace-components" data-item-id="${item.id}" ${disabled}>Компоненты заменены</button>` : ""}
    ${allowDelete ? `<button type="button" class="net-ui-delete" data-net-action="delete-software" data-item-id="${item.id}" ${disabled}><i class="fa-solid fa-trash"></i> Удалить</button>` : ""}
  </div>`;
}

function tabNavigation(activeTab, viewMode = "classic", { hidePresets = false } = {}) {
  const theme = NETRUNNER_INTERFACE_THEMES[normalizeInterfaceView(viewMode)];
  return `<nav class="net-ui-tabs">${NET_TABS.filter(([id]) => !(hidePresets && id === "presets")).map(([id, defaultLabel]) => {
    const label = theme.tabLabels?.[id] ?? defaultLabel;
    return `<button type="button" class="${activeTab === id ? "is-active" : ""}" data-net-action="tab" data-tab="${id}"><i class="fa-solid ${NET_TAB_ICONS[id] ?? "fa-circle"}"></i><span>${fu.escapeHTML(label)}</span></button>`;
  }).join("")}</nav>`;
}

function capacityCards(deck, slots, threadUsage) {
  if (!deck) return `<div class="net-ui-empty-list">Активируйте кибердеку, чтобы управлять слотами.</div>`;
  return `<div class="net-ui-capacity-grid">
    <div><span>Программные</span><strong>${slots.programUsed}/${slots.programMaxNow}</strong><small>выделено ${slots.programDedicated}</small></div>
    <div><span>Аппаратные</span><strong>${slots.hardwareUsed}/${slots.hardwareMaxNow}</strong><small>выделено ${slots.hardwareDedicated}</small></div>
    <div><span>Универсальные (общие для ПО и модулей)</span><strong>${slots.universalUsed}/${slots.universal}</strong><small>свободно ${slots.universalFree}</small></div>
    <div><span>Потоки программ</span><strong>${threadUsage.programs}</strong></div>
    <div><span>Потоки ЛЬДА</span><strong>${threadUsage.blackIce}</strong></div>
  </div>`;
}

async function buildNetrunnerInterfaceHtml(actorId = null, activeTab = "deck", searchQueries = {}, viewMode = "classic", activePresetId = null, gmMode = false, rangeDeckId = null, app = {}) {
  const actors = ownedNetrunnerActors().filter((entry) => !gmMode || entry.type === "npc");
  const actor = game.actors.get(actorId) ?? actorFromContext() ?? actors[0] ?? null;
  if (!actor) return `<div class="netrunner-ui-empty"><h2>Нет доступного персонажа</h2><p>Создайте персонажа SF2e или назначьте его пользователю.</p></div>`;
  // Рендер интерфейса не изменяет способности или их system.location.
  // Миграции выполняются один раз перед открытием окна либо вручную кнопкой синхронизации.
  if(activeTab==="combat")return consoleHtml(app,actor,runner);
  const canEdit = actor.isOwner;
  const disabled = canEdit ? "" : "disabled";
  const computers = getComputers(actor);
  const interfaceLevel = netrunnerInterfaceLevel(actor);
  const compiledLimit = compiledScriptLimit(actor, interfaceLevel);
  const currentDeckId = currentDeckItemId(actor);
  const compiled = normalizedCompiledScriptIdsForDeck(actor, currentDeckId, interfaceLevel);
  const available = new Set(availableQuickhackSlugs(interfaceLevel));
  const actorOptions = actors.map((entry) => `<option value="${entry.id}" ${entry.id === actor.id ? "selected" : ""}>${fu.escapeHTML(entry.name)}</option>`).join("");

  const deckItems = actorModuleItems(actor, "cyberdecks");
  const connectedIds = connectedDeckIds(actor);
  const connectedSet = new Set(connectedIds);
  const connectedItems = connectedDeckItems(actor);
  const disconnectedDeckItems = deckItems.filter((item) => !connectedSet.has(item.id));
  const deckOptions = disconnectedDeckItems.map((item) => `<option value="${item.id}">${fu.escapeHTML(item.name)}</option>`).join("");
  const replaceDeckOptions = connectedItems.map((item) => `<option value="${item.id}" ${item.id === currentDeckId ? "selected" : ""}>${fu.escapeHTML(item.name)}</option>`).join("");
  const activeDeck = deckDisplay(actor, currentDeckId);
  const activeDeckItem = activeDeck?.itemId ? actor.items.get(activeDeck.itemId) : null;
  const displayedDeckItem = deckItems.find((item) => item.id === rangeDeckId) ?? activeDeckItem ?? connectedItems[0] ?? deckItems[0] ?? null;
  const displayedDeckDescription = displayedDeckItem ? await enrichDescription(displayedDeckItem, actor) : "";
  const pUsed = programSlotsUsedForDeck(actor, currentDeckId);
  const hUsed = hardwareSlotsUsedForDeck(actor, currentDeckId);
  const slots = slotCapacityState(activeDeck, pUsed, hUsed);
  const threads = threadUsageBreakdownForDeck(actor, currentDeckId);
  const threadsMax = Number(activeDeck?.threads ?? 0);
  const freeThreads = Math.max(0, threadsMax - threads.total);
  const overheat = Number(activeDeck?.overheat ?? 0);
  const overheatMax = Number(activeDeck?.overheatMax ?? 3);
  const cloakCheck = cloakCheckState(actor);
  const presets = actorActionPresets(actor);
  const presetsHidden = Boolean(actor.getFlag?.(FLAG, "presetsTabHidden") ?? actor.flags?.[FLAG]?.presetsTabHidden);
  if (presetsHidden && activeTab === "presets") activeTab = "actions";
  const selectedPreset = presets.find((entry) => entry.id === activePresetId) ?? presets[0] ?? null;

  const actionDocuments = await getPackDocuments(`${MODULE_ID}.netrunner-actions`);
  const gmLibraries = gmMode ? Object.fromEntries(await Promise.all([
    ["quickhacks", ["netrunner-quickhacks-v2"]],
    ["programs", ["netrunner-programs-v2", "netrunner-programs-2070-v1"]],
    ["blackIce", ["netrunner-black-ice-v2", "netrunner-black-ice-2070-v1"]],
    ["cyberdecks", ["netrunner-cyberdecks-v2"]],
    ["hardware", ["netrunner-hardware-v2"]],
  ].map(async ([category, packs]) => [category, await getPackDocumentsMany(packs.map((pack) => `${MODULE_ID}.${pack}`))]))) : {};
  const actionRows = actionDocuments.length
    ? (await Promise.all(actionDocuments.map((item) => renderActionCard(item, { actor, disabled, searchable: true })))).join("")
    : `<div class="net-ui-empty-list"><p>Компедиум основных действий не найден.</p></div>`;

  // A script lives in the interface, but still needs an actual owned cyberdeck
  // to be compiled. Expose the connection workflow in this tab instead of a
  // permanently disabled button when the actor has a deck but none is active.
  const usableScriptDeckItems = [
    ...deckItems.filter((item) => connectedSet.has(item.id) && !technologyDestroyed(item) && technologyIntegrityCurrent(item) > 0),
    ...deckItems.filter((item) => !connectedSet.has(item.id) && !technologyDestroyed(item) && technologyIntegrityCurrent(item) > 0),
  ];
  const scriptDeckNotice = activeDeck ? "" : `<div class="net-ui-quickhack-deck-notice" role="status">
    <strong>Кибердека не выбрана</strong>
    <p>${usableScriptDeckItems.length
      ? "Выберите имеющуюся кибердеку. Кнопка «Подключить и установить» подключит её (1 действие) и скомпилирует выбранный скрипт без добавления предметов в инвентарь."
      : deckItems.length ? "Кибердеки персонажа повреждены или уничтожены. Отремонтируйте деку перед компиляцией скриптов." : "У персонажа нет кибердеки в инвентаре. Сначала добавьте кибердеку на лист и подключите её."}</p>
    ${usableScriptDeckItems.length
      ? `<label>Дека для скриптов <select data-net-quickhack-deck-select ${canEdit ? "" : "disabled"}>${usableScriptDeckItems.map((item) => `<option value="${fu.escapeHTML(item.id)}">${fu.escapeHTML(item.name)}${connectedSet.has(item.id) ? " (подключена)" : ""}</option>`).join("")}</select></label>`
      : `<button type="button" data-net-action="tab" data-tab="deck">Перейти к кибердекам</button>`}
  </div>`;
  const quickhackItems = (await visibleVirtualQuickhacks(actor)).sort((a, b) => cleanModuleName(a.name).localeCompare(cleanModuleName(b.name), "ru"));
  const quickhackCards = await Promise.all(quickhackItems.map(async (item) => {
    const slug = moduleSlug(item);
    const meta = QUICKHACK_INTERFACE.find((entry) => entry.slug === slug) ?? { interface: Number(softwareData(item).interface ?? 1), defense: softwareData(item).defense ?? "fortitude", actions: Number(softwareData(item).actions ?? 1) };
    const unlocked = available.has(slug) || quickhackIsAvailable(item, interfaceLevel);
    const arsenal=actorHasModuleItem(actor,"full-arsenal");
    const assignedDeckId = arsenal?currentDeckId:assignmentMap(actor, "quickhackAssignments")[slug] ?? null;
    const assignedDeckName = assignedDeckId ? (actor.items.get(assignedDeckId)?.name ?? "кибердека") : null;
    const isAttached = Boolean(assignedDeckId);
    const isCompiled = Boolean(assignedDeckId) && normalizedCompiledScriptIdsForDeck(actor, assignedDeckId, interfaceLevel).includes(slug);
    const assignedDeckConnected = Boolean(assignedDeckId) && connectedSet.has(assignedDeckId);
    const assignedDeckCurrent = Boolean(assignedDeckId) && assignedDeckId === currentDeckId;
    const description = await enrichDescription(item, actor);
    const integrity = technologyIntegrityCurrent(item);
    const maxIntegrity = technologyIntegrityMax(item);
    const destroyed = technologyDestroyed(item);
    const usable = !destroyed && integrity > 0;
    const scriptAction = planQuickhackCompileAction({
      canEdit, isAttached: isCompiled || isAttached, activeDeck: Boolean(activeDeck),
      hasUsableDeck: usableScriptDeckItems.length > 0, usable, unlocked,
    });
    const scriptAttr = `data-item-id="${fu.escapeHTML(slug)}"`;
    const primary = arsenal && isCompiled ? '<span class="net-ui-running">Полный арсенал</span>' : scriptAction === "locked"
      ? `<span class="net-ui-lock"><i class="fa-solid fa-lock"></i> Интерфейс ${meta.interface}</span>`
      : scriptAction === "uncompile"
        ? `<button type="button" data-net-action="uncompile" ${scriptAttr} ${disabled}>Снять</button>`
      : scriptAction === "compile"
        ? `<button type="button" data-net-action="compile" ${scriptAttr}>Установить в текущую</button>`
      : scriptAction === "connect-and-compile"
        ? `<button type="button" data-net-action="connect-and-compile" ${scriptAttr}>Подключить и установить</button>`
      : scriptAction === "missing-deck"
        ? `<button type="button" data-net-action="tab" data-tab="deck" title="Добавьте или отремонтируйте кибердеку">Нужна кибердека</button>`
      : `<button type="button" disabled title="${scriptAction === "broken" ? "Сначала отремонтируйте скрипт" : "Нет права на изменение персонажа"}">Установить</button>`;
    const execute = !unlocked || !isCompiled || !usable
      ? `<button type="button" disabled>Бросок</button>`
      : assignedDeckCurrent
        ? `<button type="button" data-net-action="roll-quickhack" data-item-id="${fu.escapeHTML(slug)}">Бросок</button>`
        : assignedDeckConnected
          ? `<button type="button" data-net-action="switch-deck" data-deck-id="${fu.escapeHTML(assignedDeckId)}">◆ Переключиться — 1 действие</button>`
          : `<button type="button" disabled>Дека не подключена</button>`;
    return { slug, isCompiled, html: `<article class="net-ui-script net-ui-item-card ${isCompiled ? "is-compiled is-installed" : ""} ${unlocked ? "" : "is-locked"} ${destroyed ? "is-destroyed" : ""} ${integrity <= 0 ? "is-broken" : ""}" data-net-search-item data-net-search-text="${fu.escapeHTML(`${cleanModuleName(item.name)} ${slug} ${DEFENSE_LABELS[meta.defense] ?? meta.defense}`)}">
      <div class="net-ui-item-head"><div class="net-ui-script-main"><strong>${fu.escapeHTML(cleanModuleName(item.name))} <span class="net-ui-actions">${actionGlyph(meta.actions)}</span>${isCompiled ? `<span class="net-ui-running">СКОМПИЛИРОВАН</span>` : ""}${destroyed ? `<span class="net-ui-destroyed">УНИЧТОЖЕН</span>` : integrity <= 0 ? `<span class="net-ui-destroyed">ПОВРЕЖДЁН</span>` : ""}</strong><small>Уровень ${Number(item.system?.level?.value ?? 0)} · ${actionCountText(meta.actions)} · Частота: ${fu.escapeHTML(softwareData(item).frequency ?? "одна попытка быстрого взлома одной цели за ход")} · Интерфейс ${meta.interface} · ${DEFENSE_LABELS[meta.defense] ?? meta.defense} · Защита ${formatSigned(technologyDefenseModifier(item))} · Целостность ${integrity}/${maxIntegrity} · не занимает программные слоты${assignedDeckName ? ` · Скомпилирован: ${fu.escapeHTML(assignedDeckName)}` : " · Не установлен в деку"}</small></div>
      <div class="net-ui-script-buttons">${primary}${execute}${chatDescriptionButton(slug)}</div></div>
      ${integrityControls(item, canEdit, { allowDelete: false })}
      ${descriptionDetails(slug, description)}
    </article>`, };
  }));
  const quickhackRows = quickhackCards.length
    ? quickhackCards.map((card) => card.html).join("")
    : `<div class="net-ui-empty-list">Быстрые скрипты открываются способностями Интерфейса Нетраннера и не занимают инвентарь.</div>`;
  // One shared card renderer: the second tab presents a filtered view of virtual scripts,
  // not copies of Items or an independent compilation state.
  const compiledCards = selectCompiledQuickhackCards(quickhackCards);
  const compiledRows = compiledCards.length
    ? compiledCards.map((card) => card.html).join("")
    : `<div class="net-ui-empty-list">Нет скомпилированных скриптов. Откройте «Скрипты Интерфейса», выберите скрипт и установите его в кибердеку.</div>`;

  const activeSoftware = new Set(allActiveSoftwareIds(actor));
  const programItems = actorModuleItems(actor, "programs").sort((a, b) =>
    Number(a.system?.level?.value ?? 0) - Number(b.system?.level?.value ?? 0)
      || cleanModuleName(a.name).localeCompare(cleanModuleName(b.name), "ru")
  );
  const programRows = programItems.length ? (await Promise.all(programItems.map(async (item) => {
    const slug = moduleSlug(item);
    const assignedDeckId = itemAssignedDeckId(item, assignmentMap(actor, "softwareAssignments"));
    const installed = Boolean(assignedDeckId);
    const assignedDeckName = assignedDeckId ? (actor.items.get(assignedDeckId)?.name ?? "кибердека") : null;
    const installedInActiveDeck = assignedDeckId === currentDeckId;
    const assignedDeckConnected = Boolean(assignedDeckId) && connectedSet.has(assignedDeckId);
    const active = activeSoftware.has(item.id);
    const data = softwareData(item);
    const description = await enrichDescription(item, actor);
    const destroyed = softwareDestroyed(item);
    const integrity = softwareIntegrityCurrent(item);
    const maxIntegrity = softwareIntegrityMax(item);
    const controls = `${programControls(item, installed, active, canEdit, { installedInActiveDeck, assignedDeckId, assignedDeckConnected })}${chatDescriptionButton(slug)}`;
    const deckCost = effectiveSoftwareSlotCost(actor, item, assignedDeckId ?? currentDeckId);
    return `<article class="net-ui-software-row net-ui-item-card ${installed ? "is-installed" : ""} ${active ? "is-active" : ""} ${destroyed ? "is-destroyed" : ""} ${integrity <= 0 ? "is-broken" : ""}" data-net-search-item data-net-search-text="${fu.escapeHTML(`${cleanModuleName(item.name)} ${slug} ${data.programType ?? "program"}`)}">
      <div class="net-ui-item-head"><div><strong>${fu.escapeHTML(cleanModuleName(item.name))} <span class="net-ui-actions">${actionGlyph(Number(data.actions ?? 1))}</span>${active ? `<span class="net-ui-running">ЗАПУЩЕНА</span>` : ""}${destroyed ? `<span class="net-ui-destroyed">УНИЧТОЖЕНА</span>` : integrity <= 0 ? `<span class="net-ui-destroyed">ОТКЛЮЧЕНА</span>` : ""}</strong><small>Уровень ${Number(item.system?.level?.value ?? 0)} · ${actionCountText(Number(data.actions ?? 1))} · Частота: ${fu.escapeHTML(moduleActivationMetadata(item)?.frequency ?? "каждая установленная копия — один запуск за раунд")} · ${data.programType ?? "program"} · Защита ${formatSigned(softwareDefenseModifier(item))} · Целостность ${integrity}/${maxIntegrity} · ${deckCost} программный слот · ${softwareThreadCost(item)} поток${assignedDeckName ? ` · Установлено: ${fu.escapeHTML(assignedDeckName)}${active ? ` · Запущено: ${fu.escapeHTML(assignedDeckName)}` : ""}` : " · Не установлена"}</small></div><div class="net-ui-software-controls">${controls}</div></div>
      ${integrityControls(item, canEdit)}
      ${descriptionDetails(slug, description)}
    </article>`;
  }))).join("") : inventoryEmpty("netrunner-programs-v2", "Программы");

  const iceItems = actorModuleItems(actor, "blackIce").sort((a, b) => Number(a.system?.level?.value ?? 0) - Number(b.system?.level?.value ?? 0) || cleanModuleName(a.name).localeCompare(cleanModuleName(b.name), "ru"));
  const iceRows = iceItems.length ? (await Promise.all(iceItems.map(async (item) => {
    const slug = moduleSlug(item);
    const assignedDeckId = itemAssignedDeckId(item, assignmentMap(actor, "softwareAssignments"));
    const assignedDeckName = assignedDeckId ? (actor.items.get(assignedDeckId)?.name ?? "кибердека") : null;
    const installed = Boolean(assignedDeckId);
    const installedInActiveDeck = assignedDeckId === currentDeckId;
    const assignedDeckConnected = Boolean(assignedDeckId) && connectedSet.has(assignedDeckId);
    const active = activeSoftware.has(item.id);
    const profile = iceProfile(item);
    const current = iceIntegrityCurrent(item);
    const max = iceIntegrityMax(item);
    const detection = computers + Number(profile.detection ?? 0);
    const speed = computers + Number(profile.speed ?? 0);
    const attack = computers + Number(profile.attack ?? 0);
    const defense = 10 + computers + Number(profile.defense ?? 0);
    const description = await enrichDescription(item, actor);
    const destroyed = softwareDestroyed(item);
    const summoned = summonedBlackIceActor(actor, item);
    const summonedOnScene = summonedBlackIceHasToken(summoned);
    const summonControl = active && !destroyed && current > 0
      ? summonedOnScene
        ? `<button type="button" data-net-action="summon-ice" data-item-id="${item.id}" title="Пересчитать характеристики и обновить токен"><i class="fa-solid fa-arrows-rotate"></i> Обновить призыв</button><button type="button" data-net-action="dismiss-ice" data-item-id="${item.id}"><i class="fa-solid fa-ban"></i> Отозвать</button>`
        : `<button type="button" data-net-action="summon-ice" data-item-id="${item.id}"><i class="fa-solid fa-wand-sparkles"></i> Призвать</button>`
      : "";
    const controls = `${programControls(item, installed, active, canEdit, { installedInActiveDeck, assignedDeckId, assignedDeckConnected })}${summonControl}${chatDescriptionButton(slug)}`;
    const integrity = integrityControls(item, canEdit);
    const deckLabel = assignedDeckName ? ` · Установлено: ${fu.escapeHTML(assignedDeckName)}${active ? ` · Запущено: ${fu.escapeHTML(assignedDeckName)}` : ""}` : " · Не установлен";
    return `<tr class="${installed ? "is-installed" : "is-owned"} ${active ? "is-active-ice" : ""} ${current <= 0 ? "is-broken" : ""} ${destroyed ? "is-destroyed" : ""}" data-net-search-item data-net-search-group="${item.id}" data-net-search-text="${fu.escapeHTML(`${cleanModuleName(item.name)} ${slug} ${DEFENSE_LABELS[profile.targetDefense] ?? profile.targetDefenseLabel ?? "Computers DC"}`)}">
      <td><strong>${fu.escapeHTML(cleanModuleName(item.name))} <span class="net-ui-actions">${actionGlyph(Number(profile.actions ?? 1))}</span></strong>${active ? `<span class="net-ui-running">ЗАПУЩЕН</span>` : ""}${destroyed ? `<span class="net-ui-destroyed">УНИЧТОЖЕН</span>` : ""}<small>Процедура: ${actionCountText(Number(profile.actions ?? 1))} · КС цели: ${fu.escapeHTML(DEFENSE_LABELS[profile.targetDefense] ?? profile.targetDefenseLabel ?? "Computers DC")} · запуск: ${actionCountText(rules.actionCost(actor,"launch-black-ice",2))} · частота: одна Процедура за раунд · ${Number(profile.slots ?? 1)} программных сл. · ${softwareThreadCost(item)} поток${deckLabel}</small></td>
      <td><button class="net-ui-stat" data-net-action="roll-ice" data-mode="detection" data-mod="${Number(profile.detection ?? 0)}" data-name="${fu.escapeHTML(cleanModuleName(item.name))}" data-item-id="${item.id}" data-slug="${slug}" ${installed ? "" : "disabled"}>${formatSigned(detection)} / ${10 + detection}</button></td>
      <td><button class="net-ui-stat" data-net-action="roll-ice" data-mode="speed" data-mod="${Number(profile.speed ?? 0)}" data-name="${fu.escapeHTML(cleanModuleName(item.name))}" data-item-id="${item.id}" data-slug="${slug}" ${installed ? "" : "disabled"}>${formatSigned(speed)}</button></td>
      <td><button class="net-ui-stat" data-net-action="roll-ice" data-mode="attack" data-mod="${Number(profile.attack ?? 0)}" data-name="${fu.escapeHTML(cleanModuleName(item.name))}" data-item-id="${item.id}" data-slug="${slug}" data-defense="${profile.targetDefense ?? "computers"}" ${active ? "" : "disabled"} title="Цель: ${fu.escapeHTML(DEFENSE_LABELS[profile.targetDefense] ?? profile.targetDefenseLabel ?? "Computers DC")}">${formatSigned(attack)}</button></td>
      <td>${defense}</td><td>${integrity}</td><td class="net-ui-software-controls">${controls}</td>
    </tr><tr class="net-ui-detail-row ${active ? "is-active-ice" : ""}" data-net-search-group="${item.id}"><td colspan="7">${descriptionDetails(slug, description)}</td></tr>`;
  }))).join("") : `<tr><td colspan="7">${inventoryEmpty("netrunner-black-ice-v2", "Чёрный ЛЁД")}</td></tr>`;

  const hardwareItems = actorHardwareItems(actor).sort((a, b) => cleanModuleName(a.name).localeCompare(cleanModuleName(b.name), "ru"));
  const hardwareRows = hardwareItems.length ? (await Promise.all(hardwareItems.map(async (item) => {
    const slug = moduleSlug(item);
    const assignedDeckId = itemAssignedDeckId(item, assignmentMap(actor, "hardwareAssignments"));
    const installed = Boolean(assignedDeckId);
    const description = await enrichDescription(item, actor);
    const integrity = technologyIntegrityCurrent(item);
    const maxIntegrity = technologyIntegrityMax(item);
    const destroyed = technologyDestroyed(item);
    const usable = !destroyed && integrity > 0;
    const controls = `${installed ? `<button data-net-action="uninstall-hardware" data-item-id="${item.id}" ${disabled}>Снять из деки</button>` : `<button data-net-action="install-hardware" data-item-id="${item.id}" ${activeDeck && usable ? disabled : "disabled"}>Установить в текущую</button>`}${chatDescriptionButton(slug)}`;
    const assignedDeckName = assignedDeckId ? (actor.items.get(assignedDeckId)?.name ?? "кибердека") : null;
    return `<article class="net-ui-software-row net-ui-item-card ${installed ? "is-installed is-hardware-attached" : ""} ${destroyed ? "is-destroyed" : ""} ${integrity <= 0 ? "is-broken" : ""}" data-net-search-item data-net-search-text="${fu.escapeHTML(`${cleanModuleName(item.name)} ${slug}`)}"><div class="net-ui-item-head"><div><strong>${fu.escapeHTML(item.name)}${installed ? `<span class="net-ui-attached">УСТАНОВЛЕН</span>` : ""}${destroyed ? `<span class="net-ui-destroyed">УНИЧТОЖЕН</span>` : integrity <= 0 ? `<span class="net-ui-destroyed">ПОВРЕЖДЁН</span>` : ""}</strong><small>Уровень ${Number(item.system?.level?.value ?? 0)} · ${hardwareSlotCost(item)} аппаратных слота · Защита ${formatSigned(technologyDefenseModifier(item))} · Целостность ${integrity}/${maxIntegrity}${assignedDeckName ? ` · Установлено: ${fu.escapeHTML(assignedDeckName)}` : " · Не установлен"}</small></div><div class="net-ui-software-controls">${controls}</div></div>${integrityControls(item, canEdit, { allowDelete: false })}${descriptionDetails(slug, description)}</article>`;
  }))).join("") : inventoryEmpty("netrunner-hardware-v2", "Аппаратные модули");

  const presetEntryRows = selectedPreset?.entries?.length
    ? (await Promise.all(selectedPreset.entries.map(async (entry) => {
      const document = actionDocuments.find((candidate) => moduleSlug(candidate) === entry.ref);
      if (document) return renderActionCard(document, { actor, disabled, presetId: selectedPreset.id });
      return `<article class="net-ui-preset-entry net-ui-item-card is-missing"><button type="button" class="net-ui-preset-remove" data-net-action="remove-preset-entry" data-preset-id="${fu.escapeHTML(selectedPreset.id)}" data-kind="action" data-ref="${fu.escapeHTML(entry.ref)}" title="Убрать из пресета" aria-label="Убрать недоступное действие из пресета" ${disabled}><i class="fa-solid fa-xmark" aria-hidden="true"></i></button><div><strong>Недоступное основное действие (${fu.escapeHTML(entry.ref)})</strong><small>Ссылка больше не найдена в компедиуме модуля.</small></div></article>`;
    }))).join("")
    : `<div class="net-ui-empty-list"><p>В этой подкатегории пока нет действий.</p><p>Откройте «Основные действия» и нажмите «В пресет» у нужных элементов.</p></div>`;

  const presetCategoryButtons = presets.map((preset) => `<button type="button" class="${selectedPreset?.id === preset.id ? "is-active" : ""}" data-net-action="select-preset" data-preset-id="${preset.id}"><i class="fa-solid fa-folder"></i><span>${fu.escapeHTML(preset.name)}</span><small>${preset.entries.length}</small></button>`).join("");
  const presetsTab = `<section class="net-ui-tab-content net-ui-panel net-ui-presets-panel"><div class="net-ui-presets-toolbar"><button type="button" data-net-action="create-preset" ${disabled}><i class="fa-solid fa-folder-plus"></i> Новый пресет</button>${selectedPreset ? `<button type="button" data-net-action="rename-preset" data-preset-id="${selectedPreset.id}" ${disabled}><i class="fa-solid fa-pen"></i> Переименовать</button><button type="button" class="net-ui-delete" data-net-action="delete-preset" data-preset-id="${selectedPreset.id}" ${disabled}><i class="fa-solid fa-trash"></i> Удалить</button>` : ""}</div><div class="net-ui-presets-layout"><nav class="net-ui-preset-categories" aria-label="Подкатегории пресетов">${presetCategoryButtons || `<p>Создайте первый пресет.</p>`}</nav><div class="net-ui-preset-content"><h2>${fu.escapeHTML(selectedPreset?.name ?? "Пресеты действий")}</h2><div class="net-ui-preset-scroll">${presetEntryRows}</div></div></div></section>`;

  const connectedDeckCards = connectedIds.length ? connectedIds.map((deckId) => {
    const deck = deckDisplay(actor, deckId);
    const item = actor.items.get(deckId);
    if (!deck || !item) return "";
    const usage = threadUsageBreakdownForDeck(actor, deckId);
    const deckSlots = slotCapacityState(deck, programSlotsUsedForDeck(actor, deckId), hardwareSlotsUsedForDeck(actor, deckId));
    const current = deckId === currentDeckId;
    const unusable = technologyDestroyed(item) || technologyIntegrityCurrent(item) <= 0;
    return `<article class="net-ui-connected-deck ${current ? "is-current" : ""} ${unusable ? "is-unusable" : ""}" data-deck-id="${fu.escapeHTML(deckId)}">
      <div class="net-ui-connected-deck-head"><strong>${fu.escapeHTML(deck.name)}</strong><span>${current ? "ТЕКУЩАЯ" : "ПОДКЛЮЧЕНА"}</span></div>
      <div class="net-ui-connected-deck-stats"><span>Перегрев <b>${Number(deck.overheat ?? 0)}/${Number(deck.overheatMax ?? 3)}</b></span><span>Потоки <b>${usage.total}/${Number(deck.threads ?? 0)}</b></span><span>ПО <b>${deckSlots.programUsed}/${deckSlots.programMaxNow}</b></span><span>Аппаратные <b>${deckSlots.hardwareUsed}/${deckSlots.hardwareMaxNow}</b></span>${deckSlots.universal ? `<span>Универсальные <b>${deckSlots.universalUsed}/${deckSlots.universal}</b></span>` : ""}</div>
      <div class="net-ui-button-row">${current ? `<button type="button" disabled>Текущая дека</button>` : `<button type="button" data-net-action="switch-deck" data-deck-id="${fu.escapeHTML(deckId)}" ${unusable ? "disabled" : disabled}>◆ Переключиться — 1 действие</button>`}<button type="button" data-net-action="disconnect-connected-deck" data-deck-id="${fu.escapeHTML(deckId)}" ${disabled}>Отключить</button></div>
    </article>`;
  }).join("") : `<div class="net-ui-empty-list"><p>Нет подключённых кибердек.</p></div>`;

  const connectedDeckStrip = `<section class="${collapsibleBlockClass("connected-decks", "net-ui-connected-decks")}" data-net-collapse-block="connected-decks"><div class="net-ui-connected-decks-title"><strong>Подключённые кибердеки</strong><div class="net-ui-collapsible-tools"><span>${connectedIds.length}/3</span>${collapseToggleButton("connected-decks", "Подключённые кибердеки")}</div></div><div class="net-ui-collapsible-body"><div class="net-ui-connected-decks-grid">${connectedDeckCards}</div></div></section>`;
  const connectDeckControlsBody = disconnectedDeckItems.length
    ? `<div class="net-ui-connect-deck"><div class="net-ui-deck-operation"><label>Неподключённая дека <select data-net-connect-select>${deckOptions}</select></label><button type="button" data-net-action="connect-deck" ${connectedIds.length >= 3 ? "disabled" : disabled}>◆ Подключить — 1 действие</button><small>${connectedIds.length >= 3 ? "Все 3 места заняты — используйте смену деки." : `Свободно мест: ${3 - connectedIds.length}.`}</small></div>${connectedItems.length ? `<div class="net-ui-deck-operation is-replace"><label>Сменить подключённую <select data-net-replace-select>${replaceDeckOptions}</select></label><label>На кибердеку <select data-net-replace-with-select>${deckOptions}</select></label><button type="button" data-net-action="replace-deck" ${disabled}>◆◆◆ Сменить кибердеку — 3 действия</button><small>Отключить, убрать и подключить другую деку.</small></div>` : ""}</div>`
    : `<div class="net-ui-connect-deck"><span>Все кибердеки персонажа уже подключены.</span></div>`;
  const connectDeckControls = `<section class="${collapsibleBlockClass("deck-operations", "net-ui-connect-deck-shell")}" data-net-collapse-block="deck-operations"><div class="net-ui-collapsible-title"><strong>Подключение и смена кибердек</strong>${collapseToggleButton("deck-operations", "Подключение и смена кибердек")}</div><div class="net-ui-collapsible-body">${connectDeckControlsBody}</div></section>`;

  const selectedBaseRange = displayedDeckItem ? deckDataFromItem(displayedDeckItem).range : null;
  const selectedEffectiveRange = displayedDeckItem ? deckDisplay(actor, displayedDeckItem.id)?.range ?? selectedBaseRange : null;
  const deckRangeEditor = displayedDeckItem ? `<div class="net-ui-deck-range-editor">
    <h3>Настройка дистанции кибердеки</h3>
    <div class="net-ui-deck-range-controls">
      <label>Кибердека<select data-net-range-deck-select>${deckItems.map((item) => `<option value="${fu.escapeHTML(item.id)}" ${item.id === displayedDeckItem.id ? "selected" : ""}>${fu.escapeHTML(item.name)}</option>`).join("")}</select></label>
      <label>Базовая дальность (футы)<input type="number" min="0" max="9999" step="1" inputmode="numeric" data-net-deck-range-input value="${selectedBaseRange}" ${disabled}></label>
      <button type="button" data-net-action="save-deck-range" ${disabled}>Сохранить дистанцию</button>
    </div>
    <small>Итоговая дальность: ${selectedEffectiveRange} фт.${selectedEffectiveRange !== selectedBaseRange ? ` (база ${selectedBaseRange} + бонус оборудования ${selectedEffectiveRange - selectedBaseRange} фт.)` : ""} Изменение сохраняется только у выбранной деки персонажа.</small>
  </div>` : "";
  const deckDescriptionBlock = displayedDeckItem
    ? `<div class="net-ui-deck-description ${technologyDestroyed(displayedDeckItem) ? "is-destroyed" : ""} ${technologyIntegrityCurrent(displayedDeckItem) <= 0 ? "is-broken" : ""}"><h3>${fu.escapeHTML(displayedDeckItem.name)}${technologyDestroyed(displayedDeckItem) ? `<span class="net-ui-destroyed">УНИЧТОЖЕНА</span>` : technologyIntegrityCurrent(displayedDeckItem) <= 0 ? `<span class="net-ui-destroyed">ПОВРЕЖДЕНА</span>` : ""}</h3><p>Уровень ${Number(displayedDeckItem.system?.level?.value ?? 0)} · Защита ${formatSigned(technologyDefenseModifier(displayedDeckItem))} · Целостность ${technologyIntegrityCurrent(displayedDeckItem)}/${technologyIntegrityMax(displayedDeckItem)} · Ремонт PWL КС ${repairDcForWorld(displayedDeckItem.system?.level?.value ?? 0).dc}</p>${integrityControls(displayedDeckItem, canEdit, { allowDelete: false })}${descriptionDetails(moduleSlug(displayedDeckItem), displayedDeckDescription, { label: "Описание кибердеки", open: true })}</div>`
    : "";

  const deckTab = `<section class="net-ui-tab-content${gmMode ? " net-ui-gm-deck-tab" : ""}">${gmMode ? gmLibraryBlock("cyberdecks", gmLibraries.cyberdecks, actor, "Кибердеки") : ""}<div class="net-ui-deck-layout">
    <div class="net-ui-panel net-ui-active-deck-panel"><h2>Кибердеки · подключено ${connectedIds.length}/3</h2><div class="net-ui-deck-tab-body">${connectDeckControls}<div class="net-ui-button-row"><button data-net-action="runner-prepare" ${disabled}>Ежедневные приготовления</button>${rules.has(actor,"long-range-intrusion")?`<button data-net-action="runner-range" ${disabled}>Дальнее вторжение</button>`:""}</div><button data-net-action="sync-items" ${disabled}>Синхронизировать предметы</button>${deckRangeEditor}<h3>${fu.escapeHTML(activeDeck?.name ?? "Текущая кибердека не выбрана")}</h3><p>${activeDeck ? `Дальность ${Number(activeDeck.range ?? 0)} фт. · бонус Компьютеров ${formatSigned(activeDeck.bonus ?? 0)}.` : "Выберите одну из подключённых дек текущей. Переключение стоит 1 действие."}</p>${activeDeck ? capacityCards(activeDeck, slots, threads) : ""}${deckDescriptionBlock}</div></div>
    <div class="net-ui-panel net-ui-resources-panel"><h2>Ресурсы текущей деки <span class="net-ui-scroll-hint"><i class="fa-solid fa-computer-mouse"></i> прокрутка</span></h2><div class="net-ui-resource-tab"><div><span>Свободные потоки</span><strong>${freeThreads}/${threadsMax}</strong><small>Программы ${threads.programs}; Чёрный ЛЁД ${threads.blackIce}</small></div><div class="net-ui-button-row"><button data-net-action="resource" data-kind="threads" data-delta="-99" data-deck-id="${fu.escapeHTML(currentDeckId ?? "")}" ${activeDeck ? disabled : "disabled"}>Остановить всё на этой деке</button></div><div><span>Перегрев</span><strong>${overheat}/${overheatMax}</strong></div><div class="net-ui-button-row"><button data-net-action="resource" data-kind="overheat" data-delta="-1" data-deck-id="${fu.escapeHTML(currentDeckId ?? "")}" ${activeDeck ? disabled : "disabled"}>−1</button><button data-net-action="resource" data-kind="overheat" data-delta="1" data-deck-id="${fu.escapeHTML(currentDeckId ?? "")}" ${activeDeck ? disabled : "disabled"}>+1</button><button data-net-action="resource" data-kind="overheat" data-delta="-99" data-deck-id="${fu.escapeHTML(currentDeckId ?? "")}" ${activeDeck ? disabled : "disabled"}>Сброс</button></div><div class="net-ui-cloak-card ${cloakCheck ? "is-recorded" : ""}"><span>КС Плаща</span><strong>${cloakCheck?.value ?? "—"}</strong><small>${cloakCheck ? "последнее значение сохранено" : "бросок ещё не записан"}</small><label>Ручное значение<input type="number" min="0" max="99" value="${cloakCheck?.value ?? ""}" data-net-cloak-input ${disabled}></label></div><div class="net-ui-button-row net-ui-cloak-actions"><button data-net-action="roll-cloak" ${disabled}><i class="fa-solid fa-user-secret"></i> Бросок Плаща</button><button data-net-action="set-cloak" ${disabled}>Записать</button><button data-net-action="adjust-cloak" data-delta="-1" ${cloakCheck ? disabled : "disabled"}>−1</button>${actorHasModuleItem(actor, "ghost-protocol") ? `<button data-net-action="adjust-cloak" data-delta="-2" ${cloakCheck ? disabled : "disabled"} title="Призрачный протокол">Протокол −2</button>` : ""}<button data-net-action="adjust-cloak" data-delta="1" ${cloakCheck ? disabled : "disabled"}>+1</button><button data-net-action="clear-cloak" ${cloakCheck ? disabled : "disabled"}>Сбросить КС</button></div></div></div>
  </div></section>`;

  const knownFeats = activeTab==="actions" ? actorModuleItems(actor,"feats").filter(item=>!item.suppressed)
    .sort((a,b)=>a.system.level.value-b.system.level.value) : [];
  const featReference = knownFeats.length ? `<details class="nr-feat-reference">
    <summary>Способности персонажа · ${knownFeats.length}</summary>
    ${(await Promise.all(knownFeats.map(async item=>`<details data-net-search-item data-net-search-text="${fu.escapeHTML(item.name)}" data-item-id="${fu.escapeHTML(item.id)}" data-net-slug="${fu.escapeHTML(moduleSlug(item))}">
      <summary>Ур. ${Number(item.system.level.value)} · ${fu.escapeHTML(cleanModuleName(item.name))}</summary>
      ${await enrichDescription(item,actor)}
    </details>`))).join("")}</details>` : "";
  const actionsTab = `<section class="net-ui-tab-content net-ui-panel"><h2>Основные действия Нетраннера</h2><div class="net-ui-action-note">Эти действия загружаются из библиотеки модуля и доступны только в интерфейсе. Они не занимают место на листе персонажа.</div>${searchToolbar("actions", "Поиск действий", searchQueries.actions)}<div class="net-ui-scroll" data-net-search-scope="actions">${featReference}${actionRows}</div></section>`;
  const quickhackTab = `<section class="net-ui-tab-content net-ui-panel net-ui-quickhack-tab"><h2>Быстрые скрипты Интерфейса · ${compiled.length}/${compiledLimit}</h2><p class="net-ui-muted">Скрипты находятся только в Интерфейсе Нетраннера и не добавляются в инвентарь персонажа.</p>${scriptDeckNotice}${gmMode ? gmLibraryBlock("quickhacks", gmLibraries.quickhacks, actor, "Быстрые скрипты") : ""}${searchToolbar("quickhacks", "Поиск скриптов", searchQueries.quickhacks)}<div class="net-ui-scroll" data-net-search-scope="quickhacks">${quickhackRows}</div></section>`;
  const compiledTab = `<section class="net-ui-tab-content net-ui-panel net-ui-quickhack-tab net-ui-compiled-tab"><h2>Скомпилированные скрипты · ${compiledCards.length}</h2><p class="net-ui-muted">Только скомпилированные скрипты из кибердек персонажа. Снятие, броски и переключение дек доступны здесь без добавления предметов в инвентарь.</p>${searchToolbar("compiled", "Поиск скомпилированных скриптов", searchQueries.compiled)}<div class="net-ui-scroll" data-net-search-scope="compiled">${compiledRows}</div></section>`;
  const programTab = `<section class="net-ui-tab-content net-ui-panel"><h2>Программы, занимающие программные слоты · ${pUsed}/${slots.programMaxNow}</h2>${gmMode ? gmLibraryBlock("programs", gmLibraries.programs, actor, "Программы") : ""}${searchToolbar("programs", "Поиск программ", searchQueries.programs)}<div class="net-ui-program-scroll" data-net-search-scope="programs">${programRows}</div></section>`;
  const iceTab = `<section class="net-ui-tab-content net-ui-panel"><h2>Профили Чёрного ЛЬДА · потоки ${threads.blackIce}/${threadsMax}</h2>${gmMode ? gmLibraryBlock("blackIce", gmLibraries.blackIce, actor, "Чёрный ЛЁД") : ""}${searchToolbar("blackice", "Поиск профилей Чёрного ЛЬДА", searchQueries.blackice)}<div class="net-ui-table-scroll" data-net-search-scope="blackice"><table><thead><tr><th>Профиль</th><th>Обн./КС</th><th>Скор.</th><th>Атк.</th><th>Защ.</th><th>Целостность</th><th>Управление</th></tr></thead><tbody>${iceRows}</tbody></table></div></section>`;
  const hardwareTab = `<section class="net-ui-tab-content net-ui-panel"><h2>Аппаратные модули · ${hUsed}/${slots.hardwareMaxNow}</h2>${gmMode ? gmLibraryBlock("hardware", gmLibraries.hardware, actor, "Аппаратные модули") : ""}${searchToolbar("hardware", "Поиск аппаратных модулей", searchQueries.hardware)}<div class="net-ui-program-scroll" data-net-search-scope="hardware">${hardwareRows}</div></section>`;
  const tabBody = { deck: deckTab, actions: actionsTab, presets: presetsTab, quickhacks: quickhackTab, compiled: compiledTab, programs: programTab, blackice: iceTab, hardware: hardwareTab }[activeTab] ?? deckTab;
  const resolvedViewMode = normalizeInterfaceView(viewMode);
  const theme = NETRUNNER_INTERFACE_THEMES[resolvedViewMode];
  const metricLabels = theme.summaryLabels ?? {};
  const interfaceSubtitle = gmMode
    ? `${fu.escapeHTML(actor.name)} · КИБЕРДЕКА NPC // ТОЛЬКО МАСТЕР · модуль ${VERSION}`
    : resolvedViewMode === "archive"
    ? `${fu.escapeHTML(actor.name)} // NETRUNNER MEMORY RED 4.1 // модуль ${VERSION}`
    : `${fu.escapeHTML(actor.name)} · Foundry 14.${VERIFIED_CORE_BUILD} · SF2e ${VERIFIED_SYSTEM_VERSION} · модуль ${VERSION}`;

  return localizeNetrunningSystemTerms(`<div class="netrunner-interface-shell net-ui-adaptive ${theme.className}${presetsHidden ? " is-presets-hidden" : ""}" data-actor-id="${actor.id}" data-net-view="${resolvedViewMode}">
    <header class="net-ui-hero"><div class="net-ui-hero-copy"><span class="net-ui-archive-kicker">${fu.escapeHTML(theme.kicker)}</span><h1><i class="fa-solid ${theme.icon}"></i> ${fu.escapeHTML(theme.title)}</h1><p>${interfaceSubtitle}</p></div><div class="net-ui-hero-actions"><label class="net-ui-theme-picker"><span><i class="fa-solid fa-palette"></i> Тема</span><select data-net-theme-select>${interfaceThemeOptions(resolvedViewMode)}</select></label><button data-net-action="open-quick-reference">Памятка</button><button data-net-action="open-archetype">Архетип</button><button class="sf2e-net-subclass" data-net-subclass="open" data-actor-id="${actor.id}">Подклассы</button></div></header>
    <div class="net-ui-selector-row"><label>${gmMode ? "NPC" : "Персонаж"}: <select data-net-actor-select>${actorOptions}</select></label>${gmMode ? `<label>Интерфейс NPC <select data-net-npc-interface>${[0,1,2,3,4].map((level) => `<option value="${level}" ${level === interfaceLevel ? "selected" : ""}>${level}</option>`).join("")}</select></label>` : ""}<button data-net-action="roll-computers">Компьютеры ${formatSigned(computers)}</button><span class="net-ui-target">Цель: ${fu.escapeHTML(selectedTargetActor()?.name ?? "не выбрана")}</span></div>
    ${connectedDeckStrip}
    <section class="net-ui-summary">
      <div class="net-ui-actor-card"><img src="${actorPortrait(actor)}" alt=""><div><strong>${fu.escapeHTML(actor.name)}</strong><small>Компьютеры ${formatSigned(computers)} · КС ${10 + computers}</small></div></div>
      <div class="net-ui-summary-card"><span>${fu.escapeHTML(metricLabels.interface ?? "Интерфейс")}</span><strong>${interfaceLevel}</strong></div>
      <div class="net-ui-summary-card"><span>${fu.escapeHTML(metricLabels.compiled ?? "Скомпилировано")}</span><strong>${compiled.length}/${compiledLimit}</strong></div>
      <div class="net-ui-summary-card"><span>${fu.escapeHTML(metricLabels.deck ?? "Кибердека")}</span><strong>${fu.escapeHTML(activeDeck?.name ?? "не активна")}</strong></div>
      <div class="net-ui-summary-card"><span>${fu.escapeHTML(metricLabels.software ?? "ПО")}</span><strong>${pUsed}/${slots.programMaxNow}</strong></div>
      <div class="net-ui-summary-card"><span>${fu.escapeHTML(metricLabels.hardware ?? "Оборудование")}</span><strong>${hUsed}/${slots.hardwareMaxNow}</strong></div>
      <div class="net-ui-summary-card"><span>${fu.escapeHTML(metricLabels.threads ?? "Потоки")}</span><strong>${threads.total}/${threadsMax}</strong></div>
      <div class="net-ui-summary-card ${overheat >= overheatMax ? "is-danger" : overheat >= 2 ? "is-warning" : ""}"><span>${fu.escapeHTML(metricLabels.overheat ?? "Перегрев")}</span><strong>${overheat}/${overheatMax}</strong></div>
    </section>
    ${tabNavigation(activeTab, resolvedViewMode, { hidePresets: presetsHidden })}
    <main class="net-ui-tab-host">${tabBody}</main>
  </div>`);
}

const ApplicationV2Base = foundry.applications.api.ApplicationV2;

class NetrunnerInterfaceApplication extends ApplicationV2Base {
  static DEFAULT_OPTIONS = {
    id: "sf2e-netrunner-interface",
    classes: ["sf2e-netrunner-interface-app"],
    tag: "section",
    position: { width: 1380, height: 900 },
    window: {
      title: "Интерфейс Нетраннера и Кибердеки",
      icon: "fa-solid fa-microchip",
      controls: [],
      resizable: true,
      minimizable: true,
    },
  };

  constructor(actor = null, options = {}) {
    const { viewMode = null, gmMode = false, ...applicationOptions } = options;
    if (gmMode) applicationOptions.id = "sf2e-npc-cyberdeck-gm";
    super(applicationOptions);
    this.actorId = actor?.id ?? null;
    this.activeTab = gmMode || viewMode==="archive" ? "deck" : "combat";
    this.searchQueries = {};
    this.activePresetId = null;
    this.rangeDeckId = null;
    this.viewMode = normalizeInterfaceView(viewMode ?? preferredInterfaceTheme());
    this.gmMode = Boolean(gmMode);
    this.fullscreen = false;
    this.windowedPosition = null;
    this._viewportFitted = false;
  }
  async _renderHTML() {
    return buildNetrunnerInterfaceHtml(this.actorId, this.activeTab, this.searchQueries, this.viewMode, this.activePresetId, this.gmMode, this.rangeDeckId,this);
  }
  _replaceHTML(result, content) { content.innerHTML = result; }

  _getFrameButtons() {
    return [
      { action: "minimize-window", icon: "fa-solid fa-minus", label: "Свернуть окно" },
      { action: "restore-window", icon: "fa-regular fa-window-restore", label: "Вернуть оконный режим" },
      { action: "fullscreen-window", icon: "fa-solid fa-expand", label: "Развернуть на весь экран" },
    ];
  }

  async setFullscreenMode(fullscreen) {
    const nextFullscreen = Boolean(fullscreen);
    if (this.minimized) await this.maximize();
    if (nextFullscreen === this.fullscreen) return;
    let targetPosition;
    if (nextFullscreen) {
      const rect = this.element?.getBoundingClientRect?.();
      this.windowedPosition = rect ? {
        left: Math.round(rect.left),
        top: Math.round(rect.top),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      } : { width: 1380, height: 900 };
      this.fullscreen = true;
      targetPosition = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    } else {
      this.fullscreen = false;
      targetPosition = this.windowedPosition ?? { width: 1380, height: 900 };
    }
    await this.render({ force: true });
    this.setPosition(targetPosition);
  }

  _syncWindowControls() {
    const frame = this.element;
    if (!frame) return;
    const restore = frame.querySelector('[data-action="restore-window"]');
    const fullscreen = frame.querySelector('[data-action="fullscreen-window"]');
    restore?.classList.toggle("is-active", !this.fullscreen);
    fullscreen?.classList.toggle("is-active", this.fullscreen);
    restore?.setAttribute("aria-pressed", this.fullscreen ? "false" : "true");
    fullscreen?.setAttribute("aria-pressed", this.fullscreen ? "true" : "false");
  }

  _onClickAction(event, target) {
    event.preventDefault();
    event.stopPropagation();
    switch (target.dataset.action) {
      case "minimize-window": void this.minimize(); break;
      case "restore-window": void (async () => {
        if (this.minimized) await this.maximize();
        await this.setFullscreenMode(false);
      })(); break;
      case "fullscreen-window": void this.setFullscreenMode(true); break;
      default: break;
    }
  }

  /** Keep newly opened and viewport-resized Foundry windows on screen. */
  _constrainToViewport() {
    if (!this.element || this.minimized) return;
    const vw = Math.max(320, Number(window.innerWidth) || 1380);
    const vh = Math.max(320, Number(window.innerHeight) || 900);
    if (this.fullscreen) {
      this.setPosition({ left: 0, top: 0, width: vw, height: vh });
      return;
    }
    const boundW = Math.max(290, vw - 32);
    const boundH = Math.max(260, vh - 64);
    const rect = this.element.getBoundingClientRect();
    const width = Math.min(rect.width || this.position.width || 1380, boundW);
    const height = Math.min(rect.height || this.position.height || 900, boundH);
    // Do not grow the window or override a user-selected narrow layout.
    if (rect.width > boundW + 2 || rect.height > boundH + 2) {
      const left = Math.max(0, Math.min(rect.left, vw - width));
      const top = Math.max(0, Math.min(rect.top, vh - height));
      this.setPosition({ left, top, width, height });
    }
  }

  _applyResponsiveSizing(root = this.element) {
    if (!root) return;
    const frame = root.closest?.('.application, .window-app') ?? root;
    const content = frame.querySelector?.('.window-content') ?? root;
    const rect = content.getBoundingClientRect?.() ?? frame.getBoundingClientRect?.();
    const metrics = computeInterfaceScaleMetrics({
      viewportWidth: globalThis.innerWidth ?? document.documentElement?.clientWidth ?? 1920,
      viewportHeight: globalThis.innerHeight ?? document.documentElement?.clientHeight ?? 1080,
      appWidth: rect?.width ?? root.clientWidth ?? 1380,
      appHeight: rect?.height ?? root.clientHeight ?? 900,
    });
    root.style.setProperty('--sf2e-net-scale', String(metrics.scale));
    root.style.setProperty('--sf2e-net-font-scale', String(metrics.fontScale));
    root.classList.toggle('is-wide-layout', metrics.layout === 'wide');
    root.classList.toggle('is-medium-layout', metrics.layout === 'medium');
    root.classList.toggle('is-compact-layout', metrics.layout === 'compact');
    root.classList.toggle('is-narrow-layout', metrics.layout === 'narrow');
    root.classList.toggle('is-low-height-layout', metrics.lowHeight);
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    const root = this.element;
    for (const id of Object.keys(NETRUNNER_INTERFACE_THEMES)) root.classList.toggle(`net-theme-${id}`, id === this.viewMode);
    root.classList.toggle("is-net-fullscreen", this.fullscreen);
    this._syncWindowControls();
    bindConsole(this,runner);
    if (!this._viewportFitted) {
      this._viewportFitted = true;
      this._constrainToViewport();
    }
    this._applyResponsiveSizing(root);
    this._responsiveObserver?.disconnect?.();
    const responsiveFrame = root.closest?.('.application, .window-app') ?? root;
    if (globalThis.ResizeObserver) {
      this._responsiveObserver = new ResizeObserver(() => this._applyResponsiveSizing(root));
      this._responsiveObserver.observe(responsiveFrame);
    }
    if (this._responsiveResizeHandler) window.removeEventListener('resize', this._responsiveResizeHandler);
    this._responsiveResizeHandler = () => {
      this._constrainToViewport();
      this._applyResponsiveSizing(root);
    };
    window.addEventListener('resize', this._responsiveResizeHandler, { passive: true });
    root.querySelector("[data-net-actor-select]")?.addEventListener("change", async (event) => {
      const nextActor = game.actors.get(event.currentTarget.value);
      if (this.gmMode) await prepareNpcCyberdeckActor(nextActor);
      this.actorId = nextActor?.id ?? event.currentTarget.value;
      this.consoleId=null;this.fast=false;this.consoleFilter="";
      this.activePresetId = null;
      this.rangeDeckId = null;
      await this.render({ force: true });
    });
    root.querySelector("[data-net-theme-select]")?.addEventListener("change", async (event) => {
      this.viewMode = normalizeInterfaceView(event.currentTarget.value);
      try { await game.settings.set(MODULE_ID, "interfaceTheme", this.viewMode); } catch (_error) { /* client setting unavailable */ }
      await this.render({ force: true });
    });
    root.querySelector("[data-net-npc-interface]")?.addEventListener("change", async (event) => {
      const actor = game.actors.get(this.actorId);
      if (!this.gmMode || !game.user.isGM || actor?.type !== "npc") return;
      await actor.setFlag(FLAG, "npcInterfaceLevel", Math.max(0, Math.min(4, Number(event.currentTarget.value ?? 4))));
      await this.render({ force: true });
    });
    root.querySelector("[data-net-range-deck-select]")?.addEventListener("change", async (event) => {
      this.rangeDeckId = event.currentTarget.value;
      await this.render({ force: true });
    });
    root.querySelectorAll("[data-net-search]").forEach((input) => {
      const scopeId = input.dataset.netSearch;
      const scope = root.querySelector(`[data-net-search-scope="${scopeId}"]`);
      const empty = root.querySelector(`[data-net-search-empty="${scopeId}"]`);
      if (!scope) return;

      const normalize = (value) => String(value ?? "")
        .toLocaleLowerCase("ru")
        .replaceAll("ё", "е")
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();

      const filter = () => {
        const query = normalize(input.value);
        this.searchQueries[scopeId] = input.value;
        const items = Array.from(scope.querySelectorAll("[data-net-search-item]"));
        const groups = new Map();
        scope.querySelectorAll("[data-net-search-group]").forEach((node) => {
          const key = node.dataset.netSearchGroup;
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(node);
        });

        let shown = 0;
        for (const item of items) {
          const haystack = normalize(item.dataset.netSearchText || item.textContent);
          const visible = !query || haystack.includes(query);
          const group = item.dataset.netSearchGroup;
          if (group && groups.has(group)) {
            for (const node of groups.get(group)) node.hidden = !visible;
          } else {
            item.hidden = !visible;
          }
          if (visible) shown += 1;
        }
        const reference=scope.querySelector(".nr-feat-reference");
        if(reference){
          reference.hidden=!!query&&!reference.querySelector("[data-net-search-item]:not([hidden])");
          if(query && !reference.hidden)reference.open=true;
        }
        if (empty) empty.hidden = !(query && items.length > 0 && shown === 0);
      };

      input.addEventListener("input", filter);
      filter();
    });
    root.querySelectorAll("[data-net-action]").forEach((button) => button.addEventListener("click", async (event) => {
      event.preventDefault();
      const target = event.currentTarget;
      const actor = game.actors.get(this.actorId) ?? actorFromContext();
      try {
        switch (target.dataset.netAction) {
          case "tab": this.activeTab = target.dataset.tab || "deck"; await this.render({ force: true }); break;
          case "select-preset": this.activePresetId = target.dataset.presetId || null; await this.render({ force: true }); break;
          case "create-preset": {
            const name = await promptPresetName("Новый пресет действий", "Подключение");
            if (name) {
              const preset = await createActionPreset(actor, name);
              this.activePresetId = preset?.id ?? this.activePresetId;
              this.activeTab = "presets";
              await this.render({ force: true });
            }
            break;
          }
          case "rename-preset": await renameActionPreset(actor, target.dataset.presetId); await this.render({ force: true }); break;
          case "delete-preset": await deleteActionPreset(actor, target.dataset.presetId); this.activePresetId = null; await this.render({ force: true }); break;
          case "add-to-preset": {
            const presetId = await addEntryToPreset(actor, target.dataset.kind, target.dataset.ref);
            if (presetId) {
              this.activePresetId = presetId;
              this.activeTab = "presets";
              await this.render({ force: true });
            }
            break;
          }
          case "remove-preset-entry": await removeEntryFromPreset(actor, target.dataset.presetId, target.dataset.kind, target.dataset.ref); await this.render({ force: true }); break;
          case "toggle-presets-tab": {
            const hidden = Boolean(actor.getFlag?.(FLAG, "presetsTabHidden"));
            await actor.setFlag(FLAG, "presetsTabHidden", !hidden);
            if (!hidden && this.activeTab === "presets") this.activeTab = "actions";
            await this.render({ force: true });
            break;
          }
          case "toggle-view": this.viewMode = nextInterfaceTheme(this.viewMode); await this.render({ force: true }); break;
          case "open-rules": await openRulesJournal(); break;
          case "open-quick-reference": await openQuickReferenceJournal(); break;
          case "open-archetype": await openArchetypeJournal(); break;
          case "open-black-ice": await openBlackIceJournal(); break;
          case "open-digital-actors": await openDigitalActors(); break;
          case "open-builder": await openNetrunnerBuilder(actor); break;
          case "roll-computers": await rollComputersCheck(actor); break;
          case "runner-prepare":
          case "runner-range":
            if(actor.isOwner)await runner.use(actor,target.dataset.netAction==="runner-prepare"?"prepare":"range");
            await this.render({force:true});
            break;
          case "roll-action": await runner.action(actor,target.dataset.slug); break;
          case "roll-cloak": await runner.action(actor,"cloak-net"); break;
          case "set-cloak": await setCloakCheckValue(actor, root.querySelector("[data-net-cloak-input]")?.value); await this.render({ force: true }); break;
          case "adjust-cloak": await adjustCloakCheckValue(actor, Number(target.dataset.delta ?? 0)); await this.render({ force: true }); break;
          case "clear-cloak": await clearCloakCheck(actor); await this.render({ force: true }); break;
          case "post-item": await postModuleItem(target.dataset.slug, actor); break;
          case "post-description": await postModuleDescription(target.dataset.slug, actor); break;
          case "open-pack": {
            const pack = game.packs.get(`${MODULE_ID}.${target.dataset.pack}`);
            if (!pack) return ui.notifications.warn("Компедиум модуля не найден.");
            await pack.render(true);
            break;
          }
          case "add-item": await addModuleItemToActor(actor, target.dataset.slug); await this.render({ force: true }); break;
          case "sync-items": await synchronizeActorModuleItems(actor); await this.render({ force: true }); break;
          case "save-deck-range": {
            const deckId = root.querySelector("[data-net-range-deck-select]")?.value;
            const rangeInput = root.querySelector("[data-net-deck-range-input]");
            if (await setOwnedDeckRange(actor, deckId, rangeInput?.value)) {
              this.rangeDeckId = deckId;
              await this.render({ force: true });
            }
            break;
          }
          case "compile": await setCompiledScript(actor, target.dataset.itemId, true); await this.render({ force: true }); break;
          case "connect-and-compile": {
            const deckId = root.querySelector("[data-net-quickhack-deck-select]")?.value;
            await connectAndCompileQuickhack(actor, deckId, target.dataset.itemId);
            await this.render({ force: true });
            break;
          }
          case "uncompile": await setCompiledScript(actor, target.dataset.itemId, false); await this.render({ force: true }); break;
          case "roll-quickhack": {
            const item = await virtualQuickhackBySlug(actor, target.dataset.itemId);
            await rollOwnedQuickhack(actor, item);
            break;
          }
          case "activate-owned-deck": {
            const item = actor?.items?.get(root.querySelector("[data-net-deck-select]")?.value ?? root.querySelector("[data-net-connect-select]")?.value);
            if (!item) return ui.notifications.warn("Выберите кибердеку на листе персонажа.");
            await connectOwnedDeck(actor, item.id, { chat: true });
            await this.render({ force: true });
            break;
          }
          case "connect-deck": {
            const deckId = root.querySelector("[data-net-connect-select]")?.value;
            if (!deckId) return ui.notifications.warn("Выберите неподключённую кибердеку.");
            await connectOwnedDeck(actor, deckId, { chat: true });
            await this.render({ force: true });
            break;
          }
          case "replace-deck": {
            const deckId = root.querySelector("[data-net-replace-with-select]")?.value;
            const replaceDeckId = root.querySelector("[data-net-replace-select]")?.value;
            if (!deckId || !replaceDeckId) return ui.notifications.warn("Выберите обе кибердеки для смены.");
            await replaceOwnedDeck(actor, deckId, replaceDeckId, { chat: true });
            await this.render({ force: true });
            break;
          }
          case "switch-deck": await setCurrentDeck(actor, target.dataset.deckId, { chat: true }); await this.render({ force: true }); break;
          case "disconnect-connected-deck": await disconnectOwnedDeck(actor, target.dataset.deckId, { chat: true }); await this.render({ force: true }); break;
          case "toggle-interface-block": await toggleInterfaceCollapsedBlock(target.dataset.blockId); await this.render({ force: true }); break;
          case "deactivate-deck": await deactivateDeck(actor); await this.render({ force: true }); break;
          case "resource": await changeDeckResource(target.dataset.kind, Number(target.dataset.delta ?? 0), actor, target.dataset.deckId || currentDeckItemId(actor), { chat: false }); await this.render({ force: true }); break;
          case "install-software": await setSoftwareInstalled(actor, target.dataset.itemId, true); await this.render({ force: true }); break;
          case "uninstall-software": await setSoftwareInstalled(actor, target.dataset.itemId, false); await this.render({ force: true }); break;
          case "activate-software": await consoleSoftware(actor,actor.items.get(target.dataset.itemId)); await this.render({ force: true }); break;
          case "deactivate-software": {
            const session=rules.session(actor);
            if(session?.runnerBridge)await session.toggleOwnedSoftware(target.dataset.itemId,false);
            else await setSoftwareActive(actor,target.dataset.itemId,false);
            await this.render({ force: true }); break;
          }
          case "install-hardware": await setHardwareInstalled(actor, target.dataset.itemId, true); await this.render({ force: true }); break;
          case "uninstall-hardware": await setHardwareInstalled(actor, target.dataset.itemId, false); await this.render({ force: true }); break;
          case "software-integrity": await changeSoftwareIntegrity(actor, target.dataset.itemId, Number(target.dataset.delta ?? 0)); await this.render({ force: true }); break;
          case "destroy-software": await destroyOwnedSoftware(actor, target.dataset.itemId); await this.render({ force: true }); break;
          case "repair-software": await repairOwnedSoftware(actor, target.dataset.itemId); await this.render({ force: true }); break;
          case "replace-components": await acknowledgeReplacement(actor, target.dataset.itemId); await this.render({ force: true }); break;
          case "delete-software": await deleteOwnedSoftware(actor, target.dataset.itemId); await this.render({ force: true }); break;
          case "summon-ice": await summonBlackIce({ ownerActor: actor, itemId: target.dataset.itemId }); await this.render({ force: true }); break;
          case "dismiss-ice": await dismissBlackIce({ ownerActor: actor, itemId: target.dataset.itemId }); await this.render({ force: true }); break;
          case "roll-ice": await rollBlackIce({ actor, mode: target.dataset.mode, mod: Number(target.dataset.mod ?? 0), ice: target.dataset.name, itemId: target.dataset.itemId, slug: target.dataset.slug, targetDefense: target.dataset.defense }); break;
        }
      } catch (error) {
        console.error(`${MODULE_ID} | netrunner interface`, error);
        ui.notifications.error(`Ошибка интерфейса Нетраннера: ${error.message}`);
      }
    }));
  }

  _onClose(options) {
    super._onClose(options);
    this._responsiveObserver?.disconnect?.();
    this._responsiveObserver = null;
    if (this._responsiveResizeHandler) window.removeEventListener('resize', this._responsiveResizeHandler);
    this._responsiveResizeHandler = null;
    if (netrunnerInterfaceApp === this) netrunnerInterfaceApp = null;
    if (npcCyberdeckApp === this) npcCyberdeckApp = null;
  }
}

export async function openNetrunnerInterface(actor = null, { viewMode = null } = {}) {
  actor ??= actorFromContext();
  const archive=viewMode==="archive";
  viewMode = normalizeInterfaceView(viewMode ?? preferredInterfaceTheme());
  if (actor?.isOwner) {
    const featPlacement = snapshotNetrunnerFeatPlacement(actor);
    const migratedVersion = actor.getFlag(FLAG, "actorMigrationVersion");
    if (migratedVersion !== ACTOR_MIGRATION_VERSION) {
      await removeLegacyNetrunnerActions(actor);
      await migrateActorCyberdecks(actor, { notify: true });
      await migrateActorSoftwareItems(actor, { notify: true });
      await migrateActorAssignments(actor);
      const restoredForeignCategories = await restoreForeignFeatCategories(actor);
      await repairActorFeatCategories(actor);
      await repairOwnedProgramLevels(actor);
      const repairedIntegrity = await repairOwnedTechnologyIntegrity(actor);
      const repairedImages = await repairOwnedModuleImages(actor);
      await actor.setFlag(FLAG, "actorMigrationVersion", ACTOR_MIGRATION_VERSION);
      if (repairedIntegrity > 0) ui.notifications.info(`Обновлены показатели Целостности технологических предметов: ${repairedIntegrity}.`);
      if (repairedImages > 0) ui.notifications.info(`Обновлены изображения предметов Нетраннинга: ${repairedImages}.`);
      if (restoredForeignCategories > 0) {
        ui.notifications.info(`Восстановлены системные категории Class/Ancestry Features: ${restoredForeignCategories}.`);
      }
    }
    await refreshOwnedInterfaceFeatTemplates(actor);
    await migrateEmbeddedQuickhacks(actor);
    await ensureGrantedQuickhacks(actor, { notify: false });
    await syncDeckRuntime(actor);
    await restoreNetrunnerFeatPlacement(actor, featPlacement);
  }
  if (netrunnerInterfaceApp) {
    if (actor?.id) netrunnerInterfaceApp.actorId = actor.id;
    netrunnerInterfaceApp.activeTab=archive?"deck":"combat";
    netrunnerInterfaceApp.fast=false;
    netrunnerInterfaceApp.viewMode = viewMode;
    await netrunnerInterfaceApp.render(true);
    netrunnerInterfaceApp.bringToFront();
    return netrunnerInterfaceApp;
  }
  netrunnerInterfaceApp = new NetrunnerInterfaceApplication(actor, { viewMode });
  netrunnerInterfaceApp.activeTab=archive?"deck":"combat";
  await netrunnerInterfaceApp.render(true);
  return netrunnerInterfaceApp;
}

export async function openNetrunnerArchiveInterface(actor = null) {
  return openNetrunnerInterface(actor, { viewMode: "archive" });
}

async function prepareNpcCyberdeckActor(actor) {
  if (!game.user?.isGM || actor?.type !== "npc") return null;
  if (actor.getFlag?.(FLAG, "npcInterfaceLevel") == null) await actor.setFlag(FLAG, "npcInterfaceLevel", 4);
  if (actor.getFlag?.(FLAG, "actorMigrationVersion") !== ACTOR_MIGRATION_VERSION) {
    await migrateActorCyberdecks(actor, { notify: false });
    await migrateActorSoftwareItems(actor, { notify: false });
    await migrateActorAssignments(actor);
    await repairOwnedProgramLevels(actor);
    await repairOwnedTechnologyIntegrity(actor);
    await repairOwnedModuleImages(actor);
    await actor.setFlag(FLAG, "actorMigrationVersion", ACTOR_MIGRATION_VERSION);
  }
  await syncDeckRuntime(actor);
  return actor;
}

export async function openNpcCyberdeck(actor = null) {
  if (!game.user?.isGM) return ui.notifications.error("Кибердека NPC доступна только мастеру.");
  actor ??= canvas?.tokens?.controlled?.[0]?.actor ?? game.actors.find((entry) => entry.type === "npc");
  if (!actor || actor.type !== "npc") return ui.notifications.warn("Выберите токен NPC или создайте мастерского персонажа типа NPC.");
  await prepareNpcCyberdeckActor(actor);
  if (npcCyberdeckApp) {
    npcCyberdeckApp.actorId = actor.id;
    await npcCyberdeckApp.render({ force: true });
    npcCyberdeckApp.bringToFront();
    return npcCyberdeckApp;
  }
  npcCyberdeckApp = new NetrunnerInterfaceApplication(actor, { gmMode: true, viewMode: "blacksite" });
  await npcCyberdeckApp.render(true);
  return npcCyberdeckApp;
}

// ---------------------------------------------------------------------------
// Конструктор пользовательских предметов Нетраннинга
// ---------------------------------------------------------------------------

const NETRUNNING_BUILDER_TYPES = {
  quickhacks: { label: "Быстрый скрипт", icon: "fa-bolt", pack: "netrunner-quickhacks-v2", templateSlug: "quickhack-short-circuit", defaultImage: "modules/sf2e-netrunning/assets/icons/illustrated/quickhacks/quickhack-short-circuit.webp" },
  programs: { label: "Программа", icon: "fa-code", pack: "netrunner-programs-v2", templateSlug: "program-sword", defaultImage: "modules/sf2e-netrunning/assets/icons/illustrated/programs/program-sword.webp" },
  blackIce: { label: "Чёрный ЛЁД", icon: "fa-skull", pack: "netrunner-black-ice-v2", templateSlug: "black-ice-wisp", defaultImage: "modules/sf2e-netrunning/assets/icons/illustrated/blackIce/black-ice-wisp.webp" },
  hardware: { label: "Аппаратный модуль", icon: "fa-screwdriver-wrench", pack: "netrunner-hardware-v2", templateSlug: "hardware-defense-sequencer", defaultImage: "modules/sf2e-netrunning/assets/icons/illustrated/hardware/hardware-defense-sequencer.webp" },
  cyberdecks: { label: "Кибердека", icon: "fa-laptop-code", pack: "netrunner-cyberdecks-v2", templateSlug: "deck-standard", defaultImage: "modules/sf2e-netrunning/assets/icons/illustrated/cyberdecks/deck-standard.webp" },
};

const BUILDER_RESULT_DEGREES = [
  ["criticalSuccess", "Критический успех"],
  ["success", "Успех"],
  ["failure", "Провал"],
  ["criticalFailure", "Критический провал"],
];

const BUILDER_DAMAGE_TYPES = [
  "mental", "electricity", "fire", "cold", "acid", "poison", "sonic", "force", "void", "spirit", "untyped",
];

let netrunnerBuilderApp = null;

function builderDefaultImage(type) {
  return NETRUNNING_BUILDER_TYPES[type]?.defaultImage ?? "icons/svg/item-bag.svg";
}

function builderTypeLabel(type) {
  return NETRUNNING_BUILDER_TYPES[type]?.label ?? "Предмет Нетраннинга";
}

function netrunningBuilderPack(type) {
  const packName = NETRUNNING_BUILDER_TYPES[type]?.pack;
  return packName ? game.packs.get(`${MODULE_ID}.${packName}`) : null;
}

async function getNetrunningBuilderTemplate(type) {
  const config = NETRUNNING_BUILDER_TYPES[type];
  if (!config) throw new Error(`Неизвестная категория Конструктора: ${type}.`);
  const pack = netrunningBuilderPack(type);
  if (!pack) throw new Error(`Компедиум «${config.pack}» не найден. Проверьте установку полного модуля.`);
  const template = await findPackDocumentBySlug(pack, config.templateSlug);
  if (!template) throw new Error(`В «${pack.title}» не найден предмет-шаблон «${config.templateSlug}».`);
  return template;
}

async function uniqueNetrunningBuilderPackSlug(type, requested, pack) {
  const slug = builderSlug(requested, type, null);
  const index = await pack.getIndex({ fields: [`flags.${FLAG}.slug`] });
  const occupied = new Set(index.map((entry) => fu.getProperty(entry, `flags.${FLAG}.slug`)).filter(Boolean));
  if (!occupied.has(slug)) return slug;
  let candidate = slug;
  do candidate = `${slug}-${fu.randomID(4).toLowerCase()}`; while (occupied.has(candidate));
  return candidate;
}

function builderField(form, name) {
  const fields = [...(form?.querySelectorAll?.(`[name="${name}"]`) ?? [])];
  const field = fields.find((entry) => !entry.closest("[hidden]")) ?? fields[0] ?? form?.elements?.namedItem?.(name);
  if (!field) return "";
  if (field.type === "checkbox") return Boolean(field.checked);
  return field.value ?? "";
}

function builderNumber(value, fallback = 0, { min = -Infinity, max = Infinity } = {}) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function builderCsv(value) {
  return [...new Set(String(value ?? "")
    .split(/[,;\n]+/)
    .map((entry) => entry.trim())
    .filter(Boolean))];
}

function builderText(value) {
  const text = String(value ?? "").trim();
  return text ? fu.escapeHTML(text).replace(/\n/g, "<br>") : "";
}

function builderSlug(value, type, actor) {
  let slug = String(value ?? "").trim().toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
  if (!slug) slug = fu.randomID(8).toLowerCase();
  if (!slug.startsWith("custom-")) slug = `custom-${String(type).toLowerCase()}-${slug}`;
  if (actorModuleItem(actor, slug)) slug = `${slug}-${fu.randomID(4).toLowerCase()}`;
  return slug;
}

function builderFrequency(data) {
  const custom = String(data.frequencyCustom ?? "").trim();
  if (custom) return custom;
  const presets = {
    none: "",
    quickhack: "одна попытка быстрого взлома одной цели за ход",
    round: "каждая установленная копия — один запуск за раунд",
    run: "каждая копия один раз за забег",
    persistent: "постоянная; действует, пока активна и занимает 1 поток",
    ice: "каждая активная копия — одна Процедура за раунд",
  };
  return presets[data.frequencyPreset] ?? "";
}

function builderParseConditions(value) {
  return builderCsv(value).map((entry) => {
    const match = entry.match(/^([a-z0-9-]+)(?::(\d+))?$/i);
    return match ? { slug: match[1].toLowerCase(), value: Math.max(1, Number(match[2] ?? 1)) } : null;
  }).filter(Boolean);
}

function builderResultAutomationHtml(result) {
  const links = [];
  const tier = String(result.damageTier ?? "none");
  const formula = String(result.damageFormula ?? "").trim();
  const damageType = String(result.damageType ?? "mental").trim() || "mental";
  if (formula || tier !== "none") {
    const attrs = formula
      ? `data-formula="${fu.escapeHTML(formula)}"`
      : `data-tier="${fu.escapeHTML(tier)}"`;
    const persistent = result.persistent ? ` data-persistent="true"` : "";
    const label = formula || `${tier} сетевой урон`;
    links.push(`<span role="button" tabindex="0" class="sf2e-net-damage" ${attrs} data-damage-type="${fu.escapeHTML(damageType)}"${persistent}><i class="fa-solid fa-burst"></i>${fu.escapeHTML(label)}${result.persistent ? " продолжительного" : ""} ${fu.escapeHTML(damageType)} урона</span>`);
  }

  for (const condition of builderParseConditions(result.conditions)) {
    const conditionLabel = russianConditionLabel(condition.slug, condition.value);
    links.push(`<span role="button" tabindex="0" aria-label="Применить состояние: ${fu.escapeHTML(conditionLabel)}" class="sf2e-net-condition" data-condition="${fu.escapeHTML(condition.slug)}" data-value="${condition.value}"><i class="fa-solid fa-person-rays"></i>${fu.escapeHTML(conditionLabel)}</span>`);
  }

  const overheat = builderNumber(result.overheat, 0, { min: -9, max: 9 });
  if (overheat) {
    links.push(`<span role="button" tabindex="0" class="sf2e-net-resource" data-resource="overheat" data-delta="${overheat}"><i class="fa-solid fa-temperature-high"></i>Перегрев ${overheat > 0 ? "+" : ""}${overheat}</span>`);
  }

  for (const effect of builderCsv(result.effects)) {
    links.push(`<span role="button" tabindex="0" class="sf2e-net-effect" data-effect="${fu.escapeHTML(effect)}" data-mode="apply" data-target="targets"><i class="fa-solid fa-wand-magic-sparkles"></i>${fu.escapeHTML(effect)}</span>`);
  }
  return links.join(" · ");
}

function builderResultHtml(label, result) {
  const text = builderText(result.text);
  const automation = builderResultAutomationHtml(result);
  if (!text && !automation) return "";
  return `<p><strong>${label}:</strong> ${text}${text && automation ? "<br>" : ""}${automation}</p>`;
}

function builderActivationMetadataHtml(data) {
  const type = data.type;
  const frequency = builderFrequency(data);
  const lines = [`<p><strong>Уровень:</strong> ${data.level}.</p>`];
  lines.push(type === "quickhacks"
    ? `<p><strong>Рыночная цена:</strong> бесплатно как часть прогрессии архетипа Нетраннера.</p>`
    : `<p><strong>Рыночная цена:</strong> ${Number(data.price ?? 0).toLocaleString("ru-RU").replace(/\u00a0/g, " ")} €$.</p>`);

  // Для Чёрного ЛЬДА стоимость Процедуры, запуск и частота остаются
  // системными данными и отображаются в интерфейсе/чате, но не дублируются
  // внутри описания предмета.
  if (frequency && type !== "blackIce" && (type !== "hardware" || data.hasActivation)) lines.push(`<p><strong>Частота:</strong> ${fu.escapeHTML(frequency)}.</p>`);

  if (type === "quickhacks") {
    lines.push(`<p><strong>Интерфейс:</strong> ${data.interface}; <strong>защита цели:</strong> ${fu.escapeHTML(DEFENSE_LABELS[data.defense] ?? data.defense ?? "не указана")}; <strong>Целостность:</strong> ${data.integrity}; <strong>Защита программы:</strong> ${formatSigned(data.defenseModifier)}.</p>`);
  } else if (type === "programs") {
    lines.push(`<p><strong>Тип:</strong> ${fu.escapeHTML(data.programType)}; <strong>слоты:</strong> ${data.slotCost}; <strong>потоки:</strong> ${data.threadCost}; <strong>Целостность:</strong> ${data.integrity}; <strong>Защита:</strong> ${formatSigned(data.defenseModifier)}.</p>`);
  } else if (type === "blackIce") {
    lines.push(`<p><strong>Слоты:</strong> ${data.iceSlots}; <strong>потоки:</strong> ${data.threadCost}; <strong>Обнаружение:</strong> ${formatSigned(data.detection)}; <strong>Скорость:</strong> ${formatSigned(data.speed)}; <strong>Атака:</strong> ${formatSigned(data.attack)}; <strong>Защита:</strong> ${formatSigned(data.defenseModifier)}; <strong>Целостность:</strong> ${data.integrity}.</p>`);
    lines.push(`<p><strong>КС цели Процедуры:</strong> ${fu.escapeHTML(BLACK_ICE_TARGET_LABELS[data.iceTargetDefense] ?? data.iceTargetDefense ?? "Computers DC")}.</p>`);
  } else if (type === "hardware") {
    lines.push(`<p><strong>Аппаратные слоты:</strong> ${data.hardwareSlotCost}; <strong>Целостность:</strong> ${data.integrity}; <strong>Защита:</strong> ${formatSigned(data.defenseModifier)}.</p>`);
  } else if (type === "cyberdecks") {
    lines.push(`<p><strong>Программные слоты:</strong> ${data.programSlots}; <strong>аппаратные:</strong> ${data.hardwareSlots}; <strong>универсальные:</strong> ${data.universalSlots}; <strong>потоки:</strong> ${data.deckThreads}.</p>`);
    lines.push(`<p><strong>Дальность:</strong> ${data.range} футов; <strong>бонус Компьютеров:</strong> ${formatSigned(data.computersBonus)}; <strong>предел Перегрева:</strong> ${data.overheatMax}; <strong>Целостность:</strong> ${data.integrity}; <strong>Защита:</strong> ${formatSigned(data.defenseModifier)}.</p>`);
  }
  return `<div class="net-box net-activation-meta">${lines.join("")}</div>`;
}

function builderDescriptionHtml(data) {
  const blocks = [builderActivationMetadataHtml(data)];
  const repair = repairDcForWorld(data.level);
  blocks.push(`<div class="net-box"><p><strong>Ремонт:</strong> 10 минут; Компьютеры против КС ${repair.dc}.</p></div>`);
  if (data.description) blocks.push(`<div class="net-box"><h2>Описание</h2><p>${builderText(data.description)}</p></div>`);

  if (data.checkDefense && data.checkDefense !== "none") {
    blocks.push(`<p><strong>Проверка:</strong> @Check[computers|defense:${fu.escapeHTML(data.checkDefense)}].</p>`);
  }

  const resultLines = builderTypeSupportsDegreeResults(data.type)
    ? BUILDER_RESULT_DEGREES.map(([key, label]) => builderResultHtml(label, data.results[key])).filter(Boolean)
    : [];
  if (resultLines.length) blocks.push(`<hr><div class="net-builder-results"><h2>Степени успеха</h2>${resultLines.join("")}</div>`);
  if (data.specialRules) blocks.push(`<div class="net-box"><h2>Особые правила</h2><p>${builderText(data.specialRules)}</p></div>`);
  if (data.type === "cyberdecks" && data.slug) {
    blocks.push(`<p><span role="button" tabindex="0" class="sf2e-net-deck" data-deck="${fu.escapeHTML(data.slug)}"><i class="fa-solid fa-power-off"></i> ◆ Подключить — 1 действие</span></p>`);
  }
  return normalizeNetrunningItemDescription(blocks.join(""));
}

function builderRulesJson(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error("Rule Elements должны быть JSON-массивом.");
  return parsed;
}

function recommendedEconomyPrice(type, level, programType = "antiProgram") {
  const lvl = Math.max(0, Math.min(20, Number(level ?? 0)));
  if (type === "quickhacks") return 0;

  if (type === "programs") {
    const utility = ["booster", "defender"].includes(programType);
    if (utility) {
      if (lvl <= 3) return lvl <= 1 ? 20 : 50;
      if (lvl <= 7) return 100;
      if (lvl <= 11) return lvl <= 9 ? 250 : 500;
      if (lvl <= 15) return lvl <= 13 ? 750 : 1000;
      if (lvl <= 18) return lvl <= 16 ? 1000 : lvl === 17 ? 2500 : 5000;
      return lvl === 19 ? 7500 : 10000;
    }
    if (lvl <= 3) return lvl <= 1 ? 50 : 100;
    if (lvl <= 7) return lvl <= 5 ? 250 : 500;
    if (lvl <= 11) return lvl <= 9 ? 750 : 1000;
    if (lvl <= 15) return lvl <= 12 ? 1000 : lvl <= 14 ? 2500 : 5000;
    if (lvl <= 18) return lvl <= 16 ? 5000 : lvl === 17 ? 7500 : 10000;
    return lvl === 19 ? 15000 : 20000;
  }

  if (type === "blackIce") {
    if (lvl <= 3) return 500;
    if (lvl <= 5) return 750;
    if (lvl <= 7) return 1000;
    if (lvl <= 9) return 2500;
    if (lvl <= 11) return 5000;
    if (lvl <= 15) return 10000;
    if (lvl <= 16) return 10000;
    if (lvl === 17) return 15000;
    if (lvl === 18) return 20000;
    return lvl === 19 ? 25000 : 35000;
  }

  if (type === "hardware") {
    if (lvl <= 3) return 100;
    if (lvl <= 7) return 500;
    if (lvl <= 11) return 1000;
    if (lvl <= 15) return 5000;
    if (lvl <= 18) return 10000;
    return lvl === 19 ? 20000 : 25000;
  }

  if (type === "cyberdecks") {
    if (lvl <= 4) return lvl <= 1 ? 100 : lvl === 2 ? 250 : 500;
    if (lvl <= 8) return lvl <= 6 ? 500 : 1000;
    if (lvl <= 12) return lvl <= 10 ? 2500 : 5000;
    if (lvl <= 16) return lvl <= 14 ? 7500 : 10000;
    if (lvl <= 18) return lvl === 17 ? 15000 : 20000;
    return lvl === 19 ? 25000 : 35000;
  }

  return 0;
}

function builderEconomyMarketClass(type, programType = "antiProgram") {
  if (type === "quickhacks") return "Архетип / бесплатная выдача";
  if (type === "programs") return ["booster", "defender"].includes(programType)
    ? "Software / утилита-защитник"
    : "Software / attacker-control";
  if (type === "blackIce") return "Black ICE / боевой";
  if (type === "hardware") return "Hardware / обычный";
  if (type === "cyberdecks") return "Кибердека / обычная";
  return "Рынок Найт-Сити";
}

function readNetrunningBuilderForm(form, selectedType = null) {
  const type = resolveNetrunningBuilderType(selectedType, builderField(form, "type"));
  const results = {};
  for (const [key] of BUILDER_RESULT_DEGREES) {
    results[key] = {
      text: builderField(form, `${key}Text`),
      damageTier: builderField(form, `${key}DamageTier`),
      damageFormula: builderField(form, `${key}DamageFormula`),
      damageType: builderField(form, `${key}DamageType`),
      persistent: builderField(form, `${key}Persistent`),
      conditions: builderField(form, `${key}Conditions`),
      overheat: builderField(form, `${key}Overheat`),
      effects: builderField(form, `${key}Effects`),
    };
  }

  const programType = String(builderField(form, "programType") || "antiProgram");
  const itemLevel = builderNumber(builderField(form, "level"), 1, { min: 0, max: 25 });
  const rawPrice = String(builderField(form, "price") ?? "").trim();
  const itemPrice = rawPrice
    ? builderNumber(rawPrice, 0, { min: 0 })
    : recommendedEconomyPrice(type, itemLevel, programType);
  const defaultIntegrity = programType === "defender" ? 4 : 3;
  const repairIntegrityDefault = type === "quickhacks" ? 2
    : type === "hardware" ? 4
      : type === "cyberdecks" ? (itemLevel <= 1 ? 4 : itemLevel <= 5 ? 5 : itemLevel <= 10 ? 6 : 7)
        : type === "blackIce" ? 3
          : defaultIntegrity;
  const quickhackDefense = String(builderField(form, "quickhackDefense") || "fortitude");
  const commonCheckDefense = String(builderField(form, "checkDefense") || "none");
  const iceTargetDefense = String(builderField(form, "iceTargetDefense") || "computers");
  return {
    type,
    name: String(builderField(form, "name") || builderTypeLabel(type)).trim(),
    slug: String(builderField(form, "slug") || "").trim(),
    level: itemLevel,
    rarity: String(builderField(form, "rarity") || "uncommon"),
    price: itemPrice,
    bulk: builderNumber(builderField(form, "bulk"), type === "cyberdecks" ? 1 : 0.1, { min: 0 }),
    img: String(builderField(form, "img") || builderDefaultImage(type)).trim(),
    traits: builderCsv(builderField(form, "traits")),
    actions: builderNumber(builderField(form, "actions"), 1, { min: 0, max: 3 }),
    frequencyPreset: String(builderField(form, "frequencyPreset") || "none"),
    frequencyCustom: String(builderField(form, "frequencyCustom") || ""),
    checkDefense: type === "quickhacks" ? quickhackDefense : commonCheckDefense,
    iceTargetDefense,
    description: String(builderField(form, "description") || ""),
    specialRules: String(builderField(form, "specialRules") || ""),
    rules: builderRulesJson(builderField(form, "rulesJson")),
    results,
    interface: builderNumber(builderField(form, "interface"), 1, { min: 1, max: 4 }),
    defense: quickhackDefense,
    programType,
    slotCost: builderNumber(builderField(form, "slotCost"), 1, { min: 0, max: 20 }),
    threadCost: builderNumber(builderField(form, "threadCost"), type === "blackIce" ? 1 : 0, { min: 0, max: 20 }),
    integrity: builderNumber(builderField(form, "integrity"), repairIntegrityDefault, { min: 1, max: 99 }),
    defenseModifier: builderNumber(builderField(form, "defenseModifier"), 0, { min: -20, max: 20 }),
    iceSlots: builderNumber(builderField(form, "iceSlots"), 1, { min: 1, max: 20 }),
    detection: builderNumber(builderField(form, "detection"), 0, { min: -20, max: 20 }),
    speed: builderNumber(builderField(form, "speed"), 0, { min: -20, max: 20 }),
    attack: builderNumber(builderField(form, "attack"), 0, { min: -20, max: 20 }),
    iceActions: builderNumber(builderField(form, "iceActions"), 1, { min: 0, max: 3 }),
    launchActions: builderNumber(builderField(form, "launchActions"), 2, { min: 0, max: 3 }),
    hardwareSlotCost: builderNumber(builderField(form, "hardwareSlotCost"), 1, { min: 1, max: 20 }),
    hasActivation: Boolean(builderField(form, "hasActivation")),
    programSlots: builderNumber(builderField(form, "programSlots"), 0, { min: 0, max: 99 }),
    hardwareSlots: builderNumber(builderField(form, "hardwareSlots"), 0, { min: 0, max: 99 }),
    universalSlots: builderNumber(builderField(form, "universalSlots"), 5, { min: 0, max: 99 }),
    deckThreads: builderNumber(builderField(form, "deckThreads"), 2, { min: 0, max: 99 }),
    range: builderNumber(builderField(form, "range"), 30, { min: 0, max: 9999 }),
    computersBonus: builderNumber(builderField(form, "computersBonus"), 0, { min: -20, max: 20 }),
    overheatMax: builderNumber(builderField(form, "overheatMax"), 3, { min: 0, max: 20 }),
    installNow: Boolean(builderField(form, "installNow")),
    activateNow: Boolean(builderField(form, "activateNow")),
    openSheet: Boolean(builderField(form, "openSheet")),
  };
}

function customNetrunningItemName(data) {
  const name = data.name || builderTypeLabel(data.type);
  if (data.type === "quickhacks" && !/^Скрипт:/i.test(name)) return `Скрипт: ${name}`;
  if (data.type === "programs" && !/^Программа:/i.test(name)) return `Программа: ${name}`;
  if (data.type === "blackIce" && !/^Чёрный ЛЁД:/i.test(name)) return `Чёрный ЛЁД: ${name}`;
  return name;
}

function customNetrunningItemSource(data, actor, { compendium = false } = {}) {
  const slug = builderSlug(data.slug, data.type, actor);
  const name = customNetrunningItemName(data);
  const frequency = builderFrequency(data);
  const activationActions = data.type === "blackIce" ? data.iceActions : data.actions;
  const moduleFlags = {
    slug,
    category: data.type,
    version: VERSION,
    compendium: Boolean(compendium),
    custom: true,
    createdByBuilder: true,
    economy: {
      currency: "eddies",
      symbol: "€$",
      priceEddies: Number(data.price ?? 0),
      marketClass: builderEconomyMarketClass(data.type, data.programType),
      source: "Экономика Найт-Сити v2.1",
      ...(data.type === "quickhacks" ? { grantedFree: true } : {}),
    },
  };

  if (data.type === "quickhacks") {
    moduleFlags.activation = { actions: activationActions, frequency, label: "Действия" };
    moduleFlags.software = {
      itemClass: "quickhack",
      interface: data.interface,
      defense: data.defense,
      programDefense: data.defenseModifier,
      actions: data.actions,
      frequency,
      slotCost: 0,
      threadCost: 0,
      integrity: data.integrity,
    };
  } else if (data.type === "programs") {
    moduleFlags.activation = { actions: activationActions, frequency, label: "Действия" };
    moduleFlags.software = {
      itemClass: "program",
      programType: data.programType,
      actions: data.actions,
      frequency,
      slotCost: data.slotCost,
      threadCost: data.threadCost,
      integrity: data.integrity,
      defense: data.defenseModifier,
    };
  } else if (data.type === "blackIce") {
    moduleFlags.activation = { actions: activationActions, frequency, label: "Процедура" };
    moduleFlags.software = {
      itemClass: "blackIce",
      actions: data.iceActions,
      frequency,
      slotCost: data.iceSlots,
      threadCost: data.threadCost,
      integrity: data.integrity,
      defense: data.defenseModifier,
    };
    moduleFlags.iceProfile = {
      detection: data.detection,
      speed: data.speed,
      attack: data.attack,
      defense: data.defenseModifier,
      integrity: data.integrity,
      slots: data.iceSlots,
      actions: data.iceActions,
      launchActions: data.launchActions,
      frequency,
      targetDefense: data.iceTargetDefense || "computers",
      targetDefenseLabel: BLACK_ICE_TARGET_LABELS[data.iceTargetDefense] ?? data.iceTargetDefense ?? "Computers DC",
    };
  } else if (data.type === "hardware") {
    moduleFlags.hardwareSlots = data.hardwareSlotCost;
    moduleFlags.hardware = { itemClass: "hardware", slotCost: data.hardwareSlotCost, integrity: data.integrity, defense: data.defenseModifier };
    if (data.hasActivation) moduleFlags.activation = { actions: data.actions, frequency, label: "Активация" };
  } else if (data.type === "cyberdecks") {
    moduleFlags.deck = {
      programSlots: data.programSlots,
      hardwareSlots: data.hardwareSlots,
      universalSlots: data.universalSlots,
      slots: data.programSlots + data.universalSlots,
      hardwareCapacity: data.hardwareSlots + data.universalSlots,
      threads: data.deckThreads,
      range: data.range,
      bonus: data.computersBonus,
      overheatMax: data.overheatMax,
      integrity: data.integrity,
      defense: data.defenseModifier,
    };
  }

  moduleFlags.integrityCurrent = data.integrity;
  if (data.type === "blackIce") moduleFlags.iceStateDefaults = { integrityCurrent: data.integrity, integrityMax: data.integrity };

  const common = {
    name,
    img: data.img || builderDefaultImage(data.type),
    effects: [],
    flags: { [FLAG]: moduleFlags },
  };
  const description = builderDescriptionHtml({ ...data, slug });
  const categoryTraits = data.type === "blackIce" ? ["attack", "concentrate", "tech"]
    : ["quickhacks", "programs"].includes(data.type) ? ["concentrate", "tech"]
      : ["tech"];
  const traits = [...new Set([...categoryTraits, ...data.traits])];

  if (data.type === "cyberdecks") {
    return {
      ...common,
      type: "backpack",
      system: {
        bulk: { value: data.bulk, heldOrStowed: 0, capacity: 999, ignored: 0 },
        collapsed: false,
        containerId: null,
        description: { value: description },
        equipped: { carryType: "worn", handsHeld: 0, inSlot: false },
        hardness: 0,
        hp: { max: data.integrity, value: data.integrity },
        level: { value: data.level },
        material: { grade: null, type: null },
        price: { value: { sp: data.price } },
        publication: fu.deepClone(PUBLICATION),
        quantity: 1,
        rules: [
          ...fu.deepClone(data.rules),
          { key: "RollOption", domain: "all", option: `netrunning:deck:${slug}` },
          ...(data.computersBonus ? [{
            key: "FlatModifier",
            selector: "computers",
            type: "item",
            value: data.computersBonus,
            slug: `${slug}-computers`,
            predicate: [`netrunning:deck:${slug}:active`],
          }] : []),
        ],
        size: "med",
        stowing: true,
        traits: { rarity: data.rarity, value: traits },
        usage: { value: "worn" },
      },
    };
  }

  const integrity = data.integrity;
  return {
    ...common,
    type: "equipment",
    system: {
      baseItem: null,
      bulk: { value: data.bulk },
      containerId: null,
      description: { value: description },
      equipped: { carryType: "worn", handsHeld: 0, inSlot: false },
      hardness: 0,
      hp: { max: integrity, value: integrity },
      level: { value: data.level },
      material: { grade: null, type: null },
      price: { value: { sp: data.price } },
      publication: fu.deepClone(PUBLICATION),
      quantity: 1,
      rules: fu.deepClone(data.rules),
      size: "med",
      traits: { rarity: data.rarity, value: traits },
      usage: { value: "carried" },
    },
  };
}

function buildNetrunningItemFromTemplate(template, data, actor = null, { compendium = false } = {}) {
  if (!template || typeof template !== "object") throw new Error("Не передан документ-шаблон категории.");
  const templateSource = typeof template.toObject === "function" ? template.toObject() : fu.deepClone(template);
  const generated = customNetrunningItemSource(data, actor, { compendium });
  const source = fu.deepClone(templateSource);
  delete source._id;
  delete source._stats;
  delete source.folder;
  source.name = generated.name;
  source.img = generated.img;
  source.type = generated.type;
  source.effects = [];
  source.flags ??= {};
  source.flags[FLAG] = fu.deepClone(generated.flags[FLAG]);
  source.system = fu.mergeObject(source.system ?? {}, generated.system ?? {}, {
    inplace: false,
    insertKeys: true,
    insertValues: true,
    overwrite: true,
    recursive: true,
  });
  if (source.type === "equipment") {
    if ("actions" in source.system) source.system.actions = null;
    if (source.system.actionType?.value === "free" || source.system.actionType?.value === "action") source.system.actionType = null;
  }
  return source;
}

async function createCustomNetrunningItem(actor, data) {
  if (!actor?.isOwner) return ui.notifications.warn("Выберите персонажа, которым вы можете управлять.");
  const template = await getNetrunningBuilderTemplate(data.type);
  const source = buildNetrunningItemFromTemplate(template.toObject(), data, actor, { compendium: false });
  const item = data.type === "quickhacks"
    ? await registerVirtualQuickhack(actor, source)
    : (await actor.createEmbeddedDocuments("Item", [source], { render: false }))[0];
  if (!item) throw new Error("Не удалось создать объект Нетраннинга.");

  try {
    if (data.installNow) {
      if (data.type === "quickhacks") await setCompiledScript(actor, item.id, true);
      else if (["programs", "blackIce"].includes(data.type)) await setSoftwareInstalled(actor, item.id, true);
      else if (data.type === "hardware") await setHardwareInstalled(actor, item.id, true);
      else if (data.type === "cyberdecks") await activateDeck(deckDataFromItem(item), actor, { chat: false });
    }
    if (data.activateNow && ["programs", "blackIce"].includes(data.type)) {
      if (!itemAssignedDeckId(actor.items.get(item.id), assignmentMap(actor, "softwareAssignments"))) await setSoftwareInstalled(actor, item.id, true);
      await setSoftwareActive(actor, item.id, true);
    }
  } catch (error) {
    console.warn(`${MODULE_ID} | custom item post-create`, error);
    ui.notifications.warn(`Предмет создан, но автоматическая установка не завершена: ${error.message}`);
  }

  await syncDeckRuntime(actor);

  let createdDigitalActor = null;
  if (data.type === "blackIce") {
    try {
      createdDigitalActor = await ensureBuilderBlackIceActor(actor, actor.items.get(item.id) ?? item);
    } catch (error) {
      console.error(`${MODULE_ID} | builder black ice actor`, error);
      ui.notifications.warn(`Профиль Чёрного ЛЬДА создан, но связанный Actor создать не удалось: ${error.message}`);
    }
  }

  const actorNotice = createdDigitalActor ? ` Связанный Actor «${createdDigitalActor.name}» также создан и готов к призыву.` : "";
  ui.notifications.info(data.type === "quickhacks"
    ? `${cleanModuleName(item.name)} добавлен в библиотеку скриптов ${actor.name} (без предмета в инвентаре).`
    : `${cleanModuleName(item.name)} создан на листе ${actor.name} и совместим с Интерфейсом Нетраннера.${actorNotice}`);
  if (data.openSheet && data.type !== "quickhacks") actor.items.get(item.id)?.sheet?.render(true);
  return actor.items.get(item.id) ?? item;
}

async function saveNetrunningItemToPack(data) {
  if (!game.user.isGM) throw new Error("Сохранять предметы в библиотеку может только мастер.");
  const pack = netrunningBuilderPack(data.type);
  if (!pack) throw new Error(`Компедиум категории «${builderTypeLabel(data.type)}» не найден.`);
  const template = await getNetrunningBuilderTemplate(data.type);
  const slug = await uniqueNetrunningBuilderPackSlug(data.type, data.slug, pack);
  const source = buildNetrunningItemFromTemplate(template.toObject(), { ...data, slug }, null, { compendium: true });
  const wasLocked = Boolean(pack.locked);
  if (wasLocked) await pack.configure({ locked: false });
  try {
    const [created] = await Item.implementation.createDocuments([source], { pack: pack.collection, renderSheet: false });
    if (!created) throw new Error("Foundry не сохранила предмет в компендиум.");
    compendiumCache.delete(`${pack.collection}:${slug}`);
    ui.notifications.info(`${cleanModuleName(created.name)} сохранён в «${pack.title}».`);
    return created;
  } finally {
    if (wasLocked) await pack.configure({ locked: true });
  }
}

function builderResultFields(key, label) {
  const damageOptions = BUILDER_DAMAGE_TYPES.map((type) => `<option value="${type}">${type}</option>`).join("");
  return `<details class="net-builder-degree" ${key === "success" ? "open" : ""}>
    <summary>${label}</summary>
    <div class="net-builder-degree-grid">
      <label class="is-wide">Текст результата<textarea name="${key}Text" rows="3" placeholder="Описание результата и длительность эффекта"></textarea></label>
      <label>Масштаб урона<select name="${key}DamageTier"><option value="none">нет</option><option value="light">лёгкий</option><option value="standard">стандартный</option><option value="heavy">тяжёлый</option></select></label>
      <label>Формула урона<input name="${key}DamageFormula" placeholder="например 2d6"></label>
      <label>Тип урона<select name="${key}DamageType">${damageOptions}</select></label>
      <label class="net-builder-check"><input type="checkbox" name="${key}Persistent"> Продолжительный урон</label>
      <label class="is-wide">Состояния<input name="${key}Conditions" placeholder="slowed:1, stupefied:2, off-guard:1"></label>
      <label>Изменение Перегрева<input type="number" name="${key}Overheat" value="0" min="-9" max="9"></label>
      <label>Эффекты модуля<input name="${key}Effects" placeholder="effect-speed-minus-10"></label>
    </div>
  </details>`;
}

function netrunningBuilderHtml(actorId = null, type = "programs") {
  const actors = ownedNetrunnerActors();
  const actor = game.actors.get(actorId) ?? actorFromContext() ?? actors[0] ?? null;
  if (!actor && !game.user.isGM) return `<div class="netrunner-ui-empty"><h2>Нет доступного персонажа</h2><p>Конструктор создаёт предмет на выбранном персонаже. Создайте персонажа SF2e или назначьте его пользователю.</p></div>`;
  const actorOptions = [`<option value="">— не выбран —</option>`, ...actors.map((entry) => `<option value="${entry.id}" ${entry.id === actor?.id ? "selected" : ""}>${fu.escapeHTML(entry.name)}</option>`)].join("");
  const typeButtons = Object.entries(NETRUNNING_BUILDER_TYPES).map(([id, entry]) => `<button type="button" class="${id === type ? "is-active" : ""}" data-builder-type="${id}" aria-pressed="${id === type ? "true" : "false"}"><i class="fa-solid ${entry.icon}"></i><span>${entry.label}</span></button>`).join("");
  const resultFields = BUILDER_RESULT_DEGREES.map(([key, label]) => builderResultFields(key, label)).join("");
  const defaultImg = builderDefaultImage(type);
  const defaultFrequencyPreset = type === "quickhacks" ? "quickhack" : type === "programs" ? "round" : "none";

  return `<div class="netrunner-builder-shell" data-builder-actor-id="${actor?.id ?? ""}">
    <header class="net-builder-hero"><div><h1><i class="fa-solid fa-toolbox"></i> Конструктор Нетраннинга</h1><p>Пять отдельных редакторов. Предмет создаётся из реального шаблона своего компендиума SF2e.</p></div><div class="net-builder-hero-tools"><div class="net-builder-pwl"><span>Ремонт PWL</span><strong data-builder-pwl>КС ${repairDcForWorld(1).dc}</strong></div><button type="button" data-builder-action="open-interface" ${actor ? "" : "disabled"}><i class="fa-solid fa-microchip"></i> Интерфейс Нетраннера</button></div></header>
    <nav class="net-builder-type-buttons" aria-label="Категория предмета">${typeButtons}</nav>
    <form class="net-builder-form">
      <section class="net-builder-section net-builder-general">
        <h2>${builderTypeLabel(type)}: основные данные</h2>
        <div class="net-builder-grid">
          <label>Персонаж<select name="actorId" data-builder-actor-select>${actorOptions}</select></label>
          <input type="hidden" name="type" value="${type}" data-builder-type-value>
          <label class="is-wide">Название<input name="name" required placeholder="Название нового элемента"></label>
          <label>Внутренний slug<input name="slug" placeholder="необязательно; создастся автоматически"></label>
          <label>Уровень<input type="number" name="level" value="1" min="0" max="25" data-builder-level></label>
          <label>Редкость<select name="rarity"><option value="common">common</option><option value="uncommon" selected>uncommon</option><option value="rare">rare</option><option value="unique">unique</option></select></label>
          <label>Цена, €$<div class="net-builder-inline"><input type="number" name="price" min="0" value="${recommendedEconomyPrice(type, 1)}" data-builder-price><button type="button" data-builder-action="suggest-price" title="Рассчитать по таблице Найт-Сити"><i class="fa-solid fa-coins"></i></button></div></label>
          <label>Bulk<input type="number" name="bulk" value="${type === "cyberdecks" ? 1 : 0.1}" min="0" step="0.1"></label>
          <label class="is-wide">Черты<input name="traits" value="tech" placeholder="tech, concentrate, incapacitation"></label>
          <label class="is-wide net-builder-image-field">Изображение<div><input name="img" value="${defaultImg}" data-builder-image><button type="button" data-builder-action="pick-image"><i class="fa-solid fa-image"></i> Выбрать</button></div></label>
          <div class="net-builder-image-preview"><img src="${defaultImg}" data-builder-image-preview alt="Предпросмотр изображения"></div>
        </div>
      </section>

      <section class="net-builder-section" data-builder-types="quickhacks,programs,hardware">
        <h2>Активация</h2>
        <div class="net-builder-grid">
          <label>Действия<select name="actions"><option value="0">◇ Свободное</option><option value="1" selected>◆ Одно</option><option value="2">◆◆ Два</option><option value="3">◆◆◆ Три</option></select></label>
          <label>Частота<select name="frequencyPreset"><option value="none" ${defaultFrequencyPreset === "none" ? "selected" : ""}>не указана</option><option value="quickhack" ${defaultFrequencyPreset === "quickhack" ? "selected" : ""}>одна цель за ход</option><option value="round" ${defaultFrequencyPreset === "round" ? "selected" : ""}>одна копия за раунд</option><option value="run">один раз за забег</option><option value="persistent">постоянно, пока активна</option><option value="ice">одна Процедура за раунд</option></select></label>
          <label class="is-wide">Своя частота<input name="frequencyCustom" placeholder="заменяет выбранный шаблон"></label>
          <label>Проверка против<select name="checkDefense"><option value="none">не добавлять</option><option value="fortitude">КС Стойкости</option><option value="reflex">КС Рефлекса</option><option value="will">КС Воли</option><option value="computers">КС Компьютеров</option><option value="perception">КС Восприятия</option></select></label>
        </div>
      </section>

      <section class="net-builder-section" data-builder-types="quickhacks">
        <h2>Быстрый скрипт</h2>
        <div class="net-builder-grid">
          <label>Требуемый Интерфейс<input type="number" name="interface" value="1" min="1" max="4"></label>
          <label>Основная защита<select name="quickhackDefense"><option value="fortitude">КС Стойкости</option><option value="reflex">КС Рефлекса</option><option value="will">КС Воли</option><option value="computers">КС Компьютеров</option><option value="perception">КС Восприятия</option></select></label>
          <label>Целостность<input type="number" name="integrity" value="2" min="1" max="99"></label>
          <label>Защита программы<input type="number" name="defenseModifier" value="0" min="-20" max="20"></label>
          <p class="net-builder-note is-wide">Быстрый скрипт не занимает программный слот и поток. Его можно скомпилировать в пределах доступного Интерфейса.</p>
        </div>
      </section>

      <section class="net-builder-section" data-builder-types="programs">
        <h2>Программа</h2>
        <div class="net-builder-grid">
          <label>Категория<select name="programType"><option value="booster">Усилитель</option><option value="defender">Защитная</option><option value="antiProgram" selected>Против программ</option><option value="antiNetrunner">Против нетраннеров</option></select></label>
          <label>Программные слоты<input type="number" name="slotCost" value="1" min="0" max="20"></label>
          <label>Потоки<input type="number" name="threadCost" value="0" min="0" max="20"></label>
          <label>Целостность<input type="number" name="integrity" value="3" min="1" max="99"></label>
          <label>Защита<input type="number" name="defenseModifier" value="0" min="-20" max="20"></label>
        </div>
      </section>

      <section class="net-builder-section" data-builder-types="blackIce">
        <h2>Профиль Чёрного ЛЬДА</h2>
        <div class="net-builder-grid">
          <label>Процедура<select name="iceActions"><option value="0">◇ Свободное</option><option value="1" selected>◆ Одно</option><option value="2">◆◆ Два</option><option value="3">◆◆◆ Три</option></select></label>
          <label>Запуск<select name="launchActions"><option value="1">◆ Одно</option><option value="2" selected>◆◆ Два</option><option value="3">◆◆◆ Три</option></select></label>
          <label>Программные слоты<input type="number" name="iceSlots" value="1" min="1" max="20"></label>
          <label>Потоки<input type="number" name="threadCost" value="1" min="0" max="20"></label>
          <label>Обнаружение<input type="number" name="detection" value="0" min="-20" max="20"></label>
          <label>Скорость<input type="number" name="speed" value="0" min="-20" max="20"></label>
          <label>Атака<input type="number" name="attack" value="0" min="-20" max="20"></label>
          <label>Защита<input type="number" name="defenseModifier" value="0" min="-20" max="20"></label>
          <label>Целостность<input type="number" name="integrity" value="3" min="1" max="99"></label>
          <label>КС цели Процедуры<select name="iceTargetDefense"><option value="computers" selected>Computers DC</option><option value="owner-computers">КС Компьютеров владельца программы</option><option value="fortitude">КС Стойкости</option><option value="will">КС Воли</option><option value="program">КС защиты программы</option></select></label>
          <label class="is-wide">Частота<input name="frequencyCustom" value="каждая активная копия — одна Процедура за раунд"></label>
          <p class="net-builder-note is-wide">При создании профиля Конструктор также создаёт связанного NPC Actor с характеристиками от Компьютеров владельца. После установки и запуска ЛЬДА его можно сразу призвать из Интерфейса Нетраннера.</p>
        </div>
      </section>

      <section class="net-builder-section" data-builder-types="hardware">
        <h2>Аппаратный модуль</h2>
        <div class="net-builder-grid"><label>Аппаратные слоты<input type="number" name="hardwareSlotCost" value="1" min="1" max="20"></label><label>Целостность<input type="number" name="integrity" value="4" min="1" max="99"></label><label>Защита<input type="number" name="defenseModifier" value="0" min="-20" max="20"></label><label class="net-builder-check is-wide"><input type="checkbox" name="hasActivation" checked> У модуля есть активируемая способность</label></div>
      </section>

      <section class="net-builder-section" data-builder-types="cyberdecks">
        <h2>Кибердека</h2>
        <div class="net-builder-grid">
          <label>Программные слоты<input type="number" name="programSlots" value="0" min="0" max="99"></label>
          <label>Аппаратные слоты<input type="number" name="hardwareSlots" value="0" min="0" max="99"></label>
          <label>Универсальные слоты<input type="number" name="universalSlots" value="5" min="0" max="99"></label>
          <label>Потоки<input type="number" name="deckThreads" value="2" min="0" max="99"></label>
          <label>Дальность, футы<input type="number" name="range" value="30" min="0" max="9999"></label>
          <label>Бонус Computers<input type="number" name="computersBonus" value="0" min="-20" max="20"></label>
          <label>Предел Перегрева<input type="number" name="overheatMax" value="3" min="0" max="20"></label>
          <label>Целостность<input type="number" name="integrity" value="4" min="1" max="99"></label>
          <label>Защита<input type="number" name="defenseModifier" value="0" min="-20" max="20"></label>
        </div>
      </section>

      <section class="net-builder-section">
        <h2>Описание и эффекты</h2>
        <div class="net-builder-grid">
          <label class="is-wide">Общее описание<textarea name="description" rows="5" placeholder="Назначение, цель, требования и принцип работы"></textarea></label>
          <label class="is-wide">Особые правила<textarea name="specialRules" rows="4" placeholder="Иммунитет, длительность, ограничения, правила установки"></textarea></label>
        </div>
        ${["quickhacks", "programs", "blackIce"].includes(type) ? `<div class="net-builder-degrees">${resultFields}</div>` : ""}
      </section>

      <section class="net-builder-section">
        <h2>Расширенная автоматизация</h2>
        <label>Rule Elements JSON<textarea name="rulesJson" rows="6" placeholder='[{"key":"RollOption","domain":"all","option":"netrunning:custom"}]'></textarea></label>
        <p class="net-builder-note">Поле необязательно. Допускается только JSON-массив корректных Rule Elements SF2e.</p>
      </section>

      <section class="net-builder-section net-builder-create-options">
        <h2>После создания</h2>
        <label class="net-builder-check"><input type="checkbox" name="installNow"> <span data-builder-install-label>Установить в активную кибердеку</span></label>
        <label class="net-builder-check" data-builder-activate-row><input type="checkbox" name="activateNow"> Сразу запустить и занять потоки</label>
        <label class="net-builder-check"><input type="checkbox" name="openSheet" checked> Открыть лист созданного предмета</label>
      </section>

      <div class="net-builder-actions"><button type="button" data-builder-action="preview"><i class="fa-solid fa-eye"></i> Предпросмотр</button><button type="submit" data-destination="actor" ${actor ? "" : "disabled title=\"Выберите персонажа\""}><i class="fa-solid fa-user-plus"></i> Создать на персонаже</button><button type="submit" data-destination="pack" ${game.user.isGM ? "" : "disabled title=\"Только мастер\""}><i class="fa-solid fa-box-archive"></i> Сохранить в библиотеку</button></div>
      <section class="net-builder-preview" data-builder-preview><p>Здесь появится предварительный вид описания.</p></section>
    </form>
  </div>`;
}

function applyBuilderTypeUi(root, type, { defaults = false } = {}) {
  root.querySelectorAll("[data-builder-types]").forEach((section) => {
    const types = String(section.dataset.builderTypes ?? "").split(",");
    section.hidden = !types.includes(type);
  });
  const activateRow = root.querySelector("[data-builder-activate-row]");
  if (activateRow) activateRow.hidden = !["programs", "blackIce"].includes(type);
  const installLabel = root.querySelector("[data-builder-install-label]");
  if (installLabel) installLabel.textContent = type === "quickhacks"
    ? "Скомпилировать в активную кибердеку"
    : type === "cyberdecks"
      ? "Активировать созданную кибердеку"
      : "Установить в активную кибердеку";
  const typeValue = root.querySelector("[data-builder-type-value]");
  if (typeValue) typeValue.value = type;
  root.querySelectorAll("[data-builder-type]").forEach((button) => {
    const active = button.dataset.builderType === type;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });

  if (!defaults) return;
  const frequency = root.querySelector('[name="frequencyPreset"]');
  if (frequency) frequency.value = type === "quickhacks" ? "quickhack" : type === "programs" ? "round" : "none";
  const img = root.querySelector('[name="img"]');
  const preview = root.querySelector("[data-builder-image-preview]");
  const nextImage = builderDefaultImage(type);
  if (img) img.value = nextImage;
  if (preview) preview.src = nextImage;
  const check = root.querySelector('[name="checkDefense"]');
  if (check) check.value = type === "quickhacks" ? "fortitude" : "none";
}

async function openBuilderImagePicker(input, preview) {
  const PickerClass = foundry.applications?.apps?.FilePicker?.implementation
    ?? foundry.applications?.apps?.FilePicker
    ?? globalThis.FilePicker;
  if (!PickerClass) return ui.notifications.warn("FilePicker Foundry VTT недоступен. Вставьте путь к изображению вручную.");
  const callback = (path) => {
    if (!path) return;
    input.value = path;
    preview.src = path;
  };
  try {
    const picker = new PickerClass({ type: "image", current: input.value || "", callback });
    if (typeof picker.render === "function") return picker.render(true);
    if (typeof picker.browse === "function") return picker.browse();
  } catch (error) {
    console.warn(`${MODULE_ID} | builder file picker`, error);
  }
  ui.notifications.warn("Не удалось открыть выбор файла. Вставьте путь к изображению вручную.");
}

class NetrunningBuilderApplication extends ApplicationV2Base {
  static DEFAULT_OPTIONS = {
    id: "sf2e-netrunning-builder",
    classes: ["sf2e-netrunning-builder-app"],
    tag: "section",
    position: { width: 1120, height: 900 },
    window: { title: "Конструктор Нетраннинга", icon: "fa-solid fa-toolbox", resizable: true, minimizable: true },
  };

  constructor(actor = null, options = {}) {
    super(options);
    this.actorId = actor?.id ?? null;
    this.itemType = "programs";
  }

  async _renderHTML() { return netrunningBuilderHtml(this.actorId, this.itemType); }
  _replaceHTML(result, content) { content.innerHTML = result; }

  async _onRender(context, options) {
    await super._onRender(context, options);
    const root = this.element;
    const form = root.querySelector(".net-builder-form");
    applyBuilderTypeUi(root, this.itemType);

    root.querySelector("[data-builder-actor-select]")?.addEventListener("change", (event) => {
      this.actorId = event.currentTarget.value || null;
      const actorButton = form?.querySelector('[data-destination="actor"]');
      if (actorButton) actorButton.disabled = !game.actors.get(this.actorId);
    });
    root.querySelectorAll("[data-builder-type]").forEach((button) => button.addEventListener("click", async (event) => {
      this.itemType = event.currentTarget.dataset.builderType;
      await this.render({ force: true });
    }));
    root.querySelector('[data-builder-types="programs"] [name="programType"]')?.addEventListener("change", (event) => {
      const integrity = root.querySelector('[data-builder-types="programs"] [name="integrity"]');
      if (integrity) integrity.value = event.currentTarget.value === "defender" ? "4" : "3";
    });
    root.querySelector("[data-builder-image]")?.addEventListener("input", (event) => {
      const preview = root.querySelector("[data-builder-image-preview]");
      if (preview) preview.src = event.currentTarget.value || builderDefaultImage(this.itemType);
    });
    const levelInput = root.querySelector("[data-builder-level]");
    levelInput?.addEventListener("input", () => {
      const level = builderNumber(levelInput.value, 1, { min: 0, max: 25 });
      const pwl = root.querySelector("[data-builder-pwl]");
      if (pwl) pwl.textContent = `КС ${repairDcForWorld(level).dc}`;
      if (this.itemType === "cyberdecks") {
        const integrity = root.querySelector('[name="integrity"]');
        if (integrity && !integrity.dataset.userChanged) integrity.value = String(level <= 1 ? 4 : level <= 5 ? 5 : level <= 10 ? 6 : 7);
      }
    });
    root.querySelector('[name="integrity"]')?.addEventListener("input", (event) => { event.currentTarget.dataset.userChanged = "true"; });

    root.querySelectorAll("[data-builder-action]").forEach((button) => button.addEventListener("click", async (event) => {
      const action = event.currentTarget.dataset.builderAction;
      if (action === "create") return;
      event.preventDefault();
      try {
        if (action === "open-interface") return openNetrunnerInterface(game.actors.get(this.actorId));
        if (action === "pick-image") {
          const input = root.querySelector("[data-builder-image]");
          const preview = root.querySelector("[data-builder-image-preview]");
          return openBuilderImagePicker(input, preview);
        }
        if (action === "suggest-price") {
          const price = root.querySelector("[data-builder-price]");
          const level = builderNumber(levelInput?.value, 1, { min: 0, max: 20 });
          const programType = String(builderField(form, "programType") || "antiProgram");
          if (price) price.value = String(recommendedEconomyPrice(this.itemType, level, programType));
          return;
        }
        if (action === "preview") {
          const data = readNetrunningBuilderForm(form, this.itemType);
          const actor = game.actors.get(this.actorId);
          const template = await getNetrunningBuilderTemplate(data.type);
          const source = buildNetrunningItemFromTemplate(template.toObject(), data, actor, { compendium: false });
          root.querySelector("[data-builder-preview]").innerHTML = `<header class="net-chat-title"><img src="${source.img}" alt=""><div><h2>${fu.escapeHTML(cleanModuleName(source.name))}</h2><p>Уровень ${data.level} · Ремонт PWL КС ${repairDcForWorld(data.level).dc} · Цена ${data.price} €$</p></div></header>${source.system.description.value}`;
        }
      } catch (error) {
        console.error(`${MODULE_ID} | netrunning builder`, error);
        ui.notifications.error(`Ошибка конструктора: ${error.message}`);
      }
    }));

    form?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const destination = event.submitter?.dataset?.destination;
      if (!destination) return;
      const submitButtons = [...form.querySelectorAll('button[type="submit"]')];
      submitButtons.forEach((button) => { button.disabled = true; });
      try {
        const data = readNetrunningBuilderForm(form, this.itemType);
        if (destination === "actor") {
          const actorId = String(builderField(form, "actorId") || this.actorId || "");
          this.actorId = actorId || null;
          await createCustomNetrunningItem(game.actors.get(actorId), data);
        } else if (destination === "pack") {
          await saveNetrunningItemToPack(data);
        }
      } catch (error) {
        console.error(`${MODULE_ID} | netrunning builder create`, error);
        ui.notifications.error(`Не удалось создать предмет: ${error.message}`);
      } finally {
        const selectedActorId = String(builderField(form, "actorId") || this.actorId || "");
        submitButtons.forEach((button) => {
          button.disabled = button.dataset.destination === "pack" ? !game.user.isGM : !game.actors.get(selectedActorId);
        });
      }
    });
  }

  _onClose(options) {
    super._onClose(options);
    if (netrunnerBuilderApp === this) netrunnerBuilderApp = null;
  }
}

export async function openNetrunnerBuilder(actor = null) {
  actor ??= actorFromContext();
  if (!actor && !game.user.isGM) return ui.notifications.warn("Выберите токен или назначьте персонажа пользователю.");
  if (actor && !actor.isOwner) return ui.notifications.warn("У вас нет прав на создание предметов у этого персонажа.");
  if (netrunnerBuilderApp) {
    netrunnerBuilderApp.actorId = actor?.id ?? null;
    await netrunnerBuilderApp.render({ force: true });
    netrunnerBuilderApp.bringToFront();
    return netrunnerBuilderApp;
  }
  netrunnerBuilderApp = new NetrunningBuilderApplication(actor);
  await netrunnerBuilderApp.render(true);
  return netrunnerBuilderApp;
}


const BLACK_ICE_TARGET_LABELS = Object.freeze({
  computers: "КС Компьютеров",
  "owner-computers": "КС Компьютеров владельца программы",
  fortitude: "КС Стойкости",
  will: "КС Воли",
  program: "КС защиты программы",
});

function summonedBlackIceActor(ownerActor, itemOrId) {
  const itemId = typeof itemOrId === "string" ? itemOrId : itemOrId?.id;
  if (!ownerActor?.id || !itemId) return null;
  return game.actors.find((candidate) => {
    const data = candidate.getFlag?.(FLAG, "summonedBlackIce") ?? candidate.flags?.[FLAG]?.summonedBlackIce;
    return data?.ownerActorId === ownerActor.id && data?.itemId === itemId;
  }) ?? null;
}

function summonedBlackIceHasToken(actor) {
  if (!actor) return false;
  return game.scenes?.some?.((scene) => scene.tokens?.some?.((token) => token.actorId === actor.id)) ?? false;
}

function blackIceRuntime(actor, { itemId = null, slug = null, mod = 0, targetDefense = null, ice = "Чёрный ЛЁД" } = {}) {
  const summon = actor?.getFlag?.(FLAG, "summonedBlackIce") ?? actor?.flags?.[FLAG]?.summonedBlackIce ?? null;
  if (summon) {
    return {
      ownerActor: game.actors.get(summon.ownerActorId) ?? actor,
      item: game.actors.get(summon.ownerActorId)?.items?.get(summon.itemId) ?? null,
      slug: summon.slug ?? slug,
      ice: summon.iceName ?? cleanModuleName(actor.name),
      profile: game.actors.get(summon.ownerActorId)?.items?.get(summon.itemId) ? iceProfile(game.actors.get(summon.ownerActorId).items.get(summon.itemId)) : fu.deepClone(summon.profile ?? {}),
      baseComputers: Number(summon.baseComputers ?? 0),
    };
  }
  const item = actor?.items?.get(itemId) ?? actorModuleItem(actor, slug);
  const profile = item ? iceProfile(item) : { attack: Number(mod || 0), targetDefense };
  return { ownerActor: actor, item, slug: moduleSlug(item) || slug, ice: cleanModuleName(item?.name ?? ice), profile, baseComputers: getComputers(actor) };
}

function actorDefenseDc(actor, defense) {
  if (!actor) return null;
  if (defense === "computers" || defense === "owner-computers") return 10 + getComputers(actor);
  const statistic = actor.getStatistic?.(defense) ?? actor.saves?.[defense] ?? actor.system?.saves?.[defense];
  const direct = statisticDcValue(statistic);
  if (direct) return direct;
  const modifier = Number(statistic?.mod ?? statistic?.modifier ?? statistic?.value ?? actor.system?.saves?.[defense]?.value ?? 0);
  return 10 + modifier;
}

function programDefenseDc(ownerActor, item) {
  return 10 + getComputers(ownerActor) + softwareDefenseModifier(item);
}

function eligibleProgramTargets(actor) {
  if (!actor) return [];
  return actor.items.filter((item) => ["programs", "blackIce"].includes(moduleCategory(item)) && !softwareDestroyed(item) && softwareIntegrityCurrent(item) > 0);
}

function isDigitalProgramActor(actor) {
  return Boolean(actor?.getFlag?.(FLAG, "summonedBlackIce") ?? actor?.getFlag?.(FLAG, "digitalActorTemplate") ?? actor?.flags?.[FLAG]?.summonedBlackIce ?? actor?.flags?.[FLAG]?.digitalActorTemplate);
}

function digitalActorProgramDc(actor) {
  return Number(actor?.system?.attributes?.ac?.value ?? actor?.ac?.value ?? 0) || null;
}

async function chooseBlackIceAttackOptions(targetActor, targetDefense) {
  const DialogV2 = foundry.applications?.api?.DialogV2;
  const digitalTarget = targetDefense === "program" && isDigitalProgramActor(targetActor);
  const programs = targetDefense === "program" && !digitalTarget ? eligibleProgramTargets(targetActor) : [];
  if (targetDefense === "program" && !digitalTarget && !programs.length) {
    ui.notifications.warn(`${targetActor.name}: нет доступной обычной программы или Чёрного ЛЬДА для КС защиты программы.`);
    return null;
  }
  if (!DialogV2?.input) return { map: 0, targetItemId: programs[0]?.id ?? null };
  const programField = targetDefense === "program" && !digitalTarget
    ? `<div class="form-group"><label>Программа-цель</label><select name="targetItemId">${programs.map((item) => `<option value="${item.id}">${fu.escapeHTML(cleanModuleName(item.name))} — Program Defense ${programDefenseDc(targetActor, item)}</option>`).join("")}</select></div>`
    : targetDefense === "program" ? `<p><strong>Цифровая цель:</strong> используется КС защиты программы самого актёра (${digitalActorProgramDc(targetActor)}).</p>` : "";
  const result = await DialogV2.input({
    window: { title: "Атака Чёрного ЛЬДА" },
    content: `<div class="sf2e-netrunning-journal"><p><strong>Цель:</strong> ${fu.escapeHTML(targetActor.name)}</p><p><strong>Защита:</strong> ${fu.escapeHTML(BLACK_ICE_TARGET_LABELS[targetDefense] ?? targetDefense)}</p>${programField}<div class="form-group"><label>Штраф множественной атаки</label><select name="map"><option value="0">Первая атака: +0</option><option value="-5">Вторая атака: −5</option><option value="-10">Третья атака: −10</option></select></div></div>`,
    ok: { label: "Бросить атаку" },
    rejectClose: false,
    modal: true,
  });
  if (!result) return null;
  return { map: Number(result.map ?? 0), targetItemId: result.targetItemId ? String(result.targetItemId) : null };
}

function degreeOfSuccessAgainstDc(total, dc, dieResult) {
  let degree = total >= dc + 10 ? 3 : total >= dc ? 2 : total <= dc - 10 ? 0 : 1;
  if (dieResult === 20) degree = Math.min(3, degree + 1);
  else if (dieResult === 1) degree = Math.max(0, degree - 1);
  return degree;
}

function degreeLabel(degree) {
  return ["Критический провал", "Провал", "Успех", "Критический успех"][degree] ?? "Результат";
}

function blackIceHardwareModifier(actor, slug, mode, item = null) {
  if (mode === "speed" && slug === "black-ice-killer") {
    const deckId = item ? itemAssignedDeckId(item, assignmentMap(actor, "softwareAssignments")) : currentDeckItemId(actor);
    return Math.min(4, installedHardwareCount(actor, "hardware-bushido-accelerator", deckId) * 2);
  }
  return 0;
}

export async function rollBlackIce({ actor = null, mode = "attack", mod = 0, ice = "Чёрный ЛЁД", itemId = null, slug = null, targetDefense = null, free = false } = {}) {
  actor ??= actorFromContext();
  if (!actor) return ui.notifications.warn("Выберите токен или назначьте персонажа пользователя.");
  const runtime = blackIceRuntime(actor, { itemId, slug, mod, targetDefense, ice });
  const base = Number(runtime.baseComputers ?? 0);
  const profileMod = Number(runtime.profile?.[mode] ?? mod ?? 0);
  const hardwareMod = blackIceHardwareModifier(runtime.ownerActor, runtime.slug, mode, runtime.item);
  const totalModifier = base + profileMod + hardwareMod + (mode==="speed"?Number(runtime.profile.initiativeBonus??0):0);
  if (mode === "defense" || mode === "detection-dc") {
    return ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="sf2e-netrunning-journal"><h3>${fu.escapeHTML(runtime.ice)} <span class="net-action-glyph">◆</span></h3><p><strong>${mode === "defense" ? "КС защиты программы" : "КС Обнаружения"}:</strong> ${10 + totalModifier}</p><p>Компьютеры ${formatSigned(base)}; профиль ${formatSigned(profileMod)}.</p></div>`,
    });
  }
  if (mode !== "attack") {
    const labels = { detection: "Обнаружение", speed: "Скорость/инициатива" };
    const roll = await new Roll(`1d20 + ${totalModifier}`).evaluate();
    return roll.toMessage({
      speaker: ChatMessage.getSpeaker({ actor }),
      flavor: `${runtime.ice} ◆ — ${labels[mode] ?? mode} (Компьютеры ${formatSigned(base)}, профиль ${formatSigned(profileMod)}${hardwareMod ? `, аппаратура ${formatSigned(hardwareMod)}` : ""})`,
    });
  }

  if(runtime.item){
    if(!runner.active(runtime.ownerActor).includes(runtime.item.id))return ui.notifications.warn("Сначала запустите эту копию ЛЬДА.");
    if(rules.session(runtime.ownerActor)?.runnerBridge)return rules.session(runtime.ownerActor).useOwnedIceProcedure(runtime.item.id,{free});
    const p=rules.procedurePlan(runtime.ownerActor,runtime.item.id,free);
    if(p.reason)return ui.notifications.warn(p.reason);
    if(p.heat && !await runner.confirm("Рой Чёрного ЛЬДА","Дополнительная Процедура за 1 Перегрев?"))return;
  }
  const targetActor = game.user.targets.size===1?selectedTargetActor():null;
  if (!targetActor) return ui.notifications.warn("Назначьте одну цель токена (T), затем нажмите атаку Чёрного ЛЬДА.");
  const defense = runtime.profile?.targetDefense ?? targetDefense ?? "computers";
  const options = await chooseBlackIceAttackOptions(targetActor, defense);
  if (!options) return null;
  const targetItem = options.targetItemId ? targetActor.items.get(options.targetItemId) : null;
  const dc = defense === "program"
    ? (isDigitalProgramActor(targetActor) ? digitalActorProgramDc(targetActor) : programDefenseDc(targetActor, targetItem))
    : actorDefenseDc(targetActor, defense);
  if (!Number.isFinite(dc)) return ui.notifications.warn(`Не удалось определить ${BLACK_ICE_TARGET_LABELS[defense] ?? defense} цели.`);
  if((targetActor.isOwner||rules.has(targetActor,'digital-double')) && targetActor!==runtime.ownerActor && (await runner.defend(targetActor,runtime.ownerActor,"ice",defense,{detection:runtime.profile.detection})).miss){
    if(runtime.item)await runner.procedure(runtime.ownerActor,runtime.item.id,free);
    return;
  }
  const attackModifier = totalModifier + Number(options.map ?? 0);
  const roll = await new Roll(`1d20 + ${attackModifier}`).evaluate();
  const dieResult = Number(roll.dice?.[0]?.total ?? roll.terms?.find?.((term) => term?.faces === 20)?.total ?? 0);
  const degree = degreeOfSuccessAgainstDc(Number(roll.total), dc, dieResult);
  const defenseLabel = BLACK_ICE_TARGET_LABELS[defense] ?? defense;
  const targetLabel = targetItem ? `${targetActor.name} — ${cleanModuleName(targetItem.name)}` : targetActor.name;
  const flavor = `<div class="sf2e-netrunning-journal"><h3>${fu.escapeHTML(runtime.ice)} — Процедура</h3><p><strong>Цель:</strong> ${fu.escapeHTML(targetLabel)}</p><p><strong>Атака:</strong> Компьютеры ${formatSigned(base)} + профиль ${formatSigned(profileMod)} + MAP ${formatSigned(options.map)} = <strong>${formatSigned(attackModifier)}</strong></p><p><strong>${fu.escapeHTML(defenseLabel)}:</strong> ${dc}</p><p><strong>Степень успеха:</strong> ${degreeLabel(degree)}</p><p>Примените эффект соответствующей степени успеха из описания Процедуры.</p></div>`;
  const message=await roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor }), flavor });
  if(runtime.item){
    await recordNetworkAttackUse(runtime.ownerActor,networkAttackTracker(runtime.ownerActor));
    await runner.procedure(runtime.ownerActor,runtime.item.id,free);
    await runner.afterHostile(runtime.ownerActor,false);
  }
  return message;
}

function blackIceActorSystem({ level, profile, baseComputers, description }) {
  const detection = baseComputers + Number(profile.detection ?? 0);
  const speed = baseComputers + Number(profile.speed ?? 0);
  const attack = baseComputers + Number(profile.attack ?? 0);
  const defense = 10 + baseComputers + Number(profile.defense ?? 0);
  const integrity = Math.max(1, Number(profile.integrity ?? 1));
  const saveMod = defense - 10;
  return {
    traits: { rarity: "uncommon", size: { value: "med" }, value: ["construct"] },
    abilities: { str: { mod: 0 }, dex: { mod: 0 }, con: { mod: 0 }, int: { mod: Math.max(0, Math.floor(baseComputers / 2)) }, wis: { mod: 0 }, cha: { mod: 0 } },
    attributes: {
      ac: { value: defense, details: "КС защиты программы" },
      adjustment: null,
      allSaves: { value: "" },
      hp: { value: integrity, max: integrity, temp: 0, details: "Целостность цифровой сущности" },
      speed: { value: Math.max(5, speed * 5), otherSpeeds: [], details: `Скорость инициативы/сети: ${formatSigned(speed)}` },
    },
    details: {
      level: { value: Number(level ?? 0) },
      languages: { value: [], details: "Цифровой протокол" },
      blurb: "Призванный Чёрный ЛЁД",
      publicNotes: description,
      privateNotes: "Характеристики автоматически рассчитаны от Компьютеров владельца в момент призыва.",
      publication: fu.deepClone(PUBLICATION),
    },
    initiative: { statistic: "perception" },
    perception: { mod: detection, details: "Обнаружение", senses: [], vision: true },
    resources: { focus: { value: 0, max: 0 } },
    saves: { fortitude: { value: saveMod, saveDetail: "Цифровая защита" }, reflex: { value: saveMod, saveDetail: "Цифровая защита" }, will: { value: saveMod, saveDetail: "Цифровая защита" } },
    skills: { computers: { base: attack, note: "Атака Процедуры", special: [] } },
  };
}

function summonedBlackIceDescription(ownerActor, item, profile, baseComputers) {
  const label = BLACK_ICE_TARGET_LABELS[profile.targetDefense] ?? profile.targetDefenseLabel ?? "Computers DC";
  return `<div class="sf2e-netrunning-journal"><h2>${fu.escapeHTML(cleanModuleName(item.name))}</h2><p><strong>Владелец:</strong> ${fu.escapeHTML(ownerActor.name)}; <strong>Компьютеры:</strong> ${formatSigned(baseComputers)}.</p><table><tbody><tr><th>Обнаружение / КС</th><td>${formatSigned(baseComputers + Number(profile.detection ?? 0))} / ${10 + baseComputers + Number(profile.detection ?? 0)}</td></tr><tr><th>Скорость</th><td>${formatSigned(baseComputers + Number(profile.speed ?? 0))}</td></tr><tr><th>Атака</th><td>${formatSigned(baseComputers + Number(profile.attack ?? 0))}</td></tr><tr><th>Program Defense DC</th><td>${10 + baseComputers + Number(profile.defense ?? 0)}</td></tr><tr><th>Целостность</th><td>${Number(profile.integrity ?? 1)}</td></tr><tr><th>КС цели Процедуры</th><td>${fu.escapeHTML(label)}</td></tr></tbody></table><p>Используйте действие «Процедура» на листе или кнопку атаки в Интерфейсе Нетраннера. Для атаки сначала назначьте токен-цель.</p>${rawDescription(item)}</div>`;
}

function summonedBlackIceActionSource(item, profile) {
  const slug = moduleSlug(item);
  const actionCount = Math.min(3, Math.max(0, Number(profile.actions ?? 1) || 0));
  return {
    name: `Процедура: ${cleanModuleName(item.name)}`,
    type: "action",
    img: item.img,
    flags: { [FLAG]: { summonedProcedure: true, slug, category: "summoned-procedure", version: VERSION } },
    system: {
      actionType: { value: actionCount === 0 ? "free" : "action" }, actions: { value: actionCount === 0 ? null : actionCount }, category: "offensive",
      description: { value: `<p><span role="button" tabindex="0" class="sf2e-net-ice-roll" data-mode="attack" data-mod="${Number(profile.attack ?? 0)}" data-ice="${fu.escapeHTML(cleanModuleName(item.name))}" data-slug="${slug}" data-defense="${profile.targetDefense ?? "computers"}"><i class="fa-solid fa-crosshairs"></i> Выполнить атаку Процедуры</span></p>${rawDescription(item)}` },
      publication: fu.deepClone(PUBLICATION), rules: [], traits: { value: [] },
    },
  };
}

function summonedBlackIceActorSource(ownerActor, item) {
  const artwork = BLACK_ICE_ACTOR_ARTWORK[moduleSlug(item)];
  const actorImage = artwork && item.img === artwork.icon ? artwork.actor : item.img;
  const profile = iceProfile(item);
  const baseComputers = getComputers(ownerActor);
  const description = summonedBlackIceDescription(ownerActor, item, profile, baseComputers);
  const name = `${cleanModuleName(item.name)} — ${ownerActor.name}`;
  const builderActorLink = item.getFlag?.(FLAG, "builderActor") ?? item.flags?.[FLAG]?.builderActor ?? null;
  const flags = {
    ownerActorId: ownerActor.id,
    itemId: item.id,
    sourceDeckId: itemAssignedDeckId(item, assignmentMap(ownerActor, "softwareAssignments")),
    slug: moduleSlug(item),
    iceName: cleanModuleName(item.name),
    baseComputers,
    profile,
    persistentActor: Boolean(builderActorLink),
    createdByBuilder: Boolean(builderActorLink),
    version: VERSION,
  };
  return {
    name, type: "npc", img: actorImage,
    system: blackIceActorSystem({ level: item.system?.level?.value ?? 0, profile, baseComputers, description }),
    items: [summonedBlackIceActionSource(item, profile)],
    prototypeToken: { name, actorLink: true, disposition: 1, displayName: 20, displayBars: 20, bar1: { attribute: "attributes.hp" }, texture: { src: actorImage }, width: 1, height: 1 },
    ownership: { default: 0, [game.user.id]: 3 },
    flags: { [FLAG]: { summonedBlackIce: flags, managed: true, version: VERSION } },
  };
}

async function ensureBuilderBlackIceActor(ownerActor, item) {
  if (!ownerActor?.isOwner || !item || moduleCategory(item) !== "blackIce") return null;

  let linked = summonedBlackIceActor(ownerActor, item);
  const source = summonedBlackIceActorSource(ownerActor, item);
  source.flags[FLAG].summonedBlackIce.persistentActor = true;
  source.flags[FLAG].summonedBlackIce.createdByBuilder = true;
  source.flags[FLAG].builderBlackIceActor = {
    ownerActorId: ownerActor.id,
    itemId: item.id,
    slug: moduleSlug(item),
    version: VERSION,
  };

  let actorRef = null;
  const canCreateActor = game.user.isGM || Boolean(game.user.can?.("ACTOR_CREATE"));
  if (linked?.isOwner) {
    const procedureIds = linked.items
      .filter((owned) => owned.getFlag?.(FLAG, "summonedProcedure"))
      .map((owned) => owned.id);
    if (procedureIds.length) await deleteExistingActorItems(linked, procedureIds);
    await linked.update({
      name: source.name,
      img: source.img,
      system: source.system,
      prototypeToken: source.prototypeToken,
      [`flags.${FLAG}.summonedBlackIce`]: source.flags[FLAG].summonedBlackIce,
      [`flags.${FLAG}.builderBlackIceActor`]: source.flags[FLAG].builderBlackIceActor,
    });
    await linked.createEmbeddedDocuments("Item", source.items);
    actorRef = { actorId: linked.id, actorUuid: linked.uuid, name: linked.name };
  } else if (!linked && canCreateActor) {
    linked = await Actor.create(source, { renderSheet: false });
    if (linked) actorRef = { actorId: linked.id, actorUuid: linked.uuid, name: linked.name };
  } else {
    actorRef = await requestGmRelay("upsert-black-ice-actor", { ownerActorId: ownerActor.id, itemId: item.id, persistent: true });
    linked = game.actors.get(actorRef?.actorId) ?? linked;
  }

  if (!actorRef && linked) actorRef = { actorId: linked.id, actorUuid: linked.uuid, name: linked.name };
  if (!actorRef?.actorId) throw new Error("Не удалось создать связанного Actor Чёрного ЛЬДА.");

  await item.setFlag(FLAG, "builderActor", {
    actorId: actorRef.actorId,
    actorUuid: actorRef.actorUuid ?? `Actor.${actorRef.actorId}`,
    name: actorRef.name ?? source.name,
    version: VERSION,
  });

  linked = game.actors.get(actorRef.actorId) ?? linked;
  if (linked?.isOwner) {
    await linked.update({
      [`flags.${FLAG}.summonedBlackIce.persistentActor`]: true,
      [`flags.${FLAG}.summonedBlackIce.createdByBuilder`]: true,
    });
  }
  return linked ?? actorRef;
}

export async function openDigitalActors() {
  const pack = game.packs.get(DIGITAL_ACTOR_PACK);
  if (!pack) return ui.notifications.warn("Компедиум цифровых актёров не найден.");
  return pack.render(true);
}

export async function summonBlackIce({ ownerActor = null, itemId = null } = {}) {
  ownerActor ??= actorFromContext();
  if (!ownerActor?.isOwner) return ui.notifications.warn("Выберите персонажа, которым вы можете управлять.");
  const item = ownerActor.items.get(itemId);
  if (!item || moduleCategory(item) !== "blackIce") return ui.notifications.warn("Профиль Чёрного ЛЬДА не найден на персонаже.");
  const sourceDeckId = itemAssignedDeckId(item, assignmentMap(ownerActor, "softwareAssignments"));
  if (!sourceDeckId || !connectedDeckIds(ownerActor).includes(sourceDeckId) || !activeSoftwareIdsForDeck(ownerActor, sourceDeckId).includes(item.id)) return ui.notifications.warn("Сначала установите и запустите Чёрный ЛЁД в подключённой кибердеке.");
  if (softwareDestroyed(item) || softwareIntegrityCurrent(item) <= 0) return ui.notifications.warn("Уничтоженный или отключённый Чёрный ЛЁД нельзя призвать.");
  if (!canvas?.scene) return ui.notifications.warn("Откройте сцену, на которую нужно призвать Чёрный ЛЁД.");

  const source = summonedBlackIceActorSource(ownerActor, item);
  let summoned = summonedBlackIceActor(ownerActor, item);
  let actorRef = summoned ? { actorId: summoned.id, actorUuid: summoned.uuid, name: summoned.name } : null;
  const canCreateActor = game.user.isGM || Boolean(game.user.can?.("ACTOR_CREATE"));

  if (summoned?.isOwner) {
    const existingActionIds = summoned.items.filter((owned) => owned.getFlag?.(FLAG, "summonedProcedure")).map((owned) => owned.id);
    if (existingActionIds.length) await deleteExistingActorItems(summoned, existingActionIds);
    await summoned.update({ name: source.name, img: source.img, system: source.system, prototypeToken: source.prototypeToken, [`flags.${FLAG}.summonedBlackIce`]: source.flags[FLAG].summonedBlackIce });
    await summoned.createEmbeddedDocuments("Item", source.items);
  } else if (!summoned && canCreateActor) {
    summoned = await Actor.create(source, { renderSheet: false });
    if (summoned) actorRef = { actorId: summoned.id, actorUuid: summoned.uuid, name: summoned.name };
  } else {
    actorRef = await requestGmRelay("upsert-black-ice-actor", {
      ownerActorId: ownerActor.id,
      itemId: item.id,
      persistent: Boolean(item.getFlag?.(FLAG, "builderActor") ?? item.flags?.[FLAG]?.builderActor),
    });
    summoned = game.actors.get(actorRef?.actorId) ?? summoned;
  }

  if (!actorRef && summoned) actorRef = { actorId: summoned.id, actorUuid: summoned.uuid, name: summoned.name };
  const summonedId = actorRef?.actorId ?? summoned?.id;
  if (!summonedId) return null;

  const tokens = canvas.scene.tokens.filter((token) => token.actorId === summonedId);
  if (!tokens.length) {
    const ownerToken = canvas.tokens.controlled.find((token) => token.actor?.id === ownerActor.id) ?? ownerActor.getActiveTokens?.()[0] ?? null;
    const grid = Number(canvas.grid?.size ?? 100);
    const x = Number(ownerToken?.document?.x ?? canvas.stage?.pivot?.x ?? 0) + grid;
    const y = Number(ownerToken?.document?.y ?? canvas.stage?.pivot?.y ?? 0);

    if (game.user.isGM) {
      summoned ??= game.actors.get(summonedId);
      if (!summoned) throw new Error("Цифровой Actor Чёрного ЛЬДА не найден после создания.");
      const tokenSource = summoned.getTokenDocument ? (await summoned.getTokenDocument({ x, y })).toObject() : { actorId: summoned.id, actorLink: true, name: summoned.name, x, y, texture: { src: summoned.img } };
      tokenSource.x = x; tokenSource.y = y; tokenSource.actorId = summoned.id; tokenSource.actorLink = true;
      await canvas.scene.createEmbeddedDocuments("Token", [tokenSource]);
    } else if (activeRelayGm()) {
      await requestGmRelay("create-black-ice-token", { actorId: summonedId, sceneId: canvas.scene.id, x, y });
    } else {
      // Резервный путь для миров, где игроку явно выданы права на управление сценой.
      summoned ??= game.actors.get(summonedId);
      if (!summoned) throw new Error("Для создания токена нужен активный мастер.");
      const tokenSource = summoned.getTokenDocument ? (await summoned.getTokenDocument({ x, y })).toObject() : { actorId: summoned.id, actorLink: true, name: summoned.name, x, y, texture: { src: summoned.img } };
      tokenSource.x = x; tokenSource.y = y; tokenSource.actorId = summoned.id; tokenSource.actorLink = true;
      await canvas.scene.createEmbeddedDocuments("Token", [tokenSource]);
    }
  }

  summoned = game.actors.get(summonedId) ?? summoned;
  summoned?.sheet?.render?.(true);
  ui.notifications.info(`${cleanModuleName(item.name)} призван. Характеристики пересчитаны от Компьютеров ${formatSigned(getComputers(ownerActor))}.`);
  return summoned ?? actorRef;
}

export async function dismissBlackIce({ ownerActor = null, itemId = null, silent = false, deleteActor = false } = {}) {
  ownerActor ??= actorFromContext();
  const summoned = summonedBlackIceActor(ownerActor, itemId);
  if (!summoned) return null;

  let removedTokens = 0;
  let blockedTokens = 0;
  if (!game.user.isGM && activeRelayGm()) {
    try {
      const result = await requestGmRelay("dismiss-black-ice-tokens", { actorId: summoned.id });
      removedTokens = Number(result?.removed ?? 0);
    } catch (error) {
      console.error(`${MODULE_ID} | Не удалось отозвать токены через мастера`, error);
      blockedTokens = game.scenes.reduce((count, scene) => count + scene.tokens.filter((token) => token.actorId === summoned.id).length, 0);
    }
  } else {
    for (const scene of game.scenes) {
      const tokenDocs = scene.tokens.filter((token) => token.actorId === summoned.id);
      if (!tokenDocs.length) continue;

      const tokenIds = tokenDocs
        .filter((token) => game.user.isGM || token.isOwner)
        .map((token) => token.id);
      blockedTokens += tokenDocs.length - tokenIds.length;

      if (tokenIds.length) {
        try {
          const deleted = await scene.deleteEmbeddedDocuments("Token", tokenIds);
          removedTokens += deleted?.length ?? tokenIds.length;
        } catch (error) {
          console.error(`${MODULE_ID} | Не удалось удалить токен призванного Чёрного ЛЬДА`, error);
          blockedTokens += tokenIds.length;
        }
      }
    }
  }

  // Отзыв означает удаление токена со сцены. World Actor сохраняется и
  // переиспользуется при следующем призыве. Удаление корневого Actor доступно
  // только мастеру по явному API-запросу deleteActor: true.
  const summonData = summoned.getFlag?.(FLAG, "summonedBlackIce") ?? summoned.flags?.[FLAG]?.summonedBlackIce ?? {};
  const keepActor = Boolean(summonData.persistentActor || summonData.createdByBuilder || !deleteActor || !game.user.isGM);
  let actorDeleted = false;
  if (deleteActor && !keepActor && game.user.isGM) {
    await summoned.delete();
    actorDeleted = true;
  }

  if (!silent) {
    if (blockedTokens > 0) {
      ui.notifications.warn(`${summoned.name}: часть токенов не удалось удалить из-за прав доступа. Нужен активный мастер или права на токены сцены.`);
    } else {
      const actorStatus = actorDeleted ? "временный Actor удалён" : "Actor сохранён для повторного призыва";
      ui.notifications.info(`${summoned.name}: цифровой призыв отозван; ${actorStatus}${removedTokens ? `, удалено токенов: ${removedTokens}` : ""}.`);
    }
  }
  return blockedTokens === 0;
}

async function dismissAllBlackIce(ownerActor, { silent = false } = {}) {
  const summons = game.actors.filter((candidate) => (candidate.getFlag?.(FLAG, "summonedBlackIce") ?? candidate.flags?.[FLAG]?.summonedBlackIce)?.ownerActorId === ownerActor?.id);
  for (const summoned of summons) {
    const data = summoned.getFlag?.(FLAG, "summonedBlackIce") ?? summoned.flags?.[FLAG]?.summonedBlackIce;
    await dismissBlackIce({ ownerActor, itemId: data.itemId, silent: true });
  }
  if (!silent && summons.length) ui.notifications.info(`Отозвано цифровых призывов: ${summons.length}.`);
}

function activeDeckEffectDescription(deck) {
  return `<p>Активная кибердека. Программные слоты: ${Number(deck.programSlots ?? 0)}; аппаратные: ${Number(deck.hardwareSlots ?? 0)}; универсальные: ${Number(deck.universalSlots ?? 0)}; потоки: ${deck.threads}; дальность: ${deck.range} футов; бонус Компьютеров: +${deck.bonus}.</p>`;
}

async function createActiveDeckEffect(actor, deck) {
  const old = actor.itemTypes?.effect?.filter((item) => item.getFlag(FLAG, "activeDeckEffect")) ?? [];
  if (old.length) await deleteExistingActorItems(actor, old.map((item) => item.id));

  const rules = [
    { key: "SpecialResource", label: "Свободные потоки кибердеки", max: Number(deck.threads), value: Math.max(0, Number(deck.threads) - Number(deck.threadsUsed ?? 0)), renew: false, slug: "netrunning-threads" },
    { key: "SpecialResource", label: "Перегрев кибердеки", max: Number(deck.overheatMax ?? 3), value: Number(deck.overheat ?? 0), renew: false, slug: "netrunning-overheat" },
    { key: "RollOption", domain: "all", option: `netrunning:deck:${deck.slug}:active` },
  ];
  const source = {
    name: `Активная кибердека: ${deck.name}`,
    type: "effect",
    img: deck.img || "systems/sf2e/icons/equipment/other/battery-large.webp",
    flags: { [FLAG]: { activeDeckEffect: true, deck: fu.deepClone(deck), version: VERSION } },
    system: {
      description: { value: activeDeckEffectDescription(deck) },
      fromSpell: false,
      duration: { expiry: null, sustained: false, unit: "unlimited", value: -1 },
      level: { value: actorLevel(actor) },
      publication: fu.deepClone(PUBLICATION),
      rules,
      start: { initiative: null, value: 0 },
      tokenIcon: { show: true },
      traits: { value: [] },
    },
  };
  await actor.createEmbeddedDocuments("Item", [source]);
}

export async function activateDeck(deck, actor = null, { chat = true } = {}) {
  actor ??= actorFromContext();
  if (!actor) return ui.notifications.warn("Выберите персонажа или токен владельца кибердеки.");
  const deckItem = deck?.itemId ? actor.items.get(deck.itemId) : actorModuleItem(actor, deck?.slug);
  if (!deckItem) return ui.notifications.warn("Кибердека не найдена на персонаже.");
  return connectOwnedDeck(actor, deckItem.id, { chat });
}

async function syncSystemResource(actor, slug, value) {
  const resources = actor?.system?.resources;
  if (!resources || !Object.prototype.hasOwnProperty.call(resources, slug)) return;
  try {
    await actor.update({ [`system.resources.${slug}.value`]: Number(value) });
  } catch (error) {
    console.debug(`${MODULE_ID} | Не удалось синхронизировать SpecialResource ${slug}`, error);
  }
}

async function changeDeckResource(kind, delta, actor, deckId, { chat = true } = {}) {
  actor ??= actorFromContext();
  if (!actor) return ui.notifications.warn("Выберите персонажа или токен.");
  deckId ??= currentDeckItemId(actor);
  if (!deckId || !connectedDeckIds(actor).includes(deckId)) return ui.notifications.warn("Эта кибердека не подключена.");
  const deck = deckDisplay(actor, deckId);
  if (!deck) return ui.notifications.warn("Кибердека недоступна.");
  let state = await ensureMultiDeckState(actor);
  const runtime = state.decks?.[deckId] ?? {};

  if (kind === "overheat") {
    const max = Number(deck.overheatMax ?? 3);
    const overheat = delta <= -90 ? 0 : Math.min(max, Math.max(0, Number(runtime.overheat ?? 0) + Number(delta)));
    state = updateDeckRuntimeState(state, deckId, { ...runtime, overheat });
    await writeMultiDeckState(actor, state);
    if (currentDeckItemId(actor) === deckId) await syncSystemResource(actor, "netrunning-overheat", overheat);
    if(max>0 && overheat>=max && delta>0 && Number(runtime.overheat??0)<max) await runner.shutdown(actor,deckId);
    runner.refresh(actor);
  } else if (kind === "threads") {
    if (delta <= -90) {
      await dismissBlackIceForDeck(actor, deckId);
      state = updateDeckRuntimeState(state, deckId, { ...runtime, activeSoftwareIds: [], activeBlackIceIds: [], threadsUsed: 0 });
      await writeMultiDeckState(actor, state);
      await syncDeckRuntime(actor);
    } else {
      ui.notifications.info("Потоки рассчитываются автоматически по запущенным программам и Чёрному ЛЬДУ этой кибердеки.");
    }
  }
  if (chat) await showControlPanel(actor);
}

export async function changeResource(kind, delta, actor = null, { chat = true, deckId = null } = {}) {
  actor ??= actorFromContext();
  return changeDeckResource(kind, delta, actor, deckId ?? currentDeckItemId(actor), { chat });
}

function resource(kind, delta, label, deckId = "") {
  return `<span role="button" tabindex="0" class="sf2e-net-resource" data-resource="${kind}" data-delta="${delta}" data-deck-id="${fu.escapeHTML(deckId)}"><i class="fa-solid fa-microchip"></i>${label}</span>`;
}

export async function showControlPanel(actor = null) {
  actor ??= actorFromContext();
  if (!actor) return ui.notifications.warn("Выберите персонажа или токен.");
  await ensureMultiDeckState(actor);
  await syncDeckRuntime(actor);
  const ids = connectedDeckIds(actor);
  if (!ids.length) {
    return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), content: `<div class="sf2e-net-panel"><h2>Кибердеки: не подключены</h2><p>Откройте интерфейс Нетраннера и подключите кибердеку. Подключение при свободном месте занимает 1 действие; смена уже подключённой деки — 3 действия.</p></div>` });
  }
  const currentId = currentDeckItemId(actor);
  const deckBlocks = ids.map((deckId) => {
    const deck = deckDisplay(actor, deckId);
    if (!deck) return "";
    const usage = threadUsageBreakdownForDeck(actor, deckId);
    const slots = slotCapacityState(deck, programSlotsUsedForDeck(actor, deckId), hardwareSlotsUsedForDeck(actor, deckId));
    const current = deckId === currentId;
    return `<section class="sf2e-net-panel-deck ${current ? "is-current" : ""}" data-deck-id="${fu.escapeHTML(deckId)}"><h3>${fu.escapeHTML(deck.name)} ${current ? "— ТЕКУЩАЯ" : "— подключена"}</h3>
      <p><strong>Программы:</strong> ${slots.programUsed}/${slots.programMaxNow}; <strong>аппаратные:</strong> ${slots.hardwareUsed}/${slots.hardwareMaxNow}${slots.universal ? `; <strong>универсальные (общие):</strong> ${slots.universalUsed}/${slots.universal}` : ""}.</p>
      <div class="net-meter">Потоки: ${usage.total}/${deck.threads} — программы ${usage.programs}, Чёрный ЛЁД ${usage.blackIce}</div>
      <p>${resource("threads", -99, "Остановить ПО этой деки", deckId)}</p>
      <div class="net-meter">Перегрев: ${deck.overheat}/${deck.overheatMax ?? 3}</div>
      <p>${resource("overheat", 1, "Перегрев +1", deckId)} ${resource("overheat", -1, "Перегрев –1", deckId)} ${resource("overheat", -99, "Сбросить Перегрев", deckId)}</p></section>`;
  }).join("");
  const cloakCheck = cloakCheckState(actor);
  const content = `<div class="sf2e-net-panel sf2e-netrunning-journal"><h2>Подключённые кибердеки ${ids.length}/3</h2>${deckBlocks}<div class="net-meter">КС Плаща: ${cloakCheck?.value ?? "не записана"}</div><p><span role="button" tabindex="0" class="sf2e-net-cloak-roll"><i class="fa-solid fa-user-secret"></i>Бросок Плаща и запись КС</span></p></div>`;
  return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), content });
}

function netrunningInteractiveControlFromEvent(event) {
  return event.target?.closest?.(".sf2e-net-damage, .sf2e-net-condition, .sf2e-net-effect, .sf2e-net-deck, .sf2e-net-resource, .sf2e-net-ice-roll, .sf2e-net-cloak-roll") ?? null;
}

async function activateNetrunningInteractiveControl(element) {
  if (!element) return;
  const messageId=element.closest?.("[data-message-id]")?.dataset?.messageId;
  // Self-ICE restores the control class only during its synchronous click relay.
  // Snapshot the authorized action before resolving the recipient asynchronously.
  const isDamage=element.classList.contains("sf2e-net-damage");
  const isCondition=element.classList.contains("sf2e-net-condition");
  const message=messageId?game.messages?.get?.(messageId):null;
  const record=message?.flags?.[FLAG];
  const recipient=record?.runnerRecipient;
  let fixed=null;
  if(recipient && element.dataset.target!=="self" && element.dataset.damageRole!=="secondary" &&
    (isDamage || isCondition)){
    fixed=await fromUuid(recipient).catch(()=>null);
    if(!fixed && recipient.includes(".Token.") && recipient.includes(".Actor.")){
      const token=await fromUuid(recipient.split(".Actor.")[0]).catch(()=>null);
      if(token?.actor?.uuid===recipient)fixed=token.actor;
    }
    if(!fixed || fixed.documentName!=="Actor")return ui.notifications.warn("Цель этой проверки больше недоступна.");
    // The current selection may differ from the original recipient of this script.
    const blocks=fixed.flags?.["cyberpunk-equipment-library"]?.selfIce1640Blocks;
    if(blocks && Object.values(blocks).some(entry=>entry?.message===(message.uuid??message.id))){
      return ui.notifications.warn("Self-ICE перехватил этот скрипт для исходной цели.");
    }
  }

  if (isDamage) {
    const actor = actorFromContext(element);
    if (!actor) return ui.notifications.warn('Источник этой карточки недоступен. Опубликуйте её заново от нужного персонажа.');
    const control = controlDamageContext(element);
    const attackCompatible = control.attackCompatible;
    const sourceItem = attackCompatible ? await itemFromDamageContext(element, actor) : null;
    const secondaryActor = control.role === 'secondary' ? await selectSecondaryDamageTarget(element) : fixed;
    if (control.role === 'secondary' && !secondaryActor) return;
    const targetContext = secondaryActor ? { targetActor: secondaryActor, targetOptions: [...(secondaryActor.getSelfRollOptions?.('target') ?? []), ...networkTargetOptions(secondaryActor)], ambiguous: false } : element.dataset.target === "self"
      ? { targetActor: actor, targetOptions: [], ambiguous: false }
      : selectedDamageTargetContext(actor);
    await rollDamage({
      actor,
      sourceItem,
      targetActor: targetContext.targetActor,
      targetOptions: targetContext.targetOptions,
      targetAmbiguous: targetContext.ambiguous,
      tier: element.dataset.tier,
      type: element.dataset.damageType,
      formula: element.dataset.formula || null,
      persistent: control.persistent,
      attackCompatible,
      multiplier: Number(element.dataset.multiplier || 1),
      flavor: element.textContent.trim(),
    });
    return;
  }

  if (isCondition) {
    const actors = element.dataset.target === 'self' ? [actorFromContext(element)].filter(Boolean) : fixed ? [fixed] : null;
    const origin = actorFromContext(element);
    if (!origin) return ui.notifications.warn('Источник этой карточки недоступен. Опубликуйте её заново от нужного персонажа.');
    await applyCondition(element.dataset.condition, Number(element.dataset.value || 1), actors, { duration: durationFromControl(element), origin, scope: element.dataset.conditionScope });
    return;
  }

  if (element.classList.contains("sf2e-net-effect")) {
    await applyManagedEffect({
      slug: element.dataset.effect,
      mode: element.dataset.mode || "apply",
      target: element.dataset.target || "self",
      actor: actorFromContext(element),
    });
    return;
  }

  if (element.classList.contains("sf2e-net-deck")) {
    const actor = actorFromContext(element);
    const owned = actorModuleItem(actor, element.dataset.deck);
    const item = owned ?? await findModuleItem(element.dataset.deck);
    if (!item) return ui.notifications.warn("Кибердека не найдена.");
    await activateDeck(deckDataFromItem(item), actor);
    return;
  }

  if (element.classList.contains("sf2e-net-resource")) {
    const recipient = await selectResourceRecipient(element, actorFromContext(element));
    if (recipient) await changeDeckResource(element.dataset.resource, Number(element.dataset.delta || 0), recipient.actor, recipient.deckId || null);
    return;
  }

  if (element.classList.contains("sf2e-net-cloak-roll")) {
    await rollCloakCheck(actorFromContext(element));
    return;
  }

  if (element.classList.contains("sf2e-net-ice-roll")) {
    await rollBlackIce({
      actor: actorFromContext(element),
      mode: element.dataset.mode,
      mod: Number(element.dataset.mod || 0),
      ice: element.dataset.ice,
      itemId: element.dataset.itemId,
      slug: element.dataset.slug,
      targetDefense: element.dataset.defense,
    });
  }
}

function installClickHandlers(rootDocument = globalThis.document) {
  if (!rootDocument || clickHandlerDocuments.has(rootDocument)) return;
  clickHandlerDocuments.add(rootDocument);
  const eventTarget = rootDocument.defaultView ?? rootDocument;

  eventTarget.addEventListener("click", async (event) => {
    const element = netrunningInteractiveControlFromEvent(event);
    if (!element) return;

    // Команды Нетраннера не являются URL. Capture-фаза также обезвреживает
    // старые <a href="#"> в уже существующих Actor и сообщениях чата.
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    await activateNetrunningInteractiveControl(element);
  }, { capture: true });

  eventTarget.addEventListener("keydown", async (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const element = netrunningInteractiveControlFromEvent(event);
    if (!element) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    await activateNetrunningInteractiveControl(element);
  }, { capture: true });
}

// Single adapter between the rules engine and Foundry document operations.
async function runnerCheck(actor,options){
  let captured, outcome, actual=options.dc;
  const result=await rollComputersCheck(actor,{...options,includesHeat:options.rollOptions?.includes('netrunning:check:quickhack'),
    callback:(roll,result,message,context)=>{captured=roll??message;outcome=result;actual=context.dc?.value??actual;}});
  const roll=captured??result;
  if(!roll)return null;
  const total=extractRollTotal(roll);
  const degrees={criticalFailure:0,failure:1,success:2,criticalSuccess:3};
  return {total,degree:degrees[outcome]??degreeFromCheckRoll(roll,actual??0),roll,dc:actual};
}

function flagsForHeat(item){
  return moduleCategory(item)==="quickhacks" && rules.failureHeat(item);
}
function appendDamageButtons(card,actor){
  const actions=document.createElement('div');
  actions.className='nr-damage-actions';
  for(const control of card.content.querySelectorAll('.sf2e-net-damage')){
    const {role,persistent}=controlDamageContext(control);
    const {formula,tier,multiplier}=control.dataset;
    const dice=formula || `${damageDice(actorLevel(actor),tier)}d6`;
    const label=persistent?'Продолжительный урон':role==='secondary'?'Вторичный урон':role==='feedback'?'Обратная связь':'Бросить урон';
    const button=document.createElement('button');
    button.type='button';
    button.className='sf2e-net-damage nr-roll-damage';
    Object.assign(button.dataset,control.dataset);
    if(persistent)button.dataset.persistent='true';
    button.title=control.textContent.trim();
    button.textContent=`${label} · ${dice}${Number(multiplier)>1?' × '+Number(multiplier):''}`;
    control.replaceWith(button.title);
    actions.append(button);
  }
  if(actions.childElementCount)card.content.append(actions);
}
async function runnerOutcome(a,item,victim,degree,{arch=false}={}){
  const raw=await enrichDescription(item,a,{context:'chat'});
  const title=degreeLabel(degree);
  let output=raw;
  if(globalThis.document?.createElement){
    const template=document.createElement('template');
    template.innerHTML=raw;
    if(degree===0 && flagsForHeat(item))template.content.querySelectorAll('.sf2e-net-resource[data-resource="overheat"][data-delta="1"]').forEach(e=>e.replaceWith(e.textContent+' (учтено)'));
    const results=template.content.querySelector('.net-item-result');
    if(results){
      const children=Array.from(results.children);
      const start=children.findIndex(el=>el.querySelector('strong')?.textContent.trim().replace(/:$/,'').toLowerCase()===title.toLowerCase());
      if(start>=0){
        // The header already includes the degree and recipient.
        children[start].querySelector('strong').remove();
        const rows=[children[start]];
        for(const row of children.slice(start+1)){
          if(row.querySelector('strong')||row.matches('h2,h3'))break;
          rows.push(row);
        }
        output=rows.map(el=>el.outerHTML).join('');
      }
    }
  }
  if(globalThis.document?.createElement){
    const card=document.createElement('template');card.innerHTML=output;
    if(arch && !victim?.uuid){
      // Session enemies are resolved by NET//ARCH. Never offer a second application.
      card.content.querySelectorAll('.sf2e-net-damage,.sf2e-net-condition,.sf2e-net-resource,.sf2e-net-effect').forEach(el=>el.replaceWith(el.textContent));
    }else{
      appendDamageButtons(card,a);
    }
    output=card.innerHTML;
  }
  const target=victim?.name?' · '+fu.escapeHTML(victim.name):'';
  const content=buildModuleChatCard(item,`<p><b>${title}${target}</b></p>${output}`,a);
  await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor:a}),content,flags:{[FLAG]:{
    descriptionSlug:moduleSlug(item),outcome:degree,runnerRecipient:victim?.uuid??null,arch
  }}});
}

async function swapScripts(actor,id,old,next){
  const list=normalizedCompiledScriptIdsForDeck(actor,id);
  if(!list.includes(old)||list.includes(next)||!quickhackOwnedSlugs(actor).has(next))throw Error('Выбор скриптов изменился.');
  const multi=multiDeckState(actor);
  for(const [key,d] of Object.entries(multi.decks)){
    d.compiledQuickhackIds=key===id?list.map(k=>k===old?next:k):(d.compiledQuickhackIds??[]).filter(k=>k!==next);
  }
  await actor.update({[`flags.${FLAG}.multiDeck`]:multi,[`flags.${FLAG}.quickhackAssignments.-=${old}`]:null,
    [`flags.${FLAG}.quickhackAssignments.${next}`]:id,[`flags.${FLAG}.compiledQuickhacks`]:multi.decks[id].compiledQuickhackIds});
}

async function attackProgram(a,item,enemy,counter=false){
  if(!enemy||!item)return ui.notifications.warn('Для программы требуется цель.');
  if(rules.used(a,'program:'+item.id))return ui.notifications.warn('Копия уже использована в этом раунде.');
  const anti=softwareData(item).programType==='antiProgram', s=rules.session(a);
  if(counter && s?.runnerBridge && enemy.type==='enemyNetrunner')return s.runnerCounterProgram(item,enemy);
  const kind=anti?'program':moduleSlug(item)==='program-nervescrub'?'will':'computers';
  let victim=null;
  if(anti){
    const options=eligibleProgramTargets(enemy);
    const id=await runnerSelect('Выберите программу',options.map(i=>[i.id,i.name]));
    victim=enemy.items?.get?.(id);
    if(!victim)return;
  }
  const plan=enemy.isOwner||rules.has(enemy,'digital-double')?await runner.defend(enemy,a,'program',kind):{bonus:rules.defenseBonus(enemy,'program',kind)};
  if(plan.miss)return;
  const dc=(anti?programDefenseDc(enemy,victim):actorDefenseDc(enemy,kind))+plan.bonus;
  const tracker=networkAttackTracker(a);
  const result=await runnerCheck(a,{dc,label:item.name,target:enemy,defense:kind,modifier:counter?0:networkAttackMapPenalty(tracker.count),rollOptions:['action:netrunning:program','item:slug:'+moduleSlug(item)]});
  if(!result)return;
  if(!counter)await recordNetworkAttackUse(a,tracker);
  await runner.save(a,{},[['program:'+item.id]]);
  if(enemy.isOwner)await runner.afterDefense(enemy,a,plan,result.degree);
  await runner.afterHostile(a,result.degree>=2);
  await runnerOutcome(a,item,enemy,result.degree);
  if(anti && result.degree>=2 && victim?.isOwner && ['program-sword','program-banhammer'].includes(moduleSlug(item))){
    const effective=(moduleSlug(item)==='program-sword')===(moduleCategory(victim)==='blackIce');
    const loss=1+Number(effective)+Number(result.degree===3);
    await changeSoftwareIntegrity(enemy,victim.id,-loss);
    if(technologyIntegrityCurrent(victim)===0 && rules.ready(a,'kill-process'))await runner.restore(a,'kill-process');
  }
  if(!counter)await runner.follow(a,moduleSlug(item),softwareData(item).actions);
  return true;
}
async function consoleSoftware(a,item,free=false){
  if(!item || !runner.installed(a).some(i=>i.id===item.id))return ui.notifications.warn('Сначала установите программу на текущую деку.');
  if(technologyDestroyed(item)||technologyIntegrityCurrent(item)<=0)return ui.notifications.warn('Сначала отремонтируйте программу.');
  const id=item.id,s=rules.session(a),active=runner.active(a).includes(id);
  if(moduleCategory(item)==='blackIce'){
    if(active)return rollBlackIce({actor:a,itemId:id,slug:moduleSlug(item),mode:'attack',free});
    if(s?.runnerBridge)return s.launchOwnedIce(id);
    return setSoftwareActive(a,id,true);
  }
  if(softwareThreadCost(item)>0){
    if(s?.runnerBridge)return s.toggleOwnedSoftware(id,!active);
    return setSoftwareActive(a,id,!active);
  }
  if(s?.runnerBridge)return s.useProgram(id);
  return attackProgram(a,item,game.user.targets.size===1?selectedTargetActor():null);
}
let consoleTimer;
function refreshRunner(a){
  const app=netrunnerInterfaceApp;
  if(!app?.rendered||app.nrPending||app.activeTab!=="combat"||a && app.actorId!==a.id)return;
  clearTimeout(consoleTimer);
  consoleTimer=setTimeout(()=>{if(app.rendered&&!app.nrPending)void app.render({force:true});},90);
}
const runner=createRunner({
  refresh:refreshRunner, distance, check:runnerCheck, outcome:runnerOutcome, swapScripts, attackProgram, software:consoleSoftware,
  actions:()=>getPackDocuments(MODULE_ID+'.netrunner-actions'),actionMeta:k=>ACTION_ROLL_META.get(k),
  defense:k=>DEFENSE_LABELS[k]??'КС Компьютеров',signed:formatSigned,
  activeSoftwareIdsForDeck, installedSoftwareIdsForDeck, deckDisplay, currentDeckItemId, netrunnerInterfaceLevel,
  compiledScriptLimit, normalizedCompiledScriptIdsForDeck, visibleVirtualQuickhacks, virtualQuickhackBySlug, quickhackIsAvailable,
  technologyDestroyed, technologyIntegrityCurrent, technologyIntegrityMax, programSlotsUsedForDeck, hardwareSlotsUsedForDeck,
  threadUsageBreakdownForDeck, softwareSlotCost, softwareThreadCost, slotCapacityState, syncDeckRuntime,
  summonedBlackIceHasToken, summonedBlackIceActor, summonBlackIce, changeSoftwareIntegrity, setSoftwareActive,
  setSoftwareInstalled, changeResource, disconnectOwnedDeck, findModuleItem, actorDefenseDc, degreeLabel, getComputers,
  cleanModuleName, chatDescriptionButton, enrichDescription, postModuleDescription, rollComputersCheck,
  rollCloakCheck, cloakCheckState, clearCloakCheck, adjustCloakCheckValue, setCloakCheckValue, applyCondition,
  rollDamage, rollNetworkAttack, applyManagedEffect
});
Hooks.on('targetToken',user=>{if(user===game.user)refreshRunner();});
Hooks.on('updateToken',token=>{if(token.actor?.id===netrunnerInterfaceApp?.actorId || game.user?.targets?.has?.(token.object))refreshRunner();});
Hooks.on('updateActor',(actor,changes)=>{if(changes.flags?.[FLAG])refreshRunner(actor);});
function runnerOwner(actor){
  if(!actor?.isOwner)return false;
  const owner=Array.from(game.users??[]).filter(u=>u.active && !u.isGM && userOwnsActor(u,actor)).sort((l,r)=>l.id.localeCompare(r.id))[0];
  return (owner??activeRelayGm())?.id===game.user.id;
}
for(const hook of ['createItem','updateItem','deleteItem'])Hooks.on(hook,item=>{
  const a=item.actor;
  if(!a || !moduleSlug(item))return;
  refreshRunner(a);
  if(item.type==='feat' && runnerOwner(a) && a.getFlag?.(FLAG,'multiDeck'))setTimeout(()=>void syncDeckRuntime(a),80);
});
Hooks.on('updateCombatant',(combatant,delta)=>{
  const a=combatant.actor;
  if(delta.initiative!=null && runnerOwner(a)&&rules.has(a,'fast-connection'))void runner.start(a,true);
});
Hooks.on('updateCombat',(combat,delta)=>{
  if(delta.round==null&&delta.turn==null)return;
  refreshRunner();
  const a=combat.combatant?.actor;
  if(runnerOwner(a)&&!rules.session(a)&&netrunnerInterfaceLevel(a)>0)void runner.start(a);
});


Hooks.on('createItem',item=>{
  const a=item.actor;
  if(item.type==='condition' && conditionDocumentSlug(item)==='unconscious' && runnerOwner(a) && rules.has(a,'zero-latency-disconnect')){
    const session=rules.session(a);
    if(session?.runnerBridge)void session.unsafeDisconnect('unconscious');
    else if(rules.state(a).connected)void runner.disconnect(a,'unconscious');
  }
});
Hooks.on('updateToken',(doc,delta,options)=>{
  const a=doc.actor;
  if(!runnerOwner(a)||!rules.state(a).direct||!rules.has(a,'zero-latency-disconnect')||
    (delta.x==null&&delta.y==null)||!(options?.forcedMovement||options?.movement?.forced))return;
  const session=rules.session(a);
  if(session?.runnerBridge)void session.unsafeDisconnect('forced-move');
  else void runner.disconnect(a,'forced-move');
});
