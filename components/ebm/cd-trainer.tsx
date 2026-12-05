"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Counter, Figure, NowLine, Panel } from "@/components/figures/figure-kit";
import {
  CDParams, CDState, DATASETS, DOMAIN, cdStep, drawData, histogram, initState,
  modelDensity,
} from "@/lib/ebm-lab/cd-demo";

const W = 560;
const TOP_H = 196;
const BOT_H = 176;
const PAD = { top: 16, right: 14, bottom: 24, left: 42 };
const PW = W - PAD.left - PAD.right;
const TOP_PH = TOP_H - PAD.top - PAD.bottom;
const BOT_PH = BOT_H - PAD.top - PAD.bottom;
const BINS = 48;
const N_DATA = 3000;
/** Updates applied per animation frame while running. */
const PER_FRAME = 2;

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

export function CdTrainer() {
  const reducedMotion = useReducedMotion() ?? false;
  const [dataId, setDataId] = useState(DATASETS[0].id);
  const [k, setK] = useState(20);
  const [eta, setEta] = useState(0.06);
  const [lr, setLr] = useState(0.1);
  const [running, setRunning] = useState(false);
  const [state, setState] = useState<CDState>(() => initState(7));

  const spec = DATASETS.find((d) => d.id === dataId)!;
  const data = useMemo(() => drawData(spec, N_DATA, 2024), [spec]);

  const params: CDParams = useMemo(
    // alpha = 0.03 is the smallest energy regulariser that keeps this model
    // stable at lr = 0.1: weaker, and the deepest well runs away, which is a
    // real failure but not the one this figure is built to show.
    () => ({ k, eta, lr, alpha: 0.03, reinit: 0.05, batch: 64 }),
    [k, eta, lr],
  );
  // The loop reads the current parameters through a ref so that moving a
  // slider mid-run changes the next update rather than restarting the loop.
  const paramsRef = useRef(params);
  const dataRef = useRef(data);
  useEffect(() => {
    paramsRef.current = params;
    dataRef.current = data;
  });

  // requestAnimationFrame rather than setInterval: the browser then throttles
  // the whole thing when the tab is hidden, instead of queueing up updates.
  useEffect(() => {
    if (!running) return undefined;
    let raf = 0;
    const tick = () => {
      setState((s) => {
        let next = s;
        for (let i = 0; i < PER_FRAME; i += 1) {
          next = cdStep(next, dataRef.current, paramsRef.current);
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const reset = useCallback(() => {
    setRunning(false);
    setState(initState(7));
  }, []);

  const once = useCallback(() => {
    setRunning(false);
    setState((s) => cdStep(s, dataRef.current, paramsRef.current));
  }, []);

  const [lo, hi] = DOMAIN;
  const model = useMemo(() => modelDensity(state.theta), [state.theta]);
  const dataHist = useMemo(() => histogram(data, lo, hi, BINS), [data, lo, hi]);
  const negHist = useMemo(
    () => histogram(state.lastNegatives, lo, hi, BINS),
    [state.lastNegatives, lo, hi],
  );

  const eLo = Math.min(...model.es);
  const eHi = Math.max(...model.es);
  const eSpan = Math.max(0.6, eHi - eLo);
  const pHi = Math.max(Math.max(...dataHist), Math.max(...model.p), 0.05) * 1.15;

  const sx = (v: number) => PAD.left + ((v - lo) / (hi - lo)) * PW;
  const syE = (e: number) => PAD.top + TOP_PH - ((e - eLo) / eSpan) * TOP_PH;
  const syP = (p: number) => PAD.top + BOT_PH - (p / pHi) * BOT_PH;

  const ePath = model.xs.map((x, i) => `${sx(x)},${syE(model.es[i])}`).join(" ");
  const mPath = model.xs.map((x, i) => `${sx(x)},${syP(model.p[i])}`).join(" ");
  const binW = (hi - lo) / BINS;

  // How close the model's density is to the data's histogram, on the same bins.
  const fit = useMemo(() => {
    let tv = 0;
    for (let b = 0; b < BINS; b += 1) {
      const centre = lo + (b + 0.5) * binW;
      const gi = Math.round(((centre - model.xs[0]) / (model.xs[1] - model.xs[0])));
      const pm = model.p[Math.min(model.p.length - 1, Math.max(0, gi))];
      tv += Math.abs(dataHist[b] - pm) * binW;
    }
    return Math.max(0, 1 - tv / 2);
  }, [dataHist, model, lo, binW]);

  const last = state.history[state.history.length - 1];
  const recent = state.history.slice(-120);

  return (
    <Figure
      label="Figure 5 · interactive"
      title="Train an energy-based model, here, now"
      note="a real EBM trained in your browser"
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 5. Contrastive divergence, with nothing hidden.
          </strong>{" "}
          This is a genuine EBM — energy{" "}
          <span className="font-mono text-[13px]">E(x) = Σ θₖ φₖ(x)</span> over 24 fixed
          bumps — trained by the exact algorithm the MNIST model uses: draw real points,
          run Langevin chains from a replay buffer to get fake ones, push the energy{" "}
          <span style={{ color: "#2563eb" }} className="font-medium">down</span> where the
          real points are and{" "}
          <span style={{ color: "#d97706" }} className="font-medium">up</span> where its
          own samples are. Press train and watch the wells get carved. Then drop{" "}
          <span className="font-medium">Langevin steps K</span> to 1 and reset: the
          negatives never reach the model&rsquo;s own modes, and the energy keeps digging
          a hole it cannot climb out of.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_15rem]">
        <div className="min-w-0">
          <svg
            viewBox={`0 0 ${W} ${TOP_H}`}
            className="h-auto w-full"
            role="img"
            aria-label={`The learned energy function after ${state.step} updates.`}
          >
            <text x={PAD.left} y={PAD.top - 4} className="fill-stone-500 text-[10px]">
              the energy the model has learned, E(x)
            </text>
            <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + TOP_PH} y2={PAD.top + TOP_PH}
                  className="stroke-stone-300" />
            <polyline points={ePath} fill="none" stroke="#d97706" strokeWidth="2" />
            {/* where this update pushed down, and where it pushed up */}
            {state.lastNegatives.slice(0, 48).map((x, i) => (
              <line key={`n${i}`} x1={sx(x)} x2={sx(x)}
                    y1={syE(Math.min(eHi, eLo + eSpan)) + 2} y2={syE(eLo) + 2}
                    stroke="#d97706" strokeOpacity="0.1" strokeWidth="1.5" />
            ))}
            {state.lastNegatives.slice(0, 48).map((x, i) => (
              <g key={`a${i}`}>
                <circle cx={sx(x)} cy={PAD.top + 6} r="2" fill="#d97706" fillOpacity="0.55" />
              </g>
            ))}
            {[-3, -2, -1, 0, 1, 2, 3].map((v) => (
              <text key={v} x={sx(v)} y={PAD.top + TOP_PH + 14} textAnchor="middle"
                    className="fill-stone-400 font-mono text-[9px]">{v}</text>
            ))}
          </svg>
          <p className="-mt-1 text-[10px] text-stone-400">
            <span aria-hidden="true" style={{ color: "#d97706" }}>●</span> the
            negatives this update produced — the energy is pushed up at each of them.
          </p>

          <svg
            viewBox={`0 0 ${W} ${BOT_H}`}
            className="h-auto w-full"
            role="img"
            aria-label={
              `The data histogram against the model density. They agree to ` +
              `${(fit * 100).toFixed(0)} per cent after ${state.step} updates.`
            }
          >
            <text x={PAD.left} y={PAD.top - 4} className="fill-stone-500 text-[10px]">
              real data (grey bars) · model p(x) (blue) · this batch of negatives (amber)
            </text>
            <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + BOT_PH} y2={PAD.top + BOT_PH}
                  className="stroke-stone-300" />
            {dataHist.map((h, b) => {
              const top = syP(h);
              return (
                <rect key={`d${b}`} x={sx(lo + b * binW) + 0.3}
                      width={Math.max(0.5, PW / BINS - 0.6)} y={top}
                      height={Math.max(0, PAD.top + BOT_PH - top)}
                      fill="#78716c" fillOpacity="0.28" />
              );
            })}
            {negHist.map((h, b) => {
              const top = syP(h);
              return (
                <rect key={`g${b}`} x={sx(lo + b * binW) + 0.3}
                      width={Math.max(0.5, PW / BINS - 0.6)} y={top}
                      height={Math.max(0, PAD.top + BOT_PH - top)}
                      fill="#d97706" fillOpacity="0.3" />
              );
            })}
            <polyline points={mPath} fill="none" stroke="#2563eb" strokeWidth="2" />
            {[-3, -2, -1, 0, 1, 2, 3].map((v) => (
              <text key={v} x={sx(v)} y={PAD.top + BOT_PH + 14} textAnchor="middle"
                    className="fill-stone-400 font-mono text-[9px]">{v}</text>
            ))}
          </svg>
        </div>

        <div className="space-y-3">
          <Panel title="Run it" tone="accent">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex h-9 min-w-[5rem] flex-1 items-center justify-center rounded-md border border-accent bg-accent px-3 text-sm font-medium text-white transition-colors hover:bg-accent/90 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none"
              >
                {running ? "Pause" : state.step > 0 ? "Resume" : "Train"}
              </button>
              <button
                type="button"
                onClick={once}
                className="inline-flex h-9 items-center justify-center rounded-md border border-stone-300 bg-white px-3 text-sm font-medium text-stone-700 transition-colors hover:border-stone-400 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none"
              >
                +1 update
              </button>
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-9 items-center justify-center rounded-md border border-stone-300 bg-white px-3 text-sm font-medium text-stone-700 transition-colors hover:border-stone-400 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none"
              >
                Reset
              </button>
            </div>
            {reducedMotion ? (
              <p className="mt-2 text-[10px] leading-snug text-stone-500">
                Your system asks for reduced motion, so nothing started by itself. Use
                &ldquo;+1 update&rdquo; to step through one update at a time.
              </p>
            ) : null}
          </Panel>

          <Panel title="Target distribution">
            <div className="space-y-1">
              {DATASETS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => { setDataId(d.id); reset(); }}
                  aria-pressed={d.id === dataId}
                  className={`block w-full rounded-md border px-2 py-1.5 text-left text-[12px] transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none ${
                    d.id === dataId
                      ? "border-accent bg-accent-soft font-medium text-accent"
                      : "border-stone-200 bg-white text-stone-600 hover:border-stone-400"
                  }`}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Hyperparameters">
            <div className="space-y-2.5">
              <Slider label={<>Langevin steps <span className="normal-case">K</span></>} value={k} min={1} max={60} step={1}
                      onChange={setK} format={(v) => String(v)}
                      hint="How far the negatives are advanced each update." />
              <Slider label={<>Langevin step <span className="normal-case">η</span></>} value={eta} min={0.005} max={0.25} step={0.005}
                      onChange={setEta} format={(v) => v.toFixed(3)} />
              <Slider label="learning rate" value={lr} min={0.02} max={0.6} step={0.02}
                      onChange={setLr} format={(v) => v.toFixed(2)} />
            </div>
          </Panel>

          <Panel title="Progress" aside={`${state.step} updates`}>
            <dl className="space-y-1 text-[11px] text-stone-600">
              <div className="flex items-baseline justify-between gap-2">
                <dt>mean E(real)</dt>
                <dd className="font-mono text-xs text-stone-900">
                  {last ? last.ePos.toFixed(3) : "—"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt>mean E(fake)</dt>
                <dd className="font-mono text-xs text-stone-900">
                  {last ? last.eNeg.toFixed(3) : "—"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt>contrastive loss</dt>
                <dd className="font-mono text-xs text-stone-900">
                  {last ? last.loss.toFixed(4) : "—"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt>model vs data</dt>
                <dd className="font-mono text-xs font-semibold text-accent">
                  {(fit * 100).toFixed(0)}%
                </dd>
              </div>
            </dl>
            {recent.length > 4 ? (
              <svg viewBox="0 0 200 34" className="mt-2 h-auto w-full" aria-hidden="true">
                <line x1="0" x2="200" y1="17" y2="17" className="stroke-stone-200" />
                <polyline
                  points={recent
                    .map((h, i) => {
                      const m = Math.max(
                        0.02,
                        ...recent.map((r) => Math.abs(r.loss)),
                      );
                      return `${(i / (recent.length - 1)) * 200},${17 - (h.loss / m) * 15}`;
                    })
                    .join(" ")}
                  fill="none" stroke="#2563eb" strokeWidth="1.3"
                />
              </svg>
            ) : null}
            <p className="mt-1 text-[10px] leading-snug text-stone-400">
              Contrastive loss over the last {Math.min(120, recent.length)} updates. It
              settles near zero when real and fake energies match — which is the fixed
              point, not a sign the samples are good.
            </p>
          </Panel>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <Counter label="updates" value={state.step} tone="accent" />
        <Counter label="K" value={k} />
        <Counter label="chains in buffer" value={state.buffer.length} />
      </div>

      <NowLine step={state.step === 0 ? "Before training" : `After ${state.step} updates`}>
        {state.step === 0 ? (
          <>
            θ starts at zero, so E(x) is just the confining quadratic and p(x) is a single
            smooth bump — the model believes nothing yet. The grey bars are the data it has
            not seen.
          </>
        ) : k <= 3 ? (
          <>
            With K = {k} the negatives barely move from wherever the buffer left them, so
            the up-push lands in the wrong places and the model keeps deepening wells that
            no sample ever arrives to push back up. The model and data agree to{" "}
            <strong>{(fit * 100).toFixed(0)}%</strong>, against the high-eighties that the
            same model reaches at K = 20 — and the energy curve is visibly steeper than the
            data justifies. This is under-sampled contrastive divergence, and on images it
            looks like high-contrast garbage that the model nonetheless scores as
            excellent.
          </>
        ) : (
          <>
            The model and data histograms agree to{" "}
            <strong>{(fit * 100).toFixed(0)}%</strong>. The amber bars show where this
            update&rsquo;s negatives landed: when they sit on top of the grey bars, the two
            terms of the gradient cancel and θ stops moving. That cancellation — not a
            small loss — is what convergence means here.
          </>
        )}
      </NowLine>
    </Figure>
  );
}
