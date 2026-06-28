import type {
  Chamber,
  Colony,
  EventLog,
  Expedition,
  SurfaceNode,
  Tunnel,
  User,
} from "@prisma/client";
import type {
  ChamberDTO,
  ChamberType,
  ColonyDTO,
  EventLogDTO,
  EventType,
  ExpeditionDTO,
  ExpeditionResult,
  ExpeditionStatus,
  ResourceType,
  RiskLevel,
  SurfaceNodeDTO,
  TunnelDTO,
  UserDTO,
} from "shared";

const iso = (d: Date): string => d.toISOString();

export function toUserDTO(u: User): UserDTO {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    createdAt: iso(u.createdAt),
  };
}

export function toColonyDTO(c: Colony): ColonyDTO {
  return {
    id: c.id,
    userId: c.userId,
    name: c.name,
    queenHealth: round(c.queenHealth),
    food: round(c.food),
    water: round(c.water),
    workers: c.workers,
    soldiers: c.soldiers,
    larvae: c.larvae,
    offlinePriorities: Array.isArray(c.offlinePriorities) ? (c.offlinePriorities as string[]) : [],
    createdAt: iso(c.createdAt),
    updatedAt: iso(c.updatedAt),
    lastSimulatedAt: iso(c.lastSimulatedAt),
  };
}

export function toChamberDTO(c: Chamber): ChamberDTO {
  return {
    id: c.id,
    colonyId: c.colonyId,
    type: c.type as ChamberType,
    x: c.x,
    y: c.y,
    width: c.width,
    height: c.height,
    level: c.level,
    buildProgress: round(c.buildProgress),
    createdAt: iso(c.createdAt),
    updatedAt: iso(c.updatedAt),
  };
}

export function toTunnelDTO(t: Tunnel): TunnelDTO {
  return {
    id: t.id,
    colonyId: t.colonyId,
    fromX: t.fromX,
    fromY: t.fromY,
    toX: t.toX,
    toY: t.toY,
    createdAt: iso(t.createdAt),
  };
}

export function toSurfaceNodeDTO(n: SurfaceNode): SurfaceNodeDTO {
  return {
    id: n.id,
    name: n.name,
    x: n.x,
    y: n.y,
    resourceType: n.resourceType as ResourceType,
    resourceAmount: round(n.resourceAmount),
    maxResourceAmount: round(n.maxResourceAmount),
    riskLevel: n.riskLevel as RiskLevel,
    controlledByColonyId: n.controlledByColonyId,
    createdAt: iso(n.createdAt),
    updatedAt: iso(n.updatedAt),
  };
}

export function toExpeditionDTO(e: Expedition): ExpeditionDTO {
  return {
    id: e.id,
    colonyId: e.colonyId,
    targetSurfaceNodeId: e.targetSurfaceNodeId,
    workersSent: e.workersSent,
    soldiersSent: e.soldiersSent,
    status: e.status as ExpeditionStatus,
    startedAt: iso(e.startedAt),
    endsAt: iso(e.endsAt),
    result: (e.result as ExpeditionResult | null) ?? null,
  };
}

export function toEventLogDTO(e: EventLog): EventLogDTO {
  return {
    id: e.id,
    colonyId: e.colonyId,
    type: e.type as EventType,
    message: e.message,
    metadata: (e.metadata as Record<string, unknown> | null) ?? null,
    createdAt: iso(e.createdAt),
    readAt: e.readAt ? iso(e.readAt) : null,
  };
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
