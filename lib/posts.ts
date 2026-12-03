// Edit this list to add or update blog posts. Newest first.
export type Post = {
  slug: string;
  title: string;
  date: string; // ISO date, e.g. "2026-11-26"
  readingTime: string;
  summary: string;
  tags: string[];
};

export const posts: Post[] = [
  {
    slug: "energy-based-models",
    title: "Energy-Based Models and Langevin Dynamics: Sampling by Rolling Downhill in the Rain",
    date: "2026-12-03",
    readingTime: "28 min read",
    summary:
      "An energy function scores how plausible something is, and that score alone defines a probability distribution — one you can never evaluate, only compare. This is a self-study tour of energy-based models and of Langevin dynamics, the trick that turns an energy gradient into samples: roll downhill, but add noise at every step so you explore the landscape instead of falling to the bottom of it. With five figures that compute their mathematics live in your browser — including an EBM you train yourself and watch carve its own wells — and a 90k-parameter energy model trained on MNIST for the post, reported with its controls and its failures.",
    tags: ["Generative models", "Sampling", "Deep learning"],
  },
  {
    slug: "vgae-graph-generation",
    title:
      "Variational Graph Autoencoders: Generating Graphs to Order",
    date: "2026-11-27",
    readingTime: "16 min read",
    summary:
      "Working through the conditional variational graph autoencoder from ALTEGRAD lab 6, by actually building it: three families of random graphs, a model you can ask for a given density and triangle count, and the one hyperparameter that decides whether it beats a coin flip. With five interactive figures built on NetworkX and a model trained for the post.",
    tags: ["Graph neural networks", "Generative models", "Deep learning"],
  },
  {
    slug: "looped-attention",
    title: "Looped Attention: Running One Transformer Block Many Times",
    date: "2026-11-26",
    readingTime: "12 min read",
    summary:
      "What happens when you stop stacking new layers and instead feed a transformer block its own output, again and again? A tour of looped transformers: the idea, the maths, the tricks that make them train, and why they are so good at algorithmic reasoning. With four interactive figures, including a small weight-tied transformer you can type a sentence into and watch go round the loop.",
    tags: ["Transformers", "Reasoning", "Deep learning"],
  },
];

export function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
