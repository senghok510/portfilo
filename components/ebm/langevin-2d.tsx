"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Counter, Figure, NowLine, Panel, Transport } from "@/components/figures/figure-kit";
import { usePlayer } from "@/components/figures/use-player";
import { landscape2D, runChain2D, wellMass2D, wells2D } from "@/lib/ebm-lab/landscape";

const SIZE = 300;
/** Resolution of the energy heat map. 64 x 64 cells, memoised once. */
const GRID = 64;
const MAX_STEPS = 1200;
const FRAMES = 60;
const N_CHAINS = 6;
const CHAIN_COLOURS = ["#2563eb", "#d97706", "#15803d", "#be123c", "#7c3aed", "#0891b2"];

/** Pale-to-deep fill for the energy surface: deep blue is low energy. */
function energyColour(e: number, lo: number, hi: number): string {
  const t = Math.min(1, Math.max(0, (e - lo) / (hi - lo)));
  // Low energy (t = 0) is a saturated blue, high energy is near-white.
  const from = [30, 58, 138];
  const to = [250, 250, 249];
  const mix = (i: number) => Math.round(from[i] + (to[i] - from[i]) * Math.pow(t, 0.8));
  return `rgb(${mix(0)},${mix(1)},${mix(2)})`;
}

function Slider({
  label, value, min, max, step, onChange, format, hint,
}: {
  label: React.ReactNode; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; format: (v: number) => string; hint?: string;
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
      <input id={id} type="range" min={min} max={max} step={step} value={value}
             onChange={(e) => onChange(Number(e.target.value))}
             className="mt-1 h-6 w-full cursor-pointer accent-[var(--accent)]" />
      {hint ? <p className="text-[10px] leading-snug text-stone-400">{hint}</p> : null}
    </div>
  );
}

export function Langevin2D() {
  const [eta, setEta] = useState(0.06);
  const [noiseScale, setNoiseScale] = useState(1);
  const [fromNoise, setFromNoise] = useState(true);
  const rootRef = useRef<HTMLElement>(null);

  const [lo, hi] = landscape2D.domain;
  const sx = (v: number) => ((v - lo) / (hi - lo)) * SIZE;
  const sy = (v: number) => SIZE - ((v - lo) / (hi - lo)) * SIZE;

  // The heat map and the exact well masses depend only on the landscape, so
  // they are computed once and reused across every frame and every slider.
  const heat = useMemo(() => {
    const d = (hi - lo) / GRID;
    const cells: { x: number; y: number; e: number }[] = [];
    let eLo = Infinity;
    let eHi = -Infinity;
    for (let i = 0; i < GRID; i += 1) {
      for (let j = 0; j < GRID; j += 1) {
        const e = landscape2D.E(lo + (i + 0.5) * d, lo + (j + 0.5) * d);
        cells.push({ x: i, y: j, e });
        if (e < eLo) eLo = e;
        if (e > eHi) eHi = e;
      }
    }
    const cell = SIZE / GRID;
    return (
      <g>
        {cells.map((c) => (
          <rect
            key={`${c.x}-${c.y}`}
            x={c.x * cell}
            y={SIZE - (c.y + 1) * cell}
            width={cell + 0.5}
            height={cell + 0.5}
            fill={energyColour(c.e, eLo, eHi)}
          />
        ))}
      </g>
    );
  }, [lo, hi]);

  const trueMass = useMemo(() => wellMass2D(landscape2D), []);

  // Six chains. Either all from the same corner — which shows how long one
  // basin can hold a chain — or spread over the square.
  const chains = useMemo(() => {
    const starts: [number, number][] = [];
    for (let c = 0; c < N_CHAINS; c += 1) {
      if (fromNoise) {
        const a = (2 * Math.PI * c) / N_CHAINS + 0.3;
        starts.push([2.1 * Math.cos(a), 2.1 * Math.sin(a)]);
      } else {
        starts.push([-2.2 + 0.08 * c, -2.2 + 0.08 * c]);
      }
    }
    return starts.map((s, c) =>
      runChain2D(landscape2D, s, MAX_STEPS, eta, noiseScale, 900 + 37 * c),
    );
  }, [eta, noiseScale, fromNoise]);

  const player = usePlayer({ count: FRAMES + 1, stepMs: 200, autoPlayWhenVisible: rootRef });
  const frac = player.index / FRAMES;
  const shown = Math.max(1, Math.round(MAX_STEPS * frac * frac));

  // Which well each state is nearest to, over all chains past burn-in.
  const visited = useMemo(() => {
    const counts = new Array<number>(wells2D.length).fill(0);
    let total = 0;
    const burn = Math.min(100, Math.floor(shown / 4));
    for (const ch of chains) {
      for (let t = burn; t <= Math.min(shown, ch.path.length - 1); t += 1) {
        const [x, y] = ch.path[t];
        let best = 0;
        let bestD = Infinity;
        wells2D.forEach((w, k) => {
          const d = (x - w.cx) ** 2 + (y - w.cy) ** 2;
          if (d < bestD) { bestD = d; best = k; }
        });
        // Only count states actually inside a well, not ones out on the slope.
        if (bestD < 0.9) { counts[best] += 1; total += 1; }
      }
    }
    return { counts, total };
  }, [chains, shown]);

  const sigma = noiseScale * Math.sqrt(eta);
  const noiseless = noiseScale === 0;
  // How many distinct wells each chain has entered: the mixing diagnostic.
  const wellsPerChain = useMemo(
    () =>
      chains.map((ch) => {
        const seen = new Set<number>();
        for (let t = 0; t <= Math.min(shown, ch.path.length - 1); t += 1) {
          const [x, y] = ch.path[t];
          wells2D.forEach((w, k) => {
            if ((x - w.cx) ** 2 + (y - w.cy) ** 2 < 0.45) seen.add(k);
          });
        }
        return seen.size;
      }),
    [chains, shown],
  );
  const everMoved = wellsPerChain.filter((n) => n > 1).length;

  return (
    <Figure
      label="Figure 4 · interactive"
      title="Six chains on a landscape with three wells"
      note="computed live in your browser"
      rootRef={rootRef}
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 4. The thing that goes wrong in high dimensions, in two.
          </strong>{" "}
          Dark regions are low energy. Each coloured track is one Langevin chain. The bars
          on the right compare the share of time the chains spend in each well with the
          share the distribution actually assigns — computed exactly, by summing{" "}
          <span className="font-mono text-[13px]">e^(−E)</span> over a 161 × 161 grid. With
          a small step size the chains settle into whichever well they fell into first and
          the bars disagree with the truth for thousands of steps. This is the failure that
          makes EBM training hard, and no amount of patience fixes it in 784 dimensions.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[auto_1fr]">
        <div className="mx-auto w-full max-w-[20rem] lg:mx-0">
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="h-auto w-full rounded-lg border border-stone-200"
            role="img"
            aria-label={
              `A two-dimensional energy landscape with three wells. After ${shown} steps, ` +
              `${everMoved} of ${N_CHAINS} chains have visited more than one well.`
            }
          >
            {heat}
            {wells2D.map((w, k) => (
              <g key={k}>
                <circle cx={sx(w.cx)} cy={sy(w.cy)} r="3" fill="none"
                        stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.8" />
                <text x={sx(w.cx)} y={sy(w.cy) - 7} textAnchor="middle"
                      className="font-mono text-[9px]" fill="#ffffff" fillOpacity="0.85">
                  {String.fromCharCode(65 + k)}
                </text>
              </g>
            ))}
            {chains.map((ch, c) => {
              const upTo = Math.min(shown, ch.path.length - 1);
              const pts = ch.path
                .slice(0, upTo + 1)
                .map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`)
                .join(" ");
              const [cx, cy] = ch.path[upTo];
              return (
                <g key={c}>
                  <polyline points={pts} fill="none" stroke={CHAIN_COLOURS[c]}
                            strokeWidth="1.1" strokeOpacity="0.75" />
                  <circle cx={sx(cx)} cy={sy(cy)} r="3.6" fill={CHAIN_COLOURS[c]}
                          stroke="#ffffff" strokeWidth="1.3" />
                </g>
              );
            })}
          </svg>
          <p className="mt-1.5 text-[10px] leading-snug text-stone-400">
            Dark blue is low energy, pale is high. Wells A, B and C have different depths,
            so the distribution does not weight them equally.
          </p>
        </div>

        <div className="space-y-3">
          <Panel title="The knobs" tone="accent">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Slider label={<>step size <span className="normal-case">η</span></>} value={eta} min={0.005} max={0.4} step={0.005}
                      onChange={(v) => { setEta(v); player.reset(); }}
                      format={(v) => v.toFixed(3)} />
              <Slider label="noise scale" value={noiseScale} min={0} max={2} step={0.05}
                      onChange={(v) => { setNoiseScale(v); player.reset(); }}
                      format={(v) => `${v.toFixed(2)} × √η`} />
            </div>
            <button
              type="button"
              onClick={() => { setFromNoise((v) => !v); player.reset(); }}
              aria-pressed={!fromNoise}
              className="mt-2 w-full rounded-md border border-stone-300 bg-white px-2 py-1.5 text-[12px] font-medium text-stone-700 transition-colors hover:border-stone-400 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none"
            >
              {fromNoise ? "start all six from one corner" : "spread the starts out again"}
            </button>
          </Panel>

          <Panel
            title="Time in each well vs the mass it deserves"
            aside={`${visited.total.toLocaleString("en-GB")} states counted`}
          >
            <div className="space-y-2">
              {wells2D.map((w, k) => {
                const share = visited.total > 0 ? visited.counts[k] / visited.total : 0;
                const truth = trueMass[k];
                const off = Math.abs(share - truth);
                return (
                  <div key={k}>
                    <div className="flex items-baseline justify-between gap-2 text-[11px]">
                      <span className="text-stone-600">
                        well {String.fromCharCode(65 + k)}{" "}
                        <span className="font-mono text-[10px] text-stone-400">
                          depth {w.h.toFixed(1)}
                        </span>
                      </span>
                      <span className="font-mono text-[11px]">
                        <span className="text-accent">{(share * 100).toFixed(0)}%</span>
                        <span className="text-stone-400"> vs {(truth * 100).toFixed(0)}%</span>
                      </span>
                    </div>
                    <div className="mt-0.5 h-3 w-full overflow-hidden rounded-sm bg-stone-100">
                      <div className="h-1.5 bg-accent" style={{ width: `${share * 100}%` }} />
                      <div className="h-1.5 bg-stone-400" style={{ width: `${truth * 100}%` }} />
                    </div>
                    {off > 0.12 ? (
                      <p className="mt-0.5 text-[10px] text-amber-700">
                        off by {(off * 100).toFixed(0)} points
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] leading-snug text-stone-400">
              Upper bar: the chains. Lower bar: the exact answer from the grid sum. Any
              gap between them is the sampler&rsquo;s error, not the model&rsquo;s.
            </p>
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
        stepLabel={`${shown} of ${MAX_STEPS} Langevin steps`}
      >
        <span className="ml-auto flex flex-wrap items-center gap-1.5">
          <Counter label="step" value={shown.toLocaleString("en-GB")} tone="accent" />
          <Counter label="noise sd" value={sigma.toFixed(3)} />
        </span>
      </Transport>

      <NowLine step={`Step ${shown}`} tone={noiseless ? "accent" : "plain"}>
        {noiseless ? (
          <>
            No noise: all six chains are doing gradient descent, each one frozen at the
            bottom of whichever well it started above. Six chains, three distinct final
            points, and the proportions have nothing to do with the distribution — a
            chain&rsquo;s well is decided entirely by where it was initialised.
          </>
        ) : (
          <>
            <strong>{everMoved} of {N_CHAINS}</strong> chains have entered more than one
            well so far.{" "}
            {everMoved === 0 ? (
              <>
                None has crossed a barrier yet, so the share of time in each well is
                really just a record of where the chains started. Raise the step size or
                the noise scale and the crossings begin — at the cost of a coarser,
                less faithful discretisation.
              </>
            ) : everMoved < N_CHAINS ? (
              <>
                Crossings have started, so the bars are beginning to reflect the energy
                differences rather than the initialisation. The chains that have not moved
                are the reason the bars are still off.
              </>
            ) : (
              <>
                Every chain has moved between wells, which is why the two bars now line up.
                Note what it took: a step size and a noise level large enough that the
                discretisation is visibly crude. That trade — faithfulness of each step
                against speed of mixing — has no free lunch in it.
              </>
            )}
          </>
        )}
      </NowLine>
    </Figure>
  );
}
