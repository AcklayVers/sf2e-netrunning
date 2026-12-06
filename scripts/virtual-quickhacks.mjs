/** Stable script keys replace actor-embedded Item ids. Pure migration for save data. */
export function remapQuickhackReferences(assignments, multiDeck, legacyCompiled, idToSlug) {
  const getKey = (key) => idToSlug[String(key)] ?? String(key);
  const nextAssignments = {};
  for (const [key, deck] of Object.entries(assignments ?? {})) {
    if (deck) nextAssignments[getKey(key)] = deck;
  }
  const nextMultiDeck = structuredClone(multiDeck ?? {});
  for (const runtime of Object.values(nextMultiDeck.decks ?? {})) {
    runtime.compiledQuickhackIds = [...new Set((runtime.compiledQuickhackIds ?? []).map(getKey))];
  }
  const nextLegacy = [...new Set((legacyCompiled ?? []).map(getKey))];
  return { assignments: nextAssignments, multiDeck: nextMultiDeck, legacyCompiled: nextLegacy };
}

/** Pure decision for the visible compile control; no inventory changes. */
export function planQuickhackCompileAction({ canEdit, isAttached, activeDeck, hasUsableDeck, usable, unlocked }) {
  if (!unlocked) return "locked";
  if (!canEdit) return "readonly";
  if (isAttached) return "uncompile";
  if (!usable) return "broken";
  if (activeDeck) return "compile";
  return hasUsableDeck ? "connect-and-compile" : "missing-deck";
}


/**
 * Save compilation and assignment together. Foundry recursively merges flag objects,
 * so saving a cloned assignment map without one slug does NOT remove the old key.
 * Its explicit -= deletion syntax must be used for uncompilation.
 */
export function compiledQuickhackFlagPatch({ namespace = "sf2e-netrunning", slug, compiled, deckId = null, multiDeck }) {
  const scriptKey = String(slug ?? "").trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(scriptKey)) throw new Error("Invalid quickhack slug");
  if (compiled && !String(deckId ?? "").trim()) throw new Error("Missing deckId when compiling");
  const path = `flags.${namespace}`;
  const currentDeckId = multiDeck?.currentDeckId;
  const currentRuntime = currentDeckId ? multiDeck?.decks?.[currentDeckId] : null;
  const mirror = Array.isArray(currentRuntime?.compiledQuickhackIds) ? [...currentRuntime.compiledQuickhackIds] : [];
  return {
    [`${path}.multiDeck`]: multiDeck,
    [`${path}.compiledQuickhacks`]: mirror,
    [compiled
      ? `${path}.quickhackAssignments.${scriptKey}`
      : `${path}.quickhackAssignments.-=${scriptKey}`]: compiled ? String(deckId) : null,
  };
}

/** A view of the same virtual script cards, never a second item inventory. */
export function selectCompiledQuickhackCards(cards) {
  return (Array.isArray(cards) ? cards : []).filter((card) => card && card.isCompiled === true);
}
