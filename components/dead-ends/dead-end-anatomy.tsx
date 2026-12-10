import { Figure } from "@/components/figures/figure-kit";

/**
 * Figure 1 — a drawing of Definitions 1 and 2 and Proposition 1. Static, so it
 * renders on the server with no client JavaScript at all.
 *
 * The prose labels live in HTML underneath rather than inside the viewBox: a
 * 640-wide drawing scaled into a 342px phone column would render 11px SVG text
 * at about 6px.
 */

const W = 640;
const H = 236;
const SUB = "₀₁₂₃₄₅₆₇₈₉";
const SAFE_Y = 62;
const DEAD_Y = 168;
const R = 15;

const SAFE = [60, 142, 224];
const AFTER = [324, 406];
const GOAL = 500;
const DEAD = [324, 406, 488];
const TERM = 592;

function Node({
  x,
  y,
  label,
  tone,
}: {
  x: number;
  y: number;
  label: string;
  tone: "safe" | "choice" | "dead";
}) {
  const fill = tone === "choice" ? "#dbeafe" : tone === "dead" ? "#f5f5f4" : "#ffffff";
  const stroke = tone === "choice" ? "#2563eb" : tone === "dead" ? "#a8a29e" : "#78716c";
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={R}
        fill={fill}
        stroke={stroke}
        strokeWidth={tone === "choice" ? 2 : 1.4}
        strokeDasharray={tone === "dead" ? "3 2.5" : undefined}
      />
      <text
        x={x}
        y={y + 4}
        textAnchor="middle"
        className="fill-stone-700 font-mono"
        fontSize={11}
      >
        {label}
      </text>
    </g>
  );
}

function Arrow({ x1, y1, x2, y2, dim }: { x1: number; y1: number; x2: number; y2: number; dim?: boolean }) {
  // Trim both ends back to the circle edge so the head lands on the outline.
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  return (
    <line
      x1={x1 + ux * (R + 2)}
      y1={y1 + uy * (R + 2)}
      x2={x2 - ux * (R + 6)}
      y2={y2 - uy * (R + 6)}
      stroke={dim ? "#a8a29e" : "#57534e"}
      strokeWidth={1.4}
      markerEnd={dim ? "url(#de-head-dim)" : "url(#de-head)"}
    />
  );
}

export function DeadEndAnatomy() {
  return (
    <Figure
      label="Figure 1"
      title="A dead-end is not a terminal state"
      note="Definitions 1–2, Proposition 1"
      caption={
        <>
          The agent is doomed at <M>s₃</M>, but nothing says so. It keeps acting, keeps
          collecting zero reward, and keeps filling its replay buffer, for an unknown number
          of steps, until the environment finally signals an undesired termination. Every
          state on that stretch is a dead-end too, which is Proposition 1. The learning
          problem is that the entrance and the signal are separated by a gap the agent cannot
          measure, and the paper&rsquo;s whole construction exists to let the agent infer the
          entrance anyway.
        </>
      }
    >
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width={W}
          className="h-auto max-w-none"
          role="img"
          aria-label="A chain of safe states leads to a state s-three. One branch continues along the top to a goal B paying plus one. The other branch drops into a dotted region of dead-end states d-one, d-two, d-three, each paying zero reward, ending at a square marked with a cross: the undesired terminal state, which pays minus one and is the only point the environment signals."
        >
          <defs>
            <marker id="de-head" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0.5 L8 4 L0 7.5 z" fill="#57534e" />
            </marker>
            <marker id="de-head-dim" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0.5 L8 4 L0 7.5 z" fill="#a8a29e" />
            </marker>
          </defs>

          {/* the dead-end region */}
          <rect
            x={DEAD[0] - 44}
            y={DEAD_Y - 40}
            width={TERM + 36 - (DEAD[0] - 44)}
            height={84}
            rx={10}
            fill="#fafaf9"
            stroke="#d6d3d1"
            strokeDasharray="4 3"
          />
          <text
            x={TERM + 28}
            y={DEAD_Y - 24}
            textAnchor="end"
            className="fill-stone-400 font-mono"
            fontSize={10}
          >
            𝒮_D — every state in here is a dead-end
          </text>

          {/* safe chain */}
          {SAFE.map((x, i) => (
            <Node key={x} x={x} y={SAFE_Y} label={`s${SUB[i + 1]}`} tone={i === 2 ? "choice" : "safe"} />
          ))}
          {AFTER.map((x, i) => (
            <Node key={x} x={x} y={SAFE_Y} label={`s${SUB[i + 4]}`} tone="safe" />
          ))}
          <Arrow x1={SAFE[0]} y1={SAFE_Y} x2={SAFE[1]} y2={SAFE_Y} />
          <Arrow x1={SAFE[1]} y1={SAFE_Y} x2={SAFE[2]} y2={SAFE_Y} />
          <Arrow x1={SAFE[2]} y1={SAFE_Y} x2={AFTER[0]} y2={SAFE_Y} />
          <Arrow x1={AFTER[0]} y1={SAFE_Y} x2={AFTER[1]} y2={SAFE_Y} />
          <Arrow x1={AFTER[1]} y1={SAFE_Y} x2={GOAL} y2={SAFE_Y} />

          {/* the goal */}
          <rect x={GOAL - 17} y={SAFE_Y - 17} width={34} height={34} rx={5} fill="#dcfce7" stroke="#16a34a" strokeWidth={1.6} />
          <text x={GOAL} y={SAFE_Y + 4} textAnchor="middle" className="fill-green-700 font-mono" fontSize={12}>
            B
          </text>
          <text x={GOAL} y={SAFE_Y - 26} textAnchor="middle" className="fill-green-700 font-mono" fontSize={10}>
            +1
          </text>

          {/* the branch into the dead-end */}
          <Arrow x1={SAFE[2]} y1={SAFE_Y} x2={DEAD[0]} y2={DEAD_Y} />
          <text x={248} y={128} className="fill-accent font-mono" fontSize={10}>
            r = 0
          </text>

          {/* dead chain */}
          {DEAD.map((x, i) => (
            <Node key={x} x={x} y={DEAD_Y} label={`d${SUB[i + 1]}`} tone="dead" />
          ))}
          <Arrow x1={DEAD[0]} y1={DEAD_Y} x2={DEAD[1]} y2={DEAD_Y} dim />
          <Arrow x1={DEAD[1]} y1={DEAD_Y} x2={DEAD[2]} y2={DEAD_Y} dim />
          <line
            x1={DEAD[2] + R + 2}
            y1={DEAD_Y}
            x2={TERM - 24}
            y2={DEAD_Y}
            stroke="#a8a29e"
            strokeWidth={1.4}
            strokeDasharray="4 4"
            markerEnd="url(#de-head-dim)"
          />
          {DEAD.map((x) => (
            <text key={x} x={x} y={DEAD_Y + 32} textAnchor="middle" className="fill-stone-400 font-mono" fontSize={10}>
              0
            </text>
          ))}

          {/* the undesired terminal state */}
          <rect x={TERM - 17} y={DEAD_Y - 17} width={34} height={34} rx={5} fill="#44403c" stroke="#292524" />
          <path
            d={`M${TERM - 7} ${DEAD_Y - 7} L${TERM + 7} ${DEAD_Y + 7} M${TERM + 7} ${DEAD_Y - 7} L${TERM - 7} ${DEAD_Y + 7}`}
            stroke="#ffffff"
            strokeWidth={2}
            strokeLinecap="round"
          />
          <text x={TERM} y={DEAD_Y + 32} textAnchor="middle" className="fill-stone-700 font-mono" fontSize={10}>
            −1
          </text>
        </svg>
      </div>
        <p className="mt-2 text-[11px] text-stone-400 sm:hidden">
          Scroll the diagram sideways to see all of it →
        </p>

      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
        <div className="border-l-2 border-accent pl-3">
          <dt className="font-medium text-stone-900">The entrance</dt>
          <dd className="mt-0.5 text-[13px] leading-snug text-stone-500">
            One action at <span className="font-mono">s₃</span>. It pays zero and looks like
            every other action. Nothing marks it.
          </dd>
        </div>
        <div className="border-l-2 border-stone-300 pl-3">
          <dt className="font-medium text-stone-900">The dead-end</dt>
          <dd className="mt-0.5 text-[13px] leading-snug text-stone-500">
            A finite but random number of steps the agent must still take, all of them
            inescapable and none of them informative.
          </dd>
        </div>
        <div className="border-l-2 border-stone-700 pl-3">
          <dt className="font-medium text-stone-900">The signal</dt>
          <dd className="mt-0.5 text-[13px] leading-snug text-stone-500">
            An undesired terminal state, flagged by the environment. The paper assumes this
            and nothing else about where dead-ends are.
          </dd>
        </div>
      </dl>
    </Figure>
  );
}

/** Monospaced inline token, so the caption can name states without KaTeX. */
function M({ children }: { children: React.ReactNode }) {
  return <span className="font-mono text-[13px] text-stone-600">{children}</span>;
}
