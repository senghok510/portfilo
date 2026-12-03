// The maths behind the interactive figures. Everything here is deterministic
// given a seed, so a figure looks the same on every visit and on the server.
//
// Nothing in this file touches the trained MNIST model — those numbers come
// from results.json. These are small analytic energy functions, which is the
// point: in one and two dimensions you can compute the partition function by
// brute force and check that Langevin dynamics really does reproduce it.

/** A tiny, seeded PRNG (mulberry32). Deterministic across machines. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal from a uniform generator, via Box–Muller. */
export function gaussian(u: () => number): number {
  let r = 0;
  while (r === 0) r = u();
  return Math.sqrt(-2 * Math.log(r)) * Math.cos(2 * Math.PI * u());
}

/* ------------------------------------------------------- 1D energy landscapes */

export type Energy1D = {
  id: string;
  name: string;
  /** Short description of what makes this landscape interesting. */
  blurb: string;
  /** E(x). */
  E: (x: number) => number;
  /** dE/dx, written out by hand rather than differenced. */
  dE: (x: number) => number;
  /** The window the figures plot and sample over. */
  domain: [number, number];
};

/**
 * An asymmetric double well. The two minima have different depths, so the
 * Boltzmann distribution is bimodal with unequal mass — which is exactly the
 * case where "find the minimum" and "draw a sample" give different answers.
 *
 * E(x) = (x^2 - 1)^2 + 0.35x + 0.08x^2
 */
const doubleWell: Energy1D = {
  id: "double-well",
  name: "Asymmetric double well",
  blurb:
    "Two basins of unequal depth. Gradient descent always ends in the deeper one; sampling has to visit both, in proportion.",
  E: (x) => Math.pow(x * x - 1, 2) + 0.35 * x + 0.08 * x * x,
  dE: (x) => 4 * x * (x * x - 1) + 0.35 + 0.16 * x,
  domain: [-2.2, 2.2],
};

/**
 * A single quadratic well: E(x) = x^2 / 2, so p(x) is exactly N(0, 1).
 * Included because it is the one case where the right answer is known in
 * closed form, which makes it the honest place to check a sampler.
 */
const quadratic: Energy1D = {
  id: "quadratic",
  name: "Single well (exactly Gaussian)",
  blurb:
    "E(x) = x²/2 makes p(x) exactly a standard normal. The only landscape here whose answer is known in closed form.",
  E: (x) => 0.5 * x * x,
  dE: (x) => x,
  domain: [-4, 4],
};

/**
 * Three wells separated by tall barriers. The barrier between the outer wells
 * and the middle one is about 2.5 energy units, which a chain with a small
 * step size will essentially never cross — the standard illustration of why
 * Langevin dynamics mixes slowly.
 */
const threeWells: Energy1D = {
  id: "three-wells",
  name: "Three wells, tall barriers",
  blurb:
    "Barriers high enough that a short chain gets stuck in whichever well it started in. This is slow mixing, made visible.",
  E: (x) => {
    const bump = (c: number, w: number, h: number) =>
      -h * Math.exp(-((x - c) * (x - c)) / (2 * w * w));
    return 2.4 + bump(-1.7, 0.33, 2.3) + bump(0.0, 0.3, 2.0) + bump(1.7, 0.33, 2.6)
      + 0.05 * x * x;
  },
  dE: (x) => {
    const dbump = (c: number, w: number, h: number) =>
      (h * (x - c) / (w * w)) * Math.exp(-((x - c) * (x - c)) / (2 * w * w));
    return dbump(-1.7, 0.33, 2.3) + dbump(0.0, 0.3, 2.0) + dbump(1.7, 0.33, 2.6)
      + 0.1 * x;
  },
  domain: [-3, 3],
};

export const landscapes1D: Energy1D[] = [doubleWell, quadratic, threeWells];

/* ------------------------------------------------- normalising by brute force */

export type Density1D = {
  xs: number[];
  /** exp(-E(x)/T), before dividing by anything. */
  unnormalised: number[];
  /** The normalised density, so that the trapezoid integral is 1. */
  p: number[];
  /**
   * The partition function on this grid, at this temperature. This is the real
   * value of the integral, not the shifted one used for numerical stability —
   * see `density1D` — so it does change when the energy is shifted.
   */
  Z: number;
  /** The grid spacing used for the integral. */
  dx: number;
};

/**
 * Evaluate p(x) = exp(-E(x)/T) / Z on a grid, computing Z by the trapezoid
 * rule. This is what "intractable" looks like when it *is* tractable: one
 * dimension, a few hundred grid points, done. In 784 dimensions the same
 * strategy needs more grid points than there are atoms in the observable
 * universe, which is the whole difficulty of the subject in one sentence.
 *
 * The exponential is computed relative to min(E/T). Mathematically that is
 * multiplying numerator and denominator by the same constant, so p is
 * unchanged; numerically it is the difference between a usable answer and
 * exp(-large) underflowing to zero.
 */
export function density1D(
  energy: Energy1D,
  temperature: number,
  gridPoints = 481,
  domain?: [number, number],
): Density1D {
  const [lo, hi] = domain ?? energy.domain;
  const dx = (hi - lo) / (gridPoints - 1);
  const xs: number[] = [];
  const scaled: number[] = [];
  for (let i = 0; i < gridPoints; i += 1) {
    const x = lo + i * dx;
    xs.push(x);
    scaled.push(energy.E(x) / temperature);
  }
  const shift = Math.min(...scaled);
  const unnormalised = scaled.map((s) => Math.exp(-(s - shift)));

  let Zshifted = 0;
  for (let i = 1; i < unnormalised.length; i += 1) {
    Zshifted += 0.5 * (unnormalised[i] + unnormalised[i - 1]) * dx;
  }
  // `unnormalised` was computed as exp(shift) * exp(-E/T), so undo that factor
  // to report the actual integral. The shift cancels out of p, but it does not
  // cancel out of Z, and the figure makes a point of Z changing.
  const Z = Zshifted * Math.exp(-shift);
  return { xs, unnormalised, p: unnormalised.map((u) => u / Zshifted), Z, dx };
}

/* ------------------------------------------------------------ the 1D sampler */

export type Chain1D = {
  /** Every state the chain visited, including where it started. */
  path: number[];
  /** The gradient term applied at each step, for the decomposition panel. */
  drift: number[];
  /** The noise term applied at each step. */
  kick: number[];
};

/**
 * The discretised Langevin update, in the convention used throughout the post:
 *
 *     x_{t+1} = x_t - (eta / 2) * dE/dx (x_t) + noiseScale * sqrt(eta) * eps
 *
 * `noiseScale` is a multiplier on the theoretically correct noise standard
 * deviation sqrt(eta): 1 is the faithful sampler, 0 is plain gradient descent
 * at half the usual learning rate, and anything in between is the tempered
 * compromise practical code tends to use.
 */
export function runChain1D(
  energy: Energy1D,
  x0: number,
  steps: number,
  eta: number,
  noiseScale: number,
  seed: number,
  clampTo?: [number, number],
): Chain1D {
  const u = rng(seed);
  const sigma = noiseScale * Math.sqrt(eta);
  const path = [x0];
  const drift: number[] = [];
  const kick: number[] = [];
  let x = x0;
  for (let t = 0; t < steps; t += 1) {
    const d = -0.5 * eta * energy.dE(x);
    const k = sigma * gaussian(u);
    drift.push(d);
    kick.push(k);
    x += d + k;
    if (clampTo) x = Math.min(clampTo[1], Math.max(clampTo[0], x));
    path.push(x);
  }
  return { path, drift, kick };
}

/** Histogram of a set of values on a fixed support, normalised to a density. */
export function histogram(values: number[], lo: number, hi: number, bins: number): number[] {
  const counts = new Array<number>(bins).fill(0);
  const w = (hi - lo) / bins;
  let kept = 0;
  for (const v of values) {
    if (v < lo || v > hi) continue;
    const b = Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / w)));
    counts[b] += 1;
    kept += 1;
  }
  if (kept === 0) return counts;
  return counts.map((c) => c / (kept * w));
}

/* ------------------------------------------------------- 2D energy landscape */

export type Energy2D = {
  E: (x: number, y: number) => number;
  grad: (x: number, y: number) => [number, number];
  domain: [number, number];
};

/**
 * Three Gaussian wells of different depths, plus a shallow bowl that keeps the
 * whole thing confined. Drawn as contours in the figure; the point is to watch
 * a chain roll downhill, settle, and then — if the noise is large enough —
 * hop across to a different well.
 */
const WELLS: { cx: number; cy: number; w: number; h: number }[] = [
  { cx: -1.25, cy: 0.75, w: 0.52, h: 3.2 },
  { cx: 1.15, cy: 0.95, w: 0.46, h: 2.3 },
  { cx: 0.1, cy: -1.15, w: 0.58, h: 3.0 },
];
const BOWL = 0.22;

export const landscape2D: Energy2D = {
  E: (x, y) => {
    let e = BOWL * (x * x + y * y);
    for (const { cx, cy, w, h } of WELLS) {
      e -= h * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * w * w));
    }
    return e + 3.4;
  },
  grad: (x, y) => {
    let gx = 2 * BOWL * x;
    let gy = 2 * BOWL * y;
    for (const { cx, cy, w, h } of WELLS) {
      const g = h * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * w * w)) / (w * w);
      gx += g * (x - cx);
      gy += g * (y - cy);
    }
    return [gx, gy];
  },
  domain: [-2.6, 2.6],
};

export type Chain2D = { path: [number, number][] };

/** The same update as `runChain1D`, one dimension at a time. */
export function runChain2D(
  energy: Energy2D,
  start: [number, number],
  steps: number,
  eta: number,
  noiseScale: number,
  seed: number,
): Chain2D {
  const u = rng(seed);
  const sigma = noiseScale * Math.sqrt(eta);
  const path: [number, number][] = [start];
  let [x, y] = start;
  const [lo, hi] = energy.domain;
  for (let t = 0; t < steps; t += 1) {
    const [gx, gy] = energy.grad(x, y);
    x += -0.5 * eta * gx + sigma * gaussian(u);
    y += -0.5 * eta * gy + sigma * gaussian(u);
    x = Math.min(hi, Math.max(lo, x));
    y = Math.min(hi, Math.max(lo, y));
    path.push([x, y]);
  }
  return { path };
}

/**
 * The exact mass of each well under p ∝ exp(-E), by summing over a grid.
 * A point is assigned to the well whose centre it is closest to, which is
 * crude at the boundaries but good enough to compare against what a finite
 * set of chains actually visits.
 */
export function wellMass2D(energy: Energy2D, gridPoints = 161): number[] {
  const [lo, hi] = energy.domain;
  const d = (hi - lo) / (gridPoints - 1);
  const mass = new Array<number>(WELLS.length).fill(0);
  let total = 0;
  // Shift by the minimum over the grid before exponentiating, as in density1D.
  let minE = Infinity;
  const es: number[][] = [];
  for (let i = 0; i < gridPoints; i += 1) {
    const row: number[] = [];
    for (let j = 0; j < gridPoints; j += 1) {
      const e = energy.E(lo + i * d, lo + j * d);
      row.push(e);
      if (e < minE) minE = e;
    }
    es.push(row);
  }
  for (let i = 0; i < gridPoints; i += 1) {
    for (let j = 0; j < gridPoints; j += 1) {
      const x = lo + i * d;
      const y = lo + j * d;
      const w = Math.exp(-(es[i][j] - minE));
      total += w;
      let best = 0;
      let bestD = Infinity;
      WELLS.forEach((well, k) => {
        const dist = (x - well.cx) ** 2 + (y - well.cy) ** 2;
        if (dist < bestD) {
          bestD = dist;
          best = k;
        }
      });
      mass[best] += w;
    }
  }
  return mass.map((m) => m / total);
}

export const wells2D = WELLS;
