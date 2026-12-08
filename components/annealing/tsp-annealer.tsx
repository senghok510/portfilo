"use client";

import { useEffect, useRef, useState } from "react";
import { Figure, Panel } from "@/components/figures/figure-kit";
import {
  type City,
  SCHEDULES,
  type ScheduleId,
  type TspState,
  distances,
  initTsp,
  rng,
  stepTsp,
} from "@/lib/annealing-lab/anneal";
import { results } from "@/lib/annealing-lab/data";
import { Choice, Slider, Stat } from "./controls";

const BOX = 300;
const PADP = 14;
const TRACE_W = 680;
const TRACE_H = 140;
const MAX_TRACE = 260;

/**
 * Both instances come from the offline experiment, which is what makes the
 * reference lengths meaningful: the small one has a tour proved optimal by
 * dynamic programming, the large one has the best tour found across every run
 * of every method.
 */
const INSTANCES = [
  {
    id: "exact" as const,
    name: `${results.exactInstance.n} cities`,
    blurb: "small enough that the optimal tour is known exactly",
    cities: results.exactInstance.cities as City[],
    reference: results.exactInstance.optimalLength,
    referenceLabel: "proved optimal",
    totalSteps: 12000,
  },
  {
    id: "big" as const,
    name: `${results.big.n} cities`,
    blurb: "too big to solve exactly; compared against the best tour found",
    cities: results.big.cities as City[],
    reference: results.big.bestFound,
    referenceLabel: "best found offline",
    totalSteps: 60000,
  },
];
type Instance = (typeof INSTANCES)[number];

type TracePoint = { step: number; len: number; best: number };
type View = {
  tour: number[];
  length: number;
  bestLength: number;
  step: number;
  T: number;
  acceptRate: number;
  uphillRate: number;
  done: boolean;
  trace: TracePoint[];
};

function initialView(inst: Instance, seed: number, T0: number): View {
  const d = distances(inst.cities);
  const s = initTsp(d, inst.cities.length, seed * 1013 + 7);
  return {
    tour: s.tour.slice(),
    length: s.length,
    bestLength: s.bestLength,
    step: 0,
    T: T0,
    acceptRate: 0,
    uphillRate: 0,
    done: false,
    trace: [{ step: 0, len: s.length, best: s.bestLength }],
  };
}

/**
 * One run. Mounted under a key that includes the instance, the starting
 * temperature and the run number, so changing any of those gives a fresh run
 * by remounting rather than by resetting state inside an effect.
 */
function Run({
  inst,
  seed,
  T0,
  schedule,
  speed,
  playing,
  onFinish,
}: {
  inst: Instance;
  seed: number;
  T0: number;
  schedule: ScheduleId;
  speed: number;
  playing: boolean;
  onFinish: () => void;
}) {
  const n = inst.cities.length;
  const [view, setView] = useState<View>(() => initialView(inst, seed, T0));
  // The simulation itself: built on the first animation frame, never during
  // render, and mutated in place sixty times a second.
  const simRef = useRef<{
    d: Float64Array;
    s: TspState;
    u: () => number;
    trace: TracePoint[];
  } | null>(null);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      if (!simRef.current) {
        const d = distances(inst.cities);
        const s = initTsp(d, n, seed * 1013 + 7);
        simRef.current = {
          d,
          s,
          u: rng(seed * 7919 + 13),
          trace: [{ step: 0, len: s.length, best: s.bestLength }],
        };
      }
      const sim = simRef.current;
      if (sim.s.step >= inst.totalSteps) {
        onFinish();
        setView((v) => ({ ...v, done: true }));
        return;
      }
      const before = { a: sim.s.accepted, u: sim.s.uphill, p: sim.s.proposed };
      const moves = Math.min(speed, inst.totalSteps - sim.s.step);
      const T = stepTsp(sim.s, sim.d, n, sim.u, moves, {
        schedule,
        T0,
        Tend: T0 * 1e-3,
        totalSteps: inst.totalSteps,
      });
      const dp = sim.s.proposed - before.p || 1;
      sim.trace.push({
        step: sim.s.step,
        len: sim.s.length,
        best: sim.s.bestLength,
      });
      if (sim.trace.length > MAX_TRACE)
        sim.trace.splice(0, sim.trace.length - MAX_TRACE);
      setView({
        tour: sim.s.tour.slice(),
        length: sim.s.length,
        bestLength: sim.s.bestLength,
        step: sim.s.step,
        T,
        acceptRate: (sim.s.accepted - before.a) / dp,
        uphillRate: (sim.s.uphill - before.u) / dp,
        done: sim.s.step >= inst.totalSteps,
        trace: sim.trace.slice(),
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, schedule, T0, inst, n, seed, onFinish]);

  const px = (c: City): [number, number] => [
    PADP + c[0] * (BOX - 2 * PADP),
    PADP + c[1] * (BOX - 2 * PADP),
  ];
  const poly = [...view.tour, view.tour[0]]
    .map((c) =>
      px(inst.cities[c])
        .map((v) => v.toFixed(1))
        .join(","),
    )
    .join(" ");

  const gap = ((view.bestLength - inst.reference) / inst.reference) * 100;
  const lenMax = Math.max(...view.trace.map((p) => p.len));
  const lenMin = Math.min(inst.reference, ...view.trace.map((p) => p.best));
  const tx = (step: number) => (step / inst.totalSteps) * TRACE_W;
  const ty = (len: number) =>
    TRACE_H - 4 - ((len - lenMin) / (lenMax - lenMin || 1)) * (TRACE_H - 12);

  return (
    <div className="space-y-3">
      <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
        <div className="min-w-0">
          <svg
            viewBox={`0 0 ${BOX} ${BOX}`}
            className="h-auto w-full max-w-[320px] rounded-md border border-stone-200 bg-stone-50/50"
            role="img"
            aria-label={`A tour of ${n} cities, currently ${view.length.toFixed(3)} long at temperature ${view.T.toPrecision(2)}.`}
          >
            <polyline
              points={poly}
              fill="none"
              stroke="#2563eb"
              strokeWidth={1.3}
              strokeLinejoin="round"
            />
            {inst.cities.map((c, i) => {
              const [x, y] = px(c);
              return <circle key={i} cx={x} cy={y} r={2.6} fill="#1c1917" />;
            })}
          </svg>
        </div>

        <div className="min-w-0">
          <Panel title="Right now" tone="accent">
            <div className="space-y-1">
              <Stat
                label="temperature"
                value={
                  view.T < 0.001 ? view.T.toExponential(1) : view.T.toFixed(4)
                }
                tone="accent"
              />
              <Stat label="tour length" value={view.length.toFixed(3)} />
              <Stat label="best so far" value={view.bestLength.toFixed(3)} />
              <Stat
                label="vs reference"
                value={gap < 0.0005 ? "optimal" : `+${gap.toFixed(2)}%`}
                tone={gap < 0.0005 ? "accent" : "plain"}
              />
              <Stat
                label="moves accepted"
                value={`${(view.acceptRate * 100).toFixed(0)}%`}
                tone="muted"
              />
              <Stat
                label="of all moves, uphill"
                value={`${(view.uphillRate * 100).toFixed(0)}%`}
                tone="muted"
              />
              <Stat
                label="move"
                value={`${view.step.toLocaleString()} / ${inst.totalSteps.toLocaleString()}`}
                tone="muted"
              />
            </div>
            <p className="mt-2 text-[11px] leading-snug text-stone-400">
              Reference: {inst.referenceLabel} for this instance,{" "}
              {inst.reference.toFixed(3)}.
            </p>
          </Panel>
        </div>
      </div>

      <div className="min-w-0">
        {/* Labels live in HTML, not in the viewBox: this chart is full width,
            so at phone widths its contents scale to about half size and any
            text inside it would shrink with them. */}
        <p className="text-[11px] text-stone-400">tour length vs move number</p>
        <svg
          viewBox={`0 0 ${TRACE_W} ${TRACE_H}`}
          className="h-auto w-full"
          role="img"
          aria-label="Tour length against move number, with the reference length marked."
        >
          <line
            x1={0}
            y1={ty(inst.reference)}
            x2={TRACE_W}
            y2={ty(inst.reference)}
            stroke="#16a34a"
            strokeDasharray="3 3"
          />
          <polyline
            points={view.trace
              .map((p) => `${tx(p.step).toFixed(1)},${ty(p.len).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke="#a8a29e"
            strokeWidth={1}
          />
          <polyline
            points={view.trace
              .map((p) => `${tx(p.step).toFixed(1)},${ty(p.best).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke="#2563eb"
            strokeWidth={1.6}
          />
          <line
            x1={0}
            y1={TRACE_H - 4}
            x2={TRACE_W}
            y2={TRACE_H - 4}
            stroke="#d6d3d1"
          />
        </svg>
        <div className="flex justify-between font-mono text-[10px] text-stone-400">
          <span>0</span>
          <span>{inst.totalSteps.toLocaleString()} moves</span>
        </div>
        <p className="text-[11px] leading-snug text-stone-500">
          {view.step === 0 ? (
            <span className="text-stone-400">
              Nothing recorded yet — press Anneal.
            </span>
          ) : (
            <>
              <span className="text-stone-400">grey</span> current ·{" "}
              <span className="text-accent">blue</span> best so far ·{" "}
              <span className="text-green-700">green</span>{" "}
              {inst.referenceLabel}
            </>
          )}
        </p>
      </div>
    </div>
  );
}

export function TspAnnealer() {
  const [instanceId, setInstanceId] = useState<"exact" | "big">("big");
  const [schedule, setSchedule] = useState<ScheduleId>("geometric");
  const [T0, setT0] = useState(1.0);
  const [speed, setSpeed] = useState(70);
  const [playing, setPlaying] = useState(false);
  const [runSeed, setRunSeed] = useState(1);

  const inst = INSTANCES.find((i) => i.id === instanceId)!;

  return (
    <Figure
      label="Figure 5 · interactive"
      title="Annealing a tour, one move at a time"
      note={`${inst.cities.length} cities · 2-opt moves · ${inst.totalSteps.toLocaleString()} proposals`}
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 5. Watch it accept a worse tour.
          </strong>{" "}
          The grey line is the current tour and it does not fall steadily — it
          keeps jumping back <em>up</em>, most often early while the temperature
          is high. Those rises are accepted uphill moves, and they are the
          point: a tour usually has to get worse before it can be rearranged
          into something better, and hill climbing can never pay that price.
          Late in the run the temperature is near zero, nothing uphill is
          accepted, and the grey line stops rising and meets the blue one. Set
          the schedule to <span className="font-medium">Zero</span> and press{" "}
          <span className="font-medium">New start</span> a few times to see how
          far hill climbing gets — on {INSTANCES[0].name} it lands on the
          optimal tour about half the time, which is exactly what Figure 6
          measures. Both instances are the ones measured there, so the green
          line is a real reference and not a guess.
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <Run
            key={`${instanceId}-${T0}-${runSeed}`}
            inst={inst}
            seed={runSeed}
            T0={T0}
            schedule={schedule}
            speed={speed}
            playing={playing}
            onFinish={() => setPlaying(false)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex h-9 min-w-[5.5rem] items-center justify-center rounded-md border border-accent bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent/90 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none"
          >
            {playing ? "Pause" : "Anneal"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setRunSeed((s) => s + 1);
            }}
            className="inline-flex h-9 items-center justify-center rounded-md border border-stone-300 bg-white px-3 text-sm font-medium text-stone-600 transition-colors hover:border-stone-400 hover:text-stone-900 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none"
          >
            New start
          </button>
          <span className="text-[11px] text-stone-400">
            Changing the instance or the starting temperature begins a new run.
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Choice
            label="instance"
            options={INSTANCES.map((i) => ({
              id: i.id,
              name: i.name,
              blurb: i.blurb,
            }))}
            value={instanceId}
            onChange={setInstanceId}
          />
          <Choice
            label="cooling schedule"
            options={SCHEDULES.map((s) => ({
              id: s.id,
              name: s.name,
              blurb: s.blurb,
            }))}
            value={schedule}
            onChange={setSchedule}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Slider
            label="starting temperature"
            value={T0}
            display={T0.toFixed(2)}
            min={0.05}
            max={3}
            step={0.05}
            onChange={setT0}
          />
          <Slider
            label="moves per frame"
            value={speed}
            display={String(speed)}
            min={5}
            max={400}
            step={5}
            onChange={setSpeed}
            hint="Animation speed only. It does not change the result."
          />
        </div>
      </div>
    </Figure>
  );
}
