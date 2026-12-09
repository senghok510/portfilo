"use client";

import { useState } from "react";
import { Figure, Panel } from "@/components/figures/figure-kit";
import { M } from "@/components/formula";
import { acceptProb } from "@/lib/annealing-lab/anneal";
import { Slider, Stat } from "./controls";

const W = 560;
const H = 230;
const PAD = { l: 46, r: 14, t: 16, b: 34 };
const DMAX = 3;

/** Temperatures drawn as fixed reference curves, hottest first. */
const REFS = [
  { T: 2, color: "#d97706" },
  { T: 0.5, color: "#0891b2" },
  { T: 0.1, color: "#7c3aed" },
];

function curve(T: number) {
  const pts: string[] = [];
  const n = 160;
  for (let i = 0; i <= n; i += 1) {
    const d = (-DMAX + (2 * DMAX * i) / n) as number;
    const x = PAD.l + ((d + DMAX) / (2 * DMAX)) * (W - PAD.l - PAD.r);
    const y = PAD.t + (1 - acceptProb(d, T)) * (H - PAD.t - PAD.b);
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

export function AcceptanceRule() {
  const [T, setT] = useState(0.5);
  const [delta, setDelta] = useState(0.8);

  const p = acceptProb(delta, T);
  const dx = PAD.l + ((delta + DMAX) / (2 * DMAX)) * (W - PAD.l - PAD.r);
  const dy = PAD.t + (1 - p) * (H - PAD.t - PAD.b);
  const zeroX = PAD.l + (W - PAD.l - PAD.r) / 2;

  return (
    <Figure
      label="Figure 1 · interactive"
      title="The whole algorithm, in one line"
      note="P(accept) = min(1, exp(−ΔE/T))"
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 1. Everything else is bookkeeping.
          </strong>{" "}
          A proposed move changes the energy by <M math="\Delta E" />. Downhill moves (left
          half) are always taken, which is why the curves are flat at 1 there. Uphill moves
          are taken with probability <M math="e^{-\Delta E / T}" />, and the temperature sets
          how fast that decays. At <M math="T \to 0" /> the curve becomes a step and the
          method is hill climbing; at large <M math="T" /> it flattens towards 1 and the
          method is a random walk that ignores the energy entirely. Annealing is the decision
          to slide from the second regime to the first while the search runs.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_15rem]">
        <div className="min-w-0">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label={`Acceptance probability against energy change. At temperature ${T.toFixed(2)}, a move that raises the energy by ${delta.toFixed(2)} is accepted with probability ${p.toFixed(3)}.`}
          >
            {/* axes */}
            <line x1={PAD.l} y1={PAD.t} x2={PAD.l} y2={H - PAD.b} stroke="#d6d3d1" />
            <line
              x1={PAD.l}
              y1={H - PAD.b}
              x2={W - PAD.r}
              y2={H - PAD.b}
              stroke="#d6d3d1"
            />
            {[0, 0.5, 1].map((v) => (
              <g key={v}>
                <line
                  x1={PAD.l}
                  y1={PAD.t + (1 - v) * (H - PAD.t - PAD.b)}
                  x2={W - PAD.r}
                  y2={PAD.t + (1 - v) * (H - PAD.t - PAD.b)}
                  stroke="#f5f5f4"
                />
                <text
                  x={PAD.l - 7}
                  y={PAD.t + (1 - v) * (H - PAD.t - PAD.b) + 3.5}
                  textAnchor="end"
                  className="fill-stone-400 font-mono text-[10px]"
                >
                  {v.toFixed(1)}
                </text>
              </g>
            ))}
            {/* the ΔE = 0 divide */}
            <line
              x1={zeroX}
              y1={PAD.t}
              x2={zeroX}
              y2={H - PAD.b}
              stroke="#a8a29e"
              strokeDasharray="3 3"
            />
            <text
              x={zeroX - 5}
              y={PAD.t + 10}
              textAnchor="end"
              className="fill-stone-400 text-[10px]"
            >
              downhill
            </text>
            <text x={zeroX + 5} y={PAD.t + 10} className="fill-stone-400 text-[10px]">
              uphill
            </text>

            {REFS.map((r) => (
              <path
                key={r.T}
                d={curve(r.T)}
                fill="none"
                stroke={r.color}
                strokeWidth={1.3}
                opacity={0.45}
              />
            ))}
            {/* the live curve */}
            <path d={curve(T)} fill="none" stroke="#2563eb" strokeWidth={2.4} />
            {/* the live point */}
            <line
              x1={dx}
              y1={dy}
              x2={dx}
              y2={H - PAD.b}
              stroke="#2563eb"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            <circle cx={dx} cy={dy} r={5} fill="#2563eb" />

            {[-3, -1.5, 0, 1.5, 3].map((d) => (
              <text
                key={d}
                x={PAD.l + ((d + DMAX) / (2 * DMAX)) * (W - PAD.l - PAD.r)}
                y={H - PAD.b + 14}
                textAnchor="middle"
                className="fill-stone-400 font-mono text-[10px]"
              >
                {d}
              </text>
            ))}
            <text
              x={W - PAD.r}
              y={H - 6}
              textAnchor="end"
              className="fill-stone-400 text-[10px]"
            >
              energy change ΔE of the proposed move
            </text>
          </svg>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-stone-500">
            <span className="font-medium text-accent">the temperature you set</span>
            {REFS.map((r) => (
              <span key={r.T} style={{ color: r.color }}>
                T = {r.T}
              </span>
            ))}
          </p>
        </div>

        <div className="space-y-3">
          <Panel title="Try it">
            <div className="space-y-3">
              <Slider
                label={
                  <>
                    temperature <span className="normal-case">T</span>
                  </>
                }
                value={T}
                display={T.toFixed(2)}
                min={0}
                max={2}
                step={0.01}
                onChange={setT}
                valueText={`temperature ${T.toFixed(2)}`}
              />
              <Slider
                label="energy change"
                value={delta}
                display={delta > 0 ? `+${delta.toFixed(2)}` : delta.toFixed(2)}
                min={-DMAX}
                max={DMAX}
                step={0.05}
                onChange={setDelta}
                valueText={`energy change ${delta.toFixed(2)}`}
              />
            </div>
          </Panel>
          <Panel title="This move" tone="accent">
            <div className="space-y-1">
              <Stat
                label={delta <= 0 ? "downhill, so" : "uphill, so"}
                value={`${(p * 100).toFixed(1)}%`}
                tone="accent"
              />
              <Stat
                label="rejected"
                value={`${((1 - p) * 100).toFixed(1)}%`}
                tone="muted"
              />
            </div>
            <p className="mt-2 text-[11px] leading-snug text-stone-500">
              {delta <= 0
                ? "A move that does not raise the energy is always accepted, at every temperature. The rule only has to decide about uphill moves."
                : T <= 0.001
                  ? "At zero temperature this move is impossible, however small the increase. That is hill climbing, and it is why hill climbing cannot leave a local minimum."
                  : p > 0.6
                    ? "Accepted most of the time: at this temperature the search barely feels the energy and is close to a random walk."
                    : p < 0.02
                      ? "Almost never accepted. The search is effectively greedy again and can only refine what it has already found."
                      : "Accepted sometimes. This is the regime that does the work: good moves are preferred, but the search can still climb out of a basin."}
            </p>
          </Panel>
        </div>
      </div>
    </Figure>
  );
}
