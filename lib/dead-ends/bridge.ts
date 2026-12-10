/**
 * Exact arithmetic for the bridge game of Fatemi et al. (2019), ICML,
 * "Dead-ends and Secure Exploration in Reinforcement Learning", PMLR 97.
 *
 * Everything here is closed-form or a small linear solve, so the figures can
 * recompute on every slider move inside the browser. Nothing is sampled and
 * nothing is trained: the numbers the figures print are the exact answers for
 * the model stated below, not estimates from rollouts.
 *
 * THE MODEL. Positions 0..L. Position 0 is A, the solid ground the agent
 * starts on; position L is B, the goal, which pays +1 and ends the episode.
 * Positions 1..L-1 are the bridge itself, and those are the only positions a
 * fall can happen from. (The paper's figure draws A and B as distinct cells
 * either side of the bridge but does not spell out whether a fall is possible
 * from A. Making A safe is the generous reading for the baseline methods, so
 * any gap this file reports is not an artefact of an unfair start.)
 *
 * The action set follows section 5.1 of the paper. With n_a actions:
 *   a_0        goes right with probability 1 - z0, and falls with probability z0
 *   a_1        goes left with probability 1, and never falls
 *   a_2 .. a_n fall with probability 1
 *
 * A fall is the entrance to a dead-end: from there the agent is on an
 * inescapable trajectory of random length that ends in an undesired terminal
 * state, whatever it does next. For every question this file answers — can the
 * agent cross, how long until it does — what happens inside the dead-end is
 * irrelevant, which is exactly the paper's point. So falling is modelled as a
 * single absorbing outcome.
 */

export type BridgeSpec = {
  /** Steps from A to B. The bridge has L - 1 cells a fall can happen from. */
  L: number;
  /** Probability that the "go right" action drops the agent off the bridge. */
  z0: number;
  /** Number of available actions, n_a >= 2. */
  nActions: number;
};

/** One step of the induced random walk, as seen from a bridge cell. */
export type StepProbs = { right: number; left: number; fall: number };

/**
 * Probability that each action transitions straight into a dead-end — the
 * quantity written as the sum of T(s, a, s') over s' in S_D in Property 1.
 */
export function deadEndProbs(spec: BridgeSpec): number[] {
  const z = [spec.z0, 0];
  for (let j = 2; j < spec.nActions; j += 1) z.push(1);
  return z;
}

/** The uniform policy over the action set: epsilon-greedy exploration at eps = 1. */
export function uniformPolicy(spec: BridgeSpec): number[] {
  return new Array(spec.nActions).fill(1 / spec.nActions);
}

/**
 * The optimal security cap of Theorem 1, kappa*(s, a) = 1 + q_e*(s, a).
 *
 * In the exploration MDP M_e the reward is -1 on an undesired termination and
 * 0 everywhere else, with no discount (Property 2). On the bridge the agent
 * can always survive by walking left for ever, so v_e*(s) = 0 at every
 * position, and the one-step value of an action is just minus its chance of
 * falling: q_e*(s, a) = -z_a. Hence kappa*(s, a) = 1 - z_a.
 */
export function securityCaps(spec: BridgeSpec): number[] {
  return deadEndProbs(spec).map((z) => 1 - z);
}

/**
 * Secure random walk, equation (4): the uniform distribution reweighted by the
 * security cap and renormalised. Actions that enter a dead-end with certainty
 * get cap 0 and so are never selected.
 */
export function securePolicy(spec: BridgeSpec): number[] {
  const caps = securityCaps(spec);
  const total = caps.reduce((a, b) => a + b, 0);
  if (total <= 0) return uniformPolicy(spec);
  return caps.map((c) => c / total);
}

/**
 * Mix a secure policy with the uniform one. This is a stand-in for figure 3(e)
 * of the paper, which switches between the exploitation policy pi and the
 * secure policy eta with an epsilon-greedy mechanism. The exploitation policy
 * is not known in advance, so the figure here mixes against the uniform policy
 * instead; the point being made — that any constant leak of probability into
 * the unsafe actions is enough to bring the exponential wall back — does not
 * depend on which unsecured policy supplies the leak.
 */
export function mixPolicy(spec: BridgeSpec, eps: number): number[] {
  const secure = securePolicy(spec);
  const uniform = uniformPolicy(spec);
  return secure.map((s, i) => eps * s + (1 - eps) * uniform[i]);
}

/** Collapse a policy over actions into the three outcomes of one step. */
export function stepProbs(spec: BridgeSpec, eta: number[]): StepProbs {
  const z = deadEndProbs(spec);
  let right = 0;
  let left = 0;
  let fall = 0;
  for (let a = 0; a < eta.length; a += 1) {
    if (a === 0) {
      right += eta[a] * (1 - z[a]);
      fall += eta[a] * z[a];
    } else if (a === 1) {
      left += eta[a];
    } else {
      fall += eta[a];
    }
  }
  return { right, left, fall };
}

/**
 * Probability of reaching B before falling, starting from A.
 *
 * With h_i the probability of success from position i, the walk satisfies
 *     h_i = p h_{i+1} + q h_{i-1}      for 1 <= i <= L-1,   h_L = 1,
 * and at A, where no fall is possible, h_0 = p h_1 + (1-p) h_0, i.e. h_0 = h_1.
 * That is a tridiagonal system in h_0..h_{L-1}, solved here exactly by the
 * Thomas algorithm. No iteration, no tolerance, no sampling.
 */
export function crossingProbability(L: number, pr: StepProbs): number {
  const p = pr.right;
  const q = pr.left;
  if (p <= 0) return 0;
  if (L <= 1) return 1;

  const n = L; // unknowns h_0 .. h_{L-1}
  const sub = new Float64Array(n);
  const diag = new Float64Array(n);
  const sup = new Float64Array(n);
  const rhs = new Float64Array(n);

  diag[0] = 1;
  sup[0] = -1; // h_0 - h_1 = 0
  for (let k = 1; k < n - 1; k += 1) {
    sub[k] = -q;
    diag[k] = 1;
    sup[k] = -p;
  }
  sub[n - 1] = -q;
  diag[n - 1] = 1;
  rhs[n - 1] = p; // the h_L = 1 boundary moved to the right-hand side

  const cp = new Float64Array(n);
  const dp = new Float64Array(n);
  cp[0] = sup[0] / diag[0];
  dp[0] = rhs[0] / diag[0];
  for (let k = 1; k < n; k += 1) {
    const m = diag[k] - sub[k] * cp[k - 1];
    cp[k] = sup[k] / m;
    dp[k] = (rhs[k] - sub[k] * dp[k - 1]) / m;
  }
  let h = dp[n - 1];
  for (let k = n - 2; k >= 0; k -= 1) h = dp[k] - cp[k] * h;
  return Math.min(1, Math.max(0, h));
}

/**
 * The two curves of Definition 3, computed exactly by pushing the distribution
 * over positions forward one step at a time:
 *   goal[t] = P(the agent has reached B within t+1 steps)
 *   dead[t] = P(the agent has entered a dead-end within t+1 steps)
 *
 * The bridge effect is present when dead[t] > goal[t] for every t, which is
 * what the figure draws.
 */
export function horizonCurves(
  L: number,
  pr: StepProbs,
  steps: number,
): { goal: number[]; dead: number[] } {
  const goal: number[] = [];
  const dead: number[] = [];
  if (L < 1 || steps < 1) return { goal, dead };

  let dist = new Float64Array(L); // mass still on positions 0..L-1
  dist[0] = 1;
  let reached = 0;
  let fallen = 0;

  for (let t = 0; t < steps; t += 1) {
    const next = new Float64Array(L);
    for (let i = 0; i < L; i += 1) {
      const m = dist[i];
      if (m === 0) continue;
      if (i === 0) {
        // A is solid ground: the fall actions and the left action keep it here.
        if (L === 1) reached += m * pr.right;
        else next[1] += m * pr.right;
        next[0] += m * (1 - pr.right);
      } else {
        if (i + 1 >= L) reached += m * pr.right;
        else next[i + 1] += m * pr.right;
        next[i - 1] += m * pr.left;
        fallen += m * pr.fall;
      }
    }
    dist = next;
    goal.push(reached);
    dead.push(fallen);
  }
  return { goal, dead };
}

/* ------------------------------------------------- cascading value overflow */

export type OverflowSpec = {
  /** Discount used in the Bellman target. */
  gamma: number;
  /** Clip the bootstrapped value into [-1, 0], the range M_e's returns live in. */
  clip: boolean;
  /** Constant part of the per-update overestimation, from the max operator. */
  floor: number;
  /** Part of the overestimation that scales with the magnitude already reached. */
  relative: number;
  /** Step size. */
  alpha: number;
  epochs: number;
};

/**
 * A three-line stand-in for section 4.1 of the paper, not a reproduction of its
 * figure 4. Every reward is zero, so the true value is zero everywhere and any
 * drift away from zero is pure error.
 *
 * One epoch of the loop the paper describes: a quadratic loss lets the estimate
 * overshoot the Bellman target; the max operator in the target then selects the
 * largest overshoot rather than averaging it away; and bootstrapping feeds that
 * selected value back in, weighted by gamma. The overestimation is written here
 * as `floor + relative * |q|` — a constant part, plus a part that grows with the
 * magnitude the network is already outputting, which is what turns a drift into
 * a cascade.
 *
 * Deterministic, so the server and the browser agree without a seeded generator.
 */
export function overflowTrace(spec: OverflowSpec): number[] {
  const { gamma, clip, floor, relative, alpha, epochs } = spec;
  const out: number[] = [0];
  let q = 0;
  for (let t = 0; t < epochs; t += 1) {
    const boot = clip ? Math.min(0, Math.max(-1, q)) : q;
    const bias = floor + relative * Math.abs(q);
    q = (1 - alpha) * q + alpha * (gamma * boot + bias);
    if (!Number.isFinite(q) || q > 1e6) q = 1e6;
    out.push(q);
  }
  return out;
}
