// Everything the MNIST figures display comes from this file, which
// scripts/ebm-lab/run.py writes after training the model. No figure invents a
// number: if it is not in results.json, it is not on the page.
import raw from "./results.json";

export type HistoryPoint = {
  epoch: number;
  loss: number;
  contrastive: number;
  ePosBatch: number;
  eNegBatch: number;
  eTrain: number;
  eVal: number;
  eBuffer: number;
  /** mean E(buffer) − mean E(validation). Bigger means better separation. */
  valGap: number;
  /** mean E(validation) − mean E(train). Drifting up means overfitting. */
  trainValGap: number;
};

export type Snapshot = {
  epoch: number;
  png: string;
  meanEnergy: number;
  sharpness: number;
};

export type EnergyGroup = { hist: number[]; mean: number; std: number };

export type SweepRow = {
  id: string;
  label: string;
  steps: number;
  stepSize: number;
  noise: number;
  png: string;
  meanEnergy: number;
  sharpness: number;
  meanPixel: number;
};

export type Results = {
  config: {
    dataset: string;
    datasetId: string;
    nTrain: number;
    nVal: number;
    nTest: number;
    params: number;
    epochs: number;
    batch: number;
    lr: number;
    alpha: number;
    buffer: number;
    reinit: number;
    seed: number;
    langevin: { steps: number; stepSize: number; noise: number; theoryNoise: number };
    device: string;
    threads: number;
    trainMinutes: number;
    torch: string;
  };
  history: HistoryPoint[];
  snapshots: Snapshot[];
  energy: {
    lo: number;
    hi: number;
    bins: number;
    real: EnergyGroup;
    generated: EnergyGroup;
    uniform: EnergyGroup;
    shuffled: EnergyGroup;
    /** Fraction of generated images scoring below the median real image. */
    overlap: number;
  };
  nearest: {
    generatedMean: number;
    generatedMin: number;
    testMean: number;
    testMin: number;
  };
  sweep: SweepRow[];
  chains: {
    n: number;
    steps: number;
    recordEvery: number;
    /** Side of one cell in the sprite sheet, in CSS pixels. */
    cell: number;
    cols: number;
    png: string;
    stepsAt: number[];
    /** energy[t][c] — snapshot t, chain c. */
    energy: number[][];
  };
  assets: { real: string; init: string; shuffled: string; final: string };
};

export const results = raw as Results;
export const config = results.config;
