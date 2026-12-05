"use client";

import { useId, useMemo, useState } from "react";
import { Figure, Panel } from "@/components/figures/figure-kit";
import { density1D, landscapes1D } from "@/lib/ebm-lab/landscape";

const W = 560;
const H = 150;
const PAD = { top: 14, right: 14, bottom: 26, left: 44 };
const PW = W - PAD.left - PAD.right;
const PH = H - PAD.top - PAD.bottom;

/** Shift the whole energy function up by this much, on demand. */
const SHIFT = 4;

function Slider({
  label, value, min, max, step, onChange, format,
}: {
  label: React.ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-[11px]">
        {/* `uppercase` would turn η into capital Eta (looks like H), so symbols
            are wrapped in `normal-case` by the caller. */}
        <span className="font-medium tracking-[0.06em] text-stone-500 uppercase">{label}</span>
        <span className="font-mono text-xs text-stone-900">{format(value)}</span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 h-6 w-full cursor-pointer accent-[var(--accent)]"
      />
    </div>
  );
}

export function BoltzmannFigure() {
  const [which, setWhich] = useState(0);
  const [temperature, setTemperature] = useState(1);
  const [shifted, setShifted] = useState(false);

  const base = landscapes1D[which];
  // The shifted energy is a *different function* with the *same* distribution.
  const energy = useMemo(
    () => (shifted ? { ...base, E: (x: number) => base.E(x) + SHIFT } : base),
    [base, shifted],
  );

  const d = useMemo(() => density1D(energy, temperature), [energy, temperature]);
  const [lo, hi] = base.domain;

  const eVals = d.xs.map((x) => energy.E(x));
  const eLo = Math.min(...eVals);
  const eHi = Math.max(...eVals);
  const eSpan = Math.max(0.5, eHi - eLo);
  const pHi = Math.max(...d.p) * 1.12;

  const sx = (x: number) => PAD.left + ((x - lo) / (hi - lo)) * PW;
  const syE = (e: number) => PAD.top + PH - ((e - eLo) / eSpan) * PH;
  const syP = (p: number) => PAD.top + PH - (p / pHi) * PH;

  const ePath = d.xs.map((x, i) => `${sx(x)},${syE(eVals[i])}`).join(" ");
  const pPath = d.xs.map((x, i) => `${sx(x)},${syP(d.p[i])}`).join(" ");
  const pArea = `${sx(lo)},${PAD.top + PH} ${pPath} ${sx(hi)},${PAD.top + PH}`;

  // The reading the figure is built around: the ratio of densities at the two
  // most probable points depends only on the energy *difference*.
  const iMax = d.p.indexOf(Math.max(...d.p));
  const xMax = d.xs[iMax];
  // Second mode: the best point at least 0.6 away from the first.
  let iAlt = -1;
  d.xs.forEach((x, i) => {
    if (Math.abs(x - xMax) < 0.6) return;
    if (iAlt < 0 || d.p[i] > d.p[iAlt]) iAlt = i;
  });
  const dE = energy.E(d.xs[iAlt]) - energy.E(xMax);
  const ratio = Math.exp(dE / temperature);

  const axis = (yBase: number, ticks: number[]) => (
    <>
      <line x1={PAD.left} x2={W - PAD.right} y1={yBase} y2={yBase} className="stroke-stone-300" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={sx(t)} x2={sx(t)} y1={yBase} y2={yBase + 4} className="stroke-stone-300" />
          <text x={sx(t)} y={yBase + 15} textAnchor="middle" className="fill-stone-400 font-mono text-[9px]">
            {t}
          </text>
        </g>
      ))}
    </>
  );

  const xTicks = [-2, -1, 0, 1, 2].filter((t) => t >= lo && t <= hi);

  return (
    <Figure
      label="Figure 1 · interactive"
      title="An energy function and the distribution it defines"
      note="computed live in your browser"
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 1. Low energy means high probability — and only differences matter.
          </strong>{" "}
          The top panel is an energy function you choose; the bottom is{" "}
          <span className="font-mono text-[13px]">p(x) = e^(−E(x)/T) / Z</span>, with Z
          computed by adding up the curve on a 481-point grid. Lower the temperature and
          the mass piles into the deepest well; raise it and the distribution flattens
          towards uniform. Then press{" "}
          <span className="font-medium">add {SHIFT} to every energy</span>: the top panel
          jumps, Z changes by a factor of e<sup>−{SHIFT}/T</sup>, and the bottom panel does
          not move a pixel.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_15rem]">
        <div className="min-w-0">
          {/* ------------------------------------------------- energy panel */}
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label={
              `The energy function ${base.name}. It ranges from ${eLo.toFixed(2)} to ` +
              `${eHi.toFixed(2)} over x in ${lo} to ${hi}.`
            }
          >
            <text x={PAD.left} y={PAD.top - 3} className="fill-stone-500 text-[10px]">
              energy E(x) {shifted ? `(+${SHIFT})` : ""}
            </text>
            {axis(PAD.top + PH, xTicks)}
            <text x={PAD.left - 6} y={syE(eHi) + 3} textAnchor="end" className="fill-stone-400 font-mono text-[9px]">
              {eHi.toFixed(1)}
            </text>
            <text x={PAD.left - 6} y={syE(eLo) + 3} textAnchor="end" className="fill-stone-400 font-mono text-[9px]">
              {eLo.toFixed(1)}
            </text>
            <polyline points={ePath} fill="none" stroke="#d97706" strokeWidth="2" />
            <line x1={sx(xMax)} x2={sx(xMax)} y1={PAD.top} y2={PAD.top + PH}
                  stroke="#2563eb" strokeDasharray="3 3" strokeWidth="1" />
            <circle cx={sx(xMax)} cy={syE(energy.E(xMax))} r="3.5" fill="#2563eb" />
            {iAlt >= 0 ? (
              <circle cx={sx(d.xs[iAlt])} cy={syE(energy.E(d.xs[iAlt]))} r="3"
                      fill="none" stroke="#2563eb" strokeWidth="1.6" />
            ) : null}
          </svg>

          {/* ------------------------------------------------ density panel */}
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label={
              `The resulting probability density at temperature ${temperature.toFixed(2)}. ` +
              `It peaks at x equals ${xMax.toFixed(2)}.`
            }
          >
            <text x={PAD.left} y={PAD.top - 3} className="fill-stone-500 text-[10px]">
              probability density p(x) = e<tspan dy="-3" fontSize="8">−E(x)/T</tspan>
              <tspan dy="3"> / Z</tspan>
            </text>
            {axis(PAD.top + PH, xTicks)}
            <polygon points={pArea} fill="#2563eb" fillOpacity="0.12" />
            <polyline points={pPath} fill="none" stroke="#2563eb" strokeWidth="2" />
            <line x1={sx(xMax)} x2={sx(xMax)} y1={PAD.top} y2={PAD.top + PH}
                  stroke="#2563eb" strokeDasharray="3 3" strokeWidth="1" />
            <text x={W - PAD.right} y={PAD.top + 10} textAnchor="end"
                  className="fill-stone-400 font-mono text-[9px]">
              area under the curve = 1
            </text>
          </svg>
        </div>

        {/* ------------------------------------------------------- controls */}
        <div className="space-y-3">
          <Panel title="Landscape">
            <div className="space-y-1">
              {landscapes1D.map((l, i) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setWhich(i)}
                  aria-pressed={i === which}
                  className={`block w-full rounded-md border px-2 py-1.5 text-left text-[12px] transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none ${
                    i === which
                      ? "border-accent bg-accent-soft font-medium text-accent"
                      : "border-stone-200 bg-white text-stone-600 hover:border-stone-400"
                  }`}
                >
                  {l.name}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-stone-500">{base.blurb}</p>
          </Panel>

          <Panel title="Controls" tone="accent">
            <Slider
              label={<>temperature <span className="normal-case">T</span></>}
              value={temperature}
              min={0.1}
              max={3}
              step={0.05}
              onChange={setTemperature}
              format={(v) => v.toFixed(2)}
            />
            <button
              type="button"
              onClick={() => setShifted((s) => !s)}
              aria-pressed={shifted}
              className={`mt-2 w-full rounded-md border px-2 py-1.5 text-[12px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none ${
                shifted
                  ? "border-accent bg-accent text-white"
                  : "border-stone-300 bg-white text-stone-700 hover:border-stone-400"
              }`}
            >
              {shifted ? `remove the +${SHIFT}` : `add ${SHIFT} to every energy`}
            </button>
          </Panel>

          <Panel title="What that gives" aside={`T = ${temperature.toFixed(2)}`}>
            <dl className="space-y-1 text-[11px] text-stone-600">
              <div className="flex items-baseline justify-between gap-2">
                <dt>partition function Z</dt>
                <dd className="font-mono text-xs text-stone-900">{d.Z.toExponential(2)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt>most probable x</dt>
                <dd className="font-mono text-xs text-stone-900">{xMax.toFixed(2)}</dd>
              </div>
              {iAlt >= 0 ? (
                <>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt>second peak at</dt>
                    <dd className="font-mono text-xs text-stone-900">{d.xs[iAlt].toFixed(2)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt>energy difference ΔE</dt>
                    <dd className="font-mono text-xs text-stone-900">{dE.toFixed(2)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt>p(peak) / p(second)</dt>
                    <dd className="font-mono text-xs font-semibold text-accent">
                      {ratio > 1000 ? ratio.toExponential(1) : ratio.toFixed(1)}×
                    </dd>
                  </div>
                </>
              ) : null}
            </dl>
            <p className="mt-2 text-[11px] leading-relaxed text-stone-500" aria-live="polite">
              {iAlt >= 0 ? (
                <>
                  The ratio is exactly e<sup>ΔE/T</sup> = e<sup>{dE.toFixed(2)}/{temperature.toFixed(2)}</sup>.
                  Z is nowhere in it, which is why a model can be useful without ever
                  computing Z.
                </>
              ) : (
                <>Z changes with the shift and with T; the shape of p does not change with the shift.</>
              )}
            </p>
          </Panel>
        </div>
      </div>
    </Figure>
  );
}
