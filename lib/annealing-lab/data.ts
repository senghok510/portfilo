// Types for results.json, which is written by scripts/annealing-lab/run.py.
//
// Nothing in the post quotes a number that is not in this file. If the script
// is re-run with different settings the figures and the prose follow, because
// they all read these fields rather than repeating the numbers by hand.

import raw from "./results.json";

export type Config = {
  n: number;
  instances: number;
  seeds: number;
  steps: number;
  target: number;
  moveSet: string;
  runtimeSeconds: number;
};

/** One method measured against a provably optimal tour. */
export type ExactRow = {
  id: string;
  label: string;
  runs: number;
  hits: number;
  hitRate: number;
  /** Wilson 95% interval on the hit rate. */
  hitLo: number;
  hitHi: number;
  /** Percent above the optimal tour length. */
  meanGap: number;
  medianGap: number;
  worstGap: number;
  perInstanceHitRate: number[];
};

export type BudgetRow = {
  steps: number;
  hill: number;
  restart: number;
  geometric: number;
};

export type TemperatureRow = {
  /** The initial uphill-acceptance rate the starting temperature was set to hit. */
  target: number;
  T0: number;
  hitRate: number;
  hitLo: number;
  hitHi: number;
  runs: number;
};

export type BigMethod = {
  id: string;
  label: string;
  lengths: number[];
  mean: number;
  best: number;
  /** Percent above the best tour any method found. */
  excessMean: number;
  excessBest: number;
};

export type Big = {
  n: number;
  seed: number;
  cities: [number, number][];
  T0: number;
  steps: number;
  seeds: number;
  bestFound: number;
  bestTour: number[];
  methods: Record<string, BigMethod>;
};

export type Snapshot = {
  frac: number;
  step: number;
  temperature: number;
  length: number;
  tour: number[];
};

export type Recorded = {
  n: number;
  seed: number;
  cities: [number, number][];
  T0: number;
  steps: number;
  finalLength: number;
  acceptedFraction: number;
  uphillFraction: number;
  trace: {
    step: number[];
    temperature: number[];
    current: number[];
    best: number[];
    acceptRate: number[];
    uphillRate: number[];
  };
  snapshots: Snapshot[];
};

export type Results = {
  config: Config;
  exactInstance: {
    n: number;
    seed: number;
    cities: [number, number][];
    optimalLength: number;
    optimalTour: number[];
  };
  exact: Record<string, ExactRow>;
  budget: BudgetRow[];
  temperature: TemperatureRow[];
  big: Big;
  recorded: Recorded;
};

export const results = raw as unknown as Results;
export const config = results.config;

/** The order methods are shown in, worst idea first. */
export const METHOD_ORDER = [
  "hill",
  "restart",
  "constant",
  "linear",
  "geometric",
  "log",
] as const;
