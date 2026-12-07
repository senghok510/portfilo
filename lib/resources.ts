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
  {
    title: "Up next",
    blurb:
      "Saved to read, not read yet. Each one moves to a group above, with a proper note, once I have been through it.",
    resources: [
      {
        title: "What are Diffusion Models?",
        url: "https://lilianweng.github.io/posts/2021-07-11-diffusion-models/",
        source: "Lilian Weng · Lil'Log",
        added: "2026-12",
        tags: ["Diffusion models", "Generative models", "Image generation"],
        note:
          "A long-form reference on diffusion models: the forward and reverse diffusion processes, conditioned generation including classifier-free guidance, ways to speed up sampling, scaling up resolution and quality, and model architecture. Saved as the post to go back to for the maths behind my mask-generation project.",
      },
      {
        title: "Foundations of NLP Explained Visually: Beam Search, How It Works",
        url: "https://towardsdatascience.com/foundations-of-nlp-explained-visually-beam-search-how-it-works-1586b9849a24/",
        source: "Towards Data Science",
        added: "2026-12",
        tags: ["Beam search", "Decoding", "NLP"],
        note:
          "Beam search is the decoding step behind sequence-to-sequence models and text generation: instead of committing to the single most likely token at each step, it keeps several candidate sequences alive. Saved for a visual walkthrough of how it works.",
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
