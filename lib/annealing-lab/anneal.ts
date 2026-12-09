// The maths behind the interactive figures.
//
// Everything here is deterministic given a seed, so a figure renders the same
// on the server and in the browser and looks the same on every visit.
//
// Nothing here reads results.json. These are small problems chosen so that the
// right answer can be computed by brute force — the global minimum of a 1D
// landscape by scanning a fine grid, the Boltzmann distribution by summing it
// — which is what lets a figure check the sampler instead of just drawing it.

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

/* ------------------------------------------------------- 1D landscapes */

export type Landscape = {
  id: string;
  name: string;
  blurb: string;
  E: (x: number) => number;
  domain: [number, number];
};

/**
 * A rugged landscape: a gentle bowl with a ripple on top. The ripple creates
 * a row of local minima, and because the bowl is off-centre the deepest one
 * is not the one nearest the middle. Hill climbing from a uniform start lands
 * in whichever ripple it happens to begin in.
 */
const rugged: Landscape = {
  id: "rugged",
  name: "Rippled bowl",
  blurb:
    "A smooth bowl with a ripple on top, so there is a row of local minima and only one of them is lowest.",
  E: (x) => 0.12 * x * x + Math.cos(1.9 * x) + 0.55 * Math.cos(3.7 * x + 0.8),
  domain: [-6.5, 6.5],
};

/**
 * A deliberately deceptive landscape: a wide, shallow basin on the left and a
 * narrow, deeper one on the right. Most starting points lead downhill into the
 * wide basin, which is the wrong answer, and the narrow one is easy to step
 * straight over.
 */
const deceptive: Landscape = {
  id: "deceptive",
  name: "Wide trap, narrow prize",
  blurb:
    "A broad shallow basin that catches almost everything, and a narrow deeper one that is easy to miss.",
  E: (x) =>
    -1.6 * Math.exp(-0.09 * (x + 2.4) * (x + 2.4)) -
    2.15 * Math.exp(-3.4 * (x - 2.7) * (x - 2.7)) +
    0.02 * x * x,
  domain: [-7, 7],
};

/** A single smooth bowl: the case where greedy search is already correct. */
const bowl: Landscape = {
  id: "bowl",
  name: "Single bowl",
  blurb:
    "One minimum and nothing else. Hill climbing solves it immediately — the control that shows annealing is not magic.",
  E: (x) => 0.22 * (x - 0.6) * (x - 0.6),
  domain: [-6.5, 6.5],
};

export const LANDSCAPES: Landscape[] = [rugged, deceptive, bowl];

/** Brute-force global minimum on a fine grid. The reference answer. */
export function globalMin(L: Landscape, n = 4001): { x: number; E: number } {
  const [lo, hi] = L.domain;
  let bx = lo;
  let bE = Infinity;
  for (let i = 0; i < n; i += 1) {
    const x = lo + ((hi - lo) * i) / (n - 1);
    const e = L.E(x);
    if (e < bE) {
      bE = e;
      bx = x;
    }
  }
  return { x: bx, E: bE };
}

/** Every local minimum on the grid, as (x, E). Used to label the figures. */
export function localMinima(L: Landscape, n = 2001): { x: number; E: number }[] {
  const [lo, hi] = L.domain;
  const xs: number[] = [];
  const es: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const x = lo + ((hi - lo) * i) / (n - 1);
    xs.push(x);
    es.push(L.E(x));
  }
  const out: { x: number; E: number }[] = [];
  for (let i = 1; i < n - 1; i += 1) {
    if (es[i] <= es[i - 1] && es[i] < es[i + 1]) out.push({ x: xs[i], E: es[i] });
  }
  return out;
}

/**
 * The Boltzmann distribution p(x) ∝ exp(−E(x)/T) on a grid, normalised by
 * summing. The shift by the minimum energy is for numerical range only and
 * cancels in the normalisation.
 */
export function boltzmann(
  L: Landscape,
  T: number,
  n = 481,
): { xs: number[]; p: number[]; dx: number } {
  const [lo, hi] = L.domain;
  const dx = (hi - lo) / (n - 1);
  const xs: number[] = [];
  const es: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const x = lo + dx * i;
    xs.push(x);
    es.push(L.E(x));
  }
  const shift = Math.min(...es);
  const w = es.map((e) => Math.exp(-(e - shift) / Math.max(T, 1e-6)));
  const Z = w.reduce((a, b) => a + b, 0) * dx;
  return { xs, p: w.map((v) => v / Z), dx };
}

/* --------------------------------------------------------- the schedules */

export type ScheduleId = "geometric" | "linear" | "logarithmic" | "constant" | "zero";

export const SCHEDULES: { id: ScheduleId; name: string; formula: string; blurb: string }[] = [
  {
    id: "geometric",
    name: "Geometric",
    formula: "T_0 (T_{end}/T_0)^t",
    blurb: "A straight line on a log axis. The default in practice.",
  },
  {
    id: "linear",
    name: "Linear",
    formula: "T_0 + (T_{end} - T_0)t",
    blurb: "Stays hot much longer, then drops through the useful range fast.",
  },
  {
    id: "logarithmic",
    name: "Logarithmic",
    formula: "T_0 / \\log_2(2 + tK)",
    blurb: "The shape the convergence theorems ask for. Barely cools at all.",
  },
  {
    id: "constant",
    name: "No cooling",
    formula: "T_0",
    blurb: "Plain Metropolis. Explores forever and never commits.",
  },
  { id: "zero", name: "Zero", formula: "0", blurb: "Hill climbing: never accept a worse state." },
];

/** Temperature at progress t ∈ [0, 1] through a run of `steps` moves. */
export function temperatureAt(
  schedule: ScheduleId,
  t: number,
  T0: number,
  Tend: number,
  steps: number,
): number {
  switch (schedule) {
    case "geometric":
      return T0 * Math.pow(Tend / T0, t);
    case "linear":
      return T0 + (Tend - T0) * t;
    case "logarithmic":
      return T0 / Math.log2(2 + t * steps);
    case "constant":
      return T0;
    case "zero":
      return 0;
  }
}

/* ------------------------------------------------------- the Metropolis rule */

/**
 * Probability of accepting a move that changes the energy by `delta`.
 * This single line is the entire algorithm; everything else is bookkeeping.
 */
export function acceptProb(delta: number, T: number): number {
  if (delta <= 0) return 1;
  if (T <= 0) return 0;
  return Math.exp(-delta / T);
}

/* ------------------------------------------------- Metropolis search in 1D */

export type Chain1D = {
  xs: number[];
  energies: number[];
  temps: number[];
  bestX: number;
  bestE: number;
  accepted: number;
  uphill: number;
  proposed: number;
};

export function runChain1D(
  L: Landscape,
  opts: {
    steps: number;
    schedule: ScheduleId;
    T0: number;
    Tend: number;
    stepSize: number;
    x0: number;
    seed: number;
  },
): Chain1D {
  const { steps, schedule, T0, Tend, stepSize, seed } = opts;
  const u = rng(seed);
  const [lo, hi] = L.domain;
  let x = Math.min(hi, Math.max(lo, opts.x0));
  let e = L.E(x);
  let bestX = x;
  let bestE = e;
  let accepted = 0;
  let uphill = 0;
  const xs: number[] = [x];
  const energies: number[] = [e];
  const temps: number[] = [];

  for (let s = 0; s < steps; s += 1) {
    const T = temperatureAt(schedule, steps > 1 ? s / (steps - 1) : 1, T0, Tend, steps);
    temps.push(T);
    // Symmetric proposal: a uniform step either way. Symmetry is what lets the
    // acceptance rule be exp(−ΔE/T) with no proposal-ratio correction.
    let xp = x + stepSize * (2 * u() - 1);
    // Reflect at the walls rather than clamping: clamping would pile mass up
    // on the boundary and break the symmetry the rule relies on.
    if (xp < lo) xp = lo + (lo - xp);
    if (xp > hi) xp = hi - (xp - hi);
    if (xp < lo || xp > hi) xp = x;
    const ep = L.E(xp);
    const delta = ep - e;
    if (u() < acceptProb(delta, T)) {
      x = xp;
      e = ep;
      accepted += 1;
      if (delta > 0) uphill += 1;
      if (e < bestE) {
        bestE = e;
        bestX = x;
      }
    }
    xs.push(x);
    energies.push(e);
  }
  return { xs, energies, temps, bestX, bestE, accepted, uphill, proposed: steps };
}

/**
 * Where do many independent searches end up? The success-rate experiment.
 *
 * Two different numbers are reported on purpose. `foundGlobal` counts runs
 * whose *best ever visited* point was in the global basin; `endedGlobal`
 * counts runs that were *still there when the budget ran out*. A chain run at
 * a high fixed temperature scores well on the first and badly on the second,
 * because it wanders past the answer without ever settling on it — and on a
 * real problem, where you cannot recognise the optimum when you see it, the
 * second number is the one you get to keep.
 */
export function endpoints(
  L: Landscape,
  opts: Omit<Parameters<typeof runChain1D>[1], "x0" | "seed">,
  runs: number,
  seed: number,
): {
  bestX: number[];
  bestE: number[];
  finalX: number[];
  finalE: number[];
  foundGlobal: number;
  endedGlobal: number;
  tol: number;
} {
  const u = rng(seed);
  const [lo, hi] = L.domain;
  const g = globalMin(L);
  // "Found it" means landing in the global basin, measured as being within a
  // small fraction of the domain of the true minimiser.
  const tol = (hi - lo) * 0.02;
  const bestX: number[] = [];
  const bestE: number[] = [];
  const finalX: number[] = [];
  const finalE: number[] = [];
  let found = 0;
  let ended = 0;
  for (let r = 0; r < runs; r += 1) {
    const x0 = lo + (hi - lo) * u();
    const c = runChain1D(L, { ...opts, x0, seed: (seed * 7919 + r * 104729) >>> 0 });
    const fx = c.xs[c.xs.length - 1];
    bestX.push(c.bestX);
    bestE.push(c.bestE);
    finalX.push(fx);
    finalE.push(c.energies[c.energies.length - 1]);
    if (Math.abs(c.bestX - g.x) < tol) found += 1;
    if (Math.abs(fx - g.x) < tol) ended += 1;
  }
  return { bestX, bestE, finalX, finalE, foundGlobal: found, endedGlobal: ended, tol };
}

/** Bin values into a histogram over a landscape's domain. */
export function histogram(values: number[], domain: [number, number], bins: number): number[] {
  const [lo, hi] = domain;
  const h = new Array(bins).fill(0);
  for (const v of values) {
    const k = Math.min(bins - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * bins)));
    h[k] += 1;
  }
  return h;
}

/* ------------------------------------------------- travelling salesman, live */
//
// The same algorithm on a combinatorial state space. A "state" is an order to
// visit the cities in, and the move set is 2-opt: cut two edges and reconnect
// the tour the other way round, which reverses the segment between them.
//
// The point of 2-opt for a figure is that it is visible. An uphill move
// un-crosses nothing and visibly tangles the tour, so when you watch a hot
// chain accept one you can see exactly what the temperature is buying.

export type City = [number, number];

export function distances(cities: City[]): Float64Array {
  const n = cities.length;
  const d = new Float64Array(n * n);
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      d[i * n + j] = Math.hypot(cities[i][0] - cities[j][0], cities[i][1] - cities[j][1]);
    }
  }
  return d;
}

export function tourLength(d: Float64Array, n: number, tour: number[]): number {
  let s = 0;
  for (let i = 0; i < n; i += 1) s += d[tour[i] * n + tour[(i + 1) % n]];
  return s;
}

/** Change in length from reversing tour[i..j]. Four lookups, not a full re-sum. */
export function twoOptDelta(
  d: Float64Array,
  n: number,
  tour: number[],
  i: number,
  j: number,
): number {
  const a = tour[(i - 1 + n) % n];
  const b = tour[i];
  const c = tour[j];
  const e = tour[(j + 1) % n];
  if (a === c || b === e) return 0;
  return d[a * n + c] + d[b * n + e] - d[a * n + b] - d[c * n + e];
}

export function twoOptApply(tour: number[], i: number, j: number): void {
  while (i < j) {
    const t = tour[i];
    tour[i] = tour[j];
    tour[j] = t;
    i += 1;
    j -= 1;
  }
}

export type TspState = {
  tour: number[];
  length: number;
  best: number[];
  bestLength: number;
  step: number;
  /** Accept counts since the last time they were read, for a rolling rate. */
  accepted: number;
  uphill: number;
  proposed: number;
};

export function initTsp(d: Float64Array, n: number, seed: number): TspState {
  const u = rng(seed);
  const tour = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) {
    const j = Math.floor(u() * (i + 1));
    [tour[i], tour[j]] = [tour[j], tour[i]];
  }
  const length = tourLength(d, n, tour);
  return {
    tour,
    length,
    best: tour.slice(),
    bestLength: length,
    step: 0,
    accepted: 0,
    uphill: 0,
    proposed: 0,
  };
}

/**
 * Advance the chain by `moves` proposals, mutating `s`. Returns the
 * temperature in force at the end of the batch.
 *
 * The caller owns the random generator so that a run is reproducible: the same
 * seed and the same settings give the same tour, however the batches are cut
 * up by the animation frame rate.
 */
export function stepTsp(
  s: TspState,
  d: Float64Array,
  n: number,
  u: () => number,
  moves: number,
  opts: { schedule: ScheduleId; T0: number; Tend: number; totalSteps: number },
): number {
  let T = 0;
  for (let k = 0; k < moves; k += 1) {
    const t = Math.min(1, s.step / Math.max(1, opts.totalSteps - 1));
    T = temperatureAt(opts.schedule, t, opts.T0, opts.Tend, opts.totalSteps);
    let i = 1 + Math.floor(u() * (n - 1));
    let j = 1 + Math.floor(u() * (n - 1));
    if (i > j) [i, j] = [j, i];
    const delta = twoOptDelta(d, n, s.tour, i, j);
    s.proposed += 1;
    if (u() < acceptProb(delta, T)) {
      twoOptApply(s.tour, i, j);
      s.length += delta;
      s.accepted += 1;
      if (delta > 0) s.uphill += 1;
      if (s.length < s.bestLength) {
        s.bestLength = s.length;
        s.best = s.tour.slice();
      }
    }
    s.step += 1;
  }
  // The incremental length drifts by floating-point accumulation over tens of
  // thousands of deltas; re-derive it from the tour every batch.
  s.length = tourLength(d, n, s.tour);
  s.bestLength = tourLength(d, n, s.best);
  return T;
}
