export type Resource = {
  /** Title of the article, paper, video or course. */
  title: string;
  /** Where it lives. External links open in a new tab. */
  url: string;
  /** Publication, site or author the piece comes from. */
  source: string;
  /** When I saved it, as YYYY-MM. */
  added: string;
  /** Short tags used for the chips under the title. */
  topics: string[];
  /** Why it is worth coming back to — written for my future self. */
  note: string;
};

export type ResourceGroup = {
  title: string;
  blurb?: string;
  resources: Resource[];
};

/**
 * A running shelf of things worth re-reading.
 *
 * To add an entry: drop a new object at the top of the matching group's
 * `resources` array (newest first), or add a new group if nothing fits.
 */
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
        topics: ["Exponential moving average", "Smoothing", "Optimizers"],
        note:
          "Builds up the exponential moving average from the recursive update rather than dropping the closed form on you, which is the part I always have to reconstruct. Useful whenever a decay factor shows up — momentum and Adam's moment estimates, loss and metric smoothing, drift monitoring on streaming data.",
      },
    ],
  },
];
