"use client";

import { useState } from "react";
import { Figure, Panel } from "@/components/figures/figure-kit";
import {
  LANDSCAPES,
  type ScheduleId,
  endpoints,
  globalMin,
  histogram,
  localMinima,
} from "@/lib/annealing-lab/anneal";
import { Choice, Slider, Stat } from "./controls";

const W = 560;
const TOP_H = 185;
const STRIP_H = 46;
const PAD = { l: 14, r: 14, t: 12, b: 18 };
const BINS = 90;
const RUNS = 200;

const METHODS: { id: ScheduleId; name: string; color: string; blurb: string }[] = [
  { id: "zero", name: "Hill climbing", color: "#b45309", blurb: "T = 0 throughout" },
  { id: "constant", name: "Fixed temperature", color: "#7c3aed", blurb: "never cools" },
  { id: "geometric", name: "Annealed", color: "#2563eb", blurb: "cools to almost zero" },
];

export function SearchRace() {
  const [lid, setLid] = useState(LANDSCAPES[0].id);
  const [steps, setSteps] = useState(800);
  const [T0, setT0] = useState(1.5);
  const [stepSize, setStepSize] = useState(1.5);

  const L = LANDSCAPES.find((l) => l.id === lid)!;
  const g = globalMin(L);
  const mins = localMinima(L);
  const [lo, hi] = L.domain;
  const plotW = W - PAD.l - PAD.r;
  const xAt = (x: number) => PAD.l + ((x - lo) / (hi - lo)) * plotW;

  // The landscape curve, scaled to the panel.
  const samples = 240;
  const es: number[] = [];
  for (let i = 0; i <= samples; i += 1) es.push(L.E(lo + ((hi - lo) * i) / samples));
  const eMin = Math.min(...es);
  const eMax = Math.max(...es);
  // Low energy at the BOTTOM: a minimum should look like a valley, which is
  // the whole visual metaphor the figure is trading on.
  const yAt = (e: number) =>
    PAD.t + (1 - (e - eMin) / (eMax - eMin || 1)) * (TOP_H - PAD.t - PAD.b);
  const path = es
    .map((e, i) => `${i === 0 ? "M" : "L"}${xAt(lo + ((hi - lo) * i) / samples).toFixed(1)} ${yAt(e).toFixed(1)}`)
    .join(" ");

  const runs = METHODS.map((m) => {
    const r = endpoints(
      L,
      { steps, schedule: m.id, T0, Tend: 0.004, stepSize },
      RUNS,
      1234,
    );
    return { ...m, ...r, hist: histogram(r.finalX, L.domain, BINS) };
  });
  const histMax = Math.max(1, ...runs.flatMap((r) => r.hist));

  return (
    <Figure
      label="Figure 3 · interactive"
      title="Two hundred searches, three temperature policies"
      note={`${RUNS} runs each · ${steps} moves each · identical starts`}
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 3. The same search, run hot, cold, and cooling.
          </strong>{" "}
          Every run proposes the same kind of move and gets the same budget; the only
          difference is the temperature policy. Two numbers are reported because they
          disagree. <em>Visited</em> counts runs whose best point was ever in the deepest
          basin; <em>ended</em> counts runs still there when the budget ran out. A hot chain
          scores well on the first and badly on the second — it walks past the answer without
          stopping — and on a real problem, where you cannot recognise the optimum when you
          see it, the second is the one you keep. Switching to the single bowl is the
          control: with nothing to escape, hill climbing wins and annealing only wastes
          moves.
        </>
      }
    >
      <div className="space-y-4">
        <div className="min-w-0">
          <svg
            viewBox={`0 0 ${W} ${TOP_H + STRIP_H * METHODS.length + 14}`}
            className="h-auto w-full"
            role="img"
            aria-label={`Energy landscape with ${mins.length} local minima. Of ${RUNS} runs each, hill climbing ended in the deepest basin ${runs[0].endedGlobal} times, a fixed temperature ${runs[1].endedGlobal} times, and annealing ${runs[2].endedGlobal} times.`}
          >
            <text x={PAD.l} y={10} className="fill-stone-400 text-[10px]">
              the energy landscape, E(x)
            </text>
              {/* every local minimum, with the global one picked out */}
            {mins.map((m) => {
              // globalMin and localMinima scan grids of different resolutions,
              // so the same minimum lands on slightly different x values in
              // each. Match within a grid step rather than exactly.
              const isGlobal = Math.abs(m.x - g.x) < (hi - lo) / 400;
              return (
                <line
                  key={m.x}
                  x1={xAt(m.x)}
                  y1={PAD.t}
                  x2={xAt(m.x)}
                  y2={TOP_H + STRIP_H * METHODS.length}
                  stroke={isGlobal ? "#16a34a" : "#e7e5e4"}
                  strokeWidth={isGlobal ? 1.5 : 1}
                  strokeDasharray={isGlobal ? "4 3" : undefined}
                />
              );
            })}
            <path d={path} fill="none" stroke="#44403c" strokeWidth={1.8} />
            <circle cx={xAt(g.x)} cy={yAt(g.E)} r={4} fill="#16a34a" />
            <text
              x={xAt(g.x)}
              y={yAt(g.E) - 9}
              textAnchor="middle"
              className="fill-green-700 text-[10px] font-medium"
            >
              global minimum
            </text>

            {runs.map((r, k) => {
              const y0 = TOP_H + k * STRIP_H;
              return (
                <g key={r.id}>
                  <text x={PAD.l} y={y0 + 10} className="fill-stone-500 text-[10px]">
                    {r.name}
                  </text>
                  {r.hist.map((c, i) =>
                    c === 0 ? null : (
                      <rect
                        key={i}
                        x={PAD.l + (i / BINS) * plotW}
                        y={y0 + STRIP_H - 4 - (c / histMax) * (STRIP_H - 18)}
                        width={Math.max(1.5, plotW / BINS - 0.5)}
                        height={(c / histMax) * (STRIP_H - 18)}
                        fill={r.color}
                        opacity={0.85}
                      />
                    ),
                  )}
                  <line
                    x1={PAD.l}
                    y1={y0 + STRIP_H - 4}
                    x2={W - PAD.r}
                    y2={y0 + STRIP_H - 4}
                    stroke="#e7e5e4"
                  />
                </g>
              );
            })}
          </svg>
          <p className="mt-1 text-[11px] text-stone-500">
            Each strip is where those 200 searches <em>finished</em>, as a histogram over the
            same axis as the landscape above it. The dashed green line is the true global
            minimum, found by scanning a fine grid; the pale lines are the other local minima.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Panel title="Where they ended up">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[10px] tracking-[0.08em] text-stone-400 uppercase">
                  <th className="text-left font-semibold">method</th>
                  <th className="text-right font-semibold">visited</th>
                  <th className="text-right font-semibold">ended</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td className="py-0.5 text-[11px]" style={{ color: r.color }}>
                      {r.name}
                    </td>
                    <td className="py-0.5 text-right font-mono text-xs tabular-nums text-stone-400">
                      {r.foundGlobal}
                    </td>
                    <td className="py-0.5 text-right font-mono text-xs tabular-nums text-stone-900">
                      {r.endedGlobal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[11px] leading-snug text-stone-400">
              Out of {RUNS}. &ldquo;Visited&rdquo; is best-ever, &ldquo;ended&rdquo; is where
              the run actually stopped.
            </p>
          </Panel>

          <Choice
            label="landscape"
            options={LANDSCAPES.map((l) => ({ id: l.id, name: l.name, blurb: l.blurb }))}
            value={lid}
            onChange={setLid}
          />

          <Panel title="Settings">
            <div className="space-y-3">
              <Slider
                label="moves per run"
                value={steps}
                display={String(steps)}
                min={100}
                max={2000}
                step={100}
                onChange={setSteps}
              />
              <Slider
                label={
                  <>
                    starting <span className="normal-case">T</span>
                  </>
                }
                value={T0}
                display={T0.toFixed(2)}
                min={0.1}
                max={4}
                step={0.1}
                onChange={setT0}
                valueText={`starting temperature ${T0.toFixed(2)}`}
              />
              <Slider
                label="proposal size"
                value={stepSize}
                display={stepSize.toFixed(1)}
                min={0.2}
                max={3}
                step={0.1}
                onChange={setStepSize}
                hint="How far a proposed move can jump. It matters as much as the temperature does."
              />
              <Stat label="local minima here" value={mins.length} tone="muted" />
            </div>
          </Panel>
        </div>
      </div>
    </Figure>
  );
}
