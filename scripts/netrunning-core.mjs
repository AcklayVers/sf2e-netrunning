export const STANDARD_DC_BY_LEVEL = Object.freeze([
  14, 15, 16, 18, 19, 20, 22, 23, 24, 26, 27, 28, 30,
  31, 32, 34, 35, 36, 38, 39, 40, 42, 44, 46, 48, 50,
]);

function finitePositive(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

export function selectHighestScanDefense({ deception = null, stealth = null } = {}) {
  const deceptionDc = finitePositive(deception);
  const stealthDc = finitePositive(stealth);
  if (deceptionDc === null && stealthDc === null) return null;
  if (deceptionDc !== null && (stealthDc === null || deceptionDc >= stealthDc)) {
    return { defense: 'deception', value: deceptionDc };
  }
  return { defense: 'stealth', value: stealthDc };
}

export function repairDcByLevel(level) {
  const normalizedLevel = Math.max(0, Math.min(STANDARD_DC_BY_LEVEL.length - 1, Math.trunc(Number(level) || 0)));
  const standard = STANDARD_DC_BY_LEVEL[normalizedLevel];
  return {
    level: normalizedLevel,
    standard,
    dc: Math.max(0, standard - normalizedLevel),
    pwl: true,
  };
}

export function normalizeCloakValue(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return Math.max(0, Math.min(99, Math.round(number)));
}

export function normalizeActionPresets(value) {
  if (!Array.isArray(value)) return [];
  const presets = [];
  const presetIds = new Set();

  for (const candidate of value) {
    if (!candidate || typeof candidate !== 'object') continue;
    const id = String(candidate.id ?? '').trim().slice(0, 64);
    const name = String(candidate.name ?? '').trim().slice(0, 80);
    if (!id || !name || presetIds.has(id)) continue;

    const entries = [];
    const seen = new Set();
    for (const rawEntry of Array.isArray(candidate.entries) ? candidate.entries : []) {
      if (!rawEntry || typeof rawEntry !== 'object') continue;
      const kind = String(rawEntry.kind ?? '').trim();
      const ref = String(rawEntry.ref ?? '').trim().slice(0, 128);
      const key = `${kind}:${ref}`;
      if (kind !== 'action' || !ref || seen.has(key)) continue;
      seen.add(key);
      entries.push({ kind, ref });
    }

    presetIds.add(id);
    presets.push({ id, name, entries });
  }
  return presets;
}

const NETRUNNING_BUILDER_TYPES = new Set(['quickhacks', 'programs', 'blackIce', 'hardware', 'cyberdecks']);

export function resolveNetrunningBuilderType(selectedType, formType = 'programs') {
  const selected = String(selectedType ?? '').trim();
  if (NETRUNNING_BUILDER_TYPES.has(selected)) return selected;
  const stored = String(formType ?? '').trim();
  return NETRUNNING_BUILDER_TYPES.has(stored) ? stored : 'programs';
}

export function builderTypeSupportsDegreeResults(type) {
  return ['quickhacks', 'programs', 'blackIce'].includes(String(type ?? '').trim());
}

const RUSSIAN_STATUS_LABELS = Object.freeze({
  clumsy: { name: 'Неуклюжесть', valued: true },
  deafened: { name: 'Глухота', valued: false },
  glitching: { name: 'Сбоящий', valued: true },
  immobilized: { name: 'Обездвижен', valued: false },
  'off-guard': { name: 'Застигнут врасплох', valued: false },
  prone: { name: 'Ничком', valued: false },
  quickened: { name: 'Ускорен', valued: false },
  slowed: { name: 'Замедлен', valued: true },
  stunned: { name: 'Ошеломлён', valued: true },
  stupefied: { name: 'Одурманен', valued: true },
  unconscious: { name: 'Без сознания', valued: false },
});

function russianStatusLabel(slug, value = 1) {
  const status = RUSSIAN_STATUS_LABELS[String(slug ?? '').trim().toLowerCase()];
  if (!status) return String(slug ?? '').trim() || 'Состояние';
  const numericValue = Math.max(1, Number(value) || 1);
  return `${status.name}${status.valued ? ` ${numericValue}` : ''}`;
}

function escapeAttribute(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function localizeVisibleStatusText(value) {
  const replacements = [
    [/\boff-guard\b/giu, 'Застигнут врасплох'],
    [/\bglitching\b/giu, 'Сбоящий'],
    [/\bslowed\b/giu, 'Замедлен'],
    [/\bstunned\b/giu, 'Ошеломлён'],
    [/\bstupefied\b/giu, 'Одурманен'],
    [/\bclumsy\b/giu, 'Неуклюжесть'],
    [/\bdeafened\b/giu, 'Глухота'],
    [/\bimmobilized\b/giu, 'Обездвижен'],
    [/\bprone\b/giu, 'Ничком'],
    [/\bquickened\b/giu, 'Ускорен'],
    [/\bunconscious\b/giu, 'Без сознания'],
  ];
  return replacements.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), String(value ?? ''));
}

export function localizeNetrunningStatusLabels(html) {
  let source = String(html ?? '');
  source = source.replace(/<(a|span)\b([^>]*\bsf2e-net-condition\b[^>]*)>([\s\S]*?)<\/\1>/gi, (match, tag, attributes, body) => {
    const slug = attributes.match(/\bdata-condition\s*=\s*(["'])([^"']+)\1/i)?.[2] ?? '';
    const value = attributes.match(/\bdata-value\s*=\s*(["'])([^"']+)\1/i)?.[2] ?? 1;
    if (!slug) return match;
    const label = russianStatusLabel(slug, value);
    const icon = body.match(/<i\b[^>]*>[\s\S]*?<\/i>/i)?.[0] ?? '';
    const ariaLabel = `Применить состояние: ${label}`;
    let nextAttributes = attributes;
    if (/\baria-label\s*=\s*(["'])[^"']*\1/i.test(nextAttributes)) {
      nextAttributes = nextAttributes.replace(/\baria-label\s*=\s*(["'])[^"']*\1/i, `aria-label="${escapeAttribute(ariaLabel)}"`);
    } else {
      nextAttributes += ` aria-label="${escapeAttribute(ariaLabel)}"`;
    }
    return `<${tag}${nextAttributes}>${icon}${label}</${tag}>`;
  });

  return source
    .split(/(<[^>]+>)/g)
    .map((part) => part.startsWith('<') ? part : localizeVisibleStatusText(part))
    .join('');
}

const SYSTEM_TERM_REPLACEMENTS = Object.freeze([
  // Сначала устойчивые фразы: так русские названия остаются грамматически корректными.
  [/при expert в Computers\b/giu, 'при экспертном ранге в навыке «Компьютеры»'],
  [/при master в Computers\b/giu, 'при ранге мастера в навыке «Компьютеры»'],
  [/при legendary в Computers\b/giu, 'при легендарном ранге в навыке «Компьютеры»'],
  [/\bmaster или legendary в Computers\b/giu, 'ранг мастера или легенды в навыке «Компьютеры»'],
  [/\btrained в Computers и Stealth\b/giu, 'обученный ранг в навыках «Компьютеры» и «Скрытность»'],
  [/\btrained в Computers\b/giu, 'обученный ранг в навыке «Компьютеры»'],
  [/\bexpert в Computers\b/giu, 'экспертный ранг в навыке «Компьютеры»'],
  [/\bmaster в Computers\b/giu, 'ранг мастера в навыке «Компьютеры»'],
  [/\blegendary в Computers\b/giu, 'легендарный ранг в навыке «Компьютеры»'],
  [/\bComputers до legendary\b/giu, 'навыка «Компьютеры» до легендарного ранга'],
  [/владения Computers\b/giu, 'владения навыком «Компьютеры»'],
  [/бонус ранга владения Computers\b/giu, 'бонус ранга владения навыком «Компьютеры»'],
  [/модификатор Computers\b/giu, 'модификатор навыка «Компьютеры»'],
  [/\bComputers вместо Crafting\b/giu, '«Компьютеры» вместо «Ремесла»'],
  [/\buncommon-архетип для Free Archetype\b/giu, 'необычный архетип для варианта «Бесплатный архетип»'],
  [/для Free Archetype\b/giu, 'для варианта «Бесплатный архетип»'],
  [/слотом Free Archetype\b/giu, 'слотом варианта «Бесплатный архетип»'],
  [/слот Free Archetype\b/giu, 'слот варианта «Бесплатный архетип»'],
  [/\bSkill Feat\b/giu, 'способность навыка'],
  [/черту incapacitation\b/giu, 'признак «Недееспособность»'],
  [/черты tech\b/giu, 'признака «Технический»'],
  [/с чертой skill\b/giu, 'с признаком «Навык»'],
  [/черту skill\b/giu, 'признак «Навык»'],

  // Системные типы урона и признаки в старых текстах модуля.
  [/\bpersistent fire damage\b/giu, 'продолжительный огненный урон'],
  [/\bpersistent electricity damage\b/giu, 'продолжительный урон электричеством'],
  [/\bpersistent mental damage\b/giu, 'продолжительный ментальный урон'],
  [/\bpersistent void damage\b/giu, 'продолжительный урон пустотой'],
  [/\belectricity damage\b/giu, 'урон электричеством'],
  [/\bfire damage\b/giu, 'огненный урон'],
  [/\bmental damage\b/giu, 'ментальный урон'],
  [/\bvoid damage\b/giu, 'урон пустотой'],
  [/\bpersistent damage\b/giu, 'продолжительный урон'],

  // Названия из предоставленного пользователем pf2e-ru / sf2e-ru.
  [/\bProgram Defense DC\b/giu, 'КС защиты программы'],
  [/\bComputers DC владельца программы\b/giu, 'КС Компьютеров владельца программы'],
  [/\bComputers DC владельца\b/giu, 'КС Компьютеров владельца'],
  [/\bComputers DC\b/giu, 'КС Компьютеров'],
  [/\bFortitude DC\b/giu, 'КС Стойкости'],
  [/\bReflex DC\b/giu, 'КС Рефлекса'],
  [/\bWill DC\b/giu, 'КС Воли'],
  [/\bPerception DC\b/giu, 'КС Восприятия'],
  [/\bDeception DC\b/giu, 'КС Обмана'],
  [/\bStealth DC\b/giu, 'КС Скрытности'],
  [/\bFree Archetype\b/giu, 'Бесплатный архетип'],
  [/\bAim\b/giu, 'Прицеливание'],
  [/\bHack\b/giu, 'Взлом'],
  [/\bComputers\b/giu, 'Компьютеры'],
  [/\bCrafting\b/giu, 'Ремесло'],
  [/\bStealth\b/giu, 'Скрытность'],
  [/\bDeception\b/giu, 'Обман'],
  [/\bIncapacitation\b/giu, 'Недееспособность'],
  [/\bStrike\b/giu, 'Удар'],
  [/\bStep\b/giu, 'Шаг'],
  [/\bStride\b/giu, 'Перемещение'],
  [/\bInteract\b/giu, 'Взаимодействовать'],
  [/\bRelease\b/giu, 'Отпустить'],
  [/\bSneak\b/giu, 'Красться'],
  [/\bHide\b/giu, 'Спрятаться'],
  [/\bTrained\b/giu, 'Обучен'],
  [/\bExpert\b/giu, 'Эксперт'],
  [/\bMaster\b/giu, 'Мастер'],
  [/\bLegendary\b/giu, 'Легенда'],
  [/\bIntelligence\b/giu, 'Интеллект'],
  [/\bDexterity\b/giu, 'Ловкость'],
  [/\bConstitution\b/giu, 'Телосложение'],
  [/\bCharisma\b/giu, 'Харизма'],
  [/\bFortitude\b/giu, 'Стойкость'],
  [/\bReflex\b/giu, 'Рефлекс'],
  [/\bWill\b/giu, 'Воля'],
  [/\bPerception\b/giu, 'Восприятие'],
  [/\bSpeed\b/giu, 'Скорость'],
  [/\bHP\b/giu, 'ОЗ'],
  [/\buncommon\b/giu, 'необычный'],
  [/\btech\b/giu, 'технический'],
  [/\bskill\b/giu, 'навык'],
  [/\bmental\b/giu, 'ментальный'],
  [/\bpoison\b/giu, 'яд'],
  [/\billusion\b/giu, 'иллюзия'],
  [/\bauditory\b/giu, 'слуховой'],
  [/\bvisual\b/giu, 'визуальный'],
  [/\bmanipulate\b/giu, 'воздействие'],
  [/\bconcentrate\b/giu, 'концентрация'],
  [/\btechnological\b/giu, 'технологическое'],
  [/\bmove\b/giu, 'движение'],
  [/\bsecret\b/giu, 'тайна'],
  [/\battack\b/giu, 'атака'],
  [/\belectricity\b/giu, 'электричество'],
  [/\bfire\b/giu, 'огонь'],
  [/\bvoid\b/giu, 'пустота'],
  [/\bpersistent\b/giu, 'продолжительный'],
  [/\bdamage\b/giu, 'урон'],
]);

function localizePlainSystemTerms(value) {
  return SYSTEM_TERM_REPLACEMENTS.reduce(
    (text, [pattern, replacement]) => text.replace(pattern, replacement),
    String(value ?? ''),
  );
}

function localizeFoundryInlineDisplayLabel(value, transform) {
  return String(value ?? '').replace(
    /^(@(?:UUID|Check|Trait|Damage|Embed|Condition|Template|Localize)\[[^\]]+\])(?:\{([^}]*)\})?$/,
    (match, head, label) => label === undefined ? match : `${head}{${transform(label)}}`,
  );
}

function transformOutsideFoundryInlineSyntax(value, transform) {
  return String(value ?? '')
    .split(/(@(?:UUID|Check|Trait|Damage|Embed|Condition|Template|Localize)\[[^\]]+\](?:\{[^}]*\})?)/g)
    .map((part, index) => index % 2 === 1 ? localizeFoundryInlineDisplayLabel(part, transform) : transform(part))
    .join('');
}

export function localizeNetrunningSystemTerms(html) {
  return String(html ?? '')
    .split(/(<[^>]+>)/g)
    .map((part) => part.startsWith('<')
      ? part
      : transformOutsideFoundryInlineSyntax(part, localizePlainSystemTerms))
    .join('');
}

function hasActionCostMarker(value) {
  return /net-action|(?:One|Two|Three|Free)Actions?\.webp|[◆◇]|\b\d+\s+(?:действ(?:ие|ия|ий)|action(?:s)?)\b/iu.test(String(value ?? ''));
}

export function stripDescriptionActionCosts(html) {
  const withoutCostRows = String(html ?? '').replace(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi, (paragraph, attributes, body) => {
    if (/<strong>\s*Действия\s*:\s*<\/strong>/iu.test(body) && hasActionCostMarker(body)) return '';
    if (/<strong>\s*Активация\s*:\s*<\/strong>/iu.test(body) && hasActionCostMarker(body)) return '';
    if (!/<strong>\s*Стоимость\s*:\s*<\/strong>/iu.test(body) || !hasActionCostMarker(body)) return paragraph;

    const remainder = body.replace(
      /^\s*<strong>\s*Стоимость\s*:\s*<\/strong>[\s\S]*?(?=<strong\b|$)/iu,
      '',
    ).trim();
    return remainder ? `<p${attributes}>${remainder}</p>` : '';
  });

  return withoutCostRows
    .replace(/<img\b([^>]*)>/gi, (image, attributes) => /\bnet-action-inline-icon\b/i.test(attributes) ? '' : image)
    .replace(/\s*<span\b([^>]*)>[\s\S]*?<\/span>/gi, (span, attributes) => /\bnet-action-glyph\b/i.test(attributes) ? '' : span);
}

function simplifyRepairDescription(html) {
  return String(html ?? '').replace(
    /<p\b([^>]*)>\s*<strong>\s*Ремонт(?:\s+PWL|\s+\(Proficiency Without Level\))?\s*:\s*<\/strong>\s*10\s+минут;\s*Computers\s+против\s+КС\s+(\d+)(?:\s*\([^<]*?\))?\.\s*<\/p>/giu,
    '<p$1><strong>Ремонт:</strong> 10 минут; Computers против КС $2.</p>',
  );
}

export function computeInterfaceScaleMetrics({ viewportWidth = 1920, viewportHeight = 1080, appWidth = 1380, appHeight = 900 } = {}) {
  const finite = (value, fallback) => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : fallback;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const round = (value) => Math.round(value * 100) / 100;

  const viewportW = finite(viewportWidth, 1920);
  const viewportH = finite(viewportHeight, 1080);
  const width = finite(appWidth, 1380);
  const height = finite(appHeight, 900);
  // Responsive layout is based on the actual Foundry application width, not the browser viewport.
  // A floating Foundry window can be much narrower than the viewport that contains it.
  const layout = width >= 1600 ? "wide" : width >= 1100 ? "medium" : width >= 820 ? "compact" : "narrow";
  const lowHeight = height < 720;
  const compact = layout === "compact" || layout === "narrow" || lowHeight;
  const widthRatio = width / 1380;
  const heightRatio = height / 900;
  const growthRatio = Math.min(widthRatio, heightRatio);
  let scale = compact ? growthRatio : 1;
  if (layout === "wide" && growthRatio > 1.04) scale = 1 + ((growthRatio - 1) * 0.15);
  scale = clamp(round(scale), 0.82, 1.08);
  const fontScale = compact
    ? clamp(round(scale + 0.06), 0.88, 1.02)
    : clamp(round(1 + Math.max(0, scale - 1) * 0.6), 1, 1.05);
  return { scale, fontScale, compact, layout, lowHeight };
}

export function normalizeNetrunningItemDescription(html) {
  return localizeNetrunningSystemTerms(localizeNetrunningStatusLabels(simplifyRepairDescription(stripDescriptionActionCosts(html))));
}

const MULTI_DECK_MAX_CONNECTED = 3;

function uniqueStringIds(values) {
  return [...new Set((Array.isArray(values) ? values : []).map((value) => String(value ?? '').trim()).filter(Boolean))];
}

function normalizeDeckRuntimeEntry(value = {}) {
  const raw = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    overheat: Math.max(0, Number(raw.overheat ?? 0) || 0),
    threadsUsed: Math.max(0, Number(raw.threadsUsed ?? 0) || 0),
    activeSoftwareIds: uniqueStringIds(raw.activeSoftwareIds),
    activeBlackIceIds: uniqueStringIds(raw.activeBlackIceIds),
    compiledQuickhackIds: uniqueStringIds(raw.compiledQuickhackIds),
  };
}

export function normalizeMultiDeckState(raw = {}, ownedDeckIds = []) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const owned = new Set(uniqueStringIds(ownedDeckIds));
  const filterOwned = owned.size > 0;
  const connectedDeckIds = uniqueStringIds(source.connectedDeckIds)
    .filter((id) => !filterOwned || owned.has(id))
    .slice(0, MULTI_DECK_MAX_CONNECTED);

  const deckKeys = new Set([
    ...Object.keys(source.decks && typeof source.decks === 'object' ? source.decks : {}),
    ...connectedDeckIds,
    ...owned,
  ]);
  const decks = {};
  for (const deckId of deckKeys) {
    if (!deckId || (filterOwned && !owned.has(deckId))) continue;
    decks[deckId] = normalizeDeckRuntimeEntry(source.decks?.[deckId]);
  }

  const currentDeckId = connectedDeckIds.includes(String(source.currentDeckId ?? ''))
    ? String(source.currentDeckId)
    : null;

  return { schema: 1, connectedDeckIds, currentDeckId, decks };
}

export function updateDeckRuntimeState(state, deckId, patch = {}) {
  const id = String(deckId ?? '').trim();
  if (!id) throw new Error('deckId is required');
  const next = normalizeMultiDeckState(state);
  const current = normalizeDeckRuntimeEntry(next.decks[id]);
  const merged = { ...current, ...(patch && typeof patch === 'object' ? patch : {}) };
  next.decks[id] = normalizeDeckRuntimeEntry(merged);
  return next;
}

export function connectDeckState(state, deckId, replaceDeckId = null) {
  const id = String(deckId ?? '').trim();
  if (!id) throw new Error('deckId is required');
  const next = normalizeMultiDeckState(state);
  next.decks[id] ??= normalizeDeckRuntimeEntry();
  if (next.connectedDeckIds.includes(id)) {
    if (!next.currentDeckId) next.currentDeckId = id;
    return next;
  }

  if (next.connectedDeckIds.length >= MULTI_DECK_MAX_CONNECTED) {
    const replacement = String(replaceDeckId ?? '').trim();
    const index = next.connectedDeckIds.indexOf(replacement);
    if (index < 0) throw new Error('replaceDeckId is required when three cyberdecks are already connected');
    next.connectedDeckIds[index] = id;
    if (next.currentDeckId === replacement) next.currentDeckId = id;
  } else {
    next.connectedDeckIds.push(id);
  }

  next.currentDeckId ??= id;
  return next;
}

export function switchCurrentDeckState(state, deckId) {
  const id = String(deckId ?? '').trim();
  const next = normalizeMultiDeckState(state);
  if (!next.connectedDeckIds.includes(id)) throw new Error('Cyberdeck is not connected');
  next.currentDeckId = id;
  return next;
}

export function disconnectDeckState(state, deckId) {
  const id = String(deckId ?? '').trim();
  const next = normalizeMultiDeckState(state);
  next.connectedDeckIds = next.connectedDeckIds.filter((entry) => entry !== id);
  if (next.currentDeckId === id) next.currentDeckId = null;
  if (next.decks[id]) {
    next.decks[id] = normalizeDeckRuntimeEntry({
      ...next.decks[id],
      activeSoftwareIds: [],
      activeBlackIceIds: [],
      threadsUsed: 0,
    });
  }
  return next;
}

/**
 * Deletes document ids one at a time while tolerating ids that disappear
 * because another deletion cascaded through GrantItem or another system rule.
 * The caller supplies the live existence lookup and the actual delete action
 * so this helper stays independent from Foundry globals and remains testable.
 */
export async function deleteExistingDocumentIds(ids, { exists, deleteOne } = {}) {
  if (typeof exists !== 'function' || typeof deleteOne !== 'function') {
    throw new TypeError('deleteExistingDocumentIds requires exists and deleteOne callbacks');
  }

  let removed = 0;
  let skipped = 0;
  for (const rawId of [...new Set(Array.from(ids ?? []).map((id) => String(id ?? '').trim()).filter(Boolean))]) {
    if (!exists(rawId)) {
      skipped += 1;
      continue;
    }

    try {
      await deleteOne(rawId);
      removed += 1;
    } catch (error) {
      const message = String(error?.message ?? error ?? '');
      const disappeared = !exists(rawId) || /(?:does not|doesn't) exist|not found/i.test(message);
      if (!disappeared) throw error;
      skipped += 1;
    }
  }
  return { removed, skipped };
}

// Shared input validation for the owned cyberdeck distance editor. The stored
// base range stays distinct from any installed hardware distance bonuses.
export function parseCyberdeckRange(value) {
  const text = String(value ?? '').trim();
  if (!/^\d+$/.test(text)) return null;
  const range = Number(text);
  return Number.isSafeInteger(range) && range >= 0 && range <= 9999 ? range : null;
}
