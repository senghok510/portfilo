import { Figure } from "@/components/figures/figure-kit";
import { SCHEDULES, type ScheduleId, temperatureAt } from "@/lib/annealing-lab/anneal";

/**
 * A static diagram: the four cooling schedules over one run, on a log axis.
 * Rendered on the server — there is nothing to interact with, it is a drawing
 * of four formulas.
 */

const W = 560;
const H = 220;
const PAD = { l: 44, r: 118, t: 16, b: 30 };
const STEPS = 20000;
const T0 = 1;
const TEND = 1e-3;

const SHOWN: { id: ScheduleId; color: string }[] = [
  { id: "constant", color: "#7c3aed" },
  { id: "logarithmic", color: "#16a34a" },
  { id: "linear", color: "#b45309" },
  { id: "geometric", color: "#2563eb" },
];

// A log axis, because the interesting part of a cooling schedule is the three
// or four orders of magnitude it passes through, not the first few percent.
const LO = Math.log10(TEND);
const HI = Math.log10(T0);
const yAt = (T: number) =>
  PAD.t + (1 - (Math.log10(Math.max(T, TEND)) - LO) / (HI - LO)) * (H - PAD.t - PAD.b);
const xAt = (t: number) => PAD.l + t * (W - PAD.l - PAD.r);

function path(id: ScheduleId) {
  const pts: string[] = [];
  for (let i = 0; i <= 200; i += 1) {
    const t = i / 200;
    const T = temperatureAt(id, t, T0, TEND, STEPS);
    pts.push(`${i === 0 ? "M" : "L"}${xAt(t).toFixed(1)} ${yAt(T).toFixed(1)}`);
  }
  return pts.join(" ");
}

export function ScheduleDiagram() {
  return (
    <Figure
      label="Figure 4"
      title="Four ways to get from hot to cold"
      note={`${STEPS.toLocaleString()} moves · log temperature axis`}
      caption={
        <>
          <strong className="font-medium text-stone-700">
            Figure 4. The logarithmic schedule is the one with a proof, and the one nobody
            uses.
          </strong>{" "}
          Geometric cooling is a straight line here because a log axis is what it is
          straight on; it spends a similar number of moves in each decade of temperature,
          which is why it is the default. Linear cooling looks almost flat for most of the
          run and then falls off a cliff, so nearly the whole budget is spent hot. The
          logarithmic schedule is the shape the convergence theorems require, and over
          twenty thousand moves it has cooled by barely one order of magnitude — the
          guarantee is real, and it is a statement about infinite time, not about any run
          you will actually do.
        </>
      }
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label="Temperature against progress through a run, for four cooling schedules, on a logarithmic temperature axis. Constant cooling is flat, logarithmic nearly flat, linear falls steeply at the end, and geometric is a straight diagonal line."
      >
        {[0, -1, -2, -3].map((e) => (
          <g key={e}>
            <line
              x1={PAD.l}
              y1={yAt(Math.pow(10, e))}
              x2={W - PAD.r}
              y2={yAt(Math.pow(10, e))}
              stroke="#f5f5f4"
            />
            <text
              x={PAD.l - 7}
              y={yAt(Math.pow(10, e)) + 3}
              textAnchor="end"
              className="fill-stone-400 font-mono text-[9px]"
            >
              {e === 0 ? "1" : `1e${e}`}
            </text>
          </g>
        ))}
        <line x1={PAD.l} y1={PAD.t} x2={PAD.l} y2={H - PAD.b} stroke="#d6d3d1" />
        <line x1={PAD.l} y1={H - PAD.b} x2={W - PAD.r} y2={H - PAD.b} stroke="#d6d3d1" />

        {SHOWN.map((s, i) => {
          const meta = SCHEDULES.find((x) => x.id === s.id)!;
          return (
            <g key={s.id}>
              <path d={path(s.id)} fill="none" stroke={s.color} strokeWidth={1.9} />
              <text
                x={W - PAD.r + 8}
                y={PAD.t + 12 + i * 15}
                className="text-[10px]"
                fill={s.color}
              >
                {meta.name}
              </text>
            </g>
          );
        })}

        <text x={PAD.l} y={H - PAD.b + 14} className="fill-stone-400 font-mono text-[9px]">
          start
        </text>
        <text
          x={W - PAD.r}
          y={H - PAD.b + 14}
          textAnchor="end"
          className="fill-stone-400 font-mono text-[9px]"
        >
          end of budget
        </text>
        <text x={PAD.l} y={12} className="fill-stone-400 text-[10px]">
          temperature
        </text>
      </svg>
    </Figure>
  );
}
