// A static diagram of one contrastive-divergence update. Server-rendered, no
// client JavaScript: it never changes, so there is nothing to hydrate.

const W = 620;
const H = 250;

function Box({
  x, y, w, h, title, sub, tone = "plain",
}: {
  x: number; y: number; w: number; h: number;
  title: string; sub?: string; tone?: "plain" | "pos" | "neg" | "accent";
}) {
  const fill =
    tone === "pos" ? "#eff6ff" : tone === "neg" ? "#fffbeb" : tone === "accent" ? "#f5f5f4" : "#ffffff";
  const stroke =
    tone === "pos" ? "#93c5fd" : tone === "neg" ? "#fcd34d" : tone === "accent" ? "#d6d3d1" : "#d6d3d1";
  const text = tone === "pos" ? "#1e40af" : tone === "neg" ? "#92400e" : "#1c1917";
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={7} fill={fill} stroke={stroke} />
      <text x={x + w / 2} y={sub ? y + h / 2 - 3 : y + h / 2 + 4}
            textAnchor="middle" className="text-[11px] font-medium" fill={text}>
        {title}
      </text>
      {sub ? (
        <text x={x + w / 2} y={y + h / 2 + 12} textAnchor="middle"
              className="font-mono text-[9px]" fill="#78716c">
          {sub}
        </text>
      ) : null}
    </g>
  );
}

function Arrow({
  x1, y1, x2, y2, label, colour = "#78716c", dashed,
}: {
  x1: number; y1: number; x2: number; y2: number;
  label?: string; colour?: string; dashed?: boolean;
}) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colour} strokeWidth="1.5"
            strokeDasharray={dashed ? "4 3" : undefined} markerEnd="url(#ebm-arrow)" />
      {label ? (
        <text x={mx} y={my - 5} textAnchor="middle" className="text-[9px]" fill={colour}>
          {label}
        </text>
      ) : null}
    </g>
  );
}

export function TrainingDiagram() {
  return (
    <figure className="not-prose my-8">
      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-stone-100 px-4 py-3 sm:px-5">
          <span className="text-[11px] font-semibold tracking-[0.12em] text-stone-400 uppercase">
            Figure 2
          </span>
          <span className="text-sm font-medium text-stone-900">
            One contrastive-divergence update
          </span>
        </div>
        <div className="px-4 py-4 sm:px-5">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label={
              "A diagram of one training update. On the left, a batch of real images is " +
              "scored by the energy network, giving the positive term. On the right, a " +
              "replay buffer supplies starting points for Langevin chains, which run K " +
              "steps against the current energy network to produce negative samples, " +
              "scored to give the negative term. The two terms are subtracted and the " +
              "difference updates the network's parameters; the chains' final states are " +
              "written back into the buffer."
            }
          >
            <defs>
              <marker id="ebm-arrow" viewBox="0 0 8 8" refX="7" refY="4"
                      markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 0 L8 4 L0 8 z" fill="#78716c" />
              </marker>
            </defs>

            {/* positive branch */}
            <Box x={14} y={16} w={120} h={38} title="real images" sub="x⁺ ~ data" tone="pos" />
            <Arrow x1={74} y1={56} x2={74} y2={82} />
            <Box x={14} y={84} w={120} h={38} title="energy network" sub="Eθ(x⁺)" />
            <Arrow x1={74} y1={124} x2={74} y2={152} />
            <Box x={14} y={154} w={120} h={42} title="positive term" sub="mean Eθ(x⁺)" tone="pos" />

            {/* negative branch */}
            <Box x={352} y={16} w={120} h={38} title="replay buffer" sub="last states of chains" tone="neg" />
            <Arrow x1={412} y1={56} x2={412} y2={82} />
            <Box x={352} y={84} w={160} h={38} title="K Langevin steps" sub="x ← x − (η/2)∇ₓEθ + σε" tone="neg" />
            <Arrow x1={412} y1={124} x2={412} y2={152} />
            <Box x={352} y={154} w={120} h={42} title="negative term" sub="mean Eθ(x⁻)" tone="neg" />

            {/* the network is shared, and frozen during sampling */}
            <Arrow x1={136} y1={103} x2={348} y2={103} colour="#a8a29e" dashed
                   label="same θ, frozen while sampling" />

            {/* buffer write-back */}
            <path d="M512 103 C 560 103 560 30 478 30" fill="none" stroke="#d97706"
                  strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#ebm-arrow)" />
            <text x={566} y={70} textAnchor="middle" className="text-[9px]" fill="#b45309">
              write
            </text>
            <text x={566} y={80} textAnchor="middle" className="text-[9px]" fill="#b45309">
              back
            </text>

            {/* the update */}
            <Arrow x1={134} y1={175} x2={196} y2={205} />
            <Arrow x1={352} y1={175} x2={290} y2={205} />
            <Box x={166} y={206} w={154} h={36}
                 title="loss = mean Eθ(x⁺) − mean Eθ(x⁻)" tone="accent" />
            <Arrow x1={320} y1={224} x2={396} y2={224} colour="#2563eb" />
            <text x={470} y={221} textAnchor="middle" className="text-[10px]" fill="#1d4ed8">
              one gradient step on θ
            </text>
            <text x={470} y={233} textAnchor="middle" className="font-mono text-[9px]" fill="#78716c">
              push E down on real, up on fake
            </text>
          </svg>
        </div>
      </div>
      <figcaption className="mt-3 text-sm leading-relaxed text-stone-500">
        <strong className="font-medium text-stone-700">
          Figure 2. The whole training algorithm.
        </strong>{" "}
        The two branches are the two terms of the log-likelihood gradient. The left one
        is cheap: score some real data. The right one is the entire difficulty of the
        subject, because it needs samples from the model, and the only way to get them
        is to run the sampler — against the very network currently being trained. The
        dashed grey arrow marks the part people get wrong: the parameters are frozen
        while the chains run, so the gradient taken during sampling is with respect to{" "}
        <em>x</em>, not <em>θ</em>.
      </figcaption>
    </figure>
  );
}
