# annealing-lab

The experiment behind the [simulated annealing post](../../app/blog/simulated-annealing/page.tsx).

Small on purpose: three instances small enough to solve **exactly**, one instance
that is not, and a few thousand runs of each method. numpy is the only
dependency and the whole thing finishes in about four minutes on one CPU core.

## Run it

```bash
pip install "numpy>=1.26"
python scripts/annealing-lab/run.py
```

A faster first look:

```bash
python scripts/annealing-lab/run.py --seeds 50 --big-seeds 5
```

It writes `lib/annealing-lab/results.json`, which every figure and every number
in the post reads from. Re-running with different settings updates both.

## Files

| file | what is in it |
| --- | --- |
| `tsp.py` | instances, tour length, the 2-opt move, and `held_karp` — an exact `O(n² 2ⁿ)` solver, usable to about n = 15 |
| `anneal.py` | `accept` (the Metropolis rule), the four cooling schedules, `auto_T0`, and the run loop |
| `run.py` | the five experiments and the JSON export |

## Flags

| flag | default | meaning |
| --- | --- | --- |
| `--n` | 12 | size of the exactly solvable instances |
| `--instances` | 3 | how many of them |
| `--seeds` | 200 | runs per method per instance |
| `--steps` | 3000 | proposed moves per run |
| `--target` | 0.5 | uphill acceptance rate `auto_T0` aims for at the start |
| `--big-n` | 60 | the instance that is too large to solve exactly |
| `--big-steps` | 40000 | moves per run on it |
| `--big-seeds` | 20 | runs per method on it |

## What it measures

1. **Against a proved optimum.** Held–Karp gives the true shortest tour for
   n = 12, so "did it find the answer" is a fact rather than a comparison
   between heuristics. Six methods, identical move set, identical budget.
2. **Budget sweep.** Hit rate against number of proposed moves. This is the
   panel that shows hill climbing flattening while annealing keeps improving.
3. **Starting temperature sweep.** Whether the usual "start hot" advice helps.
4. **A harder instance.** n = 60, measured against the best tour found anywhere
   in the run, because nothing else is available.
5. **One recorded run**, with the tour snapshotted *inside* the run at six
   points — not re-run with a shorter budget, which would follow a different
   (compressed) schedule and misrepresent what the reader is looking at.

## Reproducibility

Every run is seeded. `anneal.anneal(..., seed=s)` builds its own
`np.random.default_rng(s)`, and the methods are compared at matching seeds, so
differences between rows are differences between methods and not between random
draws. The reported tour lengths are recomputed from the final tour rather than
accumulated from deltas, because tens of thousands of incremental updates drift.

The hit-rate intervals are Wilson 95% intervals. Where two of them overlap, the
ordering of those two rows is not evidence of anything.

## A note on the numbers

Uniform random points in the unit square is the easy case for the travelling
salesman. Nothing here is a claim about TSP solvers in general — a serious one
uses Lin–Kernighan moves and branch-and-bound and would beat everything in this
directory. The comparison is between *temperature policies on a fixed move set*.
