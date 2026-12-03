"use client";

import { useRef } from "react";
import { Counter, Figure, NowLine, Panel, Transport } from "@/components/figures/figure-kit";
import { usePlayer } from "@/components/figures/use-player";
import { results } from "@/lib/ebm-lab/data";

const CH = results.chains;
const COLOURS = ["#2563eb", "#d97706", "#15803d", "#be123c", "#7c3aed", "#0891b2",
                 "#a16207", "#1e293b"];

const W = 560;
const H = 160;
const PAD = { top: 16, right: 14, bottom: 26, left: 46 };
const PW = W - PAD.left - PAD.right;
const PH = H - PAD.top - PAD.bottom;

/**
 * One cell of the sprite sheet, addressed by CSS background position.
 *
 * The sheet is laid out chain-major: row c, column t holds chain c at
 * snapshot t. Showing it this way means all 8 x cols frames are one HTTP
 * request and the slider never waits for an image to load.
 */
function Cell({ chain, t, size }: { chain: number; t: number; size: number }) {
  const scale = size / CH.cell;
  return (
    <span
      role="img"
      aria-label={`Chain ${chain + 1} after ${CH.stepsAt[t]} Langevin steps`}
      className="block rounded-sm border border-stone-200 bg-stone-100 [image-rendering:pixelated]"
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${CH.png})`,
        backgroundSize: `${CH.cols * CH.cell * scale}px ${CH.n * CH.cell * scale}px`,
        backgroundPosition: `-${t * CH.cell * scale}px -${chain * CH.cell * scale}px`,
      }}
    />
  );
}

export function ChainsFigure() {
  const rootRef = useRef<HTMLElement>(null);
  const player = usePlayer({
    count: CH.cols,
    stepMs: 420,
    autoPlayWhenVisible: rootRef,
  });
  const t = player.index;
  const step = CH.stepsAt[t];

  const all = CH.energy.flat();
  const eLo = Math.min(...all);
  const eHi = Math.max(...all);
  const sx = (s: number) => PAD.left + (s / Math.max(1, CH.steps)) * PW;
  const sy = (e: number) =>
    PAD.top + PH - ((e - eLo) / Math.max(1e-6, eHi - eLo)) * PH;

  const now = CH.energy[t];
  const start = CH.energy[0];
  const meanNow = now.reduce((a, b) => a + b, 0) / now.length;
  const meanStart = start.reduce((a, b) => a + b, 0) / start.length;
  // Energy drop over the last quarter of the run, as a crude "has it settled"
  // reading. A chain at equilibrium fluctuates; one still descending has not
  // arrived.
  const late = Math.max(1, Math.floor(CH.energy.length * 0.75));
  const lateMean = CH.energy[late].reduce((a, b) => a + b, 0) / CH.n;
  const endMean = CH.energy[CH.energy.length - 1].reduce((a, b) => a + b, 0) / CH.n;

  return (
    <Figure
      label="Figure 9 · interactive"
      title="Eight Langevin chains, from noise to samples"
      note={`${CH.steps} steps, recorded every ${CH.recordEvery}`}
      rootRef={rootRef}
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 9. What {CH.steps} steps of Langevin dynamics actually do to an image.
          </strong>{" "}
          Each row is one chain, started from uniform noise and updated with{" "}
          <span className="font-mono text-[13px]">
            x ← x − (η/2)·∇ₓE(x) + σ·ε
          </span>
          . The chart tracks each chain&rsquo;s energy at the same moments. Two things are
          worth noticing: the energy falls fast and then flattens into a noisy plateau,
          which is what a chain near equilibrium looks like; and the eight chains settle
          at visibly different images, which is the noise term doing its job. Without it
          all eight would converge on the same picture.
        </>
      }
    >
      <div className="space-y-3">
        {/* the images, one column per chain at the current step */}
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {Array.from({ length: CH.n }, (_, c) => (
            <div key={c} className="flex flex-col items-center gap-1">
              <div className="w-full" style={{ aspectRatio: "1 / 1" }}>
                <span className="block h-full w-full">
                  <Cell chain={c} t={t} size={56} />
                </span>
              </div>
              <span className="font-mono text-[9px]" style={{ color: COLOURS[c] }}>
                {CH.energy[t][c].toFixed(2)}
              </span>
            </div>
          ))}
        </div>

        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full"
          role="img"
          aria-label={
            `Energy of eight chains over ${CH.steps} Langevin steps. The mean falls from ` +
            `${meanStart.toFixed(2)} at the start to ${endMean.toFixed(2)} at the end.`
          }
        >
          <text x={PAD.left} y={PAD.top - 5} className="fill-stone-500 text-[10px]">
            energy of each chain, E(xₜ)
          </text>
          <line x1={PAD.left} x2={PAD.left} y1={PAD.top} y2={PAD.top + PH}
                className="stroke-stone-300" />
          <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + PH} y2={PAD.top + PH}
                className="stroke-stone-300" />
          {[eHi, (eHi + eLo) / 2, eLo].map((v) => (
            <text key={v} x={PAD.left - 6} y={sy(v) + 3} textAnchor="end"
                  className="fill-stone-400 font-mono text-[9px]">
              {/* A trained model spans whole energy units; an untrained one spans
                  hundredths. Pick the precision from the range so the three
                  labels never collapse onto the same string. */}
              {v.toFixed(eHi - eLo < 1 ? 3 : 1)}
            </text>
          ))}
          {[0, CH.steps / 4, CH.steps / 2, (3 * CH.steps) / 4, CH.steps].map((s) => (
            <text key={s} x={sx(s)} y={PAD.top + PH + 14} textAnchor="middle"
                  className="fill-stone-400 font-mono text-[9px]">
              {s}
            </text>
          ))}
          <text x={W - PAD.right} y={PAD.top + PH + 24} textAnchor="end"
                className="fill-stone-400 text-[9px]">Langevin step</text>

          {Array.from({ length: CH.n }, (_, c) => (
            <polyline
              key={c}
              points={CH.stepsAt.map((s, i) => `${sx(s)},${sy(CH.energy[i][c])}`).join(" ")}
              fill="none"
              stroke={COLOURS[c]}
              strokeWidth="1.4"
              strokeOpacity="0.85"
            />
          ))}
          <line x1={sx(step)} x2={sx(step)} y1={PAD.top} y2={PAD.top + PH}
                className="stroke-stone-400" strokeDasharray="3 3" />
          {Array.from({ length: CH.n }, (_, c) => (
            <circle key={`p${c}`} cx={sx(step)} cy={sy(CH.energy[t][c])} r="3"
                    fill={COLOURS[c]} stroke="#ffffff" strokeWidth="1" />
          ))}
        </svg>
      </div>

      <Transport
        player={player}
        count={CH.cols}
        marks={[
          { at: 0, label: "0" },
          { at: Math.floor(CH.cols / 2), label: `${CH.stepsAt[Math.floor(CH.cols / 2)]}` },
          { at: CH.cols - 1, label: `${CH.steps} steps` },
        ]}
        stepLabel={`${step} of ${CH.steps} Langevin steps`}
      >
        <span className="ml-auto flex flex-wrap items-center gap-1.5">
          <Counter label="step" value={step} tone="accent" />
          <Counter label="mean E" value={meanNow.toFixed(2)} />
        </span>
      </Transport>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Panel title="Has it settled?">
          <dl className="space-y-1 text-[11px] text-stone-600">
            <div className="flex justify-between gap-2">
              <dt>mean E at step 0</dt>
              <dd className="font-mono text-xs text-stone-900">{meanStart.toFixed(3)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>mean E at step {CH.stepsAt[late]}</dt>
              <dd className="font-mono text-xs text-stone-900">{lateMean.toFixed(3)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>mean E at step {CH.steps}</dt>
              <dd className="font-mono text-xs text-stone-900">{endMean.toFixed(3)}</dd>
            </div>
          </dl>
          <p className="mt-1.5 text-[10px] leading-snug text-stone-400">
            A flat last quarter is consistent with equilibrium. It is not proof of it: a
            chain stuck in one mode is also perfectly flat.
          </p>
        </Panel>
        <Panel title="Reading this honestly">
          <p className="text-[11px] leading-relaxed text-stone-600">
            Falling energy means the chain is finding regions the model scores well. It
            does <em>not</em> mean the chain has reached the model&rsquo;s distribution —
            the lowest-energy point is the mode, and a correct sampler should spend most
            of its time somewhere near it rather than exactly on it. That is why the
            curves plateau into a band rather than a line.
          </p>
        </Panel>
      </div>

      <NowLine step={`Step ${step}`}>
        {step === 0 ? (
          <>
            Every chain is uniform noise. The model scores all eight at around{" "}
            <span className="font-mono">{meanStart.toFixed(2)}</span> — high energy, which
            is the model saying these are not digits.
          </>
        ) : step < CH.steps / 3 ? (
          <>
            The gradient term dominates early: the energy is dropping quickly and broad
            shapes are appearing out of the speckle. The eight chains are still
            following very different paths because they started in different places.
          </>
        ) : (
          <>
            Mean energy is now <span className="font-mono">{meanNow.toFixed(2)}</span>,
            down from <span className="font-mono">{meanStart.toFixed(2)}</span>. The
            curves have mostly flattened, so each further step is roughly as likely to
            raise the energy a little as lower it — the noise and the gradient are in
            balance. That balance is what sampling looks like; continuing to fall would
            mean the chain is still optimising.
          </>
        )}
      </NowLine>
    </Figure>
  );
}
