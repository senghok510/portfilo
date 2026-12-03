// A complete energy-based model, small enough to train in a browser tab.
//
// The energy is a linear combination of fixed radial basis functions:
//
//     E_theta(x) = sum_k theta_k * phi_k(x),   phi_k(x) = exp(-(x - c_k)^2 / 2s^2)
//
// so the model is linear in its parameters and grad_theta E = phi(x). That
// keeps the learning rule short enough to read, while leaving every part of
// contrastive divergence genuinely present: the positive phase, the negative
// phase, the Langevin sampler that produces the negatives, and the replay
// buffer that lets short chains stand in for long ones.
//
// Nothing here is a simplification of the MNIST model's *training*; it is the
// same algorithm with a smaller energy function.

import { gaussian, histogram, rng } from "./landscape";

export const DOMAIN: [number, number] = [-3.2, 3.2];
export const N_BASIS = 24;
const BASIS_WIDTH = 0.22;

/** Centres of the basis functions, evenly spaced across the domain. */
export const CENTRES: number[] = Array.from({ length: N_BASIS }, (_, k) =>
  DOMAIN[0] + ((k + 0.5) * (DOMAIN[1] - DOMAIN[0])) / N_BASIS,
);

/** phi(x): the feature vector, one entry per basis function. */
export function features(x: number): number[] {
  return CENTRES.map((c) =>
    Math.exp(-((x - c) * (x - c)) / (2 * BASIS_WIDTH * BASIS_WIDTH)),
  );
}

/** d phi / dx, needed because Langevin dynamics differentiates with respect to x. */
function dFeatures(x: number): number[] {
  return CENTRES.map(
    (c) =>
      (-(x - c) / (BASIS_WIDTH * BASIS_WIDTH)) *
      Math.exp(-((x - c) * (x - c)) / (2 * BASIS_WIDTH * BASIS_WIDTH)),
  );
}

export function energy(theta: number[], x: number): number {
  const phi = features(x);
  let e = 0;
  for (let k = 0; k < theta.length; k += 1) e += theta[k] * phi[k];
  // A gentle quadratic keeps the chains from wandering off to infinity, the
  // same job the [-1, 1] pixel clamp does for the image model.
  return e + 0.35 * x * x;
}

export function dEnergy(theta: number[], x: number): number {
  const dphi = dFeatures(x);
  let g = 0;
  for (let k = 0; k < theta.length; k += 1) g += theta[k] * dphi[k];
  return g + 0.7 * x;
}

/* ------------------------------------------------------------ the data set */

export type DataSpec = { id: string; name: string; sample: (u: () => number) => number };

/** Three modes of unequal weight — a target a unimodal model cannot fake. */
export const DATASETS: DataSpec[] = [
  {
    id: "three",
    name: "Three modes, unequal weight",
    sample: (u) => {
      const r = u();
      if (r < 0.5) return -1.6 + 0.26 * gaussian(u);
      if (r < 0.8) return 0.5 + 0.22 * gaussian(u);
      return 2.1 + 0.3 * gaussian(u);
    },
  },
  {
    id: "two",
    name: "Two modes, equal weight",
    sample: (u) => (u() < 0.5 ? -1.3 : 1.3) + 0.3 * gaussian(u),
  },
  {
    id: "one",
    name: "One broad mode",
    sample: (u) => 0.2 + 0.75 * gaussian(u),
  },
];

export function drawData(spec: DataSpec, n: number, seed: number): number[] {
  const u = rng(seed);
  const out: number[] = [];
  while (out.length < n) {
    const v = spec.sample(u);
    if (v > DOMAIN[0] && v < DOMAIN[1]) out.push(v);
  }
  return out;
}

/* ---------------------------------------------------------------- training */

export type CDState = {
  theta: number[];
  /** The persistent chains the negative samples are continued from. */
  buffer: number[];
  step: number;
  /** One entry per update: the contrastive loss and the two energy means. */
  history: { loss: number; ePos: number; eNeg: number }[];
  /** The negatives produced by the most recent update, for plotting. */
  lastNegatives: number[];
  seed: number;
};

export type CDParams = {
  /** Langevin steps per update, K. */
  k: number;
  /** Langevin step size, eta. */
  eta: number;
  /** Learning rate on theta. */
  lr: number;
  /** Weight on the energy-magnitude regulariser. */
  alpha: number;
  /** Fraction of buffer chains restarted from the uniform distribution. */
  reinit: number;
  /** Batch size for both phases. */
  batch: number;
};

export function initState(seed: number, bufferSize = 256): CDState {
  const u = rng(seed);
  return {
    theta: new Array<number>(N_BASIS).fill(0),
    buffer: Array.from(
      { length: bufferSize },
      () => DOMAIN[0] + u() * (DOMAIN[1] - DOMAIN[0]),
    ),
    step: 0,
    history: [],
    lastNegatives: [],
    seed,
  };
}

/** K Langevin steps on a batch of chains, under the *current* theta. */
function langevin(
  theta: number[],
  xs: number[],
  k: number,
  eta: number,
  u: () => number,
): number[] {
  const sigma = Math.sqrt(eta);
  return xs.map((x0) => {
    let x = x0;
    for (let t = 0; t < k; t += 1) {
      x += -0.5 * eta * dEnergy(theta, x) + sigma * gaussian(u);
      x = Math.min(DOMAIN[1], Math.max(DOMAIN[0], x));
    }
    return x;
  });
}

/**
 * One contrastive-divergence update.
 *
 * The exact gradient of the negative log-likelihood is
 *
 *     d/dtheta  -log p_theta(x)  =  grad_theta E(x)  -  E_{x' ~ p_theta}[grad_theta E(x')]
 *
 * and because this energy is linear in theta, grad_theta E(x) is just phi(x).
 * So the update is: raise theta in the directions the data activates, lower it
 * in the directions the model's own samples activate. Where they agree,
 * nothing moves — which is the fixed point.
 */
export function cdStep(
  state: CDState,
  data: number[],
  p: CDParams,
): CDState {
  const u = rng(state.seed * 7919 + state.step * 104729 + 13);

  // Positive phase: a minibatch of real data.
  const positives: number[] = [];
  for (let i = 0; i < p.batch; i += 1) {
    positives.push(data[Math.floor(u() * data.length) % data.length]);
  }

  // Negative phase: continue p.batch chains out of the buffer, restarting a
  // few from scratch so the buffer cannot get permanently stuck.
  const idx: number[] = [];
  const starts: number[] = [];
  for (let i = 0; i < p.batch; i += 1) {
    const j = Math.floor(u() * state.buffer.length) % state.buffer.length;
    idx.push(j);
    starts.push(
      u() < p.reinit ? DOMAIN[0] + u() * (DOMAIN[1] - DOMAIN[0]) : state.buffer[j],
    );
  }
  const negatives = langevin(state.theta, starts, p.k, p.eta, u);

  const buffer = state.buffer.slice();
  idx.forEach((j, i) => {
    buffer[j] = negatives[i];
  });

  // The gradient: mean phi over the data, minus mean phi over the samples.
  const grad = new Array<number>(N_BASIS).fill(0);
  let ePos = 0;
  let eNeg = 0;
  for (const x of positives) {
    const phi = features(x);
    for (let k = 0; k < N_BASIS; k += 1) grad[k] += phi[k] / p.batch;
    ePos += energy(state.theta, x) / p.batch;
  }
  for (const x of negatives) {
    const phi = features(x);
    for (let k = 0; k < N_BASIS; k += 1) grad[k] -= phi[k] / p.batch;
    eNeg += energy(state.theta, x) / p.batch;
  }

  // Plain weight decay on theta. It plays the same role as the L2-on-the-
  // energies term in the image model — the contrastive objective sees only
  // energy differences, so without something pinning the scale down the
  // deepest well can keep deepening forever — but it is not the same
  // expression: this penalises theta directly rather than E(x).
  const theta = state.theta.map((t, k) => t - p.lr * (grad[k] + p.alpha * t));

  const history = state.history.concat({
    loss: ePos - eNeg,
    ePos,
    eNeg,
  });

  return {
    theta,
    buffer,
    step: state.step + 1,
    history: history.length > 600 ? history.slice(-600) : history,
    lastNegatives: negatives,
    seed: state.seed,
  };
}

/* ------------------------------------------------------------- for plotting */

/** p_theta on a grid, normalised by the trapezoid rule. */
export function modelDensity(theta: number[], gridPoints = 321) {
  const [lo, hi] = DOMAIN;
  const dx = (hi - lo) / (gridPoints - 1);
  const xs: number[] = [];
  const es: number[] = [];
  for (let i = 0; i < gridPoints; i += 1) {
    const x = lo + i * dx;
    xs.push(x);
    es.push(energy(theta, x));
  }
  const shift = Math.min(...es);
  const w = es.map((e) => Math.exp(-(e - shift)));
  let Z = 0;
  for (let i = 1; i < w.length; i += 1) Z += 0.5 * (w[i] + w[i - 1]) * dx;
  return { xs, es, p: w.map((v) => v / Z) };
}

export { histogram };
