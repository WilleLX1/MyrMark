import { Router } from "express";
import { authRouter } from "./auth";
import { colonyRouter } from "./colony";
import { eventsRouter } from "./events";
import { surfaceRouter } from "./surface";
import { expeditionsRouter } from "./expeditions";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({ ok: true, service: "myrmark-server" });
});

apiRouter.use(authRouter);
apiRouter.use(colonyRouter);
apiRouter.use(eventsRouter);
apiRouter.use(surfaceRouter);
apiRouter.use(expeditionsRouter);
