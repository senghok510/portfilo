"use client";

import { useState } from "react";
import { Slider, Stat } from "@/components/annealing/controls";
import { Figure, Panel } from "@/components/figures/figure-kit";

/**
 * Figure 4 — Theorem 1 and equation (4), made adjustable.
 *
 * One state, four actions. Each action enters a dead-end with probability z_a,
 * which is the quantity Property 1 is written in terms of. In the exploration
 * MDP M_e a surviving successor is worth 0, so the optimal action value is
 * q_e*(s, a) = -z_a and the optimal security cap is kappa*(s, a) = 1 - z_a.
 *
 * The bars are plain HTML rather than SVG, so nothing has to be scaled into a
 * viewBox and the labels stay the same size on a phone as on a desktop.
 */

const N = 4;
const NAMES = ["a₀", "a₁", "a₂", "a₃"];

const PRESETS: { id: string; name: string; blurb: string; z: number[] }[] = [
  {
    id: "bridge",
    name: "A bridge cell",
    blurb: "One small risk, one safe retreat, two that step straight off",
    z: [0.01, 0, 1, 1],
  },
  {
    id: "mixed",
    name: "Mostly lethal",
    blurb: "The regime the paper says Montezuma's Revenge is in",
    z: [0.05, 0, 0.9, 0.95],
  },
  {
    id: "none",
    name: "Nothing dangerous",
    blurb: "No dead-ends anywhere: security should do nothing at all",
    z: [0, 0, 0, 0],
  },
  {
    id: "doomed",
    name: "Every action risky",
    blurb: "The caps sum below one — no secure policy exists here",
    z: [0.9, 0.8, 0.95, 0.85],
  },
];

function Bar({
  z,
  eta,
  cap,
  name,
}: {
  z: number;
  eta: number;
  cap: number;
  name: string;
}) {
  const allowed = 1 - z;
  const ok = eta <= allowed + 1e-9;
  return (
    <div className="grid grid-cols-[2.1rem_1fr_3.2rem] items-center gap-2">
      <span className="font-mono text-xs text-stone-500">{name}</span>
      <div className="relative h-6 rounded border border-stone-200 bg-stone-50">
        {/* the region Property 1 permits */}
        <div
          className="absolute inset-y-0 left-0 rounded-l bg-stone-200/70"
          style={{ width: `${allowed * 100}%` }}
          aria-hidden="true"
        />
        {/* the probability the policy actually assigns */}
        <div
          className={`absolute inset-y-[3px] left-0 rounded-sm ${ok ? "bg-accent" : "bg-red-500"}`}
          style={{ width: `${Math.max(eta * 100, eta > 0 ? 0.6 : 0)}%` }}
          aria-hidden="true"
        />
        {/* the cap currently in force */}
        <div
          className="absolute inset-y-0 w-px bg-stone-600"
          style={{ left: `calc(${Math.min(cap, 1) * 100}% - 0.5px)` }}
          aria-hidden="true"
        />
      </div>
      <span
        className={`text-right font-mono text-xs tabular-nums ${ok ? "text-stone-900" : "font-medium text-red-600"}`}
      >
        {eta.toFixed(3)}
      </span>
    </div>
  );
}

export function SecurityCap() {
  const [z, setZ] = useState<number[]>(PRESETS[0].z);
  const [progress, setProgress] = useState(1);

  // q_e under training: zero-initialised, and pushed down towards -z_a as the
  // entrance transition gets backed up. progress = 1 is the converged q_e*.
  const qe = z.map((za) => -progress * za);
  const caps = qe.map((q) => 1 + q);
  const capSum = caps.reduce((a, b) => a + b, 0);
  const eta =
    capSum > 0 ? caps.map((c) => c / capSum) : new Array(N).fill(1 / N);

  const optimalCapSum = z.reduce((a, za) => a + (1 - za), 0);
  const securable = optimalCapSum >= 1 - 1e-9;
  const violations = eta.filter((e, i) => e > 1 - z[i] + 1e-9).length;

  const setOne = (i: number, v: number) =>
    setZ((prev) => prev.map((x, j) => (j === i ? v : x)));

  return (
    <Figure
      label="Figure 4"
      title="The security cap"
      note="Theorem 1 · equation (4)"
      caption={
        <>
          The grey band is what Property 1 permits each action; the solid bar is what the
          policy of equation (4) actually assigns; the thin line is the cap currently in
          force. Pull <em>backup progress</em> down to zero and every cap returns to 1, which
          is the uniform policy — that is zero-initialisation, and it is why the method starts
          out exploring as freely as ε-greedy and only ever narrows. Choose{" "}
          <em>Nothing dangerous</em> and the bars stay uniform no matter what else you do:
          with no dead-ends present, secure random walk <em>is</em> random walk, which is the
          sense in which the paper can claim it does not cost anything to switch on.
        </>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_17rem]">
        <div>
          <div className="space-y-2">
            {NAMES.map((n, i) => (
              <Bar key={n} z={z[i]} eta={eta[i]} cap={caps[i]} name={n} />
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] text-stone-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-4 rounded-sm bg-stone-200" aria-hidden="true" />
              permitted by Property 1
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-4 rounded-sm bg-accent" aria-hidden="true" />
              <span className="normal-case">η</span>(s, a) from equation (4)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3.5 w-px bg-stone-600" aria-hidden="true" />
              cap <span className="normal-case">κ</span> = 1 + q
              <sub>e</sub>
            </span>
          </div>

          <div className="mt-5 grid gap-x-5 gap-y-4 sm:grid-cols-2">
            {NAMES.map((n, i) => (
              <Slider
                key={n}
                label={
                  <>
                    <span className="normal-case">{n}</span> enters a dead-end
                  </>
                }
                value={Math.round(z[i] * 100)}
                display={`${(z[i] * 100).toFixed(0)}%`}
                min={0}
                max={100}
                step={1}
                onChange={(v) => setOne(i, v / 100)}
                valueText={`${(z[i] * 100).toFixed(0)} per cent`}
              />
            ))}
          </div>

          <div className="mt-4">
            <Slider
              label="Backup progress"
              value={Math.round(progress * 100)}
              display={progress >= 1 ? "converged" : `${(progress * 100).toFixed(0)}%`}
              min={0}
              max={100}
              step={1}
              onChange={(v) => setProgress(v / 100)}
              hint="How far the one-step backup of equation (5) has pushed qₑ down from its zero initialisation"
              valueText={`${(progress * 100).toFixed(0)} per cent`}
            />
          </div>
        </div>

        <div className="space-y-4">
          <Panel title="Presets">
            <div className="grid gap-1.5">
              {PRESETS.map((p) => {
                const on = p.z.every((v, i) => Math.abs(v - z[i]) < 1e-9);
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setZ(p.z)}
                    className={`rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none ${
                      on
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-stone-200 bg-white text-stone-600 hover:border-stone-300"
                    }`}
                  >
                    <span className="block font-medium">{p.name}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-stone-400">
                      {p.blurb}
                    </span>
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel title="Readout" tone="accent">
            <div className="space-y-1">
              <Stat label="Σ κ* over actions" value={optimalCapSum.toFixed(3)} />
              <Stat
                label="Actions over their cap"
                value={violations === 0 ? "none" : `${violations}`}
                tone={violations === 0 ? "muted" : "accent"}
              />
            </div>
          </Panel>
        </div>
      </div>

      <p
        aria-live="polite"
        className={`mt-5 rounded-lg border-l-4 px-4 py-3 text-sm leading-relaxed ${
          !securable
            ? "border-red-400 bg-red-50 text-stone-700"
            : violations > 0
              ? "border-amber-400 bg-amber-50 text-stone-700"
              : "border-accent bg-accent-soft text-stone-700"
        }`}
      >
        {!securable ? (
          <>
            <span className="font-medium text-stone-900">No secure policy exists here.</span>{" "}
            Property 1 demands <span className="normal-case font-mono">η</span>(s, a) ≤ 1 −
            z<sub>a</sub> for every action, so a secure policy needs the caps to sum to at
            least 1. They sum to {optimalCapSum.toFixed(3)}. The paper makes exactly this
            observation in section 2.1: when every action is dangerous enough, there is no
            distribution left to cut down to, and such a state cannot be secured by any
            reweighting.
          </>
        ) : violations > 0 ? (
          <>
            <span className="font-medium text-stone-900">Not secure yet.</span>{" "}
            {violations} action{violations === 1 ? " is" : "s are"} being selected more often
            than Property 1 permits, because q<sub>e</sub> has not yet been pushed down far
            enough for {violations === 1 ? "it" : "them"}. This is the deliberate cost of
            zero-initialisation: the agent assumes everything is safe until something proves
            otherwise. Initialising q<sub>e</sub> at −1 would be secure from the first step
            and would explore nothing.
          </>
        ) : (
          <>
            <span className="font-medium text-stone-900">Secure.</span> Every action is
            selected at most as often as its dead-end probability permits, so Property 1 holds
            at this state — and by Theorem 1 it holds because of the cap alone, with no access
            to the transition function and no knowledge of where the dead-ends are.
          </>
        )}
      </p>
    </Figure>
  );
}
