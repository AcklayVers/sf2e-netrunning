export function netrunningDamageSelectors({ persistent = false, attackCompatible = true } = {}) {
  if (persistent) return ['damage', 'netrunning-persistent-damage'];
  return attackCompatible
    ? ['damage', 'netrunning-damage', 'strike-damage']
    : ['damage', 'netrunning-damage'];
}

export function netrunningDamageOptions({
  tier = 'formula',
  type = 'untyped',
  persistent = false,
  attackCompatible = true,
  manualPrecision = false,
  actorOptions = [],
  itemOptions = [],
  targetOptions = [],
} = {}) {
  const options = new Set([
    ...actorOptions,
    ...itemOptions,
    ...targetOptions,
    'action:netrunning',
    'netrunning:damage',
    `netrunning:damage:tier:${tier || 'formula'}`,
    `netrunning:damage:type:${type || 'untyped'}`,
  ]);

  if (persistent) {
    options.add('netrunning:damage:persistent');
  } else if (attackCompatible) {
    options.add('item:ranged');
    options.add('item:tag:sneak-attack');
  }

  if (manualPrecision) {
    options.delete('item:tag:sneak-attack');
    options.delete('check:substitution:devise-a-stratagem');
  }

  return options;
}

/** Critical damage is applied after all additional dice have been collected. */
export async function evaluateNetrunningDamage(RollClass, formula, data = {}, { multiplier = 1, critRule = 'doubledamage' } = {}) {
  let roll = new RollClass(formula, data);
  if (multiplier > 1 && critRule === 'doubledice') roll = roll.alter(multiplier, 0, { multiplyNumeric: true });
  roll = await roll.evaluate();
  if (multiplier > 1 && critRule !== 'doubledice') roll = roll.alter(multiplier, 0, { multiplyNumeric: true });
  return roll;
}

export function serializeInlineList(values = []) {
  return [...new Set(values)].filter(Boolean).join(',');
}

export function buildNetrunningDamageInline({ formula, selectors, options, label = 'Netrunning Damage' }) {
  // SF2e 1.4.0 adds the built-in `damage` domain from the base formula and
  // accepts only custom domains matching `*-damage` through the `domains:` parameter.
  const domains = serializeInlineList([...selectors].filter((selector) => selector !== 'damage'));
  const rollOptions = serializeInlineList(options);
  return `@Damage[${formula}|domains:${domains}|options:${rollOptions}|name:${label}]{${label}}`;
}

function extractDamageAnchor(enriched) {
  const formula = String(enriched ?? '').match(/data-formula="([^"]+)"/)?.[1] ?? null;
  const baseFormula = String(enriched ?? '').match(/data-base-formula="([^"]+)"/)?.[1] ?? null;
  if (!formula) return null;
  return {
    formula: formula.replaceAll('&quot;', '"').replaceAll('&amp;', '&'),
    baseFormula: baseFormula?.replaceAll('&quot;', '"').replaceAll('&amp;', '&') ?? null,
  };
}

export async function augmentNetrunningDamage({
  textEditor,
  actor,
  sourceItem = null,
  baseFormula,
  selectors,
  options,
  label,
}) {
  if (!textEditor?.enrichHTML || !actor) return null;

  const command = buildNetrunningDamageInline({ formula: baseFormula, selectors, options, label });
  const actorRollData = actor.getRollData?.() ?? {};
  const itemRollData = sourceItem?.getRollData?.() ?? {};
  const rollData = {
    ...actorRollData,
    ...itemRollData,
    actor,
    item: sourceItem,
  };

  const enriched = await textEditor.enrichHTML(command, {
    rollData,
    relativeTo: sourceItem ?? actor,
    processVisibility: false,
  });
  const parsed = extractDamageAnchor(enriched);
  return parsed ? { ...parsed, augmented: parsed.formula !== baseFormula } : null;
}
