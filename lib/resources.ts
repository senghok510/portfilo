// Edit this list to add or update saved resources. Newest first within a group.
export type Resource = {
  title: string;
  url: string;
  /** Publication, site or author the piece comes from. */
  source: string;
  /** When I saved it, as YYYY-MM. */
  added: string;
  tags: string[];
  /** Why it is worth coming back to — written for my future self. */
  note: string;
};

export type ResourceGroup = {
  title: string;
  blurb?: string;
  resources: Resource[];
};

export const resourceGroups: ResourceGroup[] = [
  {
    title: "Machine learning foundations",
    blurb:
      "Explanations that made a mechanism click, and that I would rather re-read than re-derive.",
    resources: [
      {
        title: "Intuitive Explanation of Exponential Moving Average",
        url: "https://towardsdatascience.com/intuitive-explanation-of-exponential-moving-average-2eb9693ea4dc/",
        source: "Towards Data Science",
        added: "2026-12",
        tags: ["Exponential moving average", "Smoothing", "Optimizers"],
        note:
          "Builds up the exponential moving average from the recursive update rather than dropping the closed form on you, which is the part I always have to reconstruct. Useful whenever a decay factor shows up — momentum and Adam's moment estimates, loss and metric smoothing, drift monitoring on streaming data.",
      },
    ],
  },
];

export function formatAdded(added: string) {
  const date = new Date(`${added}-01T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? added
    : date.toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
}

export function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export const resourceCount = resourceGroups.reduce(
  (total, group) => total + group.resources.length,
  0,
);
