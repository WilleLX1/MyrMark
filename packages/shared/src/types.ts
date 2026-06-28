/**
 * Delade domäntyper för Myrmark.
 *
 * Dessa typer beskriver spelets permanenta tillstånd och delas mellan
 * server, simulering och klient. Enums representeras som string-literal
 * unioner + körbara listor så att både validering, UI och Prisma kan
 * använda samma värden.
 */

// ---------------------------------------------------------------------------
// Kammartyper (underjord)
// ---------------------------------------------------------------------------

export const CHAMBER_TYPES = [
  "QUEEN",
  "NURSERY",
  "FOOD_STORAGE",
  "SOLDIER",
  "WORKER",
  "FUNGUS",
  "WATER",
  "WASTE",
  "DEFENSE",
  "VENTILATION",
] as const;

export type ChamberType = (typeof CHAMBER_TYPES)[number];

// ---------------------------------------------------------------------------
// Resurstyper (yta)
// ---------------------------------------------------------------------------

export const RESOURCE_TYPES = [
  "BREAD_CRUMB",
  "SUGAR",
  "SEED",
  "LEAF",
  "DEAD_INSECT",
  "SAP",
  "FUNGUS_MATERIAL",
  "WATER",
] as const;

export type ResourceType = (typeof RESOURCE_TYPES)[number];

// ---------------------------------------------------------------------------
// Expeditionstatus
// ---------------------------------------------------------------------------

export const EXPEDITION_STATUSES = [
  "TRAVELING",
  "GATHERING",
  "RETURNING",
  "COMPLETED",
  "FAILED",
] as const;

export type ExpeditionStatus = (typeof EXPEDITION_STATUSES)[number];

/** Status som räknas som pågående (inte avslutad). */
export const ACTIVE_EXPEDITION_STATUSES: ExpeditionStatus[] = [
  "TRAVELING",
  "GATHERING",
  "RETURNING",
];

// ---------------------------------------------------------------------------
// Eventtyper (eventlogg)
// ---------------------------------------------------------------------------

export const EVENT_TYPES = [
  "COLONY_CREATED",
  "RESOURCE_GAINED",
  "RESOURCE_CONSUMED",
  "ANTS_BORN",
  "ANTS_DIED",
  "CHAMBER_COMPLETED",
  "TUNNEL_DUG",
  "EXPEDITION_SENT",
  "EXPEDITION_COMPLETED",
  "EXPEDITION_FAILED",
  "RIVAL_COLONY_ENCOUNTERED",
  "TERRITORY_LOST",
  "TERRITORY_GAINED",
  "OFFLINE_SUMMARY",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

// ---------------------------------------------------------------------------
// Risknivå (0 = säker, 4 = extrem risk)
// ---------------------------------------------------------------------------

export type RiskLevel = 0 | 1 | 2 | 3 | 4;

// ---------------------------------------------------------------------------
// Data Transfer Objects (serialiserbara JSON-former)
// ---------------------------------------------------------------------------

export interface UserDTO {
  id: string;
  username: string;
  email: string;
  createdAt: string;
}

export interface ColonyDTO {
  id: string;
  userId: string;
  name: string;
  queenHealth: number;
  food: number;
  water: number;
  workers: number;
  soldiers: number;
  larvae: number;
  /** Prioriteringslista som används vid offline-simulering. */
  offlinePriorities: string[];
  createdAt: string;
  updatedAt: string;
  lastSimulatedAt: string;
}

export interface ChamberDTO {
  id: string;
  colonyId: string;
  type: ChamberType;
  x: number;
  y: number;
  width: number;
  height: number;
  level: number;
  /** 0..100 där 100 = färdigbyggd. */
  buildProgress: number;
  createdAt: string;
  updatedAt: string;
}

export interface TunnelDTO {
  id: string;
  colonyId: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  createdAt: string;
}

export interface SurfaceNodeDTO {
  id: string;
  name: string;
  x: number;
  y: number;
  resourceType: ResourceType;
  resourceAmount: number;
  maxResourceAmount: number;
  riskLevel: RiskLevel;
  controlledByColonyId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExpeditionDTO {
  id: string;
  colonyId: string;
  targetSurfaceNodeId: string;
  workersSent: number;
  soldiersSent: number;
  status: ExpeditionStatus;
  startedAt: string;
  endsAt: string;
  /** Fritt JSON-resultat (mat, förluster osv) när expeditionen är klar. */
  result: ExpeditionResult | null;
}

export interface ExpeditionResult {
  success: boolean;
  foodGathered: number;
  workersLost: number;
  soldiersLost: number;
  message: string;
}

export interface EventLogDTO {
  id: string;
  colonyId: string;
  type: EventType;
  message: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  readAt: string | null;
}

// ---------------------------------------------------------------------------
// Sammansatta vyer
// ---------------------------------------------------------------------------

/** Hela kolonins tillstånd som klienten behöver för underjordsvyn. */
export interface ColonyStateDTO {
  colony: ColonyDTO;
  chambers: ChamberDTO[];
  tunnels: TunnelDTO[];
  /** Pågående expeditioner som tillhör kolonin. */
  expeditions: ExpeditionDTO[];
}
