"use client";

import Image from "next/image";
import { useState } from "react";
import { Figure, Panel } from "@/components/figures/figure-kit";
import { config, results } from "@/lib/ebm-lab/data";

const GRID_W = 8 * 29 - 1;
const GRID_H = 4 * 29 - 1;

/** What each row of the sweep is meant to demonstrate. */
const NOTES: Record<string, string> = {
  train:
    "The settings training used, and the baseline every other row should be read against.",
  long:
    "Four times as many steps. If 60 steps were already at equilibrium, nothing much should change; if the energy keeps dropping, 60 was not enough.",
  short:
    "Six steps is nowhere near enough to get from uniform noise to anything structured — the chain has barely left where it started.",
  bigstep:
    "A step size ten times larger. Each update now moves much further than the energy surface is locally flat, so the discretisation is badly wrong even though the energy may look fine.",
  tinystep:
    "A tenth of the step size. Correct per step, but 60 of them cover a tenth of the distance, so the chain never arrives.",
  noiseless:
    "Pure gradient descent on the energy. The samples are the model's modes, not draws from it — and every chain from a similar start lands in a similar place.",
  loud:
    "Twenty times the noise. The chain cannot hold onto fine structure; the sampler is injecting detail faster than the gradient can remove it.",
  theory:
    "The theoretically correct noise for this step size, σ = √η = " +
    `${config.langevin.theoryNoise}. On a [−1, 1] pixel scale that is enormous: the ` +
    "update is so far outside the regime where the Euler–Maruyama discretisation is " +
    "valid that the chain is essentially re-randomised every step.",
  theorysmall:
    "σ = √η again, but with η small enough for the discretisation to mean something, and ten times as many steps to compensate. This is what a faithful sampler costs.",
};

export function SamplerSweep() {
  const { sweep } = results;
  const [id, setId] = useState(sweep[0].id);
  const row = sweep.find((s) => s.id === id)!;
  const base = sweep[0];

  const maxE = Math.max(...sweep.map((s) => Math.abs(s.meanEnergy)), 0.01);

  return (
    <Figure
      label="Figure 10 · interactive"
      title="Change one sampler setting at a time, on one fixed model"
      note="same trained weights, same 32 noise seeds"
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 10. The sampler is a second model, and it has its own bugs.
          </strong>{" "}
          Every grid here comes from the <em>same</em> trained energy function and the{" "}
          <em>same</em> 32 starting images. Only the Langevin settings differ, one change
          per row. The lesson is that an EBM&rsquo;s output quality is not a property of
          the weights alone: you can make a well-trained model produce nonsense by
          sampling it badly, and — more insidiously — you can make it produce
          low-energy-looking nonsense, which is why mean energy is reported next to each
          grid rather than instead of it.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_16rem]">
        <div className="min-w-0 space-y-2">
          <Image
            key={row.id}
            src={row.png}
            alt={`Thirty-two images sampled with ${row.steps} Langevin steps, step size ${row.stepSize} and noise ${row.noise}.`}
            width={GRID_W * 2}
            height={GRID_H * 2}
            unoptimized
            className="h-auto w-full rounded-md border border-stone-200 [image-rendering:pixelated]"
          />
          <div className="rounded-lg border-l-4 border-accent bg-accent-soft px-3 py-2">
            <p className="text-[12px] leading-relaxed text-stone-700" aria-live="polite">
              <span className="font-medium text-stone-900">{row.label}.</span>{" "}
              {NOTES[row.id]}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <Panel title="Pick a sampler" tone="accent">
            <div className="space-y-1">
              {sweep.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setId(s.id)}
                  aria-pressed={s.id === id}
                  className={`block w-full rounded-md border px-2 py-1.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none ${
                    s.id === id
                      ? "border-accent bg-white font-medium text-accent"
                      : "border-stone-200 bg-white text-stone-600 hover:border-stone-400"
                  }`}
                >
                  <span className="block text-[12px]">{s.label}</span>
                  <span className="block font-mono text-[10px] text-stone-400">
                    K={s.steps} η={s.stepSize} σ={s.noise}
                  </span>
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Measured on these 32 images">
            <dl className="space-y-1 text-[11px] text-stone-600">
              <div className="flex justify-between gap-2">
                <dt>mean energy</dt>
                <dd className="font-mono text-xs text-stone-900">
                  {row.meanEnergy.toFixed(3)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>vs the trained sampler</dt>
                <dd className="font-mono text-xs text-stone-900">
                  {(row.meanEnergy - base.meanEnergy >= 0 ? "+" : "") +
                    (row.meanEnergy - base.meanEnergy).toFixed(3)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>real test digits</dt>
                <dd className="font-mono text-xs text-stone-400">
                  {results.energy.real.mean.toFixed(3)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>neighbour contrast</dt>
                <dd className="font-mono text-xs text-stone-900">
                  {row.sharpness.toFixed(3)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>mean pixel</dt>
                <dd className="font-mono text-xs text-stone-900">
                  {row.meanPixel.toFixed(3)}
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Mean energy, all samplers">
            <div className="space-y-1">
              {sweep.map((s) => {
                const frac = Math.abs(s.meanEnergy) / maxE;
                const neg = s.meanEnergy < 0;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setId(s.id)}
                    className="block w-full text-left focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none"
                  >
                    <div className="flex items-baseline justify-between gap-2 text-[10px]">
                      <span className={s.id === id ? "font-medium text-accent" : "text-stone-500"}>
                        {s.id}
                      </span>
                      <span className="font-mono text-stone-500">
                        {s.meanEnergy.toFixed(2)}
                      </span>
                    </div>
                    <div className="relative h-1.5 w-full rounded-sm bg-stone-100">
                      <div
                        className="absolute top-0 h-1.5 rounded-sm"
                        style={{
                          width: `${frac * 50}%`,
                          left: neg ? `${50 - frac * 50}%` : "50%",
                          background: s.id === id ? "var(--accent)" : "#a8a29e",
                        }}
                      />
                      <div className="absolute top-0 left-1/2 h-1.5 w-px bg-stone-300" />
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[10px] leading-snug text-stone-400">
              Bars run left of centre for negative energies. Low energy alone does not
              mean good samples — compare the pictures.
            </p>
          </Panel>
        </div>
      </div>
    </Figure>
  );
}
