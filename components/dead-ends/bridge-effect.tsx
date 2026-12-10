"use client";

import { useState } from "react";
import { Choice, Slider, Stat } from "@/components/annealing/controls";
import { Figure, Panel } from "@/components/figures/figure-kit";
import {
  crossingProbability,
  horizonCurves,
  securePolicy,
  stepProbs,
  uniformPolicy,
  type BridgeSpec,
} from "@/lib/dead-ends/bridge";

/**
 * Figure 3 — Definition 3, drawn. Two probabilities as a function of how long
 * the agent has been exploring: that it has reached the reward, and that it has
 * entered a dead-end. The bridge effect is the statement that the second is
 * larger than the first at every horizon.
 *
 * Both curves are exact: the distribution over positions is pushed forward one
 * step at a time, with no sampling anywhere.
 */

const W = 480;
const H = 236;
const PAD = { l: 42, r: 10, t: 12, b: 26 };
const LOG_LO = -12;
const PLOT_W = W - PAD.l - PAD.r;
const PLOT_H = H - PAD.t - PAD.b;

const yAt = (p: number) => {
  const l = Math.log10(Math.max(p, Math.pow(10, LOG_LO)));
  return PAD.t + (1 - (l - LOG_LO) / -LOG_LO) * PLOT_H;
};

function horizonFor(L: number) {
  // A near-symmetric walk needs on the order of L^2 steps to cross, so the
  // window has to grow with the bridge or the honest answer is cut off.
  return Math.min(4000, Math.max(300, 10 * L * L));
}

function pathOf(series: number[], steps: number) {
  const n = series.length;
  const stride = Math.max(1, Math.floor(n / 240));
  const pts: string[] = [];
  for (let i = 0; i < n; i += stride) {
    const x = PAD.l + ((i + 1) / steps) * PLOT_W;
    pts.push(`${pts.length === 0 ? "M" : "L"}${x.toFixed(1)} ${yAt(series[i]).toFixed(1)}`);
  }
  const last = PAD.l + PLOT_W;
  pts.push(`L${last.toFixed(1)} ${yAt(series[n - 1]).toFixed(1)}`);
  return pts.join(" ");
}

function sci(p: number) {
  if (p <= 0) return "0";
  if (p >= 0.001) return p.toFixed(4);
  const e = Math.floor(Math.log10(p));
  return `${(p / Math.pow(10, e)).toFixed(1)}e${e}`;
}

const LINES: { key: "ug" | "ud" | "sg" | "sd"; label: string; color: string; dash?: string }[] = [
  { key: "ud", label: "uniform · falls in", color: "#dc2626" },
  { key: "ug", label: "uniform · reaches B", color: "#16a34a" },
  { key: "sd", label: "secure · falls in", color: "#dc2626", dash: "5 3" },
  { key: "sg", label: "secure · reaches B", color: "#16a34a", dash: "5 3" },
];

export function BridgeEffect() {
  const [L, setL] = useState(15);
  const [z0, setZ0] = useState(0.01);
  const [nActions, setNActions] = useState(3);
  const [shown, setShown] = useState<"both" | "uniform">("both");

  const spec: BridgeSpec = { L, z0, nActions };
  const steps = horizonFor(L);
  const uni = stepProbs(spec, uniformPolicy(spec));
  const sec = stepProbs(spec, securePolicy(spec));
  const u = horizonCurves(L, uni, steps);
  const s = horizonCurves(L, sec, steps);

  const series = { ug: u.goal, ud: u.dead, sg: s.goal, sd: s.dead };

  // Definition 3, checked rather than asserted: is the dead-end curve above the
  // reward curve at every horizon past the first step?
  let effect = true;
  for (let t = 1; t < steps; t += 1) {
    if (!(u.dead[t] > u.goal[t])) {
      effect = false;
      break;
    }
  }

  const uEnd = { goal: u.goal[steps - 1], dead: u.dead[steps - 1] };
  const sEnd = { goal: s.goal[steps - 1], dead: s.dead[steps - 1] };
  const hUni = crossingProbability(L, uni);
  const hSec = crossingProbability(L, sec);

  const visible = shown === "both" ? LINES : LINES.filter((l) => l.key === "ud" || l.key === "ug");

  return (
    <Figure
      label="Figure 3"
      title="The bridge effect, at every horizon"
      note="Definition 3 · exact, not sampled"
      caption={
        <>
          Probability axis is logarithmic over twelve decades, because that is the size of the
          gap. Raise <span className="font-mono">n</span><sub>a</sub> and watch the green
          uniform curve fall through the floor: every extra action that steps off the bridge
          costs the agent a constant fraction of its forward probability at every one of the{" "}
          <span className="font-mono">L</span> steps, so the damage compounds geometrically in
          the length of the bridge. The dashed pair is the same environment explored by a
          secure random walk, which simply never selects those actions. Note what happens at{" "}
          <span className="font-mono">n</span><sub>a</sub> = 2: with no useless actions left to
          avoid, security has nothing to do and in fact comes out marginally <em>behind</em>,
          because the one cap it can still apply shifts a sliver of probability from the
          forward action onto the retreat. The method pays off in proportion to how much of
          the action set is lethal, and it is worth nothing when none of it is.
        </>
      }
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Probability against number of exploration steps, logarithmic. Under uniform exploration the probability of having fallen into a dead-end reaches ${uEnd.dead.toFixed(3)} while the probability of having reached the reward is ${sci(uEnd.goal)}. Under the secure random walk the reward probability reaches ${sci(sEnd.goal)}.`}
      >
        {Array.from({ length: 7 }, (_, i) => {
          const e = -i * 2;
          return (
            <g key={e}>
              <line
                x1={PAD.l}
                y1={yAt(Math.pow(10, e))}
                x2={W - PAD.r}
                y2={yAt(Math.pow(10, e))}
                stroke="#e7e5e4"
                strokeWidth={1}
              />
              <text
                x={PAD.l - 6}
                y={yAt(Math.pow(10, e)) + 4}
                textAnchor="end"
                className="fill-stone-400 font-mono"
                fontSize={11}
              >
                {e === 0 ? "1" : `1e${e}`}
              </text>
            </g>
          );
        })}

        {visible.map((l) => (
          <path
            key={l.key}
            d={pathOf(series[l.key], steps)}
            fill="none"
            stroke={l.color}
            strokeWidth={1.8}
            strokeDasharray={l.dash}
            strokeLinejoin="round"
          />
        ))}

        <line x1={PAD.l} y1={H - PAD.b} x2={W - PAD.r} y2={H - PAD.b} stroke="#d6d3d1" />
        <text x={PAD.l} y={H - 8} className="fill-stone-400 font-mono" fontSize={11}>
          0
        </text>
        <text x={W - PAD.r} y={H - 8} textAnchor="end" className="fill-stone-400 font-mono" fontSize={11}>
          {steps.toLocaleString("en-GB")} steps
        </text>
      </svg>

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
        {visible.map((l) => (
          <span key={l.key} className="inline-flex items-center gap-1.5 text-[11px] text-stone-500">
            <svg width="22" height="8" aria-hidden="true">
              <line
                x1="0"
                y1="4"
                x2="22"
                y2="4"
                stroke={l.color}
                strokeWidth="2"
                strokeDasharray={l.dash}
              />
            </svg>
            {l.label}
          </span>
        ))}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <Slider
          label="Bridge length L"
          value={L}
          display={`${L}`}
          min={3}
          max={30}
          step={1}
          onChange={setL}
          hint="Steps from A to B"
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
          hint="Chance the forward action drops the agent"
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
          hint={`${Math.max(0, nActions - 2)} of them step straight off`}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <Panel title="Uniform exploration" aside={`${steps.toLocaleString("en-GB")} steps`}>
          <div className="space-y-1">
            <Stat label="Entered a dead-end" value={uEnd.dead.toFixed(4)} />
            <Stat label="Reached the reward" value={sci(uEnd.goal)} tone="accent" />
            <Stat label="Per episode, exactly" value={sci(hUni)} tone="muted" />
          </div>
        </Panel>
        <Panel title="Secure random walk" aside="same environment" tone="accent">
          <div className="space-y-1">
            <Stat label="Entered a dead-end" value={sEnd.dead.toFixed(4)} />
            <Stat label="Reached the reward" value={sci(sEnd.goal)} tone="accent" />
            <Stat label="Per episode, exactly" value={sci(hSec)} tone="muted" />
          </div>
        </Panel>
        <div className="sm:w-40">
          <Choice
            label="Curves"
            options={[
              { id: "both", name: "Both policies" },
              { id: "uniform", name: "Uniform only" },
            ]}
            value={shown}
            onChange={setShown}
          />
        </div>
      </div>

      <p
        aria-live="polite"
        className={`mt-4 rounded-lg border-l-4 px-4 py-3 text-sm leading-relaxed ${
          effect ? "border-red-400 bg-red-50 text-stone-700" : "border-stone-300 bg-stone-50 text-stone-600"
        }`}
      >
        {effect ? (
          <>
            <span className="font-medium text-stone-900">Bridge effect present.</span> At every
            one of the {steps.toLocaleString("en-GB")} horizons checked, a uniformly exploring
            agent is more likely to have fallen into a dead-end than to have been paid — by a
            factor of {(uEnd.dead / Math.max(uEnd.goal, 1e-300)).toExponential(1)} at the end
            of the window. Security raises its chance of being paid by a factor of{" "}
            {(hSec / Math.max(hUni, 1e-300)).toExponential(1)}.
          </>
        ) : (
          <>
            <span className="font-medium text-stone-900">No bridge effect at these settings.</span>{" "}
            There is some horizon at which uniform exploration is more likely to have reached
            the reward than to have fallen in, so Definition 3 is not satisfied and the barrier
            this paper is about does not apply.
          </>
        )}
      </p>
    </Figure>
  );
}
