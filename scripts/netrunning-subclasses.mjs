import { networkTargetOptions } from './item-descriptions.mjs';
const FLAG = 'sf2e-netrunning';
const damageQueues = new WeakMap();

export const SUBCLASS_ENTRIES = Object.freeze({
  'code-trickster': { name: 'Кодовый трикстер', class: 'rogue', tag: 'rogue-racket' },
  'digital-investigator': { name: 'Цифровой дознаватель', class: 'investigator', tag: 'investigator-methodology' },
  'network-infiltrator': { name: 'Сетевой инфильтратор', class: 'operative', tag: 'operative-specialization' },
  'network-coordinator': { name: 'Координатор СЕТИ', class: 'envoy', tag: 'envoy-leadership-style' },
});

export function netrunnerModuleFlags(document) {
  return document?.flags?.[FLAG] ?? document?._source?.flags?.[FLAG] ?? {};
}

export function netrunnerSlug(document) {
  return netrunnerModuleFlags(document).slug ?? document?.system?.slug ?? document?.slug ?? '';
}

export function canonicalNetrunnerCapability(document) {
  const flags = netrunnerModuleFlags(document);
  return flags.capability ?? flags.slug ?? document?.system?.slug ?? document?.slug ?? '';
}

export function actorHasNetrunnerCapability(actor, slug) {
  return Array.from(actor?.items ?? []).some(item => !item.suppressed && (canonicalNetrunnerCapability(item) === slug || netrunnerSlug(item) === slug));
}

export function subclassInterfaceLevel(actor) {
  for (const [rank, slug] of [[4, 'legendary-interface'], [3, 'deep-interface'], [2, 'improved-interface'], [1, 'netrunner-dedication']]) {
    if (actorHasNetrunnerCapability(actor, slug)) return rank;
  }
  return 0;
}

export function hasNetrunnerEntry(actor) {
  return subclassInterfaceLevel(actor) > 0;
}

export function netrunnerFeatCategory(item) {
  if (netrunnerModuleFlags(item).category === 'subclasses' || item?.system?.category === 'classfeature') return 'classfeature';
  return Array.from(item?.system?.traits?.value ?? []).includes('skill') ? 'skill' : 'class';
}

export function isNetrunnerSubclassActor(actor) {
  return Array.from(actor?.items ?? []).some(item => !item.suppressed && Object.hasOwn(SUBCLASS_ENTRIES, netrunnerSlug(item)));
}

export function controlsSubclassPrecision(actor) {
  return actorHasNetrunnerCapability(actor, 'network-trickster') ||
    actorHasNetrunnerCapability(actor, 'digital-stratagem') ||
    Array.from(actor?.items ?? []).some(item => netrunnerSlug(item) === 'code-trickster');
}

export function isTechnologicalNetrunningTarget(actor) {
  if (!actor) return false;
  const traits = Array.from(actor.traits ?? actor.system?.traits?.value ?? []);
  if (traits.some(t => ['tech', 'robot', 'android'].includes(t))) return true;
  if (netrunnerModuleFlags(actor).hasNeuralInterface === true || hasNetrunnerEntry(actor)) return true;
  return Array.from(actor.items ?? []).some(item => {
    const flags = item.flags?.['cyberpunk-implant-creator'] ?? {};
    return ['neural-link', 'neural-interface', 'neuroport'].includes(item.system?.slug) ||
      flags.pktFamily === 'neural-link' || flags.family === 'neural-link';
  });
}

export function precisionDamagePlan({
  actor, targetActor, targetOptions = [], kind, persistent = false,
  attackCompatible = true, targetCount = targetActor ? 1 : 0, roundKey = null, strategic = null, sceneId = null,
} = {}) {
  if (persistent || !attackCompatible || targetCount !== 1 || !['quickhack', 'network-attack'].includes(kind)) return null;
  const budget = actor?.getFlag?.(FLAG, 'subclassPrecision') ?? netrunnerModuleFlags(actor).subclassPrecision ?? {};
  if (kind === 'network-attack' && strategic?.substituted && strategic.checkId && strategic.targetUuid === targetActor?.uuid &&
      actorHasNetrunnerCapability(actor, 'digital-stratagem') && actorHasNetrunnerCapability(actor, 'strategic-strike') &&
      isTechnologicalNetrunningTarget(targetActor)) {
    if (Array.from(budget.strategicChecks ?? []).includes(strategic.checkId)) return null;
    const level = Number(actor.level ?? actor.system?.details?.level?.value ?? 1);
    const identified = netrunnerModuleFlags(actor).identifiedTargets?.[targetActor.uuid];
    const payload = actorHasNetrunnerCapability(actor, 'payload-analysis') && identified && identified.sceneId === sceneId && (!roundKey || budget.payloadRound !== roundKey);
    return { kind: 'strategic', diceNumber: Math.floor((level + 3) / 4) + (payload ? 2 : 0), dieSize: 6, checkId: strategic.checkId, roundKey, payload: Boolean(payload) };
  }
  if (!actorHasNetrunnerCapability(actor, 'network-trickster') || !isTechnologicalNetrunningTarget(targetActor)) return null;
  const offGuard = [...targetOptions, ...networkTargetOptions(targetActor)].includes('target:condition:off-guard') || targetActor?.hasCondition?.('off-guard');
  if (!offGuard) return null;
  if (roundKey && budget.sneakRound === roundKey) return null;
  const dice = actor?.flags?.system?.sneakAttackDamage ?? actor?.flags?.pf2e?.sneakAttackDamage;
  const number = Number(dice?.number), faces = Number(dice?.faces);
  if (!Number.isInteger(number) || number < 1 || ![4, 6, 8, 10, 12].includes(faces)) return null;
  return { kind: 'sneak', diceNumber: number, dieSize: faces, roundKey };
}

export function withPrecisionFormula(formula, type, plan) {
  const expression = plan ? `(${formula} + ${plan.diceNumber}d${plan.dieSize}[precision])` : formula;
  return type ? `${expression}[${type}]` : expression;
}

/** Serialize a character's damage rolls so two clicks cannot spend one round twice. */
export async function withPrecisionBudget(actor, context, callback) {
  if (!actor || typeof actor !== 'object') return callback(null);
  const previous = damageQueues.get(actor) ?? Promise.resolve();
  const operation = previous.catch(() => {}).then(async () => {
    const plan = precisionDamagePlan({ ...context, actor });
    const result = await callback(plan);
    if (result && plan?.kind === 'sneak' && plan.roundKey && actor.setFlag) {
      const budget = actor.getFlag?.(FLAG, 'subclassPrecision') ?? netrunnerModuleFlags(actor).subclassPrecision ?? {};
      await actor.setFlag(FLAG, 'subclassPrecision', { ...budget, sneakRound: plan.roundKey });
    }
    if (result && plan?.kind === 'strategic' && actor.setFlag) {
      const budget = actor.getFlag?.(FLAG, 'subclassPrecision') ?? netrunnerModuleFlags(actor).subclassPrecision ?? {};
      await actor.setFlag(FLAG, 'subclassPrecision', { ...budget,
        strategicChecks: [...(budget.strategicChecks ?? []), plan.checkId].slice(-30),
        ...(plan.payload && plan.roundKey ? { payloadRound: plan.roundKey } : {}),
      });
    }
    return result;
  });
  damageQueues.set(actor, operation);
  try { return await operation; }
  finally { if (damageQueues.get(actor) === operation) damageQueues.delete(actor); }
}
