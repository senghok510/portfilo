"""Travelling-salesman pieces: instances, tour length, moves, and an exact solver.

Everything here is plain numpy. The exact solver is what makes the experiment
worth running: for a small instance we know the true optimum, so "how good is
simulated annealing" is a measured gap rather than a comparison against
whatever else we happened to try.
"""

from __future__ import annotations

import numpy as np

# --------------------------------------------------------------- instances


def random_instance(n: int, seed: int) -> np.ndarray:
    """n cities uniform in the unit square. Returns an (n, 2) array."""
    return np.random.default_rng(seed).random((n, 2))


def distance_matrix(xy: np.ndarray) -> np.ndarray:
    """Full Euclidean distance matrix, (n, n)."""
    diff = xy[:, None, :] - xy[None, :, :]
    return np.sqrt((diff**2).sum(-1))


def tour_length(d: np.ndarray, tour: np.ndarray) -> float:
    """Length of the closed tour that visits `tour` in order and returns home."""
    return float(d[tour, np.roll(tour, -1)].sum())


# ------------------------------------------------------------------- moves
#
# The move set is the whole reason annealing has anything to explore. We use
# 2-opt: pick two edges, delete them, and reconnect the tour the other way,
# which reverses the segment between them. It is the standard TSP neighbourhood
# and it has the useful property that the length change can be read off four
# distances instead of recomputing the whole tour.


def two_opt_delta(d: np.ndarray, tour: np.ndarray, i: int, j: int) -> float:
    """Change in tour length from reversing tour[i:j+1]. O(1), not O(n).

    Edges (i-1, i) and (j, j+1) are removed; (i-1, j) and (i, j+1) are added.
    """
    n = len(tour)
    a, b = tour[i - 1], tour[i]
    c, e = tour[j], tour[(j + 1) % n]
    if a == c or b == e:  # the two edges are the same edge
        return 0.0
    return float(d[a, c] + d[b, e] - d[a, b] - d[c, e])


def two_opt_apply(tour: np.ndarray, i: int, j: int) -> np.ndarray:
    """Return a new tour with tour[i:j+1] reversed."""
    out = tour.copy()
    out[i : j + 1] = out[i : j + 1][::-1]
    return out


def random_move(rng: np.random.Generator, n: int) -> tuple[int, int]:
    """A uniformly random 2-opt move, as a pair 1 <= i < j <= n-1."""
    i, j = rng.integers(1, n, size=2)
    if i > j:
        i, j = j, i
    return int(i), int(j)


# ---------------------------------------------------------- exact: Held-Karp


def held_karp(d: np.ndarray) -> tuple[float, np.ndarray]:
    """Exact shortest tour by dynamic programming over subsets.

    Runs in O(n^2 * 2^n) time and O(n * 2^n) memory, so it is usable up to
    about n = 15 and hopeless beyond it — which is the point of the whole
    field. Returns (length, tour) with city 0 first.
    """
    n = len(d)
    if n > 20:
        raise ValueError(f"held_karp is exponential; n={n} is too large")
    full = 1 << (n - 1)  # subsets of cities 1..n-1
    INF = np.inf
    # cost[S, j] = shortest path 0 -> (visiting exactly S) -> city j+1
    cost = np.full((full, n - 1), INF)
    parent = np.full((full, n - 1), -1, dtype=np.int16)
    for j in range(n - 1):
        cost[1 << j, j] = d[0, j + 1]
    for S in range(full):
        row = cost[S]
        for j in range(n - 1):
            base = row[j]
            if base == INF or not (S >> j) & 1:
                continue
            for k in range(n - 1):
                if (S >> k) & 1:
                    continue
                T = S | (1 << k)
                cand = base + d[j + 1, k + 1]
                if cand < cost[T, k]:
                    cost[T, k] = cand
                    parent[T, k] = j
    last = cost[full - 1] + d[1:, 0]
    j = int(np.argmin(last))
    best = float(last[j])
    # walk the parent pointers back to recover the tour
    order, S = [], full - 1
    while j >= 0:
        order.append(j + 1)
        pj = parent[S, j]
        S ^= 1 << j
        j = int(pj)
    return best, np.array([0] + order[::-1], dtype=np.int64)
