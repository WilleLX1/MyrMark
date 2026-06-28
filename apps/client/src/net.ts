import { Client, Room } from "colyseus.js";
import {
  ROOM,
  ServerMessage,
  ClientMessage,
  type BuildChamberPayload,
  type DigTunnelPayload,
  type SendExpeditionPayload,
  type SetPrioritiesPayload,
} from "shared";
import { config } from "./config";
import { session } from "./session";

type Listener = (payload: unknown) => void;

/** Liten typlös händelsebuss som kopplar nätverket till UI och spelscener. */
class EventBus {
  private listeners = new Map<string, Set<Listener>>();

  on(event: string, listener: Listener): () => void {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(listener);
    return () => this.off(event, listener);
  }

  off(event: string, listener: Listener): void {
    this.listeners.get(event)?.delete(listener);
  }

  emit(event: string, payload: unknown): void {
    this.listeners.get(event)?.forEach((l) => l(payload));
  }
}

export const bus = new EventBus();

export const net = {
  colony: null as Room | null,
  surface: null as Room | null,
};

export async function connectRooms(colonyId: string): Promise<void> {
  const client = new Client(config.wsUrl);

  const colony = await client.joinOrCreate(ROOM.COLONY, { token: session.token, colonyId });
  const surface = await client.joinOrCreate(ROOM.SURFACE, { token: session.token, colonyId });
  net.colony = colony;
  net.surface = surface;

  colony.onStateChange(() => bus.emit("colonyState", colony.state));
  surface.onStateChange(() => bus.emit("surfaceState", surface.state));

  colony.onMessage(ServerMessage.OFFLINE_REPORT, (p) => bus.emit("offlineReport", p));
  colony.onMessage(ServerMessage.EVENTS, (p) => bus.emit("events", p));
  colony.onMessage(ServerMessage.ERROR, (p) => bus.emit("error", p));
  colony.onMessage(ServerMessage.COMMAND_OK, (p) => bus.emit("commandOk", p));

  surface.onMessage(ServerMessage.ERROR, (p) => bus.emit("error", p));
  surface.onMessage(ServerMessage.COMMAND_OK, (p) => bus.emit("commandOk", p));
  surface.onMessage(ServerMessage.EXPEDITION_RESOLVED, (p) => bus.emit("expeditionResolved", p));

  // Emittera initialt tillstånd direkt om det redan finns.
  bus.emit("colonyState", colony.state);
  bus.emit("surfaceState", surface.state);
}

export function buildChamber(payload: BuildChamberPayload): void {
  net.colony?.send(ClientMessage.BUILD_CHAMBER, payload);
}

export function digTunnel(payload: DigTunnelPayload): void {
  net.colony?.send(ClientMessage.DIG_TUNNEL, payload);
}

export function setPriorities(payload: SetPrioritiesPayload): void {
  net.colony?.send(ClientMessage.SET_PRIORITIES, payload);
}

export function sendExpedition(payload: SendExpeditionPayload): void {
  net.surface?.send(ClientMessage.SEND_EXPEDITION, payload);
}
