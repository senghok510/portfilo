// Static SVG charts for the Hi!ckathon write-up.
// Server-rendered, no client JavaScript. Palette matches the rest of the
// site (blue #2a78d6 / orange #eb6834) and passes CVD separation checks.

const BLUE = "#2a78d6";
const ORANGE = "#eb6834";
const GRID = "#f0efee";
const AXIS = "#d6d3d1";
const INK = "#57534e";
const INK_SOFT = "#a8a29e";

function Legend({ items }: { items: { name: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-600">
      {items.map((item) => (
        <span key={item.name} className="inline-flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block size-2.5 rounded-sm"
            style={{ backgroundColor: item.color }}
          />
          {item.name}
        </span>
      ))}
    </div>
  );
}

/**
 * Charts keep a legible minimum width and scroll sideways on narrow screens,
 * rather than shrinking their axis text to a few pixels.
 */
function Scroller({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[600px]">{children}</div>
    </div>
  );
}

/* ------------------------------------------------ leaderboard progression */

type Step = { short: [string, string]; v: number | null; a: number };

const STEPS: Step[] = [
  { short: ["LightGBM", "baseline"], v: 0.26, a: 0.09 },
  { short: ["Two-feature", "uncalibrated"], v: 0.43, a: 0.23 },
  { short: ["Two-feature", "calibrated"], v: 0.54, a: 0.6 },
  { short: ["Representation", "ensemble"], v: 0.61, a: 0.58 },
  { short: ["Annotated", "blend"], v: 0.63, a: 0.59 },
  { short: ["Multiview", "experts"], v: null, a: 0.69 },
];

export function LeaderboardProgress() {
  const width = 680;
  const height = 310;
  const m = { top: 16, right: 58, bottom: 54, left: 38 };
  const plotW = width - m.left - m.right;
  const plotH = height - m.top - m.bottom;
  const slot = plotW / STEPS.length;
  const maxY = 0.8;

  const x = (i: number) => m.left + (i + 0.5) * slot;
  const y = (v: number) => m.top + plotH * (1 - v / maxY);
  const ticks = [0, 0.2, 0.4, 0.6, 0.8];

  const vPoints = STEPS.map((s, i) => (s.v === null ? null : [x(i), y(s.v)]))
    .filter((p): p is number[] => p !== null);
  const aPoints = STEPS.map((s, i) => [x(i), y(s.a)]);
  const line = (pts: number[][]) =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ");

  const lastV = STEPS.filter((s) => s.v !== null).length - 1;

  return (
    <Scroller>
      <Legend
        items={[
          { name: "Valence", color: BLUE },
          { name: "Arousal", color: ORANGE },
        ]}
      />
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Leaderboard concordance correlation coefficient across six submissions. Valence rises from 0.26 to 0.63; arousal rises from 0.09 to 0.69, with the largest jump coming from calibration."
        className="mt-3 w-full"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={m.left}
              x2={width - m.right}
              y1={y(t)}
              y2={y(t)}
              stroke={t === 0 ? AXIS : GRID}
              strokeWidth={1}
            />
            <text
              x={m.left - 8}
              y={y(t)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={10}
              fill={INK_SOFT}
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {t.toFixed(1)}
            </text>
          </g>
        ))}

        <path d={line(vPoints)} fill="none" stroke={BLUE} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        <path d={line(aPoints)} fill="none" stroke={ORANGE} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {STEPS.map((s, i) => (
          <g key={s.short.join(" ")}>
            {s.v !== null ? (
              <circle cx={x(i)} cy={y(s.v)} r={4} fill={BLUE} stroke="#ffffff" strokeWidth={2} />
            ) : null}
            <circle cx={x(i)} cy={y(s.a)} r={4} fill={ORANGE} stroke="#ffffff" strokeWidth={2} />
            <text x={x(i)} y={m.top + plotH + 20} textAnchor="middle" fontSize={10.5} fill={INK_SOFT}>
              {s.short[0]}
            </text>
            <text x={x(i)} y={m.top + plotH + 33} textAnchor="middle" fontSize={10.5} fill={INK_SOFT}>
              {s.short[1]}
            </text>
          </g>
        ))}

        <text x={x(lastV)} y={y(0.63) - 14} textAnchor="middle" fontSize={11} fill={INK} fontWeight={500}>
          Valence .63
        </text>
        <text x={x(5) + 9} y={y(0.69) + 4} textAnchor="start" fontSize={11} fill={INK} fontWeight={500}>
          Arousal .69
        </text>
      </svg>
    </Scroller>
  );
}

/* --------------------------------------------- anger concentration (bars) */

const CONCENTRATION = [
  { country: "Italy", value: 92.5 },
  { country: "France", value: 89.2 },
  { country: "United States", value: 89.2 },
  { country: "United Kingdom", value: 84.6 },
];

export function AngerConcentration() {
  const width = 640;
  const rowH = 38;
  const m = { top: 10, right: 56, bottom: 30, left: 110 };
  const plotW = width - m.left - m.right;
  const height = m.top + CONCENTRATION.length * rowH + m.bottom;
  const barH = 20;
  const x = (v: number) => m.left + (plotW * v) / 100;
  const ticks = [0, 25, 50, 75, 100];

  const bar = (v: number, top: number) => {
    const end = x(v);
    const r = 4;
    return [
      `M ${m.left} ${top}`,
      `L ${end - r} ${top}`,
      `Q ${end} ${top} ${end} ${top + r}`,
      `L ${end} ${top + barH - r}`,
      `Q ${end} ${top + barH} ${end - r} ${top + barH}`,
      `L ${m.left} ${top + barH}`,
      "Z",
    ].join(" ");
  };

  return (
    <Scroller>
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Share of total predicted anger score held by the top 10 percent of speeches: Italy 92.5 percent, France 89.2 percent, United States 89.2 percent, United Kingdom 84.6 percent."
      className="w-full"
    >
      {ticks.map((t) => (
        <line
          key={t}
          x1={x(t)}
          x2={x(t)}
          y1={m.top}
          y2={m.top + CONCENTRATION.length * rowH - 8}
          stroke={t === 0 ? AXIS : GRID}
          strokeWidth={1}
        />
      ))}

      {CONCENTRATION.map((row, i) => {
        const top = m.top + i * rowH + (rowH - barH) / 2 - 4;
        return (
          <g key={row.country}>
            <text x={m.left - 12} y={top + barH / 2} textAnchor="end" dominantBaseline="middle" fontSize={11.5} fill={INK}>
              {row.country}
            </text>
            <path d={bar(row.value, top)} fill={BLUE} />
            <text
              x={x(row.value) + 9}
              y={top + barH / 2}
              dominantBaseline="middle"
              fontSize={11.5}
              fill={INK}
              fontWeight={500}
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {row.value.toFixed(1)}%
            </text>
          </g>
        );
      })}

      {ticks.map((t) => (
        <text
          key={t}
          x={x(t)}
          y={m.top + CONCENTRATION.length * rowH + 12}
          textAnchor="middle"
          fontSize={10}
          fill={INK_SOFT}
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {t}%
        </text>
      ))}
    </svg>
    </Scroller>
  );
}

/* ------------------------------------------------ trajectories (diverging) */

const TRAJECTORIES: { label: [string, string?]; value: number }[] = [
  { label: ["US Congress"], value: 0.0265 },
  { label: ["Italy"], value: 0.0082 },
  { label: ["French chambers", "& UK Commons"], value: -0.0329 },
];

export function AngerTrajectories() {
  const width = 640;
  const rowH = 44;
  const m = { top: 10, right: 64, bottom: 30, left: 132 };
  const plotW = width - m.left - m.right;
  const height = m.top + TRAJECTORIES.length * rowH + m.bottom;
  const barH = 18;
  // Domain is padded past the extreme bar (-0.0329) so the value label
  // outside a negative tip still clears the row's name label.
  const domain = 0.05;
  const zeroX = m.left + plotW / 2;
  const x = (v: number) => zeroX + (v / domain) * (plotW / 2);
  const ticks = [-0.04, -0.02, 0, 0.02, 0.04];

  const bar = (v: number, top: number) => {
    const end = x(v);
    const r = 4;
    const dir = v >= 0 ? 1 : -1;
    return [
      `M ${zeroX} ${top}`,
      `L ${end - dir * r} ${top}`,
      `Q ${end} ${top} ${end} ${top + r}`,
      `L ${end} ${top + barH - r}`,
      `Q ${end} ${top + barH} ${end - dir * r} ${top + barH}`,
      `L ${zeroX} ${top + barH}`,
      "Z",
    ].join(" ");
  };

  return (
    <Scroller>
      <Legend
        items={[
          { name: "Anger rises", color: ORANGE },
          { name: "Anger falls", color: BLUE },
        ]}
      />
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Change in mean anger score between early and late covered years: US Congress plus 0.0265, Italy plus 0.0082, French chambers and UK Commons minus 0.0329."
        className="mt-3 w-full"
      >
        {ticks.map((t) => (
          <line
            key={t}
            x1={x(t)}
            x2={x(t)}
            y1={m.top}
            y2={m.top + TRAJECTORIES.length * rowH - 10}
            stroke={t === 0 ? AXIS : GRID}
            strokeWidth={1}
          />
        ))}

        {TRAJECTORIES.map((row, i) => {
          const top = m.top + i * rowH + (rowH - barH) / 2 - 5;
          const positive = row.value >= 0;
          const label = `${positive ? "+" : "−"}${Math.abs(row.value).toFixed(4)}`;
          return (
            <g key={row.label.join(" ")}>
              <text
                x={m.left - 14}
                y={row.label[1] ? top + barH / 2 - 6 : top + barH / 2}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={11.5}
                fill={INK}
              >
                {row.label[0]}
              </text>
              {row.label[1] ? (
                <text x={m.left - 14} y={top + barH / 2 + 8} textAnchor="end" dominantBaseline="middle" fontSize={11.5} fill={INK}>
                  {row.label[1]}
                </text>
              ) : null}
              <path d={bar(row.value, top)} fill={positive ? ORANGE : BLUE} />
              <text
                x={positive ? x(row.value) + 9 : x(row.value) - 9}
                y={top + barH / 2}
                textAnchor={positive ? "start" : "end"}
                dominantBaseline="middle"
                fontSize={11.5}
                fill={INK}
                fontWeight={500}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {label}
              </text>
            </g>
          );
        })}

        {ticks.map((t) => (
          <text
            key={t}
            x={x(t)}
            y={m.top + TRAJECTORIES.length * rowH + 12}
            textAnchor="middle"
            fontSize={10}
            fill={INK_SOFT}
            style={{ fontVariantNumeric: "tabular-nums" }}
          >
            {t === 0 ? "0" : t.toFixed(2)}
          </text>
        ))}
      </svg>
    </Scroller>
  );
}
