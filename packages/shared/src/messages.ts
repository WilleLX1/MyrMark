/**
 * Meddelandeprotokoll mellan klient och server (Colyseus + REST).
 *
 * Live-tillstånd synkas via Colyseus schema; dessa meddelanden används för
 * kommandon (klient → server) och händelser/fel (server → klient).
 */

import type { ChamberType, EventLogDTO, EventType, ExpeditionResult } from "./types";

// ---------------------------------------------------------------------------
// Klient → server (kommandon)
// ---------------------------------------------------------------------------

export const ClientMessage = {
  BUILD_CHAMBER: "BUILD_CHAMBER",
  DIG_TUNNEL: "DIG_TUNNEL",
  SEND_EXPEDITION: "SEND_EXPEDITION",
  SET_PRIORITIES: "SET_PRIORITIES",
} as const;

export type ClientMessageType = (typeof ClientMessage)[keyof typeof ClientMessage];

export interface BuildChamberPayload {
  type: ChamberType;
  x: number;
  y: number;
}

export interface DigTunnelPayload {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface SendExpeditionPayload {
  targetSurfaceNodeId: string;
  workers: number;
  soldiers: number;
}

export interface SetPrioritiesPayload {
  priorities: string[];
}

export interface ClientMessagePayloads {
  [ClientMessage.BUILD_CHAMBER]: BuildChamberPayload;
  [ClientMessage.DIG_TUNNEL]: DigTunnelPayload;
  [ClientMessage.SEND_EXPEDITION]: SendExpeditionPayload;
  [ClientMessage.SET_PRIORITIES]: SetPrioritiesPayload;
}

// ---------------------------------------------------------------------------
// Server → klient (händelser & svar)
// ---------------------------------------------------------------------------

export const ServerMessage = {
  /** Skickas när en spelare ansluter med en sammanfattning av offline-händelser. */
  OFFLINE_REPORT: "OFFLINE_REPORT",
  /** Nya händelser i realtid (födslar, expeditioner osv). */
  EVENTS: "EVENTS",
  /** Ett kommando lyckades. */
  COMMAND_OK: "COMMAND_OK",
  /** Ett kommando misslyckades (valideringsfel m.m.). */
  ERROR: "ERROR",
  /** En expedition har slutförts (för notis/animation). */
  EXPEDITION_RESOLVED: "EXPEDITION_RESOLVED",
} as const;

export type ServerMessageType = (typeof ServerMessage)[keyof typeof ServerMessage];

export interface OfflineReportPayload {
  secondsAway: number;
  events: EventLogDTO[];
}

/** Lättviktig händelse för realtidsbroadcast (utan databas-id). */
export interface NewEventLike {
  type: EventType;
  message: string;
}

export interface EventsPayload {
  events: NewEventLike[];
}

export interface CommandOkPayload {
  command: ClientMessageType;
  message?: string;
}

export interface ErrorPayload {
  command?: ClientMessageType;
  message: string;
}

export interface ExpeditionResolvedPayload {
  expeditionId: string;
  targetSurfaceNodeId: string;
  result: ExpeditionResult;
}

// ---------------------------------------------------------------------------
// Colyseus rumnamn
// ---------------------------------------------------------------------------

export const ROOM = {
  COLONY: "colony",
  SURFACE: "surface",
} as const;
