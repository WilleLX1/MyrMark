import { z } from "zod";
import { BUILDABLE_CHAMBER_TYPES, COLONY_GRID } from "shared";

// --- Auth ---
export const registerSchema = z.object({
  username: z.string().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/, "Endast bokstäver, siffror och _"),
  email: z.string().email(),
  password: z.string().min(6).max(100),
});

export const loginSchema = z.object({
  // Tillåt inloggning med antingen användarnamn eller e-post.
  identifier: z.string().min(3),
  password: z.string().min(1),
});

// --- Colony ---
export const createColonySchema = z.object({
  name: z.string().min(2).max(32),
});

// --- Commands ---
export const buildChamberSchema = z.object({
  type: z.enum(BUILDABLE_CHAMBER_TYPES as [string, ...string[]]),
  x: z.number().int().min(0).max(COLONY_GRID.width - 1),
  y: z.number().int().min(0).max(COLONY_GRID.height - 1),
});

export const digTunnelSchema = z.object({
  fromX: z.number().int().min(0).max(COLONY_GRID.width - 1),
  fromY: z.number().int().min(0).max(COLONY_GRID.height - 1),
  toX: z.number().int().min(0).max(COLONY_GRID.width - 1),
  toY: z.number().int().min(0).max(COLONY_GRID.height - 1),
});

export const sendExpeditionSchema = z.object({
  targetSurfaceNodeId: z.string().min(1),
  workers: z.number().int().min(1).max(1000),
  soldiers: z.number().int().min(0).max(1000),
});

export const setPrioritiesSchema = z.object({
  priorities: z.array(z.string().min(1).max(60)).max(10),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
