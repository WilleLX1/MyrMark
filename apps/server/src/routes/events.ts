import { Router } from "express";
import { requireAuth } from "../auth/middleware";
import { prisma } from "../db";
import { getColonyByUserId } from "../services/colony-service";
import { markEventsRead } from "../services/event-service";
import { toEventLogDTO } from "../mappers";

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

eventsRouter.get("/events", async (req, res) => {
  const colony = await getColonyByUserId(req.user!.userId);
  if (!colony) {
    res.status(404).json({ error: "Ingen koloni." });
    return;
  }
  const limit = Math.min(100, Number(req.query.limit ?? 50));
  const events = await prisma.eventLog.findMany({
    where: { colonyId: colony.id },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  res.json({ events: events.map(toEventLogDTO) });
});

eventsRouter.post("/events/read", async (req, res) => {
  const colony = await getColonyByUserId(req.user!.userId);
  if (!colony) {
    res.status(404).json({ error: "Ingen koloni." });
    return;
  }
  const ids = Array.isArray(req.body?.ids) ? (req.body.ids as string[]) : undefined;
  await markEventsRead(colony.id, ids);
  res.json({ ok: true });
});
