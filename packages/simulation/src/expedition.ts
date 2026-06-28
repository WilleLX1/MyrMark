import {
  EXPEDITION,
  RISK_BASE_SUCCESS,
  RISK_LOSS_RATE,
  SURFACE_COLONY_ENTRANCE,
  type ExpeditionResult,
  type RiskLevel,
} from "shared";
import { powerRatio } from "./combat";

export interface ExpeditionResolveInput {
  workersSent: number;
  soldiersSent: number;
  riskLevel: RiskLevel;
  /** Resurs som finns kvar på noden. */
  nodeResourceAmount: number;
  /** Kontrolleras noden av en rivaliserande koloni? */
  rivalControlled: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Avstånd mellan två punkter på ytkartan. */
export function distance(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

/**
 * Beräknar hur lång tid (sekunder) en expedition till en ytnod tar,
 * baserat på avståndet från koloniingången (tur och retur).
 */
export function computeExpeditionDuration(nodeX: number, nodeY: number): number {
  const d = distance(SURFACE_COLONY_ENTRANCE.x, SURFACE_COLONY_ENTRANCE.y, nodeX, nodeY);
  const travel = (d / 100) * EXPEDITION.secondsPer100Distance * 2; // tur och retur
  return Math.round(EXPEDITION.baseDurationSec + travel);
}

/** Sannolikhet att en expedition lyckas givet risk och eskort. */
export function successChance(input: ExpeditionResolveInput): number {
  const escortRatio = input.soldiersSent / Math.max(1, input.workersSent);
  let chance = RISK_BASE_SUCCESS[input.riskLevel] + escortRatio * 0.2;
  if (input.rivalControlled) chance -= 0.1;
  return clamp(chance, 0.02, 0.99);
}

/**
 * Avgör resultatet av en expedition. Server-auktoritativ — `rng` injiceras
 * för att kunna testas deterministiskt (måste returnera 0..1).
 */
export function resolveExpedition(
  input: ExpeditionResolveInput,
  rng: () => number,
): ExpeditionResult {
  const chance = successChance(input);
  const success = rng() <= chance;

  const escortRatio = input.soldiersSent / Math.max(1, input.workersSent);
  const ratio = powerRatio({
    workers: input.workersSent,
    soldiers: input.soldiersSent,
    riskLevel: input.riskLevel,
    rivalControlled: input.rivalControlled,
  });

  // --- Insamlad mat ---
  const potential = input.workersSent * EXPEDITION.gatherPerWorker;
  let foodGathered = Math.min(potential, Math.max(0, input.nodeResourceAmount));
  // Lite slump på utbytet + halverat byte vid misslyckande.
  foodGathered *= 0.85 + rng() * 0.15;
  if (!success) foodGathered *= 0.3;
  foodGathered = Math.round(foodGathered);

  // --- Förluster ---
  const baseLoss = RISK_LOSS_RATE[input.riskLevel];
  // Bra eskort och hög maktkvot minskar förlusterna.
  const mitigation = clamp(0.4 * escortRatio + 0.15 * Math.min(2, ratio), 0, 0.85);
  let lossRate = baseLoss * (success ? 0.4 : 1.0) * (1 - mitigation);
  lossRate = clamp(lossRate, 0, 0.9);

  const totalAnts = input.workersSent + input.soldiersSent;
  let casualties = Math.round(totalAnts * lossRate * (0.5 + rng() * 0.5));
  casualties = clamp(casualties, 0, totalAnts);

  // Soldater tar smällen först.
  const soldiersLost = Math.min(input.soldiersSent, casualties);
  const workersLost = Math.min(input.workersSent, casualties - soldiersLost);

  const message = buildMessage(success, foodGathered, workersLost, soldiersLost, input.riskLevel);

  return { success, foodGathered, workersLost, soldiersLost, message };
}

function buildMessage(
  success: boolean,
  food: number,
  workersLost: number,
  soldiersLost: number,
  risk: RiskLevel,
): string {
  const losses: string[] = [];
  if (workersLost > 0) losses.push(`${workersLost} arbetare`);
  if (soldiersLost > 0) losses.push(`${soldiersLost} soldater`);
  const lossText = losses.length ? ` Förlorade ${losses.join(" och ")}.` : "";

  if (success) {
    return `Expeditionen lyckades och bar hem ${food} mat.${lossText}`;
  }
  if (risk >= 3) {
    return `Expeditionen mötte hårt motstånd men räddade ${food} mat.${lossText}`;
  }
  return `Expeditionen gick sämre än väntat och kom hem med ${food} mat.${lossText}`;
}
