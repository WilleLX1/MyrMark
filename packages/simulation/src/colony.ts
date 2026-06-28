import {
  FOOD_CAPACITY,
  POPULATION,
  CHAMBER_SPECS,
  MAX_QUEEN_HEALTH,
  QUEEN_OFFLINE_HEALTH_FLOOR,
  WORKER_OFFLINE_FLOOR,
  type ChamberType,
} from "shared";
import type {
  ChamberSimState,
  ColonySimOptions,
  ColonySimOutput,
  ColonySimState,
  ColonySimTotals,
  ChamberUpdate,
} from "./types";

/** Hur mycket obetjänad mat (svält) som motsvarar en död myra. */
const FOOD_PER_STARVATION_DEATH = 8;
/** Hur mycket drottningens hälsa sjunker per obetjänad matenhet. */
const QUEEN_STARVE_FACTOR = 0.4;
/** Drottningens återhämtning per sekund när kolonin är välmående. */
const QUEEN_REGEN_PER_SEC = 0.15;

function countCompleted(chambers: ChamberSimState[], type: ChamberType): number {
  return chambers.filter((c) => c.type === type && c.buildProgress >= 100).length;
}

/** Matkapacitet givet antal färdiga matförråd. */
export function foodCapacity(chambers: ChamberSimState[]): number {
  return FOOD_CAPACITY.base + countCompleted(chambers, "FOOD_STORAGE") * FOOD_CAPACITY.perFoodStorage;
}

/** Maximalt antal larver givet antal färdiga barnkammare. */
export function larvaeCapacity(chambers: ChamberSimState[]): number {
  return POPULATION.baseLarvaeCap + countCompleted(chambers, "NURSERY") * POPULATION.larvaeCapPerNursery;
}

function emptyTotals(): ColonySimTotals {
  return {
    foodConsumed: 0,
    larvaeBorn: 0,
    workersMatured: 0,
    workersDied: 0,
    soldiersDied: 0,
    larvaeDied: 0,
    queenHealthLost: 0,
  };
}

/**
 * Simulerar kolonin framåt `dtSeconds` sekunder.
 *
 * Ren funktion — muterar inte indata. Används både för online-ticks (litet dt)
 * och offline-simulering (stort dt, med skyddsgolv).
 */
export function simulateColony(
  input: ColonySimState,
  chambers: ChamberSimState[],
  dtSeconds: number,
  options: ColonySimOptions = {},
): ColonySimOutput {
  const totals = emptyTotals();
  const chamberUpdates: ChamberUpdate[] = [];
  const completedChamberIds: string[] = [];

  // Kopiera tillståndet så indata förblir oförändrat.
  const s: ColonySimState = { ...input };
  const dt = Math.max(0, dtSeconds);
  if (dt === 0) {
    return { state: s, chamberUpdates, completedChamberIds, totals };
  }

  const nurseries = countCompleted(chambers, "NURSERY");
  const cap = foodCapacity(chambers);
  const larvaeCap = larvaeCapacity(chambers);

  // --- 1. Matförbrukning -------------------------------------------------
  const consumption =
    (s.workers * POPULATION.foodPerWorker +
      s.soldiers * POPULATION.foodPerSoldier +
      s.larvae * POPULATION.foodPerLarva +
      POPULATION.foodPerQueen) *
    dt;

  if (s.food >= consumption) {
    s.food -= consumption;
    totals.foodConsumed = consumption;
  } else {
    // Svält: en del av kolonin blir utan mat.
    const unfed = consumption - s.food;
    totals.foodConsumed = s.food;
    s.food = 0;

    let deaths = Math.floor(unfed / FOOD_PER_STARVATION_DEATH);
    // Larver dör först, sedan arbetare, sist soldater.
    const larvaeDeaths = Math.min(s.larvae, deaths);
    s.larvae -= larvaeDeaths;
    totals.larvaeDied += larvaeDeaths;
    deaths -= larvaeDeaths;

    const workerFloor = options.offline ? WORKER_OFFLINE_FLOOR : 0;
    const workerDeaths = Math.min(Math.max(0, s.workers - workerFloor), deaths);
    s.workers -= workerDeaths;
    totals.workersDied += workerDeaths;
    deaths -= workerDeaths;

    const soldierDeaths = Math.min(s.soldiers, deaths);
    s.soldiers -= soldierDeaths;
    totals.soldiersDied += soldierDeaths;

    // Drottningen tar skada av svält.
    const healthLost = unfed * QUEEN_STARVE_FACTOR;
    s.queenHealth -= healthLost;
    totals.queenHealthLost += healthLost;
  }

  // --- 2. Äggläggning (drottningen lägger larver) ------------------------
  if (s.food > POPULATION.larvaeProductionFoodThreshold && s.larvae < larvaeCap) {
    const rate = POPULATION.larvaeProductionPerSec + nurseries * POPULATION.larvaeProductionPerNursery;
    s.larvaAccumulator += rate * dt;
    while (s.larvaAccumulator >= 1 && s.larvae < larvaeCap) {
      s.larvae += 1;
      s.larvaAccumulator -= 1;
      totals.larvaeBorn += 1;
    }
    if (s.larvae >= larvaeCap) s.larvaAccumulator = 0;
  }

  // --- 3. Mognad (larver blir arbetare) ---------------------------------
  if (s.larvae > 0) {
    const rate = POPULATION.larvaMaturationPerSec + nurseries * POPULATION.larvaMaturationPerNursery;
    s.maturationAccumulator += rate * dt;
    while (
      s.maturationAccumulator >= 1 &&
      s.larvae > 0 &&
      s.food >= POPULATION.foodPerMaturation
    ) {
      s.larvae -= 1;
      s.workers += 1;
      s.food -= POPULATION.foodPerMaturation;
      s.maturationAccumulator -= 1;
      totals.workersMatured += 1;
    }
    if (s.larvae === 0) s.maturationAccumulator = 0;
  }

  // --- 4. Byggprogress ---------------------------------------------------
  for (const chamber of chambers) {
    if (chamber.buildProgress >= 100) continue;
    const spec = CHAMBER_SPECS[chamber.type];
    const perSec = spec.buildTimeSec > 0 ? 100 / spec.buildTimeSec : 100;
    const next = Math.min(100, chamber.buildProgress + perSec * dt);
    const completed = next >= 100 && chamber.buildProgress < 100;
    chamberUpdates.push({ id: chamber.id, buildProgress: next, completed });
    if (completed) completedChamberIds.push(chamber.id);
  }

  // --- 5. Drottningens återhämtning -------------------------------------
  if (s.food > POPULATION.larvaeProductionFoodThreshold && s.queenHealth < MAX_QUEEN_HEALTH) {
    s.queenHealth = Math.min(MAX_QUEEN_HEALTH, s.queenHealth + QUEEN_REGEN_PER_SEC * dt);
  }

  // --- 6. Begränsningar & skyddsgolv ------------------------------------
  s.food = Math.min(cap, Math.max(0, s.food));
  s.water = Math.max(0, s.water);
  if (options.offline) {
    s.queenHealth = Math.max(QUEEN_OFFLINE_HEALTH_FLOOR, s.queenHealth);
    s.workers = Math.max(WORKER_OFFLINE_FLOOR, s.workers);
  }
  s.queenHealth = Math.max(0, Math.min(MAX_QUEEN_HEALTH, s.queenHealth));

  return { state: s, chamberUpdates, completedChamberIds, totals };
}
