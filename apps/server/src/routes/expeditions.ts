import { Router } from "express";
import { requireAuth } from "../auth/middleware";
import { prisma } from "../db";
import { getColonyByUserId } from "../services/colony-service";
import { sendExpedition } from "../services/surface-service";
import { sendExpeditionSchema } from "../validation";
import { toExpeditionDTO } from "../mappers";

export const expeditionsRouter = Router();

expeditionsRouter.use(requireAuth);

expeditionsRouter.get("/expeditions", async (req, res) => {
  const colony = await getColonyByUserId(req.user!.userId);
  if (!colony) {
    res.status(404).json({ error: "Ingen koloni." });
    return;
  }
  const expeditions = await prisma.expedition.findMany({
    where: { colonyId: colony.id },
    orderBy: { startedAt: "desc" },
    take: 30,
  });
  res.json({ expeditions: expeditions.map(toExpeditionDTO) });
});

// Skapa en expedition via REST (samma logik som Colyseus-kommandot).
expeditionsRouter.post("/expeditions", async (req, res) => {
  const colony = await getColonyByUserId(req.user!.userId);
  if (!colony) {
    res.status(404).json({ error: "Ingen koloni." });
    return;
  }
  const parsed = sendExpeditionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ogiltiga expeditionsparametrar." });
    return;
  }
  const result = await sendExpedition(colony.id, parsed.data);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.status(201).json({ expedition: toExpeditionDTO(result.data!) });
});
