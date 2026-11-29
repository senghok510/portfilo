// Layout figures for the Hi!ckathon write-up: the two-route architecture,
// the preprocessing stepper, and stat tiles. Plain HTML so they reflow on
// narrow screens instead of overflowing a fixed SVG viewBox.

/* ------------------------------------------------------------ stat tiles */

export function StatTiles({
  items,
}: {
  items: { value: string; label: string; note?: string }[];
}) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-stone-200 bg-stone-200 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="bg-white px-4 py-4">
          <dd className="text-2xl font-semibold tracking-tight text-stone-900">
            {item.value}
          </dd>
          <dt className="mt-1 text-xs leading-snug text-stone-500">
            {item.label}
          </dt>
          {item.note ? (
            <p className="mt-1 text-[11px] leading-snug text-stone-400">
              {item.note}
            </p>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

/* --------------------------------------------------------- architecture */

function Stage({
  step,
  title,
  children,
}: {
  step: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-md border border-stone-200 bg-white px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-stone-400">
        {step}
      </p>
      <p className="mt-0.5 text-sm font-medium text-stone-900">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-stone-600">{children}</p>
    </div>
  );
}

function Arrow() {
  return (
    <div aria-hidden className="flex justify-center py-1.5">
      <svg viewBox="0 0 12 14" className="h-3.5 w-3 text-stone-300" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M6 0v10M2 7l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function ArchitectureDiagram() {
  return (
    <div>
      <div className="rounded-md border border-stone-300 bg-stone-50 px-4 py-3 text-center">
        <p className="text-sm font-medium text-stone-900">
          869,896 unlabelled excerpts
        </p>
        <p className="mt-0.5 text-xs text-stone-600">
          214 supplied features + 128 rebuilt TF-IDF/SVD features · no training
          labels of any kind
        </p>
      </div>

      <Arrow />

      <div className="grid gap-4 md:grid-cols-2">
        {/* Route A */}
        <div className="rounded-lg border-2 border-[#2a78d6]/35 bg-[#2a78d6]/[0.04] p-3">
          <div className="flex items-baseline gap-2">
            <span aria-hidden className="size-2.5 shrink-0 rounded-sm bg-[#2a78d6]" />
            <h4 className="text-sm font-semibold text-stone-900">
              Route A · label-free experts
            </h4>
          </div>
          <p className="mt-1 text-xs text-stone-500">
            Fitted without a single label.
          </p>
          <div className="mt-3 space-y-0">
            <Stage step="1 · teachers" title="Signed linguistic anchors">
              15 anchor columns for valence, 16 for arousal (NRC quantiles,
              exclamations, interruptions, confrontation, intensifiers), each
              mid-rank transformed, signed ±1 and averaged within its feature
              family into a composite score.
            </Stage>
            <Arrow />
            <Stage step="2 · students" title="Leave-family-out ridge">
              Eight feature views (A B D E F G H I). The expert on view k is
              taught by the average teacher of every <em>other</em> family, so
              no view can copy its own anchor.
            </Stage>
            <Arrow />
            <Stage step="3 · pooling" title="z-score and average">
              Valence averages 8 experts; arousal averages 7, dropping the
              family whose teacher it keeps.
            </Stage>
          </div>
        </div>

        {/* Route B */}
        <div className="rounded-lg border-2 border-[#eb6834]/35 bg-[#eb6834]/[0.04] p-3">
          <div className="flex items-baseline gap-2">
            <span aria-hidden className="size-2.5 shrink-0 rounded-sm bg-[#eb6834]" />
            <h4 className="text-sm font-semibold text-stone-900">
              Route B · limited supervision
            </h4>
          </div>
          <p className="mt-1 text-xs text-stone-500">
            Fitted on 622 excerpts the team annotated by hand.
          </p>
          <div className="mt-3 space-y-0">
            <Stage step="1 · representation" title="Token encoder from scratch">
              6 layers, width 256, 17.8 M parameters, frozen GloVe-300 inputs,
              trained on masked-language modelling, punctuation restoration and
              masked-NRC regression. No pretrained LLM is used at prediction
              time.
            </Stage>
            <Arrow />
            <Stage step="2 · annotation" title="622 hand-scored excerpts">
              145–165 per parliament, scored on a 0.1 grid, balanced across
              chambers and languages.
            </Stage>
            <Arrow />
            <Stage step="3 · head" title="Ridge + LightGBM blend">
              636 features (372 baseline + 264 token). Blend weights chosen by
              10-fold CV: valence 0.2/0.8, arousal 0.7/0.3.
            </Stage>
          </div>
        </div>
      </div>

      <Arrow />

      <div className="rounded-md border border-stone-300 bg-stone-50 px-4 py-2.5 text-center">
        <p className="text-sm font-medium text-stone-900">
          Moment calibration for CCC
        </p>
        <p className="mt-0.5 text-xs text-stone-600">
          Every submission rescaled to{" "}
          <span className="font-mono">p = μ + σ·z(s)</span> — valence μ .485 σ
          .081, arousal μ .518 σ .079
        </p>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-md border border-[#eb6834]/40 bg-white px-4 py-3 text-center">
          <p className="text-xs uppercase tracking-[0.1em] text-stone-400">
            Best valence
          </p>
          <p className="mt-1 text-xl font-semibold text-stone-900">CCC .63</p>
          <p className="text-xs text-stone-500">Route B — annotated blend</p>
        </div>
        <div className="rounded-md border border-[#2a78d6]/40 bg-white px-4 py-3 text-center">
          <p className="text-xs uppercase tracking-[0.1em] text-stone-400">
            Best arousal
          </p>
          <p className="mt-1 text-xl font-semibold text-stone-900">CCC .69</p>
          <p className="text-xs text-stone-500">Route A — label-free experts</p>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------- preprocessing */

const STEPS: { title: string; body: React.ReactNode }[] = [
  {
    title: "Rebuild the two missing feature families",
    body: (
      <>
        The data dictionary documented TF-IDF/SVD families <strong>E</strong>{" "}
        (word 1–2 grams) and <strong>I</strong> (character 3–5 grams), but
        neither was in the CSVs. We refitted both on the training text and took
        a 64-dimensional SVD of each, recovering 128 features.
      </>
    ),
  },
  {
    title: "Reverse-engineer the English view",
    body: (
      <>
        The supplied GloVe and NRC features for French rows had been computed on
        a translation. A tokenizer fingerprint in one feature pointed to Marian{" "}
        <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[11px]">
          opus-mt-fr-en
        </code>
        . Re-translating in 256-token sentence packs reproduced the English view
        for 93% of French rows.
      </>
    ),
  },
  {
    title: "Rank-transform every feature",
    body: (
      <>
        <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[11px]">
          FrozenView
        </code>{" "}
        maps each column to its mid-rank, then optionally Gaussianises it.
        Valence experts use the normal map, arousal the uniform one. Fitted
        once and frozen, so train and test share one transform.
      </>
    ),
  },
  {
    title: "Split by text hash, not by row",
    body: (
      <>
        Fit and reference rows are separated by a hash of the normalised text,
        so a duplicated speech can never land on both sides — parliamentary
        corpora are full of repeated formulas and reprinted interventions.
      </>
    ),
  },
  {
    title: "Calibrate to the target moments",
    body: (
      <>
        CCC punishes location and scale error, not just ranking, so a
        well-ranked but badly scaled prediction scores poorly. Matching the mean
        and SD of the working targets was worth more than any single modelling
        change — see the jump from .23 to .60 on arousal below.
      </>
    ),
  },
];

export function PreprocessingSteps() {
  return (
    <ol className="relative space-y-4 border-l border-stone-200 pl-6">
      {STEPS.map((step, i) => (
        <li key={step.title} className="relative">
          <span
            aria-hidden
            className="absolute -left-[31px] flex size-5 items-center justify-center rounded-full border border-stone-300 bg-white text-[10px] font-semibold text-stone-500"
          >
            {i + 1}
          </span>
          <p className="text-sm font-medium text-stone-900">{step.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-stone-600">
            {step.body}
          </p>
        </li>
      ))}
    </ol>
  );
}
