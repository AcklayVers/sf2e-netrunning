export function networkAttackMapPenalty(previousAttacks = 0) {
  const count = Math.max(0, Number(previousAttacks) || 0);
  if (count <= 0) return 0;
  if (count === 1) return -5;
  return -10;
}

export function networkAttackDamagePlan(degree) {
  const normalized = Number(degree);
  if (normalized === 3) return { recipient: 'target', tier: 'light', multiplier: 2, attackCompatible: true };
  if (normalized === 2) return { recipient: 'target', tier: 'light', multiplier: 1, attackCompatible: true };
  if (normalized === 0) return { recipient: 'self', tier: 'light', multiplier: 1, attackCompatible: false };
  return null;
}
