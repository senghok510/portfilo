"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Counter, Figure, NowLine, Panel, Transport } from "@/components/figures/figure-kit";
import { usePlayer } from "@/components/figures/use-player";
import {
  density1D, histogram, landscapes1D, runChain1D,
} from "@/lib/ebm-lab/landscape";

const W = 560;
const TOP_H = 168;
const BOT_H = 132;
const PAD = { top: 16, right: 16, bottom: 24, left: 44 };
const PW = W - PAD.left - PAD.right;
const TOP_PH = TOP_H - PAD.top - PAD.bottom;
const BOT_PH = BOT_H - PAD.top - PAD.bottom;

const MAX_STEPS = 4000;
/** How many timeline positions the transport exposes. */
const FRAMES = 60;
/** States dropped before the histogram starts collecting, as burn-in. */
const BURN_IN = 200;
const BINS = 46;

function Slider({
  label, value, min, max, step, onChange, format, hint,
}: {
  label: React.ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
  hint?: string;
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
      {hint ? <p className="text-[10px] leading-snug text-stone-400">{hint}</p> : null}
    </div>
  );
}

export function Langevin1D() {
  const [which, setWhich] = useState(0);
  const [eta, setEta] = useState(0.05);
  const [noiseScale, setNoiseScale] = useState(1);
  const [x0, setX0] = useState(-1.6);
  const rootRef = useRef<HTMLElement>(null);

  const energy = landscapes1D[which];
  const [lo, hi] = energy.domain;

  // One long chain, computed once per parameter change; the timeline reveals a
  // growing prefix of it. Recomputing the whole chain on every frame would be
  // both slower and wrong — the trajectory would change as you scrubbed.
  const chain = useMemo(
    () => runChain1D(energy, x0, MAX_STEPS, eta, noiseScale, 1234, [lo - 1, hi + 1]),
    [energy, x0, eta, noiseScale, lo, hi],
  );
  const truth = useMemo(() => density1D(energy, 1), [energy]);

  const player = usePlayer({
    count: FRAMES + 1,
    stepMs: 230,
    autoPlayWhenVisible: rootRef,
  });

  // Frame f shows the first `shown` states. Spacing is quadratic so the early
  // steps, where the interesting transient happens, get most of the frames.
  const frac = player.index / FRAMES;
  const shown = Math.max(1, Math.round(MAX_STEPS * frac * frac));
  const path = chain.path.slice(0, shown + 1);
  const t = path.length - 1;
  const x = path[t];

  const collected = path.slice(Math.min(BURN_IN, Math.max(0, path.length - 1)));
  // Not wrapped in useMemo: `collected` is a fresh array every render, so a
  // manual dependency list would never hit anyway. The React compiler
  // memoises these for us, and the expensive part — the chain itself — is
  // already cached above on primitive dependencies.
  const hist = histogram(collected, lo, hi, BINS);

  const eVals = truth.xs.map((v) => energy.E(v));
  const eLo = Math.min(...eVals);
  const eSpan = Math.max(0.5, Math.max(...eVals) - eLo);
  const pHi = Math.max(Math.max(...truth.p), Math.max(...hist, 0.001)) * 1.14;

  const sx = (v: number) => PAD.left + ((v - lo) / (hi - lo)) * PW;
  const syE = (e: number) => PAD.top + TOP_PH - ((e - eLo) / eSpan) * TOP_PH;
  const syP = (p: number) => PAD.top + BOT_PH - (p / pHi) * BOT_PH;

  const ePath = truth.xs.map((v, i) => `${sx(v)},${syE(eVals[i])}`).join(" ");
  const truthPath = truth.xs.map((v, i) => `${sx(v)},${syP(truth.p[i])}`).join(" ");

  // Where the chain has been, as a density of tick marks along the energy
  // curve. Showing every one of 4000 states is unreadable, so the recent tail
  // is drawn in full and older states are thinned.
  const tail = path.slice(-120);
  const older = path.filter((_, i) => i % Math.max(1, Math.floor(path.length / 180)) === 0);

  // Total-variation-style agreement between what the chain visited and p(x),
  // on the histogram bins. 1 means the two densities coincide.
  const binW = (hi - lo) / BINS;
  const agreement = (() => {
    if (collected.length < 50) return null;
    let tv = 0;
    for (let b = 0; b < BINS; b += 1) {
      const centre = lo + (b + 0.5) * binW;
      // p on the grid, nearest point.
      const gi = Math.round((centre - truth.xs[0]) / truth.dx);
      const pTrue = truth.p[Math.min(truth.p.length - 1, Math.max(0, gi))];
      tv += Math.abs(hist[b] - pTrue) * binW;
    }
    return Math.max(0, 1 - tv / 2);
  })();

  const drift = -0.5 * eta * energy.dE(x);
  const sigma = noiseScale * Math.sqrt(eta);
  const noiseless = noiseScale === 0;

  // Which well is the chain in, for the double well and three-well cases.
  const visitedBoth =
    energy.id === "quadratic"
      ? null
      : collected.some((v) => v < -0.5) && collected.some((v) => v > 0.5);

  return (
    <Figure
      label="Figure 3 · interactive"
      title="One Langevin chain, and the distribution it builds up"
      note="computed live in your browser"
      rootRef={rootRef}
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 3. Turn the noise off and this becomes gradient descent.
          </strong>{" "}
          The top panel is the energy landscape with the chain&rsquo;s trajectory marked
          on it; the bottom compares where the chain has actually been (bars) with the
          distribution it is supposed to be sampling (line), which is known here because
          the partition function can be computed by brute force in one dimension. Drag{" "}
          <span className="font-medium">noise scale</span> to 0 and watch the bars
          collapse into a single spike at the minimum: that is optimisation, not sampling.
          Set it back to 1 and the bars spread out to match the line.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_15rem]">
        <div className="min-w-0">
          <svg
            viewBox={`0 0 ${W} ${TOP_H}`}
            className="h-auto w-full"
            role="img"
            aria-label={
              `The energy landscape with the chain at x equals ${x.toFixed(2)} after ` +
              `${t} steps.`
            }
          >
            <text x={PAD.left} y={PAD.top - 4} className="fill-stone-500 text-[10px]">
              energy E(x), with every state the chain has visited
            </text>
            <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + TOP_PH} y2={PAD.top + TOP_PH}
                  className="stroke-stone-300" />
            {[-2, -1, 0, 1, 2].filter((v) => v >= lo && v <= hi).map((v) => (
              <text key={v} x={sx(v)} y={PAD.top + TOP_PH + 14} textAnchor="middle"
                    className="fill-stone-400 font-mono text-[9px]">
                {v}
              </text>
            ))}
            <polyline points={ePath} fill="none" stroke="#d97706" strokeWidth="2" />

            {/* every state, thinned */}
            {older.map((v, i) => (
              <line key={`o${i}`} x1={sx(v)} x2={sx(v)}
                    y1={syE(energy.E(v)) - 3} y2={syE(energy.E(v)) + 3}
                    stroke="#2563eb" strokeOpacity="0.22" strokeWidth="1" />
            ))}
            {/* the recent tail, brighter */}
            {tail.map((v, i) => (
              <line key={`t${i}`} x1={sx(v)} x2={sx(v)}
                    y1={syE(energy.E(v)) - 4} y2={syE(energy.E(v)) + 4}
                    stroke="#2563eb" strokeOpacity={0.15 + 0.65 * (i / tail.length)}
                    strokeWidth="1.2" />
            ))}

            {/* the current state, with the two parts of its next step */}
            <g>
              <line x1={sx(x)} x2={sx(x + drift)} y1={syE(energy.E(x))} y2={syE(energy.E(x))}
                    stroke="#d97706" strokeWidth="2.5" />
              {!noiseless ? (
                <line x1={sx(x + drift)} x2={sx(x + drift + sigma)}
                      y1={syE(energy.E(x))} y2={syE(energy.E(x))}
                      stroke="#15803d" strokeWidth="2.5" strokeDasharray="2 1.5" />
              ) : null}
              <circle cx={sx(x)} cy={syE(energy.E(x))} r="5" fill="#2563eb"
                      stroke="#ffffff" strokeWidth="1.5" />
            </g>
          </svg>
          <p className="-mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-stone-400">
            <span>
              <span aria-hidden="true" style={{ color: "#d97706" }}>━</span> the
              gradient part of the next step
            </span>
            {!noiseless ? (
              <span>
                <span aria-hidden="true" style={{ color: "#15803d" }}>┄</span> one
                standard deviation of the noise part
              </span>
            ) : (
              <span>noise is off, so the next step is the gradient alone</span>
            )}
          </p>

          <svg
            viewBox={`0 0 ${W} ${BOT_H}`}
            className="h-auto w-full"
            role="img"
            aria-label={
              `Histogram of the chain's ${collected.length} collected states against the ` +
              `target density.` +
              (agreement !== null ? ` They agree to ${(agreement * 100).toFixed(0)} per cent.` : "")
            }
          >
            <text x={PAD.left} y={PAD.top - 4} className="fill-stone-500 text-[10px]">
              where the chain has been (bars) vs p(x) ∝ e<tspan dy="-3" fontSize="8">−E(x)</tspan>
              <tspan dy="3"> (line)</tspan>
            </text>
            <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + BOT_PH} y2={PAD.top + BOT_PH}
                  className="stroke-stone-300" />
            {hist.map((h, b) => {
              const bx = sx(lo + b * binW);
              const bw = PW / BINS;
              const top = syP(h);
              return (
                <rect key={b} x={bx + 0.4} width={Math.max(0.5, bw - 0.8)}
                      y={top} height={Math.max(0, PAD.top + BOT_PH - top)}
                      fill="#2563eb" fillOpacity="0.3" />
              );
            })}
            <polyline points={truthPath} fill="none" stroke="#1c1917" strokeWidth="1.8" />
            {[-2, -1, 0, 1, 2].filter((v) => v >= lo && v <= hi).map((v) => (
              <text key={v} x={sx(v)} y={PAD.top + BOT_PH + 14} textAnchor="middle"
                    className="fill-stone-400 font-mono text-[9px]">
                {v}
              </text>
            ))}
          </svg>
        </div>

        <div className="space-y-3">
          <Panel title="Landscape">
            <div className="space-y-1">
              {landscapes1D.map((l, i) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setWhich(i);
                    setX0(l.id === "quadratic" ? -2.5 : -1.6);
                    player.reset();
                  }}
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
          </Panel>

          <Panel title="The three knobs" tone="accent">
            <div className="space-y-2.5">
              <Slider
                label={<>step size <span className="normal-case">η</span></>}
                value={eta}
                min={0.002}
                max={0.6}
                step={0.002}
                onChange={(v) => { setEta(v); player.reset(); }}
                format={(v) => v.toFixed(3)}
                hint="Scales both terms: the drift by η/2, the noise by √η."
              />
              <Slider
                label="noise scale"
                value={noiseScale}
                min={0}
                max={2}
                step={0.05}
                onChange={(v) => { setNoiseScale(v); player.reset(); }}
                format={(v) => `${v.toFixed(2)} × √η`}
                hint="1 is the correct sampler. 0 is gradient descent."
              />
              <Slider
                label={<>start <span className="normal-case">x₀</span></>}
                value={x0}
                min={lo}
                max={hi}
                step={0.05}
                onChange={(v) => { setX0(v); player.reset(); }}
                format={(v) => v.toFixed(2)}
                hint="Where the chain is initialised."
              />
            </div>
          </Panel>

          <Panel title="This chain" aside={`σ = ${sigma.toFixed(3)}`}>
            <dl className="space-y-1 text-[11px] text-stone-600">
              <div className="flex items-baseline justify-between gap-2">
                <dt>steps taken</dt>
                <dd className="font-mono text-xs text-stone-900">{t.toLocaleString("en-GB")}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt>current x</dt>
                <dd className="font-mono text-xs text-stone-900">{x.toFixed(3)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt>gradient term</dt>
                <dd className="font-mono text-xs" style={{ color: "#b45309" }}>
                  {drift >= 0 ? "+" : ""}{drift.toFixed(4)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt>noise term, one σ</dt>
                <dd className="font-mono text-xs" style={{ color: "#15803d" }}>
                  ±{sigma.toFixed(4)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt>agreement with p(x)</dt>
                <dd className="font-mono text-xs font-semibold text-accent">
                  {agreement === null ? "—" : `${(agreement * 100).toFixed(0)}%`}
                </dd>
              </div>
            </dl>
          </Panel>
        </div>
      </div>

      <Transport
        player={player}
        count={FRAMES + 1}
        marks={[
          { at: 0, label: "0" },
          { at: Math.round(FRAMES / 2), label: `${Math.round(MAX_STEPS * 0.25)}` },
          { at: FRAMES, label: `${MAX_STEPS} steps` },
        ]}
        stepLabel={`${t} of ${MAX_STEPS} Langevin steps`}
      >
        <span className="ml-auto flex flex-wrap items-center gap-1.5">
          <Counter label="step" value={t.toLocaleString("en-GB")} tone="accent" />
          <Counter label="step size" value={eta.toFixed(3)} />
        </span>
      </Transport>

      <NowLine step={`Step ${t}`} tone={noiseless ? "accent" : "plain"}>
        {noiseless ? (
          <>
            With the noise scale at 0 the update is{" "}
            <span className="font-mono text-[13px]">x ← x − (η/2)·E′(x)</span> — plain
            gradient descent. The chain slid into the nearest minimum at{" "}
            <span className="font-mono">{x.toFixed(3)}</span> and has not moved since, so
            the histogram is a single spike. Every sample is the same sample. That is the
            correct answer to &ldquo;where is the energy lowest&rdquo; and the wrong answer
            to &ldquo;draw me a typical x&rdquo;.
          </>
        ) : agreement === null ? (
          <>
            The chain has only just started, so there is nothing to compare yet. The
            gradient term is pulling it downhill by{" "}
            <span className="font-mono">{Math.abs(drift).toFixed(4)}</span> per step while
            the noise adds about <span className="font-mono">±{sigma.toFixed(4)}</span>.
          </>
        ) : (
          <>
            After {t.toLocaleString("en-GB")} steps the chain&rsquo;s own histogram matches
            p(x) to about <strong>{(agreement * 100).toFixed(0)}%</strong>.
            {visitedBoth === false ? (
              <>
                {" "}
                It has stayed on one side of the barrier the whole time, so the histogram
                is missing a mode that p(x) says should be there. More steps, or a larger
                η, would help — and in a real model you cannot check, because you have no
                line to compare against.
              </>
            ) : visitedBoth ? (
              <>
                {" "}
                It has crossed the barrier at least once, which is what lets the bars
                reproduce both modes. Notice it spends more time in the deeper well, in
                roughly the ratio the energy difference predicts.
              </>
            ) : (
              <>
                {" "}
                This landscape has a single basin, so there is no barrier to cross and the
                chain mixes quickly. The bars approach a standard normal, which is the
                exact answer for E(x) = x²/2.
              </>
            )}
          </>
        )}
      </NowLine>
    </Figure>
  );
}
