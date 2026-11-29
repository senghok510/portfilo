// Layout figures for the Hi!ckathon write-up: the preprocessing stepper and
// the stat tiles. Plain HTML so they reflow on narrow screens instead of
// overflowing a fixed SVG viewBox. (The architecture figure is a draw.io
// export; its source lives at public/hiparis/architecture.drawio.)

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
