/**
 * Spelbalans och konstanter för Myrmark.
 *
 * All simulering (online + offline) läser sina siffror härifrån så att
 * server, simuleringspaket och klient delar exakt samma balans.
 */

import type { ChamberType, RiskLevel } from "./types";

// ---------------------------------------------------------------------------
// Tick & tid
// ---------------------------------------------------------------------------

export const TICK_RATE_MS = 1000;

/** Hur ofta servern persisterar koloni-tillstånd till databasen (ms). */
export const PERSIST_INTERVAL_MS = 5000;

/**
 * Maximal tid (sekunder) som offline-simuleringen räknar på en gång.
 * Skyddar mot att en koloni "exploderar" efter mycket lång frånvaro.
 */
export const OFFLINE_MAX_SECONDS = 24 * 60 * 60;

// ---------------------------------------------------------------------------
// Startvärden för en ny koloni
// ---------------------------------------------------------------------------

export const COLONY_START = {
  queenHealth: 100,
  food: 120,
  water: 60,
  workers: 10,
  soldiers: 2,
  larvae: 4,
} as const;

/** Drottningens hälsa kan aldrig understiga detta offline. */
export const QUEEN_OFFLINE_HEALTH_FLOOR = 25;

/** Antal arbetare som alltid överlever offline-svält. */
export const WORKER_OFFLINE_FLOOR = 3;

export const MAX_QUEEN_HEALTH = 100;

// ---------------------------------------------------------------------------
// Rutnät (underjord) & ytkarta
// ---------------------------------------------------------------------------

export const TILE_SIZE = 32;

/** Underjordens rutnät (kammare placeras på dessa rutor). */
export const COLONY_GRID = {
  width: 40,
  height: 26,
} as const;

/** Drottningkammarens standardplacering vid kolonistart. */
export const QUEEN_CHAMBER_POSITION = { x: 18, y: 4 } as const;

/** Ytkartans logiska storlek (godtyckliga enheter). */
export const SURFACE_MAP = {
  width: 1600,
  height: 1200,
} as const;

/** Koloniingångens position på ytkartan (där expeditioner startar). */
export const SURFACE_COLONY_ENTRANCE = { x: 800, y: 600 } as const;

// ---------------------------------------------------------------------------
// Kammare: kostnad (mat), byggtid (sekunder) och effekt
// ---------------------------------------------------------------------------

export interface ChamberSpec {
  /** Matkostnad för att påbörja bygget. */
  cost: number;
  /** Byggtid i sekunder från 0 till färdig. */
  buildTimeSec: number;
  /** Standardstorlek i rutor. */
  width: number;
  height: number;
  label: string;
}

export const CHAMBER_SPECS: Record<ChamberType, ChamberSpec> = {
  QUEEN: { cost: 0, buildTimeSec: 0, width: 4, height: 3, label: "Drottningkammare" },
  NURSERY: { cost: 60, buildTimeSec: 30, width: 3, height: 2, label: "Barnkammare" },
  FOOD_STORAGE: { cost: 40, buildTimeSec: 20, width: 3, height: 2, label: "Matförråd" },
  SOLDIER: { cost: 80, buildTimeSec: 40, width: 3, height: 2, label: "Soldatkammare" },
  WORKER: { cost: 50, buildTimeSec: 25, width: 3, height: 2, label: "Arbetarkammare" },
  FUNGUS: { cost: 70, buildTimeSec: 35, width: 3, height: 3, label: "Svampodling" },
  WATER: { cost: 50, buildTimeSec: 25, width: 2, height: 2, label: "Vattenkammare" },
  WASTE: { cost: 30, buildTimeSec: 15, width: 2, height: 2, label: "Avfallskammare" },
  DEFENSE: { cost: 100, buildTimeSec: 50, width: 3, height: 2, label: "Försvarskammare" },
  VENTILATION: { cost: 40, buildTimeSec: 20, width: 2, height: 2, label: "Ventilationskammare" },
};

/** Kammartyper som spelaren kan bygga via byggmenyn (drottning placeras automatiskt). */
export const BUILDABLE_CHAMBER_TYPES: ChamberType[] = [
  "FOOD_STORAGE",
  "NURSERY",
  "WORKER",
  "SOLDIER",
  "WATER",
  "FUNGUS",
  "DEFENSE",
  "WASTE",
  "VENTILATION",
];

// ---------------------------------------------------------------------------
// Befolkning & matflöde (per sekund och enhet)
// ---------------------------------------------------------------------------

export const POPULATION = {
  /** Matförbrukning per sekund. */
  foodPerWorker: 0.01,
  foodPerSoldier: 0.015,
  foodPerLarva: 0.005,
  foodPerQueen: 0.02,

  /** Bas-äggläggning (larver per sekund) när det finns mat. */
  larvaeProductionPerSec: 0.05,
  /** Extra äggläggning per färdig barnkammare. */
  larvaeProductionPerNursery: 0.04,
  /** Drottningen lägger inga ägg om maten är under detta. */
  larvaeProductionFoodThreshold: 20,

  /** Hur snabbt en larv mognar (andel per sekund). */
  larvaMaturationPerSec: 0.02,
  /** Extra mognadshastighet per färdig barnkammare. */
  larvaMaturationPerNursery: 0.015,
  /** Matkostnad för att en larv ska mogna till en arbetare. */
  foodPerMaturation: 4,

  /** Maximalt antal larver utan barnkammare / per barnkammare. */
  baseLarvaeCap: 8,
  larvaeCapPerNursery: 12,
} as const;

/** Matkapacitet: bas + per färdigt matförråd. */
export const FOOD_CAPACITY = {
  base: 200,
  perFoodStorage: 250,
} as const;

// ---------------------------------------------------------------------------
// Expeditioner
// ---------------------------------------------------------------------------

export const EXPEDITION = {
  /** Grundtid (sekunder) för en expedition oavsett avstånd. */
  baseDurationSec: 15,
  /** Extra sekunder per 100 längdenheter (tur och retur). */
  secondsPer100Distance: 4,
  /** Mat en arbetare kan bära hem vid full framgång. */
  gatherPerWorker: 4,
  /** Minsta antal arbetare i en expedition. */
  minWorkers: 1,
  /** Max antal samtidiga aktiva expeditioner per koloni. */
  maxActivePerColony: 5,
} as const;

// ---------------------------------------------------------------------------
// Strid & risk
// ---------------------------------------------------------------------------

export const COMBAT = {
  soldierAttack: 10,
  workerAttack: 1,
  /** Hur mycket varje risknivå bidrar till "faran". */
  riskDefenseFactor: 12,
  /** Extra fara per kontrollerande rivaliserande koloni. */
  rivalDefense: 8,
} as const;

/** Beskrivande etiketter för risknivåer (UI). */
export const RISK_LABELS: Record<RiskLevel, string> = {
  0: "Säker",
  1: "Låg risk",
  2: "Medelrisk",
  3: "Hög risk",
  4: "Extrem risk",
};

/**
 * Bassannolikhet att en expedition lyckas vid en given risknivå (utan eskort).
 * Soldateskort höjer chansen, se simuleringen.
 */
export const RISK_BASE_SUCCESS: Record<RiskLevel, number> = {
  0: 0.99,
  1: 0.9,
  2: 0.75,
  3: 0.55,
  4: 0.35,
};

/** Andel av styrkan som riskerar att dö per risknivå vid misslyckande. */
export const RISK_LOSS_RATE: Record<RiskLevel, number> = {
  0: 0.0,
  1: 0.05,
  2: 0.12,
  3: 0.22,
  4: 0.35,
};

// ---------------------------------------------------------------------------
// Ytnoder (regenerering)
// ---------------------------------------------------------------------------

export const SURFACE_NODE = {
  /** Resurs som växer tillbaka per sekund (andel av max). */
  regenPerSec: 0.01,
} as const;
