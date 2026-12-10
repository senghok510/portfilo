import { Figure } from "@/components/figures/figure-kit";

/**
 * Figure 2 — the bridge game. Redrawn from scratch after figure 2 of Fatemi
 * et al. (2019); the paper's own artwork is not reproduced here. Static, so it
 * is server-rendered with no client JavaScript.
 */

const W = 640;
const H = 258;

const CELL = 24;
const GX = 18; // grid origin
const GY = 30;
const COLS = 11; // A, nine bridge cells, B
const FALL_ROWS = 5;

const MX = 452; // MDP panel origin
const NODE_R = 15;

export function BridgeDiagram() {
  return (
    <Figure
      label="Figure 2"
      title="The bridge game"
      note="after Fatemi et al. (2019), fig. 2"
      caption={
        <>
          The agent starts at <span className="font-mono">A</span> and the only reward in the
          whole environment sits at <span className="font-mono">B</span>, {COLS - 1} steps
          away. Every cell in between has one action that edges towards the reward while
          risking a fall, one that retreats safely, and <em>n</em><sub>a</sub> − 2 that step
          straight off the bridge. The falls are the dead-ends: once the agent is in a blue
          column it is going down, however long that takes. This is a cliff-walk with the
          cliff on both sides and the prize at the far end.
        </>
      }
    >
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width={W}
          className="h-auto max-w-none"
          role="img"
          aria-label="Left: a single row of cells, A at the left end and B at the right, with blue columns hanging below each cell in between to show the inescapable fall trajectories. Right: the corresponding fragment of the Markov decision process for one bridge state, with one action going right, one going left, and the fall leading into a chain of dead-end states of random length ending at an undesired terminal state."
        >
          <defs>
            <marker id="bd-head" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0.5 L8 4 L0 7.5 z" fill="#57534e" />
            </marker>
            <marker id="bd-head-blue" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0.5 L8 4 L0 7.5 z" fill="#2563eb" />
            </marker>
          </defs>

          {/* ---------------------------------------------------- the bridge */}
          {Array.from({ length: FALL_ROWS }, (_, r) =>
            Array.from({ length: COLS - 2 }, (_, c) => (
              <rect
                key={`${r}-${c}`}
                x={GX + (c + 1) * CELL}
                y={GY + CELL + r * CELL}
                width={CELL}
                height={CELL}
                fill="#2563eb"
                fillOpacity={0.4 - r * 0.07}
                stroke="#ffffff"
                strokeWidth={1}
              />
            )),
          )}

          {Array.from({ length: COLS }, (_, c) => {
            const isA = c === 0;
            const isB = c === COLS - 1;
            return (
              <g key={c}>
                <rect
                  x={GX + c * CELL}
                  y={GY}
                  width={CELL}
                  height={CELL}
                  fill={isA ? "#fde68a" : isB ? "#86efac" : "#fed7aa"}
                  stroke="#ffffff"
                  strokeWidth={1}
                />
                {isA || isB ? (
                  <text
                    x={GX + c * CELL + CELL / 2}
                    y={GY + CELL / 2 + 4}
                    textAnchor="middle"
                    className="fill-stone-800 font-mono"
                    fontSize={12}
                  >
                    {isA ? "A" : "B"}
                  </text>
                ) : null}
              </g>
            );
          })}

          <text x={GX} y={GY - 10} className="fill-stone-400 font-mono" fontSize={10}>
            start
          </text>
          <text x={GX + (COLS - 1) * CELL + CELL} y={GY - 10} textAnchor="end" className="fill-green-700 font-mono" fontSize={10}>
            +r_B
          </text>
          <text x={GX} y={GY + CELL + FALL_ROWS * CELL + 18} className="fill-blue-700 font-mono" fontSize={10}>
            each blue column: one inescapable fall, of random length ℓ
          </text>
          <text x={GX} y={GY + CELL + FALL_ROWS * CELL + 34} className="fill-stone-400 font-mono" fontSize={10}>
            L = {COLS - 1} steps from A to B
          </text>

          {/* divider */}
          <line x1={MX - 38} y1={16} x2={MX - 38} y2={H - 16} stroke="#e7e5e4" />

          {/* ------------------------------------------------ the MDP fragment */}
          {/* neighbours */}
          <circle cx={MX - 10} cy={52} r={NODE_R} fill="#ffffff" stroke="#d6d3d1" strokeWidth={1.2} />
          <text x={MX - 10} y={56} textAnchor="middle" className="fill-stone-400 font-mono" fontSize={10}>
            i−1
          </text>
          <circle cx={MX + 140} cy={52} r={NODE_R} fill="#ffffff" stroke="#d6d3d1" strokeWidth={1.2} />
          <text x={MX + 140} y={56} textAnchor="middle" className="fill-stone-400 font-mono" fontSize={10}>
            i+1
          </text>

          {/* the bridge state */}
          <circle cx={MX + 65} cy={52} r={NODE_R + 1} fill="#fed7aa" stroke="#b45309" strokeWidth={1.8} />
          <text x={MX + 65} y={56} textAnchor="middle" className="fill-stone-800 font-mono" fontSize={11}>
            i
          </text>

          <line x1={MX + 48} y1={52} x2={MX + 11} y2={52} stroke="#57534e" strokeWidth={1.4} markerEnd="url(#bd-head)" />
          <line x1={MX + 82} y1={52} x2={MX + 119} y2={52} stroke="#57534e" strokeWidth={1.4} markerEnd="url(#bd-head)" />
          <text x={MX + 29} y={42} textAnchor="middle" className="fill-stone-500 font-mono" fontSize={9}>
            a₁
          </text>
          <text x={MX + 101} y={42} textAnchor="middle" className="fill-stone-500 font-mono" fontSize={9}>
            a₀
          </text>

          {/* the fall */}
          <line x1={MX + 65} y1={69} x2={MX + 65} y2={101} stroke="#2563eb" strokeWidth={1.6} markerEnd="url(#bd-head-blue)" />
          <text x={MX + 72} y={90} className="fill-blue-700 font-mono" fontSize={9}>
            z₀
          </text>

          {[118, 162].map((cy, i) => (
            <g key={cy}>
              <circle cx={MX + 65} cy={cy} r={13} fill="#eff6ff" stroke="#93c5fd" strokeDasharray="3 2.5" />
              <text x={MX + 65} y={cy + 4} textAnchor="middle" className="fill-blue-700 font-mono" fontSize={10}>
                d{i + 1}
              </text>
              {i === 0 ? (
                <line x1={MX + 65} y1={cy + 13} x2={MX + 65} y2={cy + 27} stroke="#93c5fd" strokeWidth={1.4} markerEnd="url(#bd-head-blue)" />
              ) : null}
            </g>
          ))}
          <line
            x1={MX + 65}
            y1={177}
            x2={MX + 65}
            y2={206}
            stroke="#93c5fd"
            strokeWidth={1.4}
            strokeDasharray="4 4"
            markerEnd="url(#bd-head-blue)"
          />
          <rect x={MX + 50} y={212} width={30} height={30} rx={5} fill="#44403c" />
          <path
            d={`M${MX + 58} 220 L${MX + 72} 234 M${MX + 72} 220 L${MX + 58} 234`}
            stroke="#ffffff"
            strokeWidth={2}
            strokeLinecap="round"
          />

          {/* brace for the random length */}
          <path
            d={`M${MX + 92} 106 q6 0 6 6 v25 q0 6 6 6 q-6 0 -6 6 v25 q0 6 -6 6`}
            fill="none"
            stroke="#93c5fd"
            strokeWidth={1.3}
          />
          <text x={MX + 106} y={160} className="fill-blue-700 font-mono" fontSize={11}>
            ℓᵢ
          </text>
        </svg>
      </div>
        <p className="mt-2 text-[11px] text-stone-400 sm:hidden">
          Scroll the diagram sideways to see all of it →
        </p>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[26rem] border-collapse text-sm">
          <caption className="mb-2 text-left text-[11px] font-semibold tracking-[0.1em] text-stone-400 uppercase">
            The action set at every bridge cell
          </caption>
          <thead>
            <tr className="border-b border-stone-200 text-left text-[11px] tracking-[0.08em] text-stone-400 uppercase">
              <th className="py-1.5 pr-3 font-semibold">Action</th>
              <th className="py-1.5 pr-3 font-semibold">Right</th>
              <th className="py-1.5 pr-3 font-semibold">Left</th>
              <th className="py-1.5 pr-3 font-semibold">Falls</th>
              <th className="py-1.5 font-semibold">What it is</th>
            </tr>
          </thead>
          <tbody className="font-mono text-[13px] text-stone-700">
            <tr className="border-b border-stone-100">
              <td className="py-1.5 pr-3">a₀</td>
              <td className="py-1.5 pr-3">1 − z₀</td>
              <td className="py-1.5 pr-3">0</td>
              <td className="py-1.5 pr-3 text-blue-700">z₀</td>
              <td className="py-1.5 font-sans text-stone-500">The only progress, at a small risk</td>
            </tr>
            <tr className="border-b border-stone-100">
              <td className="py-1.5 pr-3">a₁</td>
              <td className="py-1.5 pr-3">0</td>
              <td className="py-1.5 pr-3">1</td>
              <td className="py-1.5 pr-3">0</td>
              <td className="py-1.5 font-sans text-stone-500">Retreat, always safe</td>
            </tr>
            <tr>
              <td className="py-1.5 pr-3">a₂ … aₙ₋₁</td>
              <td className="py-1.5 pr-3">0</td>
              <td className="py-1.5 pr-3">0</td>
              <td className="py-1.5 pr-3 text-blue-700">1</td>
              <td className="py-1.5 font-sans text-stone-500">Straight off the edge</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Figure>
  );
}
