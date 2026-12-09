"use client";

import { useState } from "react";
import { Figure, Panel } from "@/components/figures/figure-kit";
import { M } from "@/components/formula";
import { Slider, Stat } from "./controls";

/**
 * Illustrative scores for one next-word slot, chosen so the figure fits on a
 * screen. They are NOT measured from a language model, and the figure says so.
 *
 * What is not illustrative is the arithmetic: turning scores into
 * probabilities with softmax(z / T) is exactly the Boltzmann distribution
 * p ∝ exp(−E / T) with E = −z, and that identity is the whole point here.
 */
const CANDIDATES: { word: string; score: number }[] = [
  { word: "cold", score: 4.1 },
  { word: "warm", score: 3.6 },
  { word: "fine", score: 3.2 },
  { word: "wet", score: 2.4 },
  { word: "windy", score: 1.9 },
  { word: "grey", score: 1.1 },
  { word: "perfect", score: 0.4 },
  { word: "purple", score: -2.6 },
];

const W = 560;
const H = 210;
const PAD = { l: 66, r: 48, t: 16, b: 22 };

export function SoftmaxTemperature() {
  const [T, setT] = useState(1);

  const scores = CANDIDATES.map((c) => c.score);
  const maxScore = Math.max(...scores);
  // Subtracting the maximum is for floating-point range only; it cancels out,
  // exactly as adding a constant to every energy cancels in the Boltzmann law.
  const w = scores.map((z) => Math.exp((z - maxScore) / Math.max(T, 1e-4)));
  const Z = w.reduce((a, b) => a + b, 0);
  const p = w.map((v) => v / Z);

  const H_nats = -p.reduce((s, q) => s + (q > 0 ? q * Math.log(q) : 0), 0);
  const effective = Math.exp(H_nats);
  const rowH = (H - PAD.t - PAD.b) / CANDIDATES.length;
  const barW = W - PAD.l - PAD.r;

  return (
    <Figure
      label="Figure 7 · interactive"
      title="The temperature in a language model is this temperature"
      note="illustrative scores, exact arithmetic"
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 7. Not an analogy — the same formula.
          </strong>{" "}
          A language model produces a score for every possible next token and turns those
          scores into probabilities with <M math="p_i \propto e^{z_i / T}" />. Write{" "}
          <M math="E_i = -z_i" /> and that is <M math="p_i \propto e^{-E_i / T}" />, the
          Boltzmann distribution, with the sampling temperature playing exactly the role
          the temperature plays in this post. <M math="T \to 0" /> is greedy decoding and
          is the same operation as hill climbing: take the best, never anything else.{" "}
          <M math="T = 1" /> is the distribution the model was trained to produce.{" "}
          <span className="text-stone-500">
            The eight scores here are invented so the figure fits on a screen; the mapping
            from scores to probabilities is not.
          </span>
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_15rem]">
        <div className="min-w-0">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label={`At temperature ${T.toFixed(2)} the most likely word has probability ${(p[0] * 100).toFixed(1)} percent, and the distribution is spread over an effective ${effective.toFixed(1)} choices.`}
          >
            <text x={PAD.l} y={10} className="fill-stone-400 text-[10px]">
              probability of each candidate next word
            </text>
            {CANDIDATES.map((c, i) => {
              const y = PAD.t + i * rowH;
              return (
                <g key={c.word}>
                  <text
                    x={PAD.l - 8}
                    y={y + rowH / 2 + 3}
                    textAnchor="end"
                    className="fill-stone-600 font-mono text-[11px]"
                  >
                    {c.word}
                  </text>
                  <rect
                    x={PAD.l}
                    y={y + rowH * 0.2}
                    width={Math.max(0.4, p[i] * barW)}
                    height={rowH * 0.6}
                    rx={1.5}
                    fill={i === 0 ? "#2563eb" : "#a8a29e"}
                  />
                  <text
                    x={PAD.l + barW + 6}
                    y={y + rowH / 2 + 3}
                    className={`font-mono text-[10px] ${p[i] < 0.005 ? "fill-stone-300" : "fill-stone-900"}`}
                  >
                    {(p[i] * 100).toFixed(1)}%
                  </text>
                </g>
              );
            })}
            <line x1={PAD.l} y1={PAD.t} x2={PAD.l} y2={H - PAD.b} stroke="#d6d3d1" />
          </svg>
          <p className="mt-1 text-[11px] text-stone-500">
            The bar lengths are a fixed fraction of the panel width, so 100% is the full
            width in every case — the whole distribution always sums to one, whatever the
            temperature does to its shape.
          </p>
        </div>

        <div className="space-y-3">
          <Panel title="Temperature">
            <Slider
              label="sampling temperature"
              value={T}
              display={T.toFixed(2)}
              min={0.05}
              max={3}
              step={0.05}
              onChange={setT}
              valueText={`temperature ${T.toFixed(2)}`}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                { t: 0.05, name: "≈ greedy" },
                { t: 0.7, name: "0.7" },
                { t: 1, name: "1.0" },
                { t: 2, name: "2.0" },
              ].map((b) => (
                <button
                  key={b.name}
                  type="button"
                  onClick={() => setT(b.t)}
                  className="rounded border border-stone-200 bg-white px-2 py-1 font-mono text-[11px] text-stone-600 hover:border-stone-400 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                >
                  {b.name}
                </button>
              ))}
            </div>
          </Panel>
          <Panel title="This distribution" tone="accent">
            <div className="space-y-1">
              <Stat label="top word" value={`${(p[0] * 100).toFixed(1)}%`} tone="accent" />
              <Stat label="entropy" value={`${H_nats.toFixed(2)} nats`} />
              <Stat label="effective choices" value={effective.toFixed(1)} />
              <Stat
                label="least likely word"
                value={p[p.length - 1] < 0.001 ? "<0.1%" : `${(p[p.length - 1] * 100).toFixed(1)}%`}
                tone="muted"
              />
            </div>
            <p className="mt-2 text-[11px] leading-snug text-stone-500">
              {T < 0.2
                ? "Near zero: all the mass has collapsed onto the single best candidate. This is argmax, which is what greedy decoding does — and it is the same reason hill climbing cannot escape a local minimum."
                : T < 1.2
                  ? "The ordinary decoding range. Good candidates dominate, unlikely ones survive with small probability, and the text stays both varied and sensible."
                  : "Hot: the gaps between candidates are being flattened, and words the model scored poorly start getting picked. Push it far enough and the scores stop mattering at all."}
            </p>
          </Panel>
        </div>
      </div>
    </Figure>
  );
}
