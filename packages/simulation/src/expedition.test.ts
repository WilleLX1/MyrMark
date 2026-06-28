import { describe, it, expect } from "vitest";
import { EXPEDITION, SURFACE_COLONY_ENTRANCE } from "shared";
import {
  resolveExpedition,
  computeExpeditionDuration,
  successChance,
  distance,
} from "./expedition";
import type { ExpeditionResolveInput } from "./expedition";

const safeInput: ExpeditionResolveInput = {
  workersSent: 20,
  soldiersSent: 5,
  riskLevel: 0,
  nodeResourceAmount: 1000,
  rivalControlled: false,
};

describe("resolveExpedition", () => {
  it("lyckas vid låg risk och bär hem mat", () => {
    const result = resolveExpedition(safeInput, () => 0);
    expect(result.success).toBe(true);
    expect(result.foodGathered).toBeGreaterThan(0);
  });

  it("kan aldrig hämta mer mat än vad noden har", () => {
    const result = resolveExpedition(
      { ...safeInput, nodeResourceAmount: 10, workersSent: 50 },
      () => 0,
    );
    expect(result.foodGathered).toBeLessThanOrEqual(10);
  });

  it("misslyckas och förlorar fler myror vid extrem risk", () => {
    const risky: ExpeditionResolveInput = {
      workersSent: 20,
      soldiersSent: 0,
      riskLevel: 4,
      nodeResourceAmount: 1000,
      rivalControlled: true,
    };
    // rng = 0.99 → över alla rimliga success-chanser → misslyckande.
    const result = resolveExpedition(risky, () => 0.99);
    expect(result.success).toBe(false);
    expect(result.workersLost + result.soldiersLost).toBeGreaterThan(0);
  });

  it("soldater tar förluster före arbetare", () => {
    const result = resolveExpedition(
      { workersSent: 10, soldiersSent: 10, riskLevel: 4, nodeResourceAmount: 100, rivalControlled: true },
      () => 0.99,
    );
    if (result.soldiersLost < 10) {
      // Arbetare dör bara om alla soldater redan fallit.
      expect(result.workersLost).toBe(0);
    }
  });

  it("eskort höjer framgångschansen", () => {
    const base = successChance({ ...safeInput, soldiersSent: 0, riskLevel: 3 });
    const escorted = successChance({ ...safeInput, soldiersSent: 20, riskLevel: 3 });
    expect(escorted).toBeGreaterThan(base);
  });
});

describe("computeExpeditionDuration", () => {
  it("är längre för noder längre bort", () => {
    const near = computeExpeditionDuration(SURFACE_COLONY_ENTRANCE.x + 50, SURFACE_COLONY_ENTRANCE.y);
    const far = computeExpeditionDuration(SURFACE_COLONY_ENTRANCE.x + 800, SURFACE_COLONY_ENTRANCE.y);
    expect(far).toBeGreaterThan(near);
    expect(near).toBeGreaterThanOrEqual(EXPEDITION.baseDurationSec);
  });
});

describe("distance", () => {
  it("räknar euklidiskt avstånd", () => {
    expect(distance(0, 0, 3, 4)).toBe(5);
  });
});
