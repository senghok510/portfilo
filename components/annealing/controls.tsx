"use client";

import { useId } from "react";

/**
 * A labelled slider. The label is passed as a node so that Greek symbols can
 * be wrapped to escape the uppercase transform applied to the label row —
 * `text-transform: uppercase` turns η into Η, which reads as a capital H.
 */
export function Slider({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
  hint,
  valueText,
}: {
  label: React.ReactNode;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  hint?: string;
  valueText?: string;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="text-[11px] font-semibold tracking-[0.1em] text-stone-500 uppercase"
        >
          {label}
        </label>
        <span className="font-mono text-xs text-stone-900">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={valueText ?? display}
        className="mt-1 h-6 w-full cursor-pointer accent-[var(--accent)]"
      />
      {hint ? <p className="text-[11px] leading-snug text-stone-400">{hint}</p> : null}
    </div>
  );
}

/** A keyboard-accessible row of mutually exclusive choices. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  columns = 1,
}: {
  label: string;
  options: { id: T; name: string; blurb?: string }[];
  value: T;
  onChange: (v: T) => void;
  columns?: number;
}) {
  return (
    <fieldset>
      <legend className="text-[11px] font-semibold tracking-[0.1em] text-stone-500 uppercase">
        {label}
      </legend>
      <div
        className={`mt-1.5 grid gap-1.5 ${columns === 2 ? "sm:grid-cols-2" : ""}`}
      >
        {options.map((o) => {
          const on = o.id === value;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.id)}
              className={`rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none ${
                on
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-stone-200 bg-white text-stone-600 hover:border-stone-300"
              }`}
            >
              <span className="block font-medium">{o.name}</span>
              {o.blurb ? (
                <span className="mt-0.5 block text-[11px] leading-snug text-stone-400">
                  {o.blurb}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** A two-column key/value readout. */
export function Stat({
  label,
  value,
  tone = "plain",
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  tone?: "plain" | "accent" | "muted";
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <span className={tone === "muted" ? "text-stone-400" : "text-stone-600"}>{label}</span>
      <span
        className={`font-mono tabular-nums ${
          tone === "accent"
            ? "font-medium text-accent"
            : tone === "muted"
              ? "text-stone-400"
              : "text-stone-900"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
