import Colyseus from "colyseus";
import type { Client } from "colyseus";
import {
  ClientMessage,
  ServerMessage,
  ROOM,
  type ExpeditionResolvedPayload,
} from "shared";
import { verifyToken } from "../auth/auth";
import { getColonyById } from "../services/colony-service";
import {
  ensureSurfaceSeeded,
  getActiveExpeditions,
  getAllSurfaceNodes,
  regenerateNodes,
  resolveDueExpeditions,
  sendExpedition,
} from "../services/surface-service";
import { sendExpeditionSchema } from "../validation";
import { env } from "../env";
import { SurfaceExpeditionSchema, SurfaceNodeSchema, SurfaceState } from "./state";
import { syncMap } from "./sync";

interface SurfaceAuth {
  userId: string;
  colonyId: string;
  colonyName: string;
}

export class SurfaceRoom extends Colyseus.Room<SurfaceState> {
  /** sessionId -> colonyId, för att skicka resultat till rätt spelare. */
  private clientColony = new Map<string, string>();
  private colonyNames = new Map<string, string>();
  private resolving = false;
  private secondsSinceRegen = 0;

  override async onCreate(): Promise<void> {
    this.setState(new SurfaceState());
    this.maxClients = 200;
    this.autoDispose = false; // världen lever även utan anslutna spelare

    await ensureSurfaceSeeded();
    await this.refreshNodes();
    await this.refreshExpeditions();

    this.onMessage(ClientMessage.SEND_EXPEDITION, (client, payload) =>
      this.handleSendExpedition(client, payload),
    );

    this.setSimulationInterval(() => {
      void this.tick();
    }, env.tickRateMs);
  }

  override async onAuth(_client: Client, options: { token?: string; colonyId?: string }): Promise<SurfaceAuth> {
    const payload = options.token ? verifyToken(options.token) : null;
    if (!payload) throw new Error("Ogiltig token.");
    const colony = await getColonyById(options.colonyId ?? "");
    if (!colony || colony.userId !== payload.userId) {
      throw new Error("Du äger inte den här kolonin.");
    }
    return { userId: payload.userId, colonyId: colony.id, colonyName: colony.name };
  }

  override onJoin(client: Client, _options: unknown, auth: SurfaceAuth | undefined): void {
    if (!auth) return;
    this.clientColony.set(client.sessionId, auth.colonyId);
    this.colonyNames.set(auth.colonyId, auth.colonyName);
  }

  override onLeave(client: Client): void {
    this.clientColony.delete(client.sessionId);
  }

  private async handleSendExpedition(client: Client, payload: unknown): Promise<void> {
    const colonyId = this.clientColony.get(client.sessionId);
    if (!colonyId) {
      client.send(ServerMessage.ERROR, { command: ClientMessage.SEND_EXPEDITION, message: "Ej autentiserad." });
      return;
    }
    const parsed = sendExpeditionSchema.safeParse(payload);
    if (!parsed.success) {
      client.send(ServerMessage.ERROR, {
        command: ClientMessage.SEND_EXPEDITION,
        message: "Ogiltiga expeditionsparametrar.",
      });
      return;
    }

    try {
      const res = await sendExpedition(colonyId, parsed.data);
      if (!res.ok) {
        client.send(ServerMessage.ERROR, {
          command: ClientMessage.SEND_EXPEDITION,
          message: res.error ?? "Expeditionen kunde inte skickas.",
        });
        return;
      }
      await this.refreshExpeditions();
      client.send(ServerMessage.COMMAND_OK, { command: ClientMessage.SEND_EXPEDITION });
    } catch (err) {
      console.error("[SurfaceRoom] expeditionsfel:", err);
      client.send(ServerMessage.ERROR, {
        command: ClientMessage.SEND_EXPEDITION,
        message: "Internt serverfel.",
      });
    }
  }

  private async tick(): Promise<void> {
    if (this.resolving) return;
    this.resolving = true;
    try {
      const resolved = await resolveDueExpeditions(new Date());
      if (resolved.length > 0) {
        for (const r of resolved) {
          // Skicka resultat till ägarens anslutna klienter.
          for (const [sessionId, colonyId] of this.clientColony.entries()) {
            if (colonyId !== r.expedition.colonyId) continue;
            const target = this.clients.find((c) => c.sessionId === sessionId);
            target?.send(ServerMessage.EXPEDITION_RESOLVED, {
              expeditionId: r.expedition.id,
              targetSurfaceNodeId: r.nodeId,
              result: r.result,
            } satisfies ExpeditionResolvedPayload);
          }
        }
        await this.refreshExpeditions();
      }

      // Regenerera noder ungefär var femte sekund.
      this.secondsSinceRegen += env.tickRateMs / 1000;
      if (this.secondsSinceRegen >= 5) {
        await regenerateNodes(this.secondsSinceRegen);
        this.secondsSinceRegen = 0;
      }
      await this.refreshNodes();
    } catch (err) {
      console.error("[SurfaceRoom] tick-fel:", err);
    } finally {
      this.resolving = false;
    }
  }

  private async refreshNodes(): Promise<void> {
    const nodes = await getAllSurfaceNodes();
    syncMap(
      this.state.nodes,
      nodes.map((n) => ({
        id: n.id,
        name: n.name,
        x: n.x,
        y: n.y,
        resourceType: n.resourceType,
        resourceAmount: n.resourceAmount,
        maxResourceAmount: n.maxResourceAmount,
        riskLevel: n.riskLevel,
        controlledByColonyId: n.controlledByColonyId ?? "",
      })),
      (n) => {
        const s = new SurfaceNodeSchema();
        s.id = n.id;
        s.name = n.name;
        s.x = n.x;
        s.y = n.y;
        s.resourceType = n.resourceType;
        s.resourceAmount = n.resourceAmount;
        s.maxResourceAmount = n.maxResourceAmount;
        s.riskLevel = n.riskLevel;
        s.controlledByColonyId = n.controlledByColonyId;
        return s;
      },
      (s, n) => {
        s.resourceAmount = n.resourceAmount;
        s.controlledByColonyId = n.controlledByColonyId;
      },
    );
  }

  private async refreshExpeditions(): Promise<void> {
    const expeditions = await getActiveExpeditions();
    syncMap(
      this.state.expeditions,
      expeditions.map((e) => ({
        id: e.id,
        colonyId: e.colonyId,
        targetSurfaceNodeId: e.targetSurfaceNodeId,
        workersSent: e.workersSent,
        soldiersSent: e.soldiersSent,
        startedAt: e.startedAt.getTime(),
        endsAt: e.endsAt.getTime(),
      })),
      (e) => {
        const s = new SurfaceExpeditionSchema();
        s.id = e.id;
        s.colonyId = e.colonyId;
        s.colonyName = this.colonyNames.get(e.colonyId) ?? "";
        s.targetSurfaceNodeId = e.targetSurfaceNodeId;
        s.workersSent = e.workersSent;
        s.soldiersSent = e.soldiersSent;
        s.startedAt = e.startedAt;
        s.endsAt = e.endsAt;
        return s;
      },
    );
  }
}

export const SURFACE_ROOM_NAME = ROOM.SURFACE;
