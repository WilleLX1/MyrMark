import { Schema, MapSchema, defineTypes } from "@colyseus/schema";

// ---------------------------------------------------------------------------
// Underjord (ColonyRoom)
// ---------------------------------------------------------------------------

export class ChamberSchema extends Schema {
  id = "";
  type = "";
  x = 0;
  y = 0;
  width = 0;
  height = 0;
  level = 1;
  buildProgress = 0;
}
defineTypes(ChamberSchema, {
  id: "string",
  type: "string",
  x: "number",
  y: "number",
  width: "number",
  height: "number",
  level: "number",
  buildProgress: "number",
});

export class TunnelSchema extends Schema {
  id = "";
  fromX = 0;
  fromY = 0;
  toX = 0;
  toY = 0;
}
defineTypes(TunnelSchema, {
  id: "string",
  fromX: "number",
  fromY: "number",
  toX: "number",
  toY: "number",
});

export class ColonyExpeditionSchema extends Schema {
  id = "";
  targetSurfaceNodeId = "";
  workersSent = 0;
  soldiersSent = 0;
  status = "";
  startedAt = 0;
  endsAt = 0;
}
defineTypes(ColonyExpeditionSchema, {
  id: "string",
  targetSurfaceNodeId: "string",
  workersSent: "number",
  soldiersSent: "number",
  status: "string",
  startedAt: "number",
  endsAt: "number",
});

export class ColonyState extends Schema {
  id = "";
  name = "";
  queenHealth = 0;
  food = 0;
  water = 0;
  workers = 0;
  soldiers = 0;
  larvae = 0;
  chambers = new MapSchema<ChamberSchema>();
  tunnels = new MapSchema<TunnelSchema>();
  expeditions = new MapSchema<ColonyExpeditionSchema>();
}
defineTypes(ColonyState, {
  id: "string",
  name: "string",
  queenHealth: "number",
  food: "number",
  water: "number",
  workers: "number",
  soldiers: "number",
  larvae: "number",
  chambers: { map: ChamberSchema },
  tunnels: { map: TunnelSchema },
  expeditions: { map: ColonyExpeditionSchema },
});

// ---------------------------------------------------------------------------
// Yta (SurfaceRoom)
// ---------------------------------------------------------------------------

export class SurfaceNodeSchema extends Schema {
  id = "";
  name = "";
  x = 0;
  y = 0;
  resourceType = "";
  resourceAmount = 0;
  maxResourceAmount = 0;
  riskLevel = 0;
  controlledByColonyId = "";
}
defineTypes(SurfaceNodeSchema, {
  id: "string",
  name: "string",
  x: "number",
  y: "number",
  resourceType: "string",
  resourceAmount: "number",
  maxResourceAmount: "number",
  riskLevel: "number",
  controlledByColonyId: "string",
});

export class SurfaceExpeditionSchema extends Schema {
  id = "";
  colonyId = "";
  colonyName = "";
  targetSurfaceNodeId = "";
  workersSent = 0;
  soldiersSent = 0;
  startedAt = 0;
  endsAt = 0;
}
defineTypes(SurfaceExpeditionSchema, {
  id: "string",
  colonyId: "string",
  colonyName: "string",
  targetSurfaceNodeId: "string",
  workersSent: "number",
  soldiersSent: "number",
  startedAt: "number",
  endsAt: "number",
});

export class SurfaceState extends Schema {
  nodes = new MapSchema<SurfaceNodeSchema>();
  expeditions = new MapSchema<SurfaceExpeditionSchema>();
}
defineTypes(SurfaceState, {
  nodes: { map: SurfaceNodeSchema },
  expeditions: { map: SurfaceExpeditionSchema },
});
