import { describe, it, expect } from "vitest";
import { QUEEN_OFFLINE_HEALTH_FLOOR, WORKER_OFFLINE_FLOOR } from "shared";
import { simulateColony } from "./colony";
import type { ColonySimState } from "./types";

function state(overrides: Partial<ColonySimState> = {}): ColonySimState {
  return {
    food: 0,
    water: 0,
    workers: 100,
    soldiers: 20,
    larvae: 30,
    queenHealth: 100,
    larvaAccumulator: 0,
    maturationAccumulator: 0,
    ...overrides,
  };
}

describe("offline-simulering", () => {
  it("totalförstör aldrig kolonin (skyddsgolv)", () => {
    // 3 dygns svält utan mat.
    const result = simulateColony(state(), [], 3 * 24 * 60 * 60, { offline: true });
    expect(result.state.queenHealth).toBeGreaterThanOrEqual(QUEEN_OFFLINE_HEALTH_FLOOR);
    expect(result.state.workers).toBeGreaterThanOrEqual(WORKER_OFFLINE_FLOOR);
  });

  it("utan offline-flagga finns inga skyddsgolv", () => {
    const result = simulateColony(state(), [], 10 * 24 * 60 * 60, { offline: false });
    // Online-svält kan i princip nå noll arbetare.
    expect(result.state.workers).toBeLessThan(WORKER_OFFLINE_FLOOR + 1);
  });

  it("producerar och mognar myror över tid när det finns gott om mat", () => {
    const result = simulateColony(
      state({ food: 100000, workers: 10, larvae: 0, soldiers: 0 }),
      [],
      60 * 60, // en timme
      { offline: true },
    );
    expect(result.totals.larvaeBorn).toBeGreaterThan(0);
    expect(result.totals.workersMatured).toBeGreaterThan(0);
    expect(result.state.workers).toBeGreaterThan(10);
  });
});
