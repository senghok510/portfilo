import type { Metadata } from "next";
import { resourceGroups } from "./resources";

export const metadata: Metadata = {
  title: "Notes & Resources",
  description:
    "A running shelf of articles, papers and explainers worth keeping for a second read.",
};

const monthFormatter = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatAdded(added: string) {
  const date = new Date(`${added}-01T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? added : monthFormatter.format(date);
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const totalCount = resourceGroups.reduce(
  (total, group) => total + group.resources.length,
  0,
);

export default function BlogPage() {
  return (
    <section className="mx-auto w-full max-w-4xl px-6 py-12">
      <header className="relative overflow-hidden rounded-2xl border border-[#c6dce8] bg-gradient-to-br from-[#eef7fb] via-white to-stone-50 px-6 py-8 shadow-sm sm:px-8 sm:py-10">
        <div className="relative z-10 max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#075078]">
            Learning log
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-stone-950">
            Notes &amp; Resources
          </h1>
          <p className="mt-3 leading-relaxed text-stone-600">
            Not write-ups of my own projects — this is the shelf. Articles,
            papers and explainers that made something click, saved here with a
            line on why they are worth a second read.
          </p>
          <p className="mt-4 text-sm text-stone-500">
            {totalCount} {totalCount === 1 ? "entry" : "entries"} · growing
            slowly, on purpose
          </p>
        </div>
        <div
          aria-hidden="true"
          className="absolute -right-10 -top-14 size-48 rounded-full bg-[#dcecf4]/70 blur-2xl sm:right-0"
        />
      </header>

      <div className="mt-10 space-y-6">
        {resourceGroups.map((group) => (
          <details key={group.title} className="group" open>
            <summary className="flex cursor-pointer list-none items-center gap-3 border-b-2 border-stone-300 pb-3 marker:hidden hover:border-accent hover:text-accent [&::-webkit-details-marker]:hidden">
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="size-5 shrink-0 transition-transform group-open:rotate-90"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 4l6 6-6 6" />
              </svg>
              <h2 className="text-2xl font-semibold tracking-tight">
                {group.title}
              </h2>
              <span className="ml-auto text-sm text-stone-500">
                {group.resources.length}{" "}
                {group.resources.length === 1 ? "entry" : "entries"}
              </span>
            </summary>

            {group.blurb ? (
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone-500">
                {group.blurb}
              </p>
            ) : null}

            <ul className="mt-7 space-y-10">
              {group.resources.map((resource) => (
                <li key={resource.url}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-medium">
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-stone-300 underline-offset-4 hover:decoration-stone-500"
                      >
                        {resource.title}
                      </a>
                    </h3>
                    <span className="text-sm text-stone-500">
                      saved {formatAdded(resource.added)}
                    </span>
                  </div>

                  <p className="mt-1 font-mono text-xs text-stone-500">
                    {resource.source} · {hostOf(resource.url)}
                  </p>

                  <ul
                    className="mt-3 flex flex-wrap gap-2"
                    aria-label={`${resource.title} topics`}
                  >
                    {resource.topics.map((topic) => (
                      <li
                        key={topic}
                        className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs text-stone-600"
                      >
                        {topic}
                      </li>
                    ))}
                  </ul>

                  <p className="mt-3 leading-relaxed text-stone-600">
                    {resource.note}
                  </p>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </section>
  );
}
