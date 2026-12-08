"""The Metropolis rule, and simulated annealing built on top of it.

The whole algorithm is the `accept` function below. Everything else is
bookkeeping: which move to propose, how to cool, what to record.

Hill climbing is not implemented separately — it is this same loop run at
T = 0, which is the cleanest way to see that greedy search is the zero
temperature special case rather than a different algorithm.
"""

from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np

import tsp

# ------------------------------------------------------------- the rule


def accept(delta: float, T: float, u: float) -> bool:
    """The Metropolis acceptance rule.

    delta is E(new) - E(old). A move that lowers the energy is always taken.
    A move that raises it is taken with probability exp(-delta / T), which is
    compared against a uniform draw u. At T = 0 nothing uphill is ever taken.
    """
    if delta <= 0:
        return True
    if T <= 0:
        return False
    return u < np.exp(-delta / T)


def auto_T0(d: np.ndarray, *, target: float = 0.8, samples: int = 2000, seed: int = 0) -> float:
    """Pick a starting temperature from the instance instead of by taste.

    Sample random moves from random tours, take the mean energy increase of the
    uphill ones, and solve exp(-mean_uphill / T) = target for T. The usual
    advice is to start hot enough that most uphill moves are accepted; target
    is that initial uphill acceptance rate.
    """
    n = len(d)
    rng = np.random.default_rng(seed)
    ups = []
    tour = rng.permutation(n)
    for _ in range(samples):
        i, j = tsp.random_move(rng, n)
        delta = tsp.two_opt_delta(d, tour, i, j)
        if delta > 0:
            ups.append(delta)
        if rng.random() < 0.1:  # keep wandering so we see varied tours
            tour = rng.permutation(n)
    mean_up = float(np.mean(ups)) if ups else 1.0
    return float(-mean_up / np.log(target))


# -------------------------------------------------------------- schedules
#
# Each schedule maps a fraction of the budget already spent, t in [0, 1], to a
# temperature. They are written to start at T0 so that the only thing that
# differs between them is the shape of the descent.


def geometric(T0: float, T_end: float):
    """T0 * (T_end / T0)^t. A straight line on a log axis; the usual choice."""
    ratio = T_end / T0

    def f(t: float) -> float:
        return T0 * ratio**t

    return f


def linear(T0: float, T_end: float):
    """T0 + (T_end - T0) * t. Spends much longer hot than geometric does."""

    def f(t: float) -> float:
        return T0 + (T_end - T0) * t

    return f


def logarithmic(T0: float, steps: int):
    """T0 / log2(2 + t * steps).

    The shape the convergence theorems ask for. It is so slow that over any
    budget you would actually spend, the temperature barely moves -- which is
    the practical content of those theorems.
    """

    def f(t: float) -> float:
        return T0 / np.log2(2.0 + t * steps)

    return f


def constant(T0: float):
    """No cooling at all: plain Metropolis at a fixed temperature."""

    def f(t: float) -> float:
        return T0

    return f


SCHEDULES = {
    "geometric": "T0 * (T_end/T0)^t",
    "linear": "T0 + (T_end - T0) * t",
    "logarithmic": "T0 / log2(2 + t*steps)",
    "constant": "T0",
    "zero": "0 (hill climbing)",
}


def make_schedule(name: str, T0: float, T_end: float, steps: int):
    if name == "geometric":
        return geometric(T0, T_end)
    if name == "linear":
        return linear(T0, T_end)
    if name == "logarithmic":
        return logarithmic(T0, steps)
    if name == "constant":
        return constant(T0)
    if name == "zero":
        return constant(0.0)
    raise ValueError(f"unknown schedule {name!r}")


# ----------------------------------------------------------------- the run


@dataclass
class Trace:
    """Recorded every `every` steps, for the figures."""

    step: list[int] = field(default_factory=list)
    temperature: list[float] = field(default_factory=list)
    current: list[float] = field(default_factory=list)
    best: list[float] = field(default_factory=list)
    accept_rate: list[float] = field(default_factory=list)
    uphill_rate: list[float] = field(default_factory=list)


@dataclass
class Result:
    best_length: float
    final_length: float
    best_tour: np.ndarray
    accepted: int
    uphill_accepted: int
    proposed: int
    trace: Trace | None
    snapshots: list[dict]


def anneal(
    d: np.ndarray,
    *,
    steps: int,
    schedule: str = "geometric",
    T0: float = 0.3,
    T_end: float = 1e-3,
    seed: int = 0,
    restarts: int = 1,
    record_every: int = 0,
    snapshot_at: tuple[float, ...] = (),
) -> Result:
    """Run simulated annealing on a distance matrix.

    `restarts` splits the budget into that many independent runs from fresh
    random tours, keeping the best. restarts > 1 with schedule "zero" is
    random-restart hill climbing, the baseline worth beating.
    """
    n = len(d)
    rng = np.random.default_rng(seed)
    per_run = steps // restarts
    temp_of = make_schedule(schedule, T0, T_end, per_run)

    trace = Trace() if record_every else None
    # Snapshot step indices, within a single run, of the tour as it then stands.
    snap_steps = {max(0, min(per_run - 1, int(round(f * (per_run - 1))))): f
                  for f in snapshot_at}
    snapshots: list[dict] = []
    best_length = np.inf
    best_tour = None
    accepted = uphill = proposed = 0
    win_acc = win_up = win_n = 0  # counters for the rolling rate in the trace

    for run in range(restarts):
        tour = rng.permutation(n)
        length = tsp.tour_length(d, tour)
        run_best, run_best_tour = length, tour.copy()

        for s in range(per_run):
            T = temp_of(s / max(1, per_run - 1))
            i, j = tsp.random_move(rng, n)
            delta = tsp.two_opt_delta(d, tour, i, j)
            proposed += 1
            win_n += 1
            if accept(delta, T, rng.random()):
                tour = tsp.two_opt_apply(tour, i, j)
                length += delta
                accepted += 1
                win_acc += 1
                if delta > 0:
                    uphill += 1
                    win_up += 1
                if length < run_best:
                    run_best, run_best_tour = length, tour.copy()

            if run == 0 and s in snap_steps:
                snapshots.append(
                    {
                        "frac": snap_steps[s],
                        "step": s,
                        "temperature": float(T),
                        "length": float(tsp.tour_length(d, tour)),
                        "tour": [int(c) for c in tour],
                    }
                )

            if record_every and (s % record_every == 0 or s == per_run - 1):
                trace.step.append(run * per_run + s)
                trace.temperature.append(float(T))
                trace.current.append(float(length))
                trace.best.append(float(min(run_best, best_length)))
                trace.accept_rate.append(win_acc / max(1, win_n))
                trace.uphill_rate.append(win_up / max(1, win_n))
                win_acc = win_up = win_n = 0

        if run_best < best_length:
            best_length, best_tour = run_best, run_best_tour

    # `length` drifts by floating-point accumulation over many deltas; recompute
    # the number we report from the tour itself.
    return Result(
        best_length=tsp.tour_length(d, best_tour),
        final_length=tsp.tour_length(d, tour),
        best_tour=best_tour,
        accepted=accepted,
        uphill_accepted=uphill,
        proposed=proposed,
        trace=trace,
        snapshots=snapshots,
    )
