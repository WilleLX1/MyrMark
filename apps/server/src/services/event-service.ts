import type { Prisma } from "@prisma/client";
import type { EventType } from "shared";
import { prisma } from "../db";

export interface NewEvent {
  type: EventType;
  message: string;
  metadata?: Record<string, unknown>;
}

/** Skapar en händelse i en kolonis eventlogg. */
export async function createEvent(
  colonyId: string,
  event: NewEvent,
  client: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<void> {
  await client.eventLog.create({
    data: {
      colonyId,
      type: event.type,
      message: event.message,
      metadata: (event.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });
}

/** Skapar flera händelser på en gång. */
export async function createEvents(
  colonyId: string,
  events: NewEvent[],
  client: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<void> {
  if (events.length === 0) return;
  await client.eventLog.createMany({
    data: events.map((e) => ({
      colonyId,
      type: e.type,
      message: e.message,
      metadata: (e.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
    })),
  });
}

export async function getUnreadEvents(colonyId: string, limit = 50) {
  return prisma.eventLog.findMany({
    where: { colonyId, readAt: null },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function markEventsRead(colonyId: string, ids?: string[]): Promise<void> {
  await prisma.eventLog.updateMany({
    where: {
      colonyId,
      readAt: null,
      ...(ids && ids.length > 0 ? { id: { in: ids } } : {}),
    },
    data: { readAt: new Date() },
  });
}
