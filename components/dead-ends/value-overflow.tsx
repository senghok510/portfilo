"use client";

import { useState } from "react";
import { Slider, Stat } from "@/components/annealing/controls";
import { Figure, Panel } from "@/components/figures/figure-kit";
import { overflowTrace } from "@/lib/dead-ends/bridge";

/**
 * Figure 6 — the feedback loop of section 4.1, as a three-line recurrence.
 *
 * This is NOT a reproduction of the paper's figure 4, which is a DQN running on
 * Montezuma's Revenge with its rewards removed. It is the mechanism that figure
 * is attributed to, isolated: a quadratic loss lets the estimate overshoot, the
 * max operator selects the overshoot rather than averaging it away, and
 * bootstrapping feeds the selected value back in. Every reward here is zero, so
 * the true value is zero and every unit on the vertical axis is error.
 */

const W = 480;
const H = 212;
const PAD = { l: 40, r: 10, t: 12, b: 26 };
const PLOT_W = W - PAD.l - PAD.r;
const PLOT_H = H - PAD.t - PAD.b;
const EPOCHS = 48;
const ALPHA = 1;

const SERIES = [
  { id: "g1", label: "γ = 1, bootstrap unclipped", colour: "#dc2626" },
  { id: "gd", label: "discounted, unclipped", colour: "#b45309" },
  { id: "clip", label: "γ = 1, bootstrap clipped to [−1, 0]", colour: "#2563eb" },
] as const;

export function ValueOverflow() {
  const [gamma, setGamma] = useState(0.99);
  const [floor, setFloor] = useState(0.5);
  const [relative, setRelative] = useState(0.05);

  const common = { floor, relative, alpha: ALPHA, epochs: EPOCHS };
  const traces = {
    g1: overflowTrace({ ...common, gamma: 1, clip: false }),
    gd: overflowTrace({ ...common, gamma, clip: false }),
    clip: overflowTrace({ ...common, gamma: 1, clip: true }),
  };

  const peak = Math.max(...SERIES.map((s) => traces[s.id][EPOCHS]));
  const top = Math.max(1, peak * 1.08);
  const yAt = (q: number) => PAD.t + (1 - q / top) * PLOT_H;
  const xAt = (t: number) => PAD.l + (t / EPOCHS) * PLOT_W;
  const pathOf = (v: number[]) =>
    v.map((q, t) => `${t === 0 ? "M" : "L"}${xAt(t).toFixed(1)} ${yAt(q).toFixed(1)}`).join(" ");

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * top);

  return (
    <Figure
      label="Figure 6"
      title="Cascading value overflow, and the one-line fix"
      note="a recurrence, not a reproduction"
      caption={
        <>
          All three runs are learning a value function whose true value is zero everywhere.
          The red line is a discount of 1, which security requires, with nothing holding the
          bootstrapped value down: an overestimation that scales with the magnitude already
          reached turns a drift into a cascade. The amber line discounts, and discounting is
          the usual reason nobody notices — but what it buys is a <em>bound</em> of
          error ÷ (1 − γ), which at γ = 0.999 is a thousand times the per-update error and is
          not in any way tied to the problem. The blue line keeps γ = 1 and instead clips the
          bootstrapped value into [−1, 0], which is where every return of the exploration MDP
          lives anyway, so the clip discards no signal and the error has nowhere to go. The
          paper reports that γ = 0.99 was in fact enough to keep its own networks in order;
          the point is that security does not let you use it.
        </>
      }
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Estimated value against training epoch, for a problem whose true value is zero. With no discount and no clipping the estimate reaches ${traces.g1[EPOCHS].toFixed(1)} after ${EPOCHS} epochs; with discounting it reaches ${traces.gd[EPOCHS].toFixed(1)}; with the bootstrapped value clipped it stays at ${traces.clip[EPOCHS].toFixed(2)}.`}
      >
        {ticks.map((q) => (
          <g key={q}>
            <line x1={PAD.l} y1={yAt(q)} x2={W - PAD.r} y2={yAt(q)} stroke="#e7e5e4" />
            <text
              x={PAD.l - 6}
              y={yAt(q) + 4}
              textAnchor="end"
              className="fill-stone-400 font-mono"
              fontSize={11}
            >
              {top >= 10 ? q.toFixed(0) : q.toFixed(1)}
            </text>
          </g>
        ))}

        {/* where the truth is */}
        <line x1={PAD.l} y1={yAt(0)} x2={W - PAD.r} y2={yAt(0)} stroke="#78716c" strokeWidth={1.2} />

        {SERIES.map((s) => (
          <path key={s.id} d={pathOf(traces[s.id])} fill="none" stroke={s.colour} strokeWidth={1.8} />
        ))}

        <text x={PAD.l} y={H - 8} className="fill-stone-400 font-mono" fontSize={11}>
          0
        </text>
        <text x={W - PAD.r} y={H - 8} textAnchor="end" className="fill-stone-400 font-mono" fontSize={11}>
          {EPOCHS} epochs
        </text>
      </svg>

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
        {SERIES.map((s) => (
          <span key={s.id} className="inline-flex items-center gap-1.5 text-[11px] text-stone-500">
            <span
              className="inline-block h-0.5 w-5 rounded"
              style={{ background: s.colour }}
              aria-hidden="true"
            />
            {s.id === "gd" ? `γ = ${gamma.toFixed(3)}, unclipped` : s.label}
          </span>
        ))}
      </div>

      <div className="mt-5 grid gap-x-5 gap-y-4 sm:grid-cols-3">
        <Slider
          label={
            <>
              Discount <span className="normal-case">γ</span>
            </>
          }
          value={Math.round(gamma * 1000)}
          display={gamma.toFixed(3)}
          min={900}
          max={999}
          step={1}
          onChange={(v) => setGamma(v / 1000)}
          hint="Amber line only; security needs γ = 1"
          valueText={gamma.toFixed(3)}
        />
        <Slider
          label="Error per update"
          value={Math.round(floor * 100)}
          display={floor.toFixed(2)}
          min={0}
          max={200}
          step={5}
          onChange={(v) => setFloor(v / 100)}
          hint="The constant part, from the max operator"
          valueText={floor.toFixed(2)}
        />
        <Slider
          label="Error that scales with value"
          value={Math.round(relative * 1000)}
          display={relative.toFixed(3)}
          min={0}
          max={100}
          step={1}
          onChange={(v) => setRelative(v / 1000)}
          hint="Zero makes the drift linear instead of compounding"
          valueText={relative.toFixed(3)}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {SERIES.map((s) => (
          <Panel key={s.id} title={
              s.id === "clip" ? (
                "Clipped"
              ) : (
                <>
                  <span className="normal-case">γ</span> ={" "}
                  {s.id === "gd" ? gamma.toFixed(3) : "1"}
                </>
              )
            } tone={s.id === "clip" ? "accent" : "plain"}>
            <div className="space-y-1">
              <Stat
                label={`After ${EPOCHS} epochs`}
                value={traces[s.id][EPOCHS].toFixed(2)}
                tone={s.id === "clip" ? "accent" : "plain"}
              />
              <Stat label="True value" value="0.00" tone="muted" />
            </div>
          </Panel>
        ))}
      </div>

      <p className="mt-4 text-[13px] leading-relaxed text-stone-500">
        One epoch here replaces the estimate with its target, so the recurrence is{" "}
        <span className="font-mono text-stone-700">
          q ← γ · boot(q) + error(q)
        </span>{" "}
        with{" "}
        <span className="font-mono text-stone-700">error(q) = {floor.toFixed(2)} + {relative.toFixed(3)}·|q|</span>.
        That is the entire model: three numbers and a maximum that has already been taken.
      </p>
    </Figure>
  );
}
