"""Run the experiments for the simulated-annealing post and write results.json.

Deliberately small. The whole thing finishes in a couple of minutes on one CPU
core and needs nothing but numpy, because the point of the post is the
algorithm, not the scale.

    python scripts/annealing-lab/run.py

What it measures:

  1. Against a *proved* optimum (Held-Karp, n=12) -- how often each method
     actually finds the best tour, over many random seeds.
  2. How that depends on the move budget.
  3. How it depends on the starting temperature.
  4. On an instance too big to solve exactly (n=60) -- how the schedules
     compare to each other and to repeated hill climbing.
  5. One recorded run, for the figures.
"""

from __future__ import annotations

import argparse
import json
import math
import pathlib
import sys
import time

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

import anneal  # noqa: E402
import tsp  # noqa: E402

OUT = pathlib.Path(__file__).resolve().parents[2] / "lib" / "annealing-lab" / "results.json"

# The six methods compared. Every one of them proposes the same random 2-opt
# moves and gets the same total number of them, so the only difference is
# which proposals get accepted.
METHODS = [
    ("hill", "hill climbing", dict(schedule="zero", restarts=1)),
    ("restart", "hill climbing, 10 restarts", dict(schedule="zero", restarts=10)),
    ("constant", "fixed temperature", dict(schedule="constant", restarts=1)),
    ("geometric", "geometric cooling", dict(schedule="geometric", restarts=1)),
    ("linear", "linear cooling", dict(schedule="linear", restarts=1)),
    ("log", "logarithmic cooling", dict(schedule="logarithmic", restarts=1)),
]


def wilson(hits: int, n: int) -> tuple[float, float]:
    """Wilson 95% interval for a hit rate. Honest error bars on small counts."""
    if n == 0:
        return (0.0, 0.0)
    z, p = 1.96, hits / n
    denom = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / denom
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / denom
    return (max(0.0, centre - half), min(1.0, centre + half))


def summarise(lengths: list[float], opt: float, tol: float = 1e-9) -> dict:
    arr = np.array(lengths)
    hits = int((np.abs(arr - opt) < tol).sum())
    lo, hi = wilson(hits, len(arr))
    gaps = (arr - opt) / opt * 100
    return {
        "runs": len(arr),
        "hits": hits,
        "hitRate": hits / len(arr),
        "hitLo": lo,
        "hitHi": hi,
        "meanGap": float(gaps.mean()),
        "medianGap": float(np.median(gaps)),
        "worstGap": float(gaps.max()),
        "meanLength": float(arr.mean()),
    }


def exact_benchmark(instances, seeds, steps, T0_target):
    """How often does each method find the provably optimal tour?"""
    out = {}
    for mid, label, kw in METHODS:
        lengths, per_instance = [], []
        for d, opt in instances:
            T0 = anneal.auto_T0(d, target=T0_target)
            ls = [
                anneal.anneal(d, steps=steps, T0=T0, seed=s, **kw).best_length
                for s in range(seeds)
            ]
            per_instance.append(summarise(ls, opt)["hitRate"])
            lengths.extend((np.array(ls) - opt) / opt * 100)
        arr = np.array(lengths)
        hits = int((arr < 1e-7).sum())
        lo, hi = wilson(hits, len(arr))
        out[mid] = {
            "id": mid,
            "label": label,
            "runs": len(arr),
            "hits": hits,
            "hitRate": hits / len(arr),
            "hitLo": lo,
            "hitHi": hi,
            "meanGap": float(arr.mean()),
            "medianGap": float(np.median(arr)),
            "worstGap": float(arr.max()),
            "perInstanceHitRate": per_instance,
        }
        print(
            f"  {label:28s} optimum found {hits:4d}/{len(arr)}"
            f"  mean gap {arr.mean():5.2f}%  worst {arr.max():5.2f}%"
        )
    return out


def budget_sweep(instances, seeds, budgets, T0_target):
    """Hit rate against number of proposed moves, for hill climbing and SA."""
    rows = []
    for steps in budgets:
        row = {"steps": steps}
        for mid in ("hill", "restart", "geometric"):
            kw = dict(next(m for m in METHODS if m[0] == mid)[2])
            hits = tot = 0
            for d, opt in instances:
                T0 = anneal.auto_T0(d, target=T0_target)
                for s in range(seeds):
                    r = anneal.anneal(d, steps=steps, T0=T0, seed=s, **kw)
                    hits += abs(r.best_length - opt) < 1e-9
                    tot += 1
            row[mid] = hits / tot
        rows.append(row)
        print(
            f"  {steps:6d} moves   hill {row['hill']:.2f}"
            f"   restarts {row['restart']:.2f}   annealed {row['geometric']:.2f}"
        )
    return rows


def temperature_sweep(instances, seeds, steps, targets):
    """Does the textbook 'start hot' advice actually help?"""
    rows = []
    for target in targets:
        hits = tot = 0
        T0s = []
        for d, opt in instances:
            T0 = anneal.auto_T0(d, target=target)
            T0s.append(T0)
            for s in range(seeds):
                r = anneal.anneal(d, steps=steps, schedule="geometric", T0=T0, seed=s)
                hits += abs(r.best_length - opt) < 1e-9
                tot += 1
        lo, hi = wilson(hits, tot)
        rows.append(
            {
                "target": target,
                "T0": float(np.mean(T0s)),
                "hitRate": hits / tot,
                "hitLo": lo,
                "hitHi": hi,
                "runs": tot,
            }
        )
        print(
            f"  initial uphill acceptance {target:.2f} -> T0 {np.mean(T0s):.3f}"
            f"   optimum found {hits}/{tot}  [{lo:.2f}, {hi:.2f}]"
        )
    return rows


def big_instance(n, seed, seeds, steps, T0_target):
    """An instance too big to solve exactly. Compare against the best found."""
    xy = tsp.random_instance(n, seed)
    d = tsp.distance_matrix(xy)
    T0 = anneal.auto_T0(d, target=T0_target)
    results, best_overall, best_tour = {}, np.inf, None
    for mid, label, kw in METHODS:
        ls = []
        for s in range(seeds):
            r = anneal.anneal(d, steps=steps, T0=T0, seed=s, **kw)
            ls.append(r.best_length)
            if r.best_length < best_overall:
                best_overall, best_tour = r.best_length, r.best_tour
        results[mid] = {"id": mid, "label": label, "lengths": [float(x) for x in ls]}
    for mid in results:
        arr = np.array(results[mid]["lengths"])
        results[mid].update(
            {
                "mean": float(arr.mean()),
                "best": float(arr.min()),
                "excessMean": float((arr.mean() - best_overall) / best_overall * 100),
                "excessBest": float((arr.min() - best_overall) / best_overall * 100),
            }
        )
        print(
            f"  {results[mid]['label']:28s} mean {arr.mean():7.3f}"
            f"  best {arr.min():7.3f}   (+{results[mid]['excessMean']:5.2f}% mean)"
        )
    return {
        "n": n,
        "seed": seed,
        "cities": [[float(a), float(b)] for a, b in xy],
        "T0": float(T0),
        "steps": steps,
        "seeds": seeds,
        "bestFound": float(best_overall),
        "bestTour": [int(i) for i in best_tour],
        "methods": results,
    }


def recorded_run(n, seed, steps, T0_target):
    """One annealing run, recorded, plus snapshots of the tour along the way."""
    xy = tsp.random_instance(n, seed)
    d = tsp.distance_matrix(xy)
    T0 = anneal.auto_T0(d, target=T0_target)
    # Snapshots are taken inside this one run, so each is the tour as it
    # actually stood at that point -- not a separate shorter anneal, which
    # would have followed a different (compressed) temperature schedule.
    r = anneal.anneal(
        d,
        steps=steps,
        schedule="geometric",
        T0=T0,
        seed=11,
        record_every=steps // 120,
        snapshot_at=(0.0, 0.05, 0.15, 0.35, 0.6, 1.0),
    )
    snaps = r.snapshots
    print(
        f"  recorded {len(r.trace.step)} points, {len(snaps)} snapshots;"
        f" final {r.best_length:.4f}"
    )
    return {
        "n": n,
        "seed": seed,
        "cities": [[float(a), float(b)] for a, b in xy],
        "T0": float(T0),
        "steps": steps,
        "finalLength": float(r.best_length),
        "acceptedFraction": r.accepted / r.proposed,
        "uphillFraction": r.uphill_accepted / r.proposed,
        "trace": {
            "step": r.trace.step,
            "temperature": [float(x) for x in r.trace.temperature],
            "current": [float(x) for x in r.trace.current],
            "best": [float(x) for x in r.trace.best],
            "acceptRate": [float(x) for x in r.trace.accept_rate],
            "uphillRate": [float(x) for x in r.trace.uphill_rate],
        },
        "snapshots": snaps,
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--n", type=int, default=12, help="size of the exactly solvable instances")
    ap.add_argument("--instances", type=int, default=3)
    ap.add_argument("--seeds", type=int, default=200, help="runs per method per instance")
    ap.add_argument("--steps", type=int, default=3000, help="proposed moves per run")
    ap.add_argument("--target", type=float, default=0.5, help="initial uphill acceptance rate")
    ap.add_argument("--big-n", type=int, default=60)
    ap.add_argument("--big-steps", type=int, default=40000)
    ap.add_argument("--big-seeds", type=int, default=20)
    args = ap.parse_args()

    t_start = time.time()
    print(f"solving {args.instances} instances of n={args.n} exactly ...")
    instances = []
    for k in range(args.instances):
        d = tsp.distance_matrix(tsp.random_instance(args.n, 100 + k))
        opt, tour = tsp.held_karp(d)
        assert abs(opt - tsp.tour_length(d, tour)) < 1e-9
        instances.append((d, opt))
        print(f"  instance {k}: optimal tour {opt:.4f}")

    print(f"\n1. finding the optimum ({args.seeds} runs x {args.instances} instances each)")
    exact = exact_benchmark(instances, args.seeds, args.steps, args.target)

    print("\n2. how it depends on the move budget")
    budgets = budget_sweep(
        instances, max(50, args.seeds // 4), [250, 500, 1000, 2000, 4000, 8000], args.target
    )

    print("\n3. how it depends on the starting temperature")
    temps = temperature_sweep(
        instances, max(50, args.seeds // 2), args.steps, [0.9, 0.8, 0.5, 0.3, 0.1, 0.02]
    )

    print(f"\n4. one instance too big to solve exactly (n={args.big_n})")
    big = big_instance(args.big_n, 7, args.big_seeds, args.big_steps, args.target)

    print("\n5. one recorded run")
    rec = recorded_run(24, 5, 20000, args.target)

    # The exactly solved instance the figures draw.
    show_d = tsp.distance_matrix(tsp.random_instance(args.n, 100))
    show_opt, show_tour = tsp.held_karp(show_d)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        json.dumps(
            {
                "config": {
                    "n": args.n,
                    "instances": args.instances,
                    "seeds": args.seeds,
                    "steps": args.steps,
                    "target": args.target,
                    "moveSet": "random 2-opt",
                    "runtimeSeconds": round(time.time() - t_start, 1),
                },
                "exactInstance": {
                    "n": args.n,
                    "seed": 100,
                    "cities": [
                        [float(a), float(b)] for a, b in tsp.random_instance(args.n, 100)
                    ],
                    "optimalLength": float(show_opt),
                    "optimalTour": [int(i) for i in show_tour],
                },
                "exact": exact,
                "budget": budgets,
                "temperature": temps,
                "big": big,
                "recorded": rec,
            },
            indent=1,
        )
    )
    print(f"\nwrote {OUT}  ({time.time() - t_start:.0f}s total)")


if __name__ == "__main__":
    main()
