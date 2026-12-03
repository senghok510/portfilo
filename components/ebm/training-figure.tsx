"use client";

import { useState } from "react";
import { Figure, Panel } from "@/components/figures/figure-kit";
import { config, results } from "@/lib/ebm-lab/data";

const W = 560;
const H = 210;
const PAD = { top: 18, right: 16, bottom: 30, left: 50 };
const PW = W - PAD.left - PAD.right;
const PH = H - PAD.top - PAD.bottom;

type Series = {
  id: string;
  label: string;
  colour: string;
  get: (h: (typeof results.history)[number]) => number;
  about: string;
};

const SERIES: Series[] = [
  {
    id: "eVal",
    label: "E(validation)",
    colour: "#2563eb",
    get: (h) => h.eVal,
    about: "Mean energy of 2,000 held-out real digits the model never trained on.",
  },
  {
    id: "eTrain",
    label: "E(train)",
    colour: "#0891b2",
    get: (h) => h.eTrain,
    about: "Mean energy of training digits. If it drops far below E(validation), the model is memorising.",
  },
  {
    id: "eBuffer",
    label: "E(model samples)",
    colour: "#d97706",
    get: (h) => h.eBuffer,
    about: "Mean energy of the replay buffer — the model's own samples. Training pushes this up.",
  },
];

export function TrainingFigure() {
  const [showGap, setShowGap] = useState(false);
  const { history } = results;

  const xs = history.map((h) => h.epoch);
  const xLo = Math.min(...xs);
  const xHi = Math.max(...xs);
  const sx = (e: number) => PAD.left + ((e - xLo) / Math.max(1, xHi - xLo)) * PW;

  const active = showGap
    ? [
        {
          id: "valGap",
          label: "E(samples) − E(validation)",
          colour: "#2563eb",
          get: (h: (typeof history)[number]) => h.valGap,
          about: "",
        },
        {
          id: "trainValGap",
          label: "E(validation) − E(train)",
          colour: "#be123c",
          get: (h: (typeof history)[number]) => h.trainValGap,
          about: "",
        },
      ]
    : SERIES;

  const vals = history.flatMap((h) => active.map((s) => s.get(h)));
  const vLo = Math.min(...vals, 0);
  const vHi = Math.max(...vals, 0);
  const pad = 0.1 * Math.max(1e-6, vHi - vLo);
  const sy = (v: number) =>
    PAD.top + PH - ((v - (vLo - pad)) / (vHi - vLo + 2 * pad)) * PH;

  const last = history[history.length - 1];
  const best = history.reduce((a, b) => (b.valGap > a.valGap ? b : a));
  const xTicks = [xLo, Math.round((xLo + xHi) / 4), Math.round((xLo + xHi) / 2),
                  Math.round((3 * (xLo + xHi)) / 4), xHi]
    .filter((v, i, arr) => arr.indexOf(v) === i);

  return (
    <Figure
      label="Figure 6"
      title="What there is to watch while an EBM trains"
      note={`${config.epochs} epochs · ${config.trainMinutes} min on ${config.threads} CPU threads`}
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 6. There is no loss curve here worth reading, and that is the point.
          </strong>{" "}
          An EBM has no computable likelihood, so &ldquo;validation loss&rdquo; in the
          usual sense does not exist. What can be measured is where the energy function
          puts real images relative to the model&rsquo;s own samples. The contrastive
          objective drives those two together, so a shrinking gap is the objective
          working, not the model failing — and it tells you nothing about whether the
          samples look like digits. Only the pictures do.
        </>
      }
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={
          showGap
            ? `Two gap curves over ${config.epochs} epochs. The validation gap ends at ` +
              `${last.valGap.toFixed(3)}.`
            : `Three energy curves over ${config.epochs} epochs. Validation energy ends at ` +
              `${last.eVal.toFixed(3)} and model-sample energy at ${last.eBuffer.toFixed(3)}.`
        }
      >
        <line x1={PAD.left} x2={W - PAD.right} y1={sy(0)} y2={sy(0)}
              className="stroke-stone-200" strokeDasharray="3 3" />
        <text x={PAD.left - 6} y={sy(0) + 3} textAnchor="end"
              className="fill-stone-400 font-mono text-[9px]">0</text>
        <line x1={PAD.left} x2={PAD.left} y1={PAD.top} y2={PAD.top + PH}
              className="stroke-stone-300" />
        <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + PH} y2={PAD.top + PH}
              className="stroke-stone-300" />
        {[vLo, vHi].map((v) => (
          <text key={v} x={PAD.left - 6} y={sy(v) + 3} textAnchor="end"
                className="fill-stone-400 font-mono text-[9px]">
            {v.toFixed(2)}
          </text>
        ))}
        {xTicks.map((t) => (
          <text key={t} x={sx(t)} y={PAD.top + PH + 14} textAnchor="middle"
                className="fill-stone-400 font-mono text-[9px]">{t}</text>
        ))}
        <text x={W - PAD.right} y={PAD.top + PH + 26} textAnchor="end"
              className="fill-stone-400 text-[9px]">epoch</text>

        {active.map((s) => (
          <polyline
            key={s.id}
            points={history.map((h) => `${sx(h.epoch)},${sy(s.get(h))}`).join(" ")}
            fill="none"
            stroke={s.colour}
            strokeWidth="1.8"
          />
        ))}
        {active.map((s, i) => (
          <g key={`l${s.id}`}>
            <line x1={PAD.left + 6} x2={PAD.left + 20} y1={PAD.top + 2 + i * 12}
                  y2={PAD.top + 2 + i * 12} stroke={s.colour} strokeWidth="2.2" />
            <text x={PAD.left + 25} y={PAD.top + 5 + i * 12}
                  className="font-mono text-[9px]" fill={s.colour}>
              {s.label}
            </text>
          </g>
        ))}
      </svg>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowGap((g) => !g)}
          aria-pressed={showGap}
          className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-[12px] font-medium text-stone-700 transition-colors hover:border-stone-400 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none"
        >
          {showGap ? "show the three energy curves" : "show the two gaps instead"}
        </button>
        <span className="text-[11px] text-stone-500">
          {showGap
            ? "Upper curve: does the model still separate real from fake? Lower curve: is it memorising the training set?"
            : "Training pushes the blue and cyan curves down and the amber one up."}
        </span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Panel title="At the end" aside={`epoch ${last.epoch}`}>
          <dl className="space-y-1 text-[11px] text-stone-600">
            <div className="flex justify-between gap-2">
              <dt>E(validation)</dt>
              <dd className="font-mono text-xs text-stone-900">{last.eVal.toFixed(3)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>E(model samples)</dt>
              <dd className="font-mono text-xs text-stone-900">{last.eBuffer.toFixed(3)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>gap</dt>
              <dd className="font-mono text-xs font-semibold text-accent">
                {last.valGap.toFixed(3)}
              </dd>
            </div>
          </dl>
        </Panel>
        <Panel title="Widest gap" aside={`epoch ${best.epoch}`}>
          <dl className="space-y-1 text-[11px] text-stone-600">
            <div className="flex justify-between gap-2">
              <dt>gap</dt>
              <dd className="font-mono text-xs font-semibold text-accent">
                {best.valGap.toFixed(3)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>E(validation)</dt>
              <dd className="font-mono text-xs text-stone-900">{best.eVal.toFixed(3)}</dd>
            </div>
          </dl>
          <p className="mt-1.5 text-[10px] leading-snug text-stone-400">
            Early, when the sampler is still bad at imitating data. Not the best model.
          </p>
        </Panel>
        <Panel title="Memorisation check">
          <dl className="space-y-1 text-[11px] text-stone-600">
            <div className="flex justify-between gap-2">
              <dt>E(val) − E(train)</dt>
              <dd className="font-mono text-xs text-stone-900">
                {last.trainValGap.toFixed(4)}
              </dd>
            </div>
          </dl>
          <p className="mt-1.5 text-[10px] leading-snug text-stone-400">
            Near zero across {config.nTrain.toLocaleString("en-GB")} training and{" "}
            {config.nVal.toLocaleString("en-GB")} validation digits: the energy function
            treats unseen digits the same as seen ones.
          </p>
        </Panel>
      </div>

      {!showGap ? (
        <ul className="mt-3 space-y-1 text-[11px] leading-relaxed text-stone-500">
          {SERIES.map((s) => (
            <li key={s.id}>
              <span className="font-medium" style={{ color: s.colour }}>
                {s.label}
              </span>{" "}
              — {s.about}
            </li>
          ))}
        </ul>
      ) : null}
    </Figure>
  );
}
