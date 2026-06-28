import { describe, it, expect } from "vitest";
import { POPULATION, CHAMBER_SPECS } from "shared";
import { simulateColony, foodCapacity, larvaeCapacity } from "./colony";
import type { ChamberSimState, ColonySimState } from "./types";

function baseState(overrides: Partial<ColonySimState> = {}): ColonySimState {
  return {
    food: 100,
    water: 50,
    workers: 10,
    soldiers: 2,
    larvae: 0,
    queenHealth: 100,
    larvaAccumulator: 0,
    maturationAccumulator: 0,
    ...overrides,
  };
}

describe("simulateColony – matförbrukning", () => {
  it("förbrukar mat baserat på befolkning", () => {
    const start = baseState({ food: 100, larvae: 0 });
    const { state, totals } = simulateColony(start, [], 10);
    const expected =
      (10 * POPULATION.foodPerWorker + 2 * POPULATION.foodPerSoldier + POPULATION.foodPerQueen) * 10;
    expect(totals.foodConsumed).toBeCloseTo(expected, 5);
    expect(state.food).toBeCloseTo(100 - expected, 5);
  });

  it("muterar inte indata", () => {
    const start = baseState();
    const before = { ...start };
    simulateColony(start, [], 5);
    expect(start).toEqual(before);
  });
});

describe("simulateColony – mognad", () => {
  it("låter larver mogna till arbetare och förbrukar mat per mognad", () => {
    const start = baseState({ larvae: 5, food: 200, maturationAccumulator: 0.99 });
    const { state, totals } = simulateColony(start, [], 1);
    expect(totals.workersMatured).toBeGreaterThanOrEqual(1);
    expect(state.workers).toBe(10 + totals.workersMatured);
    expect(state.larvae).toBe(5 - totals.workersMatured);
  });

  it("mognar inte utan tillräcklig mat", () => {
    const start = baseState({ larvae: 5, food: POPULATION.foodPerMaturation - 1, maturationAccumulator: 5 });
    const { totals } = simulateColony(start, [], 1);
    expect(totals.workersMatured).toBe(0);
  });
});

describe("simulateColony – byggprogress", () => {
  it("ökar byggprogress och markerar färdig kammare", () => {
    const chamber: ChamberSimState = { id: "c1", type: "FOOD_STORAGE", buildProgress: 0 };
    const spec = CHAMBER_SPECS.FOOD_STORAGE;
    const { chamberUpdates, completedChamberIds } = simulateColony(baseState(), [chamber], spec.buildTimeSec);
    expect(chamberUpdates[0].buildProgress).toBe(100);
    expect(chamberUpdates[0].completed).toBe(true);
    expect(completedChamberIds).toContain("c1");
  });

  it("delvis byggprogress avslutar inte kammaren", () => {
    const chamber: ChamberSimState = { id: "c1", type: "FOOD_STORAGE", buildProgress: 0 };
    const { chamberUpdates } = simulateColony(baseState(), [chamber], 1);
    expect(chamberUpdates[0].completed).toBe(false);
    expect(chamberUpdates[0].buildProgress).toBeGreaterThan(0);
    expect(chamberUpdates[0].buildProgress).toBeLessThan(100);
  });
});

describe("simulateColony – svält", () => {
  it("dödar myror och skadar drottningen när maten tar slut", () => {
    const start = baseState({ food: 0, workers: 50, larvae: 10, soldiers: 5 });
    const { state, totals } = simulateColony(start, [], 60);
    expect(totals.larvaeDied + totals.workersDied + totals.soldiersDied).toBeGreaterThan(0);
    expect(state.queenHealth).toBeLessThan(100);
    // Larver dör före arbetare.
    expect(totals.larvaeDied).toBeGreaterThan(0);
  });
});

describe("kapacitetshjälpare", () => {
  it("ökar matkapacitet per färdigt matförråd", () => {
    const chambers: ChamberSimState[] = [
      { id: "a", type: "FOOD_STORAGE", buildProgress: 100 },
      { id: "b", type: "FOOD_STORAGE", buildProgress: 50 },
    ];
    expect(foodCapacity(chambers)).toBeGreaterThan(foodCapacity([]));
  });

  it("ökar larvkapacitet per färdig barnkammare", () => {
    const chambers: ChamberSimState[] = [{ id: "n", type: "NURSERY", buildProgress: 100 }];
    expect(larvaeCapacity(chambers)).toBeGreaterThan(larvaeCapacity([]));
  });
});
