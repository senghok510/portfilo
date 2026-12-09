"use client";

import { useState } from "react";
import { Figure, Panel } from "@/components/figures/figure-kit";
import { M } from "@/components/formula";
import {
  LANDSCAPES,
  boltzmann,
  globalMin,
  histogram,
  runChain1D,
} from "@/lib/annealing-lab/anneal";
import { Slider, Stat } from "./controls";

const W = 560;
const H = 250;
const PAD = { l: 16, r: 16, t: 14, b: 20 };
const BINS = 110;
const STEPS = 6000;

export function TemperatureChain() {
  const [T, setT] = useState(0.6);
  const [stepSize, setStepSize] = useState(1.2);

  const L = LANDSCAPES[0];
  const [lo, hi] = L.domain;
  const g = globalMin(L);
  const plotW = W - PAD.l - PAD.r;
  const xAt = (x: number) => PAD.l + ((x - lo) / (hi - lo)) * plotW;

  // The chain, at a FIXED temperature: this figure is about the distribution
  // the Metropolis rule targets, not about annealing.
  const chain = runChain1D(L, {
    steps: STEPS,
    schedule: "constant",
    T0: T,
    Tend: T,
    stepSize,
    x0: 0,
    seed: 20250,
  });

  // Discard a burn-in so the histogram is of the stationary behaviour.
  const burn = Math.floor(STEPS * 0.1);
  const visited = chain.xs.slice(burn);
  const hist = histogram(visited, L.domain, BINS);
  const area = (visited.length * (hi - lo)) / BINS;
  const empirical = hist.map((c) => c / area);

  const exact = boltzmann(L, T, BINS);
  const peak = Math.max(...exact.p, ...empirical);

  // Total-variation-style agreement between the two curves, as a percentage.
  const tv =
    0.5 *
    exact.p.reduce((s, p, i) => s + Math.abs(p - empirical[i]) * ((hi - lo) / BINS), 0);

  // How much of the exact Boltzmann mass sits in the global basin?
  const basin = exact.xs.reduce(
    (s, x, i) => (Math.abs(x - g.x) < 1.1 ? s + exact.p[i] * exact.dx : s),
    0,
  );

  const yAt = (p: number) => PAD.t + (1 - p / (peak || 1)) * (H - PAD.t - PAD.b);
  const exactPath = exact.xs
    .map((x, i) => `${i === 0 ? "M" : "L"}${xAt(x).toFixed(1)} ${yAt(exact.p[i]).toFixed(1)}`)
    .join(" ");

  return (
    <Figure
      label="Figure 2 · interactive"
      title="What a fixed temperature is actually sampling"
      note={`${STEPS.toLocaleString()} Metropolis moves, first 10% discarded`}
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 2. The temperature is not a tuning knob, it is the target.
          </strong>{" "}
          Run the Metropolis rule at a fixed <M math="T" /> and it does not wander
          aimlessly: it converges to a specific distribution,{" "}
          <M math="p_T(x) \propto e^{-E(x)/T}" />, drawn here in black. The grey bars are
          where this one chain actually spent its time. Cooling concentrates that
          distribution onto the lowest-energy states, which is why annealing works at all
          — and simultaneously makes the chain slower to move between basins, which is why
          it fails when you cool too fast. Drag the temperature down and watch both happen
          at once: the black curve sharpens onto the answer, and the grey bars stop
          matching it.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_15rem]">
        <div className="min-w-0">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label={`At temperature ${T.toFixed(2)} the Boltzmann distribution puts ${(basin * 100).toFixed(0)} percent of its mass in the deepest basin, and the chain's histogram differs from it by ${(tv * 100).toFixed(0)} percent.`}
          >
            <text x={PAD.l} y={10} className="fill-stone-400 text-[10px]">
              where the chain spent its time (bars) vs the exact Boltzmann density (line)
            </text>
            <line
              x1={xAt(g.x)}
              y1={PAD.t}
              x2={xAt(g.x)}
              y2={H - PAD.b}
              stroke="#16a34a"
              strokeDasharray="4 3"
            />
            {empirical.map((p, i) =>
              p === 0 ? null : (
                <rect
                  key={i}
                  x={PAD.l + (i / BINS) * plotW}
                  y={yAt(p)}
                  width={Math.max(1.2, plotW / BINS - 0.4)}
                  height={H - PAD.b - yAt(p)}
                  fill="#a8a29e"
                  opacity={0.75}
                />
              ),
            )}
            <path d={exactPath} fill="none" stroke="#1c1917" strokeWidth={2} />
            <line x1={PAD.l} y1={H - PAD.b} x2={W - PAD.r} y2={H - PAD.b} stroke="#d6d3d1" />
            <text
              x={xAt(g.x)}
              y={H - PAD.b + 13}
              textAnchor="middle"
              className="fill-green-700 text-[10px]"
            >
              global minimum
            </text>
          </svg>
          <p className="mt-1 text-[11px] text-stone-500">
            The black line is computed exactly, by summing{" "}
            <M math="e^{-E(x)/T}" /> over a fine grid — possible here because{" "}
            <M math="x" /> is one-dimensional, and impossible for any problem you would
            actually use this on.
          </p>
        </div>

        <div className="space-y-3">
          <Panel title="At this temperature" tone="accent">
            <div className="space-y-1">
              <Stat
                label="mass in the deepest basin"
                value={`${(basin * 100).toFixed(1)}%`}
                tone="accent"
              />
              <Stat label="moves accepted" value={`${((chain.accepted / chain.proposed) * 100).toFixed(0)}%`} />
              <Stat
                label="of those, uphill"
                value={`${((chain.uphill / Math.max(1, chain.accepted)) * 100).toFixed(0)}%`}
              />
              <Stat
                label="chain vs exact"
                value={`${(tv * 100).toFixed(1)}% off`}
                tone="muted"
              />
            </div>
          </Panel>

          <Panel title="Settings">
            <div className="space-y-3">
              <Slider
                label={
                  <>
                    temperature <span className="normal-case">T</span>
                  </>
                }
                value={T}
                display={T.toFixed(3)}
                min={0.02}
                max={2}
                step={0.01}
                onChange={setT}
                valueText={`temperature ${T.toFixed(3)}`}
              />
              <Slider
                label="proposal size"
                value={stepSize}
                display={stepSize.toFixed(1)}
                min={0.2}
                max={4}
                step={0.1}
                onChange={setStepSize}
                hint="Bigger jumps mix between basins faster but are rejected more often."
              />
            </div>
          </Panel>

          <p className="text-[11px] leading-snug text-stone-500">
            {T > 1.1
              ? "Hot: the chain crosses the whole landscape easily, and the distribution it is sampling barely distinguishes the basins."
              : T > 0.35
                ? "Warm: the deepest basin is clearly favoured and the chain still crosses between basins often enough to find it."
                : T > 0.12
                  ? "Cool: almost all the mass is on the answer, but the chain now needs many moves to cross a barrier — the histogram is starting to disagree with the curve."
                  : "Cold: the target is essentially the answer alone, and the chain is effectively stuck wherever it happens to be. This is the trap annealing exists to avoid."}
          </p>
        </div>
      </div>
    </Figure>
  );
}
