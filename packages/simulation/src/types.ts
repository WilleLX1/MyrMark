import type { ChamberType } from "shared";

/** En kammares tillstånd som simuleringen behöver. */
export interface ChamberSimState {
  id: string;
  type: ChamberType;
  /** 0..100 där 100 = färdigbyggd. */
  buildProgress: number;
}

/**
 * Kolonins kontinuerliga tillstånd. Mat/vatten/hälsa är flyttal medan
 * antal myror är heltal. Ackumulatorerna håller bråkdelar mellan ticks så
 * att långsam produktion inte tappas bort vid avrundning.
 */
export interface ColonySimState {
  food: number;
  water: number;
  workers: number;
  soldiers: number;
  larvae: number;
  queenHealth: number;
  /** Bråkdels-framsteg mot nästa lagda larv (0..1+). */
  larvaAccumulator: number;
  /** Bråkdels-framsteg mot nästa mognade arbetare (0..1+). */
  maturationAccumulator: number;
}

export interface ColonySimOptions {
  /** Offline-läge tillämpar skyddsgolv (drottning/arbetare kan inte utplånas). */
  offline?: boolean;
}

/** Aggregerade förändringar under ett simuleringssteg. */
export interface ColonySimTotals {
  foodConsumed: number;
  larvaeBorn: number;
  workersMatured: number;
  workersDied: number;
  soldiersDied: number;
  larvaeDied: number;
  queenHealthLost: number;
}

export interface ChamberUpdate {
  id: string;
  buildProgress: number;
  completed: boolean;
}

export interface ColonySimOutput {
  state: ColonySimState;
  chamberUpdates: ChamberUpdate[];
  completedChamberIds: string[];
  totals: ColonySimTotals;
}
