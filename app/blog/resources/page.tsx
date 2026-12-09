import type { Metadata } from "next";
import Link from "next/link";
import {
  formatAdded,
  hostOf,
  resourceCount,
  resourceGroups,
} from "@/lib/resources";

export const metadata: Metadata = {
  title: "Saved Resources",
  description:
    "A running shelf of articles and explainers worth keeping for a second read.",
};

export default function ResourcesPage() {
  return (
    <section className="mx-auto w-full max-w-4xl px-6 py-12">
      <Link
        href="/blog"
        className="text-sm text-stone-500 underline decoration-stone-300 underline-offset-4 hover:decoration-stone-500"
      >
        ← Back to the blog
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">
        Saved Resources
      </h1>
      <p className="mt-2 leading-relaxed text-stone-600">
        Not write-ups of my own — this is the shelf. Articles and explainers by
        other people that made something click, each kept with a line on why it
        is worth a second read.
      </p>
      <p className="mt-2 text-sm text-stone-500">
        {resourceCount} {resourceCount === 1 ? "entry" : "entries"} · growing
        slowly, on purpose
      </p>

      <div className="mt-10 space-y-12">
        {resourceGroups.map((group) => (
          <div key={group.title}>
            <h2 className="border-b border-stone-200 pb-2 text-lg font-semibold tracking-tight">
              {group.title}
            </h2>
            {group.blurb ? (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-500">
                {group.blurb}
              </p>
            ) : null}

            <ul className="mt-6 space-y-10">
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

                  <p className="mt-3 leading-relaxed text-stone-600">
                    {resource.note}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    {resource.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-stone-200 px-2.5 py-0.5 text-stone-500"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
