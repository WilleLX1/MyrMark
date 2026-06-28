import { COMBAT, type RiskLevel } from "shared";

export interface CombatInput {
  workers: number;
  soldiers: number;
  riskLevel: RiskLevel;
  rivalControlled: boolean;
}

/** Anfallsstyrka som expeditionen för med sig. */
export function attackPower(workers: number, soldiers: number): number {
  return soldiers * COMBAT.soldierAttack + workers * COMBAT.workerAttack;
}

/** Faran/försvaret på en ytnod. */
export function defensePower(riskLevel: RiskLevel, rivalControlled: boolean): number {
  return riskLevel * COMBAT.riskDefenseFactor + (rivalControlled ? COMBAT.rivalDefense : 0);
}

/**
 * Förhållande mellan anfall och försvar. >= 1 betyder att styrkan är
 * överlägsen platsens fara.
 */
export function powerRatio(input: CombatInput): number {
  const atk = attackPower(input.workers, input.soldiers);
  const def = defensePower(input.riskLevel, input.rivalControlled);
  if (def <= 0) return Number.POSITIVE_INFINITY;
  return atk / def;
}
