import type { Expedition, SurfaceNode } from "@prisma/client";
import {
  ACTIVE_EXPEDITION_STATUSES,
  EXPEDITION,
  SURFACE_NODE,
  type ResourceType,
  type RiskLevel,
  type SendExpeditionPayload,
} from "shared";
import { computeExpeditionDuration, resolveExpedition } from "simulation";
import { prisma } from "../db";
import { createEvent } from "./event-service";
import type { CommandResult } from "./colony-service";

// ---------------------------------------------------------------------------
// Seed av ytkartan
// ---------------------------------------------------------------------------

interface SeedNode {
  name: string;
  x: number;
  y: number;
  resourceType: ResourceType;
  amount: number;
  risk: RiskLevel;
}

const SEED_NODES: SeedNode[] = [
  { name: "Brödsmula vid stigen", x: 700, y: 520, resourceType: "BREAD_CRUMB", amount: 60, risk: 1 },
  { name: "Sockerkorn", x: 920, y: 560, resourceType: "SUGAR", amount: 80, risk: 1 },
  { name: "Fröhög", x: 640, y: 700, resourceType: "SEED", amount: 120, risk: 2 },
  { name: "Saftigt löv", x: 980, y: 720, resourceType: "LEAF", amount: 100, risk: 1 },
  { name: "Övergiven picknick", x: 500, y: 430, resourceType: "BREAD_CRUMB", amount: 200, risk: 2 },
  { name: "Klibbig växtsaft", x: 1120, y: 480, resourceType: "SAP", amount: 150, risk: 2 },
  { name: "Död fluga", x: 1180, y: 760, resourceType: "DEAD_INSECT", amount: 180, risk: 3 },
  { name: "Svampfläck", x: 420, y: 640, resourceType: "FUNGUS_MATERIAL", amount: 140, risk: 2 },
  { name: "Vattenpöl", x: 800, y: 360, resourceType: "WATER", amount: 220, risk: 1 },
  { name: "Död skalbagge", x: 320, y: 820, resourceType: "DEAD_INSECT", amount: 260, risk: 3 },
  { name: "Frön nära myrlejon", x: 1280, y: 600, resourceType: "SEED", amount: 200, risk: 3 },
  { name: "Honungsdroppe", x: 1080, y: 280, resourceType: "SUGAR", amount: 240, risk: 3 },
  { name: "Insektsbo nära spindel", x: 1380, y: 880, resourceType: "DEAD_INSECT", amount: 360, risk: 4 },
  { name: "Bär i farozonen", x: 260, y: 320, resourceType: "SAP", amount: 320, risk: 4 },
];

export async function ensureSurfaceSeeded(): Promise<void> {
  const count = await prisma.surfaceNode.count();
  if (count > 0) return;
  await prisma.surfaceNode.createMany({
    data: SEED_NODES.map((n) => ({
      name: n.name,
      x: n.x,
      y: n.y,
      resourceType: n.resourceType,
      resourceAmount: n.amount,
      maxResourceAmount: n.amount,
      riskLevel: n.risk,
    })),
  });
}

export function getAllSurfaceNodes(): Promise<SurfaceNode[]> {
  return prisma.surfaceNode.findMany({ orderBy: { createdAt: "asc" } });
}

export function getActiveExpeditions(): Promise<Expedition[]> {
  return prisma.expedition.findMany({ where: { status: { in: ACTIVE_EXPEDITION_STATUSES } } });
}

// ---------------------------------------------------------------------------
// Skicka expedition
// ---------------------------------------------------------------------------

export async function sendExpedition(
  colonyId: string,
  payload: SendExpeditionPayload,
): Promise<CommandResult<Expedition>> {
  if (payload.workers < EXPEDITION.minWorkers) {
    return { ok: false, error: `En expedition kräver minst ${EXPEDITION.minWorkers} arbetare.` };
  }

  const node = await prisma.surfaceNode.findUnique({ where: { id: payload.targetSurfaceNodeId } });
  if (!node) return { ok: false, error: "Målnoden finns inte." };
  if (node.resourceAmount <= 0) return { ok: false, error: "Noden är tömd på resurser." };

  try {
    const expedition = await prisma.$transaction(async (tx) => {
      const colony = await tx.colony.findUnique({ where: { id: colonyId } });
      if (!colony) throw new SurfaceError("Kolonin hittades inte.");

      const active = await tx.expedition.count({
        where: { colonyId, status: { in: ACTIVE_EXPEDITION_STATUSES } },
      });
      if (active >= EXPEDITION.maxActivePerColony) {
        throw new SurfaceError(`Max ${EXPEDITION.maxActivePerColony} aktiva expeditioner åt gången.`);
      }
      if (colony.workers < payload.workers) {
        throw new SurfaceError(`Du har bara ${colony.workers} lediga arbetare.`);
      }
      if (colony.soldiers < payload.soldiers) {
        throw new SurfaceError(`Du har bara ${colony.soldiers} lediga soldater.`);
      }

      // Reservera myrorna (de är nu på ytan).
      await tx.colony.update({
        where: { id: colonyId },
        data: {
          workers: { decrement: payload.workers },
          soldiers: { decrement: payload.soldiers },
        },
      });

      const durationSec = computeExpeditionDuration(node.x, node.y);
      const endsAt = new Date(Date.now() + durationSec * 1000);

      const created = await tx.expedition.create({
        data: {
          colonyId,
          targetSurfaceNodeId: node.id,
          workersSent: payload.workers,
          soldiersSent: payload.soldiers,
          status: "TRAVELING",
          endsAt,
        },
      });

      await createEvent(
        colonyId,
        {
          type: "EXPEDITION_SENT",
          message: `Skickade ${payload.workers} arbetare och ${payload.soldiers} soldater till ${node.name}.`,
          metadata: { expeditionId: created.id, nodeId: node.id },
        },
        tx,
      );

      return created;
    });
    return { ok: true, data: expedition };
  } catch (err) {
    if (err instanceof SurfaceError) return { ok: false, error: err.message };
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Lös expeditioner som är klara
// ---------------------------------------------------------------------------

export interface ResolvedExpedition {
  expedition: Expedition;
  nodeId: string;
  result: import("shared").ExpeditionResult;
}

/**
 * Löser alla aktiva expeditioner vars sluttid har passerat. Körs av den
 * alltid-aktiva SurfaceRoom, även för offline-spelare.
 */
export async function resolveDueExpeditions(now: Date = new Date()): Promise<ResolvedExpedition[]> {
  const due = await prisma.expedition.findMany({
    where: { status: { in: ACTIVE_EXPEDITION_STATUSES }, endsAt: { lte: now } },
    include: { target: true },
  });

  const resolved: ResolvedExpedition[] = [];

  for (const exp of due) {
    const node = exp.target;
    const rivalControlled =
      node.controlledByColonyId != null && node.controlledByColonyId !== exp.colonyId;

    const result = resolveExpedition(
      {
        workersSent: exp.workersSent,
        soldiersSent: exp.soldiersSent,
        riskLevel: node.riskLevel as RiskLevel,
        nodeResourceAmount: node.resourceAmount,
        rivalControlled,
      },
      Math.random,
    );

    const survivingWorkers = exp.workersSent - result.workersLost;
    const survivingSoldiers = exp.soldiersSent - result.soldiersLost;
    const previousOwner = node.controlledByColonyId;

    await prisma.$transaction(async (tx) => {
      // Markera expeditionen klar.
      await tx.expedition.update({
        where: { id: exp.id },
        data: { status: result.success ? "COMPLETED" : "FAILED", result: result as object },
      });

      // Kreditera kolonin (atomiska inkrement så inget tappas mot online-ticken).
      await tx.colony.update({
        where: { id: exp.colonyId },
        data: {
          food: { increment: result.foodGathered },
          workers: { increment: survivingWorkers },
          soldiers: { increment: survivingSoldiers },
        },
      });

      // Töm noden och uppdatera kontroll.
      const nodeData: Record<string, unknown> = {
        resourceAmount: { decrement: Math.min(result.foodGathered, node.resourceAmount) },
      };
      if (result.success) {
        nodeData.controlledByColonyId = exp.colonyId;
      }
      await tx.surfaceNode.update({ where: { id: node.id }, data: nodeData });

      // Eventlogg för expeditionen.
      await createEvent(
        exp.colonyId,
        {
          type: result.success ? "EXPEDITION_COMPLETED" : "EXPEDITION_FAILED",
          message: `${node.name}: ${result.message}`,
          metadata: { expeditionId: exp.id, nodeId: node.id, result },
        },
        tx,
      );

      // Territoriella händelser.
      if (result.success && previousOwner && previousOwner !== exp.colonyId) {
        await createEvent(
          exp.colonyId,
          { type: "TERRITORY_GAINED", message: `Du tog kontroll över ${node.name} från en rival.` },
          tx,
        );
        await createEvent(
          previousOwner,
          { type: "TERRITORY_LOST", message: `En rival tog kontroll över ${node.name}.` },
          tx,
        );
      }
    });

    resolved.push({ expedition: exp, nodeId: node.id, result });
  }

  return resolved;
}

/** Långsam regenerering av ytnodernas resurser. */
export async function regenerateNodes(dtSeconds: number): Promise<void> {
  const nodes = await prisma.surfaceNode.findMany();
  for (const node of nodes) {
    if (node.resourceAmount >= node.maxResourceAmount) continue;
    const regen = node.maxResourceAmount * SURFACE_NODE.regenPerSec * dtSeconds;
    const next = Math.min(node.maxResourceAmount, node.resourceAmount + regen);
    await prisma.surfaceNode.update({ where: { id: node.id }, data: { resourceAmount: next } });
  }
}

class SurfaceError extends Error {}
