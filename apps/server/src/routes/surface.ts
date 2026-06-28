import { Router } from "express";
import { requireAuth } from "../auth/middleware";
import { prisma } from "../db";
import { getAllSurfaceNodes } from "../services/surface-service";
import { toSurfaceNodeDTO } from "../mappers";

export const surfaceRouter = Router();

surfaceRouter.use(requireAuth);

surfaceRouter.get("/surface", async (_req, res) => {
  const nodes = await getAllSurfaceNodes();
  res.json({ nodes: nodes.map(toSurfaceNodeDTO) });
});

surfaceRouter.get("/surface/:id", async (req, res) => {
  const node = await prisma.surfaceNode.findUnique({ where: { id: req.params.id } });
  if (!node) {
    res.status(404).json({ error: "Noden hittades inte." });
    return;
  }
  res.json({ node: toSurfaceNodeDTO(node) });
});
