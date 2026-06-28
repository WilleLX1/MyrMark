import { createServer } from "node:http";
import express from "express";
import cors from "cors";
import Colyseus from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { ROOM } from "shared";
import { env } from "./env";
import { prisma } from "./db";
import { apiRouter } from "./routes";
import { ColonyRoom } from "./rooms/colony-room";
import { SurfaceRoom } from "./rooms/surface-room";

async function main(): Promise<void> {
  const app = express();

  app.use(
    cors({
      origin: [env.clientUrl, "http://localhost:5173", "http://127.0.0.1:5173"],
    }),
  );
  app.use(express.json());
  app.use("/api", apiRouter);

  app.get("/", (_req, res) => {
    res.json({ name: "Myrmark", status: "running" });
  });

  const httpServer = createServer(app);
  const gameServer = new Colyseus.Server({
    transport: new WebSocketTransport({ server: httpServer }),
  });

  // Per-koloni-rum (privat underjord) och delad ytkarta.
  gameServer.define(ROOM.COLONY, ColonyRoom).filterBy(["colonyId"]);
  gameServer.define(ROOM.SURFACE, SurfaceRoom);

  await gameServer.listen(env.port);
  console.log(`🐜 Myrmark-server lyssnar på http://localhost:${env.port}`);

  // Starta den alltid-aktiva ytvärlden direkt (så expeditioner löses även
  // när inga spelare är anslutna).
  try {
    await Colyseus.matchMaker.createRoom(ROOM.SURFACE, {});
    console.log("🌍 Ytvärlden (SurfaceRoom) är igång.");
  } catch (err) {
    console.error("Kunde inte starta SurfaceRoom:", err);
  }

  const shutdown = async () => {
    console.log("\nStänger ner...");
    await gameServer.gracefullyShutdown().catch(() => undefined);
    await prisma.$disconnect().catch(() => undefined);
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Serverstart misslyckades:", err);
  process.exit(1);
});
