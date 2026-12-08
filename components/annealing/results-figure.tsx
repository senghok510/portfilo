"use client";

import { useState } from "react";
import { Figure, Panel } from "@/components/figures/figure-kit";
import { METHOD_ORDER, config, results } from "@/lib/annealing-lab/data";
import { Choice, Stat } from "./controls";

const W = 560;
const H = 240;
const PAD = { l: 150, r: 46, t: 18, b: 26 };

type ViewId = "exact" | "budget" | "big";

const VIEWS = [
  {
    id: "exact" as const,
    name: "Did it find the optimum?",
    blurb: `${config.n} cities, solved exactly first`,
  },
  {
    id: "budget" as const,
    name: "Does more compute help?",
    blurb: "hit rate against the number of moves",
  },
  {
    id: "big" as const,
    name: "On a harder instance",
    blurb: `${results.big.n} cities, no exact answer available`,
  },
];

const BUDGET_SERIES = [
  { key: "hill" as const, name: "hill climbing", color: "#b45309" },
  { key: "restart" as const, name: "hill climbing, 10 restarts", color: "#7c3aed" },
  { key: "geometric" as const, name: "annealed", color: "#2563eb" },
];

function ExactChart() {
  const rows = METHOD_ORDER.map((id) => results.exact[id]);
  const barW = W - PAD.l - PAD.r;
  const rowH = (H - PAD.t - PAD.b) / rows.length;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={rows
        .map((r) => `${r.label}: found the optimum in ${(r.hitRate * 100).toFixed(0)} percent of runs`)
        .join("; ")}
    >
      {[0, 0.25, 0.5, 0.75, 1].map((v) => (
        <g key={v}>
          <line
            x1={PAD.l + v * barW}
            y1={PAD.t - 4}
            x2={PAD.l + v * barW}
            y2={H - PAD.b}
            stroke="#f5f5f4"
          />
          <text
            x={PAD.l + v * barW}
            y={H - PAD.b + 13}
            textAnchor="middle"
            className="fill-stone-400 font-mono text-[9px]"
          >
            {v * 100}%
          </text>
        </g>
      ))}
      {rows.map((r, i) => {
        const y = PAD.t + i * rowH;
        const hot = r.id === "geometric" || r.id === "log";
        return (
          <g key={r.id}>
            <text
              x={PAD.l - 8}
              y={y + rowH / 2 + 3}
              textAnchor="end"
              className="fill-stone-600 text-[11px]"
            >
              {r.label}
            </text>
            <rect
              x={PAD.l}
              y={y + rowH * 0.18}
              width={Math.max(0.5, r.hitRate * barW)}
              height={rowH * 0.5}
              rx={1.5}
              fill={hot ? "#2563eb" : "#a8a29e"}
            />
            {/* Wilson 95% interval, so a reader can see what is and is not a real gap */}
            <line
              x1={PAD.l + r.hitLo * barW}
              y1={y + rowH * 0.43}
              x2={PAD.l + r.hitHi * barW}
              y2={y + rowH * 0.43}
              stroke="#1c1917"
              strokeWidth={1}
            />
            <text
              x={PAD.l + barW + 6}
              y={y + rowH / 2 + 3}
              className="fill-stone-900 font-mono text-[10px]"
            >
              {(r.hitRate * 100).toFixed(1)}%
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function BudgetChart() {
  const rows = results.budget;
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;
  const xs = rows.map((r) => Math.log2(r.steps));
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const xAt = (s: number) => PAD.l + ((Math.log2(s) - x0) / (x1 - x0)) * plotW;
  const yAt = (p: number) => PAD.t + (1 - p) * plotH;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`With ${rows[rows.length - 1].steps} moves, hill climbing finds the optimum ${(rows[rows.length - 1].hill * 100).toFixed(0)} percent of the time and annealing ${(rows[rows.length - 1].geometric * 100).toFixed(0)} percent.`}
    >
      {[0, 0.25, 0.5, 0.75, 1].map((v) => (
        <g key={v}>
          <line x1={PAD.l} y1={yAt(v)} x2={W - PAD.r} y2={yAt(v)} stroke="#f5f5f4" />
          <text
            x={PAD.l - 7}
            y={yAt(v) + 3}
            textAnchor="end"
            className="fill-stone-400 font-mono text-[9px]"
          >
            {v * 100}%
          </text>
        </g>
      ))}
      {BUDGET_SERIES.map((s) => (
        <g key={s.key}>
          <polyline
            points={rows.map((r) => `${xAt(r.steps).toFixed(1)},${yAt(r[s.key]).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={s.color}
            strokeWidth={1.8}
          />
          {rows.map((r) => (
            <circle key={r.steps} cx={xAt(r.steps)} cy={yAt(r[s.key])} r={2.6} fill={s.color} />
          ))}
        </g>
      ))}
      {rows.map((r) => (
        <text
          key={r.steps}
          x={xAt(r.steps)}
          y={H - PAD.b + 14}
          textAnchor="middle"
          className="fill-stone-400 font-mono text-[9px]"
        >
          {r.steps >= 1000 ? `${r.steps / 1000}k` : r.steps}
        </text>
      ))}
      <text x={W - PAD.r} y={H - 3} textAnchor="end" className="fill-stone-400 text-[10px]">
        proposed moves per run
      </text>
    </svg>
  );
}

function BigChart() {
  const rows = METHOD_ORDER.map((id) => results.big.methods[id]);
  const max = Math.max(...rows.map((r) => r.excessMean));
  const barW = W - PAD.l - PAD.r;
  const rowH = (H - PAD.t - PAD.b) / rows.length;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={rows
        .map((r) => `${r.label}: ${r.excessMean.toFixed(1)} percent above the best tour found`)
        .join("; ")}
    >
      {rows.map((r, i) => {
        const y = PAD.t + i * rowH;
        const hot = r.id === "geometric" || r.id === "log";
        return (
          <g key={r.id}>
            <text
              x={PAD.l - 8}
              y={y + rowH / 2 + 3}
              textAnchor="end"
              className="fill-stone-600 text-[11px]"
            >
              {r.label}
            </text>
            <rect
              x={PAD.l}
              y={y + rowH * 0.18}
              width={Math.max(0.5, (r.excessMean / max) * barW)}
              height={rowH * 0.5}
              rx={1.5}
              fill={hot ? "#2563eb" : "#a8a29e"}
            />
            <text
              x={PAD.l + barW + 6}
              y={y + rowH / 2 + 3}
              className="fill-stone-900 font-mono text-[10px]"
            >
              +{r.excessMean.toFixed(1)}%
            </text>
          </g>
        );
      })}
      <text x={PAD.l} y={H - 6} className="fill-stone-400 text-[10px]">
        mean tour length, as a percentage above the best tour any method found
      </text>
    </svg>
  );
}

export function ResultsFigure() {
  const [view, setView] = useState<ViewId>("exact");
  const hill = results.exact.hill;
  const geo = results.exact.geometric;
  const last = results.budget[results.budget.length - 1];
  const first = results.budget[0];

  return (
    <Figure
      label="Figure 6 · interactive"
      title="Measured, against a tour proved optimal"
      note={`${config.instances} instances · ${config.seeds} runs each · ${config.moveSet}`}
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 6. The second panel is the one that matters.
          </strong>{" "}
          For {config.n} cities the optimal tour can be computed exactly, by dynamic
          programming over subsets, so &ldquo;did it find the answer&rdquo; is a fact rather
          than a comparison between heuristics. Hill climbing finds it in{" "}
          {(hill.hitRate * 100).toFixed(0)}% of runs and annealing in{" "}
          {(geo.hitRate * 100).toFixed(0)}%. But the budget panel shows something sharper:
          hill climbing goes from {(first.hill * 100).toFixed(0)}% to{" "}
          {(last.hill * 100).toFixed(0)}% as the budget grows{" "}
          {Math.round(last.steps / first.steps)}-fold and then stops improving — because
          once it is in a local minimum, more moves cannot help. Annealing reaches{" "}
          {(last.geometric * 100).toFixed(0)}%. Error bars are Wilson 95% intervals; where
          they overlap, the ordering is not evidence of anything.
        </>
      }
    >
      <div className="space-y-3">
        <Choice
          label="what to show"
          options={VIEWS}
          value={view}
          onChange={setView}
          columns={2}
        />
        <div className="min-w-0">
          {view === "exact" ? <ExactChart /> : view === "budget" ? <BudgetChart /> : <BigChart />}
        </div>

        {view === "budget" ? (
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
            {BUDGET_SERIES.map((s) => (
              <span key={s.key} style={{ color: s.color }}>
                {s.name}
              </span>
            ))}
          </p>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <Panel title="What this panel says">
            <p className="text-[12px] leading-relaxed text-stone-600">
              {view === "exact" ? (
                <>
                  Every method proposed the same kind of move and got the same number of
                  them, so the only difference is which proposals were accepted. Running at
                  a fixed temperature is far worse than anything else here: it explores
                  well and never settles, so it almost never ends on the answer.
                </>
              ) : view === "budget" ? (
                <>
                  Hill climbing is flat after about {results.budget[2].steps.toLocaleString()}{" "}
                  moves. That flat line is what a local minimum looks like from the outside:
                  the search is still running, still proposing, and can no longer accept
                  anything. Restarts fix it by throwing the state away; annealing fixes it
                  by letting the state get worse.
                </>
              ) : (
                <>
                  At {results.big.n} cities there is no exact answer to check against, so
                  everything is measured against the best tour found across all{" "}
                  {Object.keys(results.big.methods).length * results.big.seeds} runs.
                  Restarts now <em>hurt</em>: splitting the budget ten ways leaves each run
                  too short to get anywhere on a problem this size.
                </>
              )}
            </p>
          </Panel>
          <Panel title="Numbers">
            <div className="space-y-1">
              {view === "exact" ? (
                <>
                  <Stat label="instances solved exactly" value={config.instances} />
                  <Stat label="runs per method" value={hill.runs} />
                  <Stat label="moves per run" value={config.steps.toLocaleString()} />
                  <Stat
                    label="worst annealed run"
                    value={`+${geo.worstGap.toFixed(1)}%`}
                    tone="muted"
                  />
                </>
              ) : view === "budget" ? (
                <>
                  <Stat label="hill climbing, most moves" value={`${(last.hill * 100).toFixed(0)}%`} />
                  <Stat label="restarts, most moves" value={`${(last.restart * 100).toFixed(0)}%`} />
                  <Stat
                    label="annealed, most moves"
                    value={`${(last.geometric * 100).toFixed(0)}%`}
                    tone="accent"
                  />
                  <Stat
                    label="budget range"
                    value={`${first.steps}–${last.steps.toLocaleString()}`}
                    tone="muted"
                  />
                </>
              ) : (
                <>
                  <Stat label="cities" value={results.big.n} />
                  <Stat label="moves per run" value={results.big.steps.toLocaleString()} />
                  <Stat label="runs per method" value={results.big.seeds} />
                  <Stat
                    label="best tour found"
                    value={results.big.bestFound.toFixed(3)}
                    tone="accent"
                  />
                </>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </Figure>
  );
}
