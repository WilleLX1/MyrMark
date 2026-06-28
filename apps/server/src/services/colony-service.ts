import type { Chamber, Colony } from "@prisma/client";
import {
  ACTIVE_EXPEDITION_STATUSES,
  CHAMBER_SPECS,
  COLONY_GRID,
  COLONY_START,
  OFFLINE_MAX_SECONDS,
  QUEEN_CHAMBER_POSITION,
  type ChamberType,
  type ColonyStateDTO,
} from "shared";
import {
  simulateColony,
  type ChamberSimState,
  type ColonySimState,
  type ColonySimTotals,
} from "simulation";
import { prisma } from "../db";
import {
  toChamberDTO,
  toColonyDTO,
  toExpeditionDTO,
  toTunnelDTO,
} from "../mappers";
import { createEvent, createEvents, type NewEvent } from "./event-service";
import type { BuildChamberPayload, DigTunnelPayload } from "shared";

// ---------------------------------------------------------------------------
// Läsning
// ---------------------------------------------------------------------------

export function getColonyByUserId(userId: string): Promise<Colony | null> {
  return prisma.colony.findUnique({ where: { userId } });
}

export function getColonyById(id: string): Promise<Colony | null> {
  return prisma.colony.findUnique({ where: { id } });
}

export async function getFullColonyState(colonyId: string): Promise<ColonyStateDTO | null> {
  const colony = await prisma.colony.findUnique({
    where: { id: colonyId },
    include: {
      chambers: { orderBy: { createdAt: "asc" } },
      tunnels: { orderBy: { createdAt: "asc" } },
      expeditions: { where: { status: { in: ACTIVE_EXPEDITION_STATUSES } } },
    },
  });
  if (!colony) return null;
  return {
    colony: toColonyDTO(colony),
    chambers: colony.chambers.map(toChamberDTO),
    tunnels: colony.tunnels.map(toTunnelDTO),
    expeditions: colony.expeditions.map(toExpeditionDTO),
  };
}

// ---------------------------------------------------------------------------
// Skapande
// ---------------------------------------------------------------------------

export async function createColony(userId: string, name: string): Promise<Colony> {
  const queenSpec = CHAMBER_SPECS.QUEEN;
  const colony = await prisma.colony.create({
    data: {
      userId,
      name,
      queenHealth: COLONY_START.queenHealth,
      food: COLONY_START.food,
      water: COLONY_START.water,
      workers: COLONY_START.workers,
      soldiers: COLONY_START.soldiers,
      larvae: COLONY_START.larvae,
      lastSimulatedAt: new Date(),
      chambers: {
        create: {
          type: "QUEEN",
          x: QUEEN_CHAMBER_POSITION.x,
          y: QUEEN_CHAMBER_POSITION.y,
          width: queenSpec.width,
          height: queenSpec.height,
          level: 1,
          buildProgress: 100,
        },
      },
    },
  });
  await createEvent(colony.id, {
    type: "COLONY_CREATED",
    message: `Kolonin "${name}" grundades. Drottningen har lagt sina första ägg.`,
  });
  return colony;
}

// ---------------------------------------------------------------------------
// Simulering
// ---------------------------------------------------------------------------

function toSimState(colony: Colony): ColonySimState {
  return {
    food: colony.food,
    water: colony.water,
    workers: colony.workers,
    soldiers: colony.soldiers,
    larvae: colony.larvae,
    queenHealth: colony.queenHealth,
    larvaAccumulator: colony.larvaAccumulator,
    maturationAccumulator: colony.maturationAccumulator,
  };
}

function toChamberSimStates(chambers: Chamber[]): ChamberSimState[] {
  return chambers.map((c) => ({
    id: c.id,
    type: c.type as ChamberType,
    buildProgress: c.buildProgress,
  }));
}

function makeTickEvents(
  totals: ColonySimTotals,
  completedChambers: Chamber[],
): NewEvent[] {
  const events: NewEvent[] = [];
  if (totals.workersMatured > 0) {
    events.push({
      type: "ANTS_BORN",
      message: `${totals.workersMatured} ${totals.workersMatured === 1 ? "larv mognade" : "larver mognade"} till arbetare.`,
      metadata: { count: totals.workersMatured },
    });
  }
  const died = totals.workersDied + totals.soldiersDied + totals.larvaeDied;
  if (died > 0) {
    events.push({
      type: "ANTS_DIED",
      message: `${died} ${died === 1 ? "myra dog" : "myror dog"} av svält.`,
      metadata: {
        workers: totals.workersDied,
        soldiers: totals.soldiersDied,
        larvae: totals.larvaeDied,
      },
    });
  }
  for (const chamber of completedChambers) {
    const spec = CHAMBER_SPECS[chamber.type as ChamberType];
    events.push({
      type: "CHAMBER_COMPLETED",
      message: `${spec.label} blev färdigbyggd.`,
      metadata: { chamberId: chamber.id, type: chamber.type },
    });
  }
  return events;
}

interface SimApplyResult {
  totals: ColonySimTotals;
  completedChamberIds: string[];
  newState: ColonySimState;
  events: NewEvent[];
}

/**
 * Kör ett simuleringssteg och persisterar resultatet atomiskt.
 * Befolknings-/matförändringar skrivs som inkrement så att samtidiga
 * expeditionskrediteringar (från SurfaceRoom) inte går förlorade.
 */
async function runSimulationStep(
  colonyId: string,
  dtSeconds: number,
  offline: boolean,
): Promise<SimApplyResult | null> {
  const colony = await prisma.colony.findUnique({
    where: { id: colonyId },
    include: { chambers: true },
  });
  if (!colony) return null;

  const before = toSimState(colony);
  const result = simulateColony(before, toChamberSimStates(colony.chambers), dtSeconds, { offline });

  const completedChambers = colony.chambers.filter((c) =>
    result.completedChamberIds.includes(c.id),
  );
  const events = makeTickEvents(result.totals, completedChambers);

  await prisma.$transaction(async (tx) => {
    await tx.colony.update({
      where: { id: colonyId },
      data: {
        food: { increment: result.state.food - before.food },
        workers: { increment: result.state.workers - before.workers },
        soldiers: { increment: result.state.soldiers - before.soldiers },
        larvae: { increment: result.state.larvae - before.larvae },
        queenHealth: result.state.queenHealth,
        larvaAccumulator: result.state.larvaAccumulator,
        maturationAccumulator: result.state.maturationAccumulator,
        lastSimulatedAt: new Date(),
      },
    });

    for (const update of result.chamberUpdates) {
      await tx.chamber.update({
        where: { id: update.id },
        data: { buildProgress: update.buildProgress },
      });
    }

    if (events.length > 0) {
      await createEvents(colonyId, events, tx);
    }
  });

  return {
    totals: result.totals,
    completedChamberIds: result.completedChamberIds,
    newState: result.state,
    events,
  };
}

/** Online-tick: simulerar ett litet steg medan spelaren är ansluten. */
export function applyOnlineTick(colonyId: string, dtSeconds: number): Promise<SimApplyResult | null> {
  return runSimulationStep(colonyId, dtSeconds, false);
}

export interface OfflineReport {
  secondsAway: number;
  events: NewEvent[];
}

/**
 * Kör offline-simulering från `lastSimulatedAt` till nu (kapad) och
 * returnerar en sammanfattning. Anropas när spelaren loggar in.
 */
export async function runOfflineSimulation(colonyId: string): Promise<OfflineReport | null> {
  const colony = await prisma.colony.findUnique({ where: { id: colonyId } });
  if (!colony) return null;

  const now = Date.now();
  const elapsed = (now - colony.lastSimulatedAt.getTime()) / 1000;
  const secondsAway = Math.max(0, Math.min(OFFLINE_MAX_SECONDS, elapsed));

  // Korta frånvaron (< 5s) hoppar vi över men uppdaterar tidsstämpeln.
  if (secondsAway < 5) {
    await prisma.colony.update({ where: { id: colonyId }, data: { lastSimulatedAt: new Date() } });
    return { secondsAway: 0, events: [] };
  }

  const result = await runSimulationStep(colonyId, secondsAway, true);
  if (!result) return null;

  // Lägg till en sammanfattande offline-händelse.
  const consumed = Math.round(result.totals.foodConsumed);
  const summaryParts: string[] = [];
  if (result.totals.workersMatured > 0) summaryParts.push(`+${result.totals.workersMatured} arbetare`);
  if (result.totals.larvaeBorn > 0) summaryParts.push(`+${result.totals.larvaeBorn} larver`);
  if (consumed > 0) summaryParts.push(`-${consumed} mat förbrukad`);
  const died = result.totals.workersDied + result.totals.soldiersDied + result.totals.larvaeDied;
  if (died > 0) summaryParts.push(`-${died} myror dog`);

  const summary: NewEvent = {
    type: "OFFLINE_SUMMARY",
    message: `Medan du var borta (${formatDuration(secondsAway)}): ${summaryParts.join(", ") || "lugnt i kolonin"}.`,
    metadata: { secondsAway, totals: result.totals },
  };
  await createEvent(colonyId, summary);

  return { secondsAway, events: [summary, ...result.events] };
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h} h ${m} min`;
  if (m > 0) return `${m} min`;
  return `${Math.round(seconds)} s`;
}

// ---------------------------------------------------------------------------
// Kommandon: bygga & gräva
// ---------------------------------------------------------------------------

export interface CommandResult<T> {
  ok: boolean;
  error?: string;
  data?: T;
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export async function buildChamber(
  colonyId: string,
  payload: BuildChamberPayload,
): Promise<CommandResult<Chamber>> {
  const spec = CHAMBER_SPECS[payload.type];
  if (!spec) return { ok: false, error: "Okänd kammartyp." };

  if (
    payload.x < 0 ||
    payload.y < 0 ||
    payload.x + spec.width > COLONY_GRID.width ||
    payload.y + spec.height > COLONY_GRID.height
  ) {
    return { ok: false, error: "Kammaren hamnar utanför kolonins gränser." };
  }

  try {
    const chamber = await prisma.$transaction(async (tx) => {
      const colony = await tx.colony.findUnique({
        where: { id: colonyId },
        include: { chambers: true },
      });
      if (!colony) throw new CommandError("Kolonin hittades inte.");
      if (colony.food < spec.cost) {
        throw new CommandError(`Inte tillräckligt med mat (kräver ${spec.cost}).`);
      }

      const overlap = colony.chambers.some((c) =>
        rectsOverlap(payload.x, payload.y, spec.width, spec.height, c.x, c.y, c.width, c.height),
      );
      if (overlap) throw new CommandError("Platsen är upptagen av en annan kammare.");

      await tx.colony.update({
        where: { id: colonyId },
        data: { food: { decrement: spec.cost } },
      });

      return tx.chamber.create({
        data: {
          colonyId,
          type: payload.type,
          x: payload.x,
          y: payload.y,
          width: spec.width,
          height: spec.height,
          level: 1,
          buildProgress: spec.buildTimeSec === 0 ? 100 : 0,
        },
      });
    });
    return { ok: true, data: chamber };
  } catch (err) {
    if (err instanceof CommandError) return { ok: false, error: err.message };
    throw err;
  }
}

export async function digTunnel(
  colonyId: string,
  payload: DigTunnelPayload,
): Promise<CommandResult<import("@prisma/client").Tunnel>> {
  const length = Math.hypot(payload.toX - payload.fromX, payload.toY - payload.fromY);
  if (length < 1) return { ok: false, error: "Tunneln är för kort." };
  if (length > 20) return { ok: false, error: "Tunneln är för lång." };

  const colony = await prisma.colony.findUnique({ where: { id: colonyId } });
  if (!colony) return { ok: false, error: "Kolonin hittades inte." };

  const tunnel = await prisma.tunnel.create({
    data: {
      colonyId,
      fromX: payload.fromX,
      fromY: payload.fromY,
      toX: payload.toX,
      toY: payload.toY,
    },
  });
  return { ok: true, data: tunnel };
}

export async function setPriorities(colonyId: string, priorities: string[]): Promise<void> {
  await prisma.colony.update({
    where: { id: colonyId },
    data: { offlinePriorities: priorities },
  });
}

class CommandError extends Error {}
