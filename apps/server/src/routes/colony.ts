import { Router } from "express";
import { requireAuth } from "../auth/middleware";
import { createColonySchema } from "../validation";
import {
  createColony,
  getColonyByUserId,
  getFullColonyState,
} from "../services/colony-service";

export const colonyRouter = Router();

colonyRouter.use(requireAuth);

// Hämta spelarens koloni (med kammare, tunnlar och aktiva expeditioner).
colonyRouter.get("/colony", async (req, res) => {
  const colony = await getColonyByUserId(req.user!.userId);
  if (!colony) {
    res.status(404).json({ error: "Ingen koloni ännu.", colony: null });
    return;
  }
  const state = await getFullColonyState(colony.id);
  res.json(state);
});

// Skapa en koloni för spelaren (en per konto).
colonyRouter.post("/colony", async (req, res) => {
  const parsed = createColonySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ogiltigt koloninamn (2–32 tecken)." });
    return;
  }

  const existing = await getColonyByUserId(req.user!.userId);
  if (existing) {
    res.status(409).json({ error: "Du har redan en koloni." });
    return;
  }

  const colony = await createColony(req.user!.userId, parsed.data.name);
  const state = await getFullColonyState(colony.id);
  res.status(201).json(state);
});
