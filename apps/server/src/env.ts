import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

// Ladda miljövariabler från monorepots rot-.env (apps/server/src -> rot).
const here = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(here, "../../../.env") });
config(); // även eventuell lokal .env i cwd

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Saknar miljövariabel: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  databaseUrl: required("DATABASE_URL"),
  port: Number(process.env.SERVER_PORT ?? 2567),
  clientUrl: process.env.CLIENT_URL ?? "http://localhost:5173",
  jwtSecret: required("JWT_SECRET", "dev-secret-change-me"),
  tickRateMs: Number(process.env.TICK_RATE_MS ?? 1000),
  offlineSimIntervalMinutes: Number(process.env.OFFLINE_SIMULATION_INTERVAL_MINUTES ?? 5),
};

export const isProduction = env.nodeEnv === "production";
