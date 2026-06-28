import Colyseus from "colyseus";
import type { Client } from "colyseus";
import {
  ClientMessage,
  ServerMessage,
  ROOM,
  type ColonyStateDTO,
  type EventLogDTO,
  type NewEventLike,
} from "shared";
import { verifyToken } from "../auth/auth";
import {
  applyOnlineTick,
  buildChamber,
  digTunnel,
  getColonyById,
  getFullColonyState,
  runOfflineSimulation,
  setPriorities,
} from "../services/colony-service";
import { getUnreadEvents, markEventsRead } from "../services/event-service";
import { toEventLogDTO } from "../mappers";
import {
  buildChamberSchema,
  digTunnelSchema,
  setPrioritiesSchema,
} from "../validation";
import { env } from "../env";
import {
  ChamberSchema,
  ColonyExpeditionSchema,
  ColonyState,
  TunnelSchema,
} from "./state";
import { syncMap } from "./sync";

interface ColonyAuth {
  userId: string;
  colonyId: string;
}

export class ColonyRoom extends Colyseus.Room<ColonyState> {
  private colonyId = "";
  private simulating = false;

  override async onCreate(options: { colonyId?: string }): Promise<void> {
    this.colonyId = options.colonyId ?? "";
    this.setState(new ColonyState());
    this.maxClients = 4; // tillåt flera flikar för samma spelare
    this.autoDispose = true;

    // Offline-simulering körs en gång när rummet skapas (spelaren loggar in).
    if (this.colonyId) {
      await runOfflineSimulation(this.colonyId).catch((err) =>
        console.error("[ColonyRoom] offline-sim fel:", err),
      );
      await this.refreshState();
    }

    this.onMessage(ClientMessage.BUILD_CHAMBER, (client, payload) =>
      this.handleCommand(client, ClientMessage.BUILD_CHAMBER, payload),
    );
    this.onMessage(ClientMessage.DIG_TUNNEL, (client, payload) =>
      this.handleCommand(client, ClientMessage.DIG_TUNNEL, payload),
    );
    this.onMessage(ClientMessage.SET_PRIORITIES, (client, payload) =>
      this.handleCommand(client, ClientMessage.SET_PRIORITIES, payload),
    );

    this.setSimulationInterval(() => {
      void this.tick();
    }, env.tickRateMs);
  }

  override async onAuth(_client: Client, options: { token?: string; colonyId?: string }): Promise<ColonyAuth> {
    const payload = options.token ? verifyToken(options.token) : null;
    if (!payload) throw new Error("Ogiltig token.");
    const colony = await getColonyById(options.colonyId ?? "");
    if (!colony || colony.userId !== payload.userId) {
      throw new Error("Du äger inte den här kolonin.");
    }
    return { userId: payload.userId, colonyId: colony.id };
  }

  override async onJoin(client: Client, _options: unknown, auth: ColonyAuth | undefined): Promise<void> {
    if (!auth) return;
    this.colonyId = auth.colonyId;
    // Skicka offline-rapport (olästa händelser) till den anslutande spelaren.
    const unread = await getUnreadEvents(this.colonyId);
    if (unread.length > 0) {
      const events: EventLogDTO[] = unread.map(toEventLogDTO);
      client.send(ServerMessage.OFFLINE_REPORT, { secondsAway: 0, events });
      await markEventsRead(this.colonyId);
    }
  }

  private async handleCommand(client: Client, command: string, payload: unknown): Promise<void> {
    try {
      if (command === ClientMessage.BUILD_CHAMBER) {
        const parsed = buildChamberSchema.safeParse(payload);
        if (!parsed.success) return this.fail(client, command, "Ogiltiga byggparametrar.");
        const res = await buildChamber(this.colonyId, parsed.data as never);
        if (!res.ok) return this.fail(client, command, res.error ?? "Bygget misslyckades.");
      } else if (command === ClientMessage.DIG_TUNNEL) {
        const parsed = digTunnelSchema.safeParse(payload);
        if (!parsed.success) return this.fail(client, command, "Ogiltiga tunnelparametrar.");
        const res = await digTunnel(this.colonyId, parsed.data);
        if (!res.ok) return this.fail(client, command, res.error ?? "Grävningen misslyckades.");
      } else if (command === ClientMessage.SET_PRIORITIES) {
        const parsed = setPrioritiesSchema.safeParse(payload);
        if (!parsed.success) return this.fail(client, command, "Ogiltiga prioriteringar.");
        await setPriorities(this.colonyId, parsed.data.priorities);
      } else {
        return this.fail(client, command, "Okänt kommando.");
      }

      await this.refreshState();
      client.send(ServerMessage.COMMAND_OK, { command });
    } catch (err) {
      console.error("[ColonyRoom] kommandofel:", err);
      this.fail(client, command, "Internt serverfel.");
    }
  }

  private fail(client: Client, command: string, message: string): void {
    client.send(ServerMessage.ERROR, { command, message });
  }

  private async tick(): Promise<void> {
    if (this.simulating || !this.colonyId) return;
    this.simulating = true;
    try {
      const result = await applyOnlineTick(this.colonyId, env.tickRateMs / 1000);
      await this.refreshState();
      if (result && result.events.length > 0) {
        this.broadcast(ServerMessage.EVENTS, {
          events: result.events.map((e): NewEventLike => ({ type: e.type, message: e.message })),
        });
      }
    } catch (err) {
      console.error("[ColonyRoom] tick-fel:", err);
    } finally {
      this.simulating = false;
    }
  }

  private async refreshState(): Promise<void> {
    const dto = await getFullColonyState(this.colonyId);
    if (!dto) return;
    this.applyState(dto);
  }

  private applyState(dto: ColonyStateDTO): void {
    const s = this.state;
    s.id = dto.colony.id;
    s.name = dto.colony.name;
    s.queenHealth = dto.colony.queenHealth;
    s.food = dto.colony.food;
    s.water = dto.colony.water;
    s.workers = dto.colony.workers;
    s.soldiers = dto.colony.soldiers;
    s.larvae = dto.colony.larvae;

    syncMap(s.chambers, dto.chambers, (c) => {
      const schema = new ChamberSchema();
      schema.id = c.id;
      schema.type = c.type;
      schema.x = c.x;
      schema.y = c.y;
      schema.width = c.width;
      schema.height = c.height;
      schema.level = c.level;
      schema.buildProgress = c.buildProgress;
      return schema;
    }, (schema, c) => {
      schema.buildProgress = c.buildProgress;
      schema.level = c.level;
    });

    syncMap(s.tunnels, dto.tunnels, (t) => {
      const schema = new TunnelSchema();
      schema.id = t.id;
      schema.fromX = t.fromX;
      schema.fromY = t.fromY;
      schema.toX = t.toX;
      schema.toY = t.toY;
      return schema;
    });

    syncMap(s.expeditions, dto.expeditions, (e) => {
      const schema = new ColonyExpeditionSchema();
      schema.id = e.id;
      schema.targetSurfaceNodeId = e.targetSurfaceNodeId;
      schema.workersSent = e.workersSent;
      schema.soldiersSent = e.soldiersSent;
      schema.status = e.status;
      schema.startedAt = new Date(e.startedAt).getTime();
      schema.endsAt = new Date(e.endsAt).getTime();
      return schema;
    }, (schema, e) => {
      schema.status = e.status;
    });
  }
}

export const COLONY_ROOM_NAME = ROOM.COLONY;
