"use client";

import { useState } from "react";
import { Slider, Stat } from "@/components/annealing/controls";
import { Figure, Panel } from "@/components/figures/figure-kit";
import {
  crossingProbability,
  mixPolicy,
  securePolicy,
  stepProbs,
  uniformPolicy,
  type BridgeSpec,
} from "@/lib/dead-ends/bridge";

/**
 * Figure 5 — the exponential wall, and what removing the lethal actions does
 * to its slope. Every point is an exact tridiagonal solve for the probability
 * that one episode of exploration ends at the reward rather than in a fall.
 */

const W = 480;
const H = 232;
const PAD = { l: 44, r: 10, t: 12, b: 26 };
const PLOT_W = W - PAD.l - PAD.r;
const PLOT_H = H - PAD.t - PAD.b;
const L_MIN = 3;
const L_MAX = 40;
const LOG_LO = -20;

const yAt = (p: number) => {
  const l = Math.log10(Math.max(p, Math.pow(10, LOG_LO)));
  return PAD.t + (1 - (l - LOG_LO) / -LOG_LO) * PLOT_H;
};
const xAt = (L: number) => PAD.l + ((L - L_MIN) / (L_MAX - L_MIN)) * PLOT_W;

function episodes(h: number) {
  if (h <= 0) return "never";
  const n = 1 / h;
  if (n < 10) return n.toFixed(1);
  if (n < 1e6) return Math.round(n).toLocaleString("en-GB");
  return n.toExponential(1);
}

function sci(p: number) {
  if (p <= 0) return "0";
  if (p >= 0.001) return p.toFixed(4);
  const e = Math.floor(Math.log10(p));
  return `${(p / Math.pow(10, e)).toFixed(1)}e${e}`;
}

export function CrossingOdds() {
  const [L, setL] = useState(15);
  const [z0, setZ0] = useState(0.01);
  const [nActions, setNActions] = useState(3);
  const [eps, setEps] = useState(0.8);

  const at = (len: number, kind: "uniform" | "mix" | "secure") => {
    const spec: BridgeSpec = { L: len, z0, nActions };
    const eta =
      kind === "uniform"
        ? uniformPolicy(spec)
        : kind === "secure"
          ? securePolicy(spec)
          : mixPolicy(spec, eps);
    return crossingProbability(len, stepProbs(spec, eta));
  };

  const curves = (["uniform", "mix", "secure"] as const).map((kind) => {
    const pts: string[] = [];
    for (let len = L_MIN; len <= L_MAX; len += 1) {
      pts.push(`${len === L_MIN ? "M" : "L"}${xAt(len).toFixed(1)} ${yAt(at(len, kind)).toFixed(1)}`);
    }
    return { kind, d: pts.join(" ") };
  });

  const colour = { uniform: "#dc2626", mix: "#b45309", secure: "#2563eb" } as const;
  const hUni = at(L, "uniform");
  const hMix = at(L, "mix");
  const hSec = at(L, "secure");

  return (
    <Figure
      label="Figure 5"
      title="One episode of exploration, exactly"
      note="probability of reaching B before falling"
      caption={
        <>
          Every line is straight on a log axis, which is the whole problem: the chance of
          stumbling on the reward decays <em>exponentially</em> in the length of the bridge
          under all three policies, and security changes the slope rather than the shape. That
          is enough. At L = 15 with the paper&rsquo;s settings the slope is the difference
          between {episodes(hUni)} episodes and {episodes(hSec)}. The amber line is the thing
          to be careful about: mixing even a little unsecured exploration back in puts a floor
          under the per-step fall probability, and a floor under the fall probability is a
          multiplier on the slope. Drag ε down from 1 and the gain disappears long before the
          mixture does — which is the shape of the paper&rsquo;s own figure 3(e).
        </>
      }
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Probability of crossing the bridge in one episode against bridge length, on a logarithmic axis from one to ten to the minus twenty. Three straight descending lines: uniform exploration falls fastest, the mixture is intermediate, and the secure random walk falls most slowly. At length ${L} they are ${sci(hUni)}, ${sci(hMix)} and ${sci(hSec)}.`}
      >
        {Array.from({ length: 6 }, (_, i) => {
          const e = -i * 4;
          return (
            <g key={e}>
              <line x1={PAD.l} y1={yAt(10 ** e)} x2={W - PAD.r} y2={yAt(10 ** e)} stroke="#e7e5e4" />
              <text
                x={PAD.l - 6}
                y={yAt(10 ** e) + 4}
                textAnchor="end"
                className="fill-stone-400 font-mono"
                fontSize={11}
              >
                {e === 0 ? "1" : `1e${e}`}
              </text>
            </g>
          );
        })}

        <line
          x1={xAt(L)}
          y1={PAD.t}
          x2={xAt(L)}
          y2={H - PAD.b}
          stroke="#a8a29e"
          strokeDasharray="3 3"
        />

        {curves.map((c) => (
          <path key={c.kind} d={c.d} fill="none" stroke={colour[c.kind]} strokeWidth={1.8} />
        ))}
        {([
          ["uniform", hUni],
          ["mix", hMix],
          ["secure", hSec],
        ] as const).map(([kind, h]) => (
          <circle key={kind} cx={xAt(L)} cy={yAt(h)} r={3.4} fill={colour[kind]} stroke="#ffffff" strokeWidth={1.2} />
        ))}

        <line x1={PAD.l} y1={H - PAD.b} x2={W - PAD.r} y2={H - PAD.b} stroke="#d6d3d1" />
        <text x={PAD.l} y={H - 8} className="fill-stone-400 font-mono" fontSize={11}>
          L = {L_MIN}
        </text>
        <text x={W - PAD.r} y={H - 8} textAnchor="end" className="fill-stone-400 font-mono" fontSize={11}>
          L = {L_MAX}
        </text>
      </svg>

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
        {(
          [
            ["uniform", "uniform exploration"],
            ["mix", `ε = ${eps.toFixed(2)} mixture`],
            ["secure", "secure random walk"],
          ] as const
        ).map(([kind, label]) => (
          <span key={kind} className="inline-flex items-center gap-1.5 text-[11px] text-stone-500">
            <span
              className="inline-block h-0.5 w-5 rounded"
              style={{ background: colour[kind] }}
              aria-hidden="true"
            />
            {label}
          </span>
        ))}
      </div>

      <div className="mt-5 grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        <Slider
          label="Bridge length L"
          value={L}
          display={`${L}`}
          min={L_MIN}
          max={L_MAX}
          step={1}
          onChange={setL}
        />
        <Slider
          label={
            <>
              Fall risk <span className="normal-case">z₀</span>
            </>
          }
          value={Math.round(z0 * 1000)}
          display={`${(z0 * 100).toFixed(1)}%`}
          min={1}
          max={200}
          step={1}
          onChange={(v) => setZ0(v / 1000)}
          valueText={`${(z0 * 100).toFixed(1)} per cent`}
        />
        <Slider
          label={
            <>
              Actions{" "}
              <span className="normal-case">
                n<sub>a</sub>
              </span>
            </>
          }
          value={nActions}
          display={`${nActions}`}
          min={2}
          max={8}
          step={1}
          onChange={setNActions}
        />
        <Slider
          label={
            <>
              Mixture <span className="normal-case">ε</span>
            </>
          }
          value={Math.round(eps * 100)}
          display={eps.toFixed(2)}
          min={0}
          max={100}
          step={1}
          onChange={(v) => setEps(v / 100)}
          hint="Weight on the secure policy; the rest is uniform"
          valueText={`${eps.toFixed(2)}`}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Panel title="Uniform">
          <div className="space-y-1">
            <Stat label="Per episode" value={sci(hUni)} />
            <Stat label="Episodes to one hit" value={episodes(hUni)} tone="muted" />
          </div>
        </Panel>
        <Panel
          title={
            <>
              Mixture, <span className="normal-case">ε</span> = {eps.toFixed(2)}
            </>
          }
        >
          <div className="space-y-1">
            <Stat label="Per episode" value={sci(hMix)} />
            <Stat label="Episodes to one hit" value={episodes(hMix)} tone="muted" />
          </div>
        </Panel>
        <Panel title="Secure random walk" tone="accent">
          <div className="space-y-1">
            <Stat label="Per episode" value={sci(hSec)} tone="accent" />
            <Stat label="Episodes to one hit" value={episodes(hSec)} tone="muted" />
          </div>
        </Panel>
      </div>
    </Figure>
  );
}
