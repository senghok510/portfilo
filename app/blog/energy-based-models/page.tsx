import type { Metadata } from "next";
import Link from "next/link";
import { Formula, M } from "@/components/formula";
import { BoltzmannFigure } from "@/components/ebm/boltzmann-figure";
import { CdTrainer } from "@/components/ebm/cd-trainer";
import { ChainsFigure } from "@/components/ebm/chains-figure";
import { EnergyFigure } from "@/components/ebm/energy-figure";
import { Langevin1D } from "@/components/ebm/langevin-1d";
import { Langevin2D } from "@/components/ebm/langevin-2d";
import { SamplerSweep } from "@/components/ebm/sampler-sweep";
import { SamplesFigure } from "@/components/ebm/samples-figure";
import { TrainingDiagram } from "@/components/ebm/training-diagram";
import { TrainingFigure } from "@/components/ebm/training-figure";
import { config, results } from "@/lib/ebm-lab/data";
import { formatDate, posts } from "@/lib/posts";

const post = posts.find((p) => p.slug === "energy-based-models")!;
const { energy, history, sweep, nearest } = results;
const last = history[history.length - 1];
const noiseless = sweep.find((s) => s.id === "noiseless")!;
const theory = sweep.find((s) => s.id === "theory")!;
const theorySmall = sweep.find((s) => s.id === "theorysmall")!;
const shortRun = sweep.find((s) => s.id === "short")!;
const bigStep = sweep.find((s) => s.id === "bigstep")!;
const trained = sweep[0];

export const metadata: Metadata = {
  title: post.title,
  description: post.summary,
};

function Section({
  title, id, children,
}: {
  title: string;
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="mt-12 scroll-mt-20">
      <h2 className="text-xs font-semibold tracking-[0.15em] text-stone-400 uppercase">
        {title}
      </h2>
      <div className="mt-4 space-y-4 leading-relaxed text-stone-700">{children}</div>
    </section>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-stone-200 bg-stone-50 p-4 font-mono text-[13px] leading-relaxed text-stone-800">
      <code>{children}</code>
    </pre>
  );
}

function Ref({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
       className="underline decoration-stone-300 underline-offset-4 hover:decoration-stone-500">
      {children}
    </a>
  );
}

function Note({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 text-sm leading-relaxed text-stone-600">
      <span className="font-medium text-stone-900">{title}</span> {children}
    </div>
  );
}

/** A derivation kept out of the main flow until the reader asks for it. */
function Derivation({
  title, children, kind = "Derivation",
}: {
  title: string;
  children: React.ReactNode;
  kind?: string;
}) {
  return (
    <details className="group rounded-lg border border-stone-200 bg-white">
      <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-2 gap-y-1 px-4 py-3 marker:hidden hover:bg-stone-50 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        <span className="rounded border border-stone-300 bg-stone-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-stone-500 uppercase">
          {kind}
        </span>
        <span className="text-sm font-medium text-stone-900">{title}</span>
        <span className="ml-auto shrink-0 text-xs text-accent">
          <span className="group-open:hidden">show ↓</span>
          <span className="hidden group-open:inline">hide ↑</span>
        </span>
      </summary>
      <div className="space-y-3 border-t border-stone-100 px-4 py-4 text-sm leading-relaxed text-stone-700">
        {children}
      </div>
    </details>
  );
}

/** A self-check question whose answer stays hidden until expanded. */
function Check({
  n, question, children,
}: {
  n: number;
  question: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border-l-4 border-stone-300 bg-stone-50 px-4 py-3">
      <div className="text-[10px] font-semibold tracking-[0.1em] text-stone-500 uppercase">
        Question {n}
      </div>
      <p className="mt-1 text-sm leading-relaxed font-medium text-stone-900">{question}</p>
      <details className="group mt-2">
        <summary className="cursor-pointer list-none text-sm font-medium text-accent marker:hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
          <span className="underline decoration-accent/40 underline-offset-4 group-open:hidden">
            Show the answer ↓
          </span>
          <span className="hidden underline decoration-accent/40 underline-offset-4 group-open:inline">
            Hide it again ↑
          </span>
        </summary>
        <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">
          {children}
        </div>
      </details>
    </div>
  );
}

/** An experiment to run against the committed code. */
function Exercise({
  n, title, children, hint,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
  hint: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-accent/30 bg-accent-soft/50 p-4">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="rounded border border-accent/40 bg-white px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-accent uppercase">
          Exercise {n}
        </span>
        <span className="text-sm font-medium text-stone-900">{title}</span>
      </div>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">{children}</div>
      <details className="group mt-3">
        <summary className="cursor-pointer list-none text-sm font-medium text-accent marker:hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
          <span className="underline decoration-accent/40 underline-offset-4 group-open:hidden">
            What to expect ↓
          </span>
          <span className="hidden underline decoration-accent/40 underline-offset-4 group-open:inline">
            Hide it again ↑
          </span>
        </summary>
        <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">{hint}</div>
      </details>
    </div>
  );
}

function Term({ word, children }: { word: string; children: React.ReactNode }) {
  return (
    <div className="border-l-2 border-stone-200 pl-3">
      <dt className="text-sm font-medium text-stone-900">{word}</dt>
      <dd className="mt-0.5 text-sm leading-relaxed text-stone-600">{children}</dd>
    </div>
  );
}

const CONTENTS = [
  ["why-energy", "1 · Why energy?"],
  ["the-model", "2 · The model, in symbols"],
  ["langevin", "3 · Langevin dynamics"],
  ["training", "4 · Training an EBM"],
  ["mnist", "5 · Training one on MNIST"],
  ["exercises", "6 · Things to try"],
  ["proofs", "7 · Proofs and deeper details"],
  ["review", "8 · Review"],
] as const;

const modelCode = `class EnergyNet(nn.Module):
    """A small conv net mapping a 1x28x28 image to one scalar energy."""

    def __init__(self, width=16):
        super().__init__()
        c1, c2, c3 = width, width * 2, width * 4
        self.features = nn.Sequential(
            nn.Conv2d(1, c1, 5, stride=2, padding=2),   # 28 -> 14
            Swish(),
            nn.Conv2d(c1, c2, 3, stride=2, padding=1),  # 14 -> 7
            Swish(),
            nn.Conv2d(c2, c3, 3, stride=2, padding=1),  # 7  -> 4
            Swish(),
        )
        self.head = nn.Sequential(
            nn.Flatten(), nn.Linear(c3 * 4 * 4, 64), Swish(), nn.Linear(64, 1),
        )

    def forward(self, x):
        return self.head(self.features(x)).squeeze(-1)   # (B,)`;

const samplerCode = `def langevin_sample(net, x, cfg):
    """x <- x - (eta / 2) * grad_x E(x) + noise_std * eps, K times."""
    # Freeze the weights: the gradient we want is with respect to x, and
    # letting autograd reach theta would corrupt the next optimiser step.
    for p in net.parameters():
        p.requires_grad_(False)
    x = x.clone().detach().requires_grad_(True)

    for _ in range(cfg.steps):
        energy = net(x).sum()
        (grad,) = torch.autograd.grad(energy, x)
        grad = grad.clamp(-cfg.grad_clip, cfg.grad_clip)
        with torch.no_grad():
            x.add_(-0.5 * cfg.step_size * grad
                   + cfg.noise_std * torch.randn_like(x))
            x.clamp_(-1, 1)                  # stay inside the pixel range

    for p in net.parameters():
        p.requires_grad_(True)
    return x.detach()`;

const lossCode = `def cd_loss(e_pos, e_neg, alpha):
    # The log-likelihood gradient is E_data[grad E] - E_model[grad E], so
    # descending this difference descends the negative log-likelihood.
    contrastive = e_pos.mean() - e_neg.mean()
    # Nothing above pins down the overall scale of E: driving every energy to
    # -1e6 lowers nothing and costs nothing. This term stops that.
    reg = (e_pos.pow(2).mean() + e_neg.pow(2).mean()) / 2.0
    return contrastive + alpha * reg`;

const loopCode = `for x_pos in batches(train):
    # positive phase: real data, lightly noised so the model cannot learn a
    # razor-thin energy well the sampler could never find
    x_pos = (x_pos + 0.005 * torch.randn_like(x_pos)).clamp(-1, 1)

    # negative phase: continue K Langevin steps from the replay buffer
    x_init, idx = buffer.draw(batch_size)
    x_neg = langevin_sample(net, x_init, cfg)
    buffer.put(idx, x_neg)

    loss = cd_loss(net(x_pos), net(x_neg), alpha=0.1)
    opt.zero_grad(set_to_none=True)
    loss.backward()
    torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0)
    opt.step()`;

const installCode = `python3 -m venv .venv && source .venv/bin/activate
pip install "torch>=2.2" "datasets>=2.18" "numpy>=1.26" "pillow>=10"`;

export default function EbmPost() {
  return (
    <article className="mx-auto w-full max-w-3xl px-6 py-12">
      <Link href="/blog" className="text-sm text-stone-500 transition-colors hover:text-stone-900">
        ← Blog
      </Link>

      <header className="mt-6">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          {post.title}
        </h1>
        <p className="mt-3 text-stone-500">
          {formatDate(post.date)} · {post.readingTime}
        </p>
      </header>

      <nav aria-label="Contents" className="mt-8 rounded-lg border border-stone-200 bg-stone-50 px-4 py-3">
        <h2 className="text-[10px] font-semibold tracking-[0.12em] text-stone-400 uppercase">
          Contents
        </h2>
        <ol className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {CONTENTS.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`}
                 className="text-stone-600 underline decoration-stone-300 underline-offset-4 hover:decoration-stone-500">
                {label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <Section title="The idea in one sentence">
        <p>
          Most generative models are built to be easy to sample from, and then you hope
          they can represent your data. An energy-based model does the opposite: you write
          down a single function <M math="E_\theta(x)" /> that scores how plausible any{" "}
          <M math="x" /> is — low score, more plausible — and accept that getting a sample
          back out is now your problem. This post is about that problem, and about{" "}
          <strong>Langevin dynamics</strong>, the main tool for solving it: roll downhill
          on the energy, but add noise at every step so that you explore the landscape
          instead of falling to the bottom of it.
        </p>
        <p>
          Everything here is built to be poked at. Five figures compute their own
          mathematics live in your browser, including one where you train a small but
          genuine energy-based model yourself and watch the wells get carved. The last
          four report an energy-based model I trained on MNIST for this post, on a laptop
          CPU, in {config.trainMinutes} minutes — with the parts that did not work
          reported alongside the parts that did.
        </p>
        <Note title="Who this is for.">
          You should be comfortable with gradients and with the idea of a probability
          density. Nothing beyond that is assumed; stochastic differential equations are
          introduced from scratch, and every derivation is behind a &ldquo;show&rdquo;
          toggle so the main thread stays readable without them.
        </Note>
      </Section>

      {/* ================================================= 1 · WHY ENERGY */}
      <Section id="why-energy" title="1 · Why energy?">
        <p>
          Picture a landscape of hills and valleys, and a ball rolling on it. Where do you
          expect to find the ball? In a valley. Not necessarily the deepest one — give the
          ball a shake every so often and it will spend time in all of them — but the
          deeper a valley is, the more of its time the ball spends there. That is the
          entire intuition. The landscape is the <em>energy function</em>, the height at a
          point is its energy, and the fraction of time the ball spends at each point is
          the probability distribution the landscape defines.
        </p>
        <p>
          The idea is borrowed, openly, from statistical physics. A physical system at
          thermal equilibrium does not sit frozen in its lowest-energy configuration. It
          jitters between configurations, and the probability of finding it in a
          particular one is given by the <strong>Boltzmann distribution</strong>:
        </p>
        <Formula math={String.raw`p(\text{state}) \;=\; \frac{1}{Z}\, e^{-E(\text{state}) / k_B T}`} />
        <p>
          with <M math="k_B" /> Boltzmann&rsquo;s constant and <M math="T" /> the
          temperature. Two features of that formula do all the work, and they are the two
          features an EBM keeps.
        </p>
        <p>
          <strong>First, the exponential turns &ldquo;low is good&rdquo; into
          &ldquo;likely&rdquo;.</strong>{" "}
          Energies can be any real number, positive or negative, and probabilities must be
          positive and sum to one. <M math="e^{-E}" /> is positive whatever{" "}
          <M math="E" /> is, and it is monotonically decreasing, so lower energy always
          means higher probability. Nothing else about the mapping is forced — it is the
          particular choice that physics arrives at by maximising entropy subject to a
          fixed average energy, and that machine learning inherits because it works.
        </p>
        <p>
          <strong>Second, only energy <em>differences</em> matter.</strong> The ratio of
          two probabilities is
        </p>
        <Formula math={String.raw`\frac{p(x_1)}{p(x_2)} \;=\; \frac{e^{-E(x_1)/T}/Z}{e^{-E(x_2)/T}/Z} \;=\; e^{\,[E(x_2) - E(x_1)]/T}`} />
        <p>
          and <M math="Z" /> has cancelled. Add a constant to every energy in the universe
          and not one observable probability changes. This is why the figure below has a
          button that adds {4} to every energy and nothing in the bottom panel moves.
        </p>

        <BoltzmannFigure />

        <p>
          Which brings us to the quantity that cancelled. <M math="Z" />, the{" "}
          <strong>partition function</strong>, is whatever number makes the probabilities
          add to one:
        </p>
        <Formula math={String.raw`Z \;=\; \int e^{-E(x)} \, dx \qquad \text{(or } \textstyle\sum_x e^{-E(x)} \text{ for discrete } x\text{)}`} />
        <p>
          In the figure above I computed it by brute force — evaluate{" "}
          <M math="e^{-E(x)}" /> at 481 grid points and add them up. In one dimension that
          is instant. In two, a grid of the same resolution needs 481² ≈ 231,000 points,
          which is still fine. For a 28 × 28 greyscale image it needs 481<sup>784</sup>{" "}
          points, a number with more than two thousand digits. There is no computer, and
          will never be a computer, that evaluates that sum.
        </p>
        <p>
          So the honest summary of an EBM is: <em>you can write down any scoring function
          you like and it defines a valid probability distribution, but you cannot
          evaluate that distribution, only compare it at two points.</em> Everything
          difficult about EBMs follows from that one sentence, and everything clever about
          them is a way of getting useful work out of ratios alone.
        </p>

        <Derivation kind="Aside" title="Why the exponential, and not some other decreasing function?">
          <p>
            Suppose you know only one thing about a system: its average energy is{" "}
            <M math="\bar{E}" />. Among all distributions with that average, which should
            you pick? The maximum-entropy answer says: the one that assumes the least
            beyond what you know, i.e. the one maximising{" "}
            <M math="H(p) = -\int p \log p" /> subject to{" "}
            <M math="\int p\,E = \bar{E}" /> and <M math="\int p = 1" />.
          </p>
          <p>Introduce multipliers <M math="\beta" /> and <M math="\lambda" />:</p>
          <Formula math={String.raw`\mathcal{L} = -\int p \log p \;-\; \beta\Big(\int p E - \bar{E}\Big) \;-\; \lambda\Big(\int p - 1\Big)`} />
          <p>
            Setting <M math="\partial \mathcal{L}/\partial p(x) = 0" /> gives{" "}
            <M math="-\log p(x) - 1 - \beta E(x) - \lambda = 0" />, so
          </p>
          <Formula math={String.raw`p(x) = e^{-1-\lambda}\,e^{-\beta E(x)} \;\propto\; e^{-\beta E(x)}`} />
          <p>
            The exponential is not a modelling choice dropped in for convenience: it is
            forced, as soon as you decide that an average energy is all you are willing to
            commit to. The multiplier <M math="\beta" /> plays the role of inverse
            temperature, and <M math="e^{-1-\lambda}" /> is <M math="1/Z" />.
          </p>
        </Derivation>
      </Section>

      {/* ================================================= 2 · THE MODEL */}
      <Section id="the-model" title="2 · The model, in symbols">
        <p>
          An energy-based model is a function <M math="E_\theta : \mathbb{R}^d \to \mathbb{R}" />{" "}
          with learnable parameters <M math="\theta" />. In this post it is a small
          convolutional network: 784 numbers in, one number out. The model is defined to
          be the distribution
        </p>
        <Formula math={String.raw`p_\theta(x) \;=\; \frac{\exp\!\big(-E_\theta(x)\big)}{Z_\theta}, \qquad Z_\theta \;=\; \int_{\mathbb{R}^d} \exp\!\big(-E_\theta(x')\big)\, dx'`} />
        <p>Term by term:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <M math="E_\theta(x)" /> — the <strong>energy</strong>. A single real number
            per input. Low means the model considers <M math="x" /> plausible. It has no
            units and no absolute meaning; an energy of −3 tells you nothing until you
            compare it to another energy from the same model.
          </li>
          <li>
            <M math="\exp(-E_\theta(x))" /> — the <strong>unnormalised density</strong>,
            sometimes written <M math="\tilde{p}_\theta(x)" />. Positive everywhere, and
            cheap: one forward pass.
          </li>
          <li>
            <M math="Z_\theta" /> — the <strong>partition function</strong>. It depends on{" "}
            <M math="\theta" /> but not on <M math="x" />, which is the single most
            important fact about it. It is an integral over the whole input space, and for
            any interesting <M math="E_\theta" /> it has no closed form and no feasible
            numerical approximation.
          </li>
        </ul>
        <p>
          Notice what the model is <em>not</em> constrained to do. A normalising flow has
          to be invertible; a VAE needs a tractable decoder likelihood; an autoregressive
          model has to factorise over a fixed ordering. <M math="E_\theta" /> has to do
          nothing at all except return a number. Any architecture works. That freedom is
          the reason people keep coming back to EBMs, and <M math="Z_\theta" /> is the
          bill for it.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">
          Shifting the energy changes nothing
        </h3>
        <p>
          Let <M math="E'_\theta(x) = E_\theta(x) + c" /> for some constant <M math="c" />{" "}
          that does not depend on <M math="x" />. Then
        </p>
        <Formula math={String.raw`Z'_\theta = \int e^{-E_\theta(x) - c}dx = e^{-c}\!\int e^{-E_\theta(x)}dx = e^{-c} Z_\theta`} />
        <Formula math={String.raw`p'_\theta(x) = \frac{e^{-E_\theta(x) - c}}{e^{-c} Z_\theta} = \frac{e^{-c}}{e^{-c}}\cdot\frac{e^{-E_\theta(x)}}{Z_\theta} = p_\theta(x)`} />
        <p>
          The <M math="e^{-c}" /> appears in the numerator and the denominator and
          cancels. Two consequences, one reassuring and one annoying. The reassuring one:
          you never have to worry about calibrating the energy scale, because there is
          nothing to calibrate. The annoying one: the training objective therefore cannot
          pin the energy scale down either, so an unregularised EBM will happily drift its
          energies off to ±10<sup>6</sup> while the distribution it represents stays
          exactly the same. That drift breaks floating-point arithmetic long before it
          breaks the mathematics, which is why the loss in section 4 carries a term whose
          only job is to keep the numbers near zero.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">
          The score: the one thing you can always compute
        </h3>
        <p>
          Take the logarithm of the density and differentiate with respect to{" "}
          <M math="x" />:
        </p>
        <Formula math={String.raw`\nabla_x \log p_\theta(x) \;=\; \nabla_x \big[-E_\theta(x) - \log Z_\theta\big] \;=\; -\nabla_x E_\theta(x)`} />
        <p>
          because <M math="\log Z_\theta" /> is a constant in <M math="x" /> and its
          gradient is zero. This quantity is called the <strong>score</strong> of the
          distribution, and the identity is the hinge the whole subject turns on. The
          score is a vector field pointing in the direction of steepest increase in
          probability — and you can evaluate it exactly, for any <M math="x" />, with one
          backward pass through your network, with no knowledge of <M math="Z_\theta" />{" "}
          whatsoever.
        </p>
        <p>
          So: you cannot compute <M math="p_\theta(x)" />. You can compute{" "}
          <M math="\nabla_x \log p_\theta(x)" />. Is a gradient field enough to draw
          samples from a distribution? Remarkably, yes — and the algorithm that does it is
          the subject of the next section.
        </p>

        <Note title="Naming.">
          Methods that work with <M math="\nabla_x \log p(x)" /> directly, never writing
          down an energy at all, are called <em>score-based</em> models; the modern
          diffusion models grew out of exactly this observation (
          <Ref href="https://arxiv.org/abs/1907.05600">Song and Ermon, 2019</Ref>). An EBM
          is a score-based model whose score happens to be the gradient of an explicit
          scalar function — which costs you a constraint (the score field must be a
          gradient, so its Jacobian must be symmetric) and buys you a single number per
          input that you can use for ranking, anomaly detection or composition.
        </Note>
      </Section>

      {/* =============================================== 3 · LANGEVIN */}
      <Section id="langevin" title="3 · Langevin dynamics">
        <p>
          Here is the problem in its sharpest form. You have{" "}
          <M math="\nabla_x \log p_\theta(x)" /> and you want{" "}
          <M math="x \sim p_\theta" />. The obvious thing to try is gradient{" "}
          <em>ascent</em> on <M math="\log p_\theta" />: keep stepping in the direction
          the score points, uphill in probability. That converges to a local maximum of
          the density — a <em>mode</em>. Run it from a thousand starting points and you
          get a thousand copies of a handful of modes. It is a perfectly good optimiser
          and a hopeless sampler, because a sample from a distribution is supposed to be
          typical, not optimal.
        </p>
        <p>
          Langevin dynamics is what you get when you take that gradient ascent and refuse
          to let it settle.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">
          The continuous-time version
        </h3>
        <p>
          Start with a stochastic differential equation — an ordinary differential
          equation with a noise term bolted on. The{" "}
          <strong>overdamped Langevin equation</strong> is
        </p>
        <Formula math={String.raw`\mathrm{d}X_t \;=\; -\tfrac{1}{2}\,\nabla_x E_\theta(X_t)\,\mathrm{d}t \;+\; \mathrm{d}W_t`} />
        <p>In words, with every symbol unpacked:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <M math="X_t" /> is the position of our particle at time <M math="t" />. For
            an image model it is a whole image, moving continuously through a
            784-dimensional space.
          </li>
          <li>
            <M math="-\nabla_x E_\theta(X_t)\,\mathrm{d}t" /> is the{" "}
            <strong>drift</strong>, or the force. It is the physical statement that a
            particle on a hill is pushed downhill, and it is exactly the score,{" "}
            <M math="+\nabla_x \log p_\theta" />. On its own this term is deterministic
            and takes the particle to the nearest local minimum.
          </li>
          <li>
            <M math="\mathrm{d}W_t" /> is <strong>Brownian motion</strong>: the
            continuous-time idealisation of being kicked in a random direction, constantly.
            Its defining property is that over an interval of length <M math="h" /> the
            displacement is Gaussian with variance <M math="h" /> per dimension — so it
            scales as <M math="\sqrt{h}" />, not <M math="h" />. That square root is where
            the <M math="\sqrt{\eta}" /> in the update rule comes from, and it is the
            reason the noise cannot simply be tuned away: as steps get shorter the drift
            shrinks faster than the noise does.
          </li>
          <li>
            The factor <M math="\tfrac{1}{2}" /> is a convention. It is chosen so that the
            stationary distribution of this process is exactly{" "}
            <M math="p_\theta \propto e^{-E_\theta}" /> rather than{" "}
            <M math="e^{-2E_\theta}" />. Other sources put the 2 elsewhere; what matters
            is the <em>ratio</em> of drift to noise, and this convention fixes it.
          </li>
        </ul>
        <p>
          The remarkable theorem — proved in section 7 — is that this process has{" "}
          <M math="p_\theta" /> as its unique stationary distribution. Run it long enough,
          from anywhere, and the position <M math="X_t" /> is distributed according to the
          model. The energy appears only through its gradient; <M math="Z_\theta" /> never
          enters.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">
          Discretising it
        </h3>
        <p>
          Computers do not do continuous time. Replace <M math="\mathrm{d}t" /> with a
          finite step <M math="\eta" />, and the Brownian increment{" "}
          <M math="\mathrm{d}W_t" /> with a Gaussian of matching variance — variance{" "}
          <M math="\eta" />, so standard deviation <M math="\sqrt{\eta}" />. That is the
          Euler–Maruyama scheme, and it gives the update this post uses throughout:
        </p>
        <Formula math={String.raw`\boxed{\;x_{t+1} \;=\; x_t \;-\; \frac{\eta}{2}\,\nabla_x E_\theta(x_t) \;+\; \sqrt{\eta}\;\epsilon_t, \qquad \epsilon_t \sim \mathcal{N}(0, I)\;}`} />
        <p>
          Every term is now something you can type. <M math="\nabla_x E_\theta(x_t)" /> is
          one backward pass. <M math="\epsilon_t" /> is <code>torch.randn_like(x)</code>.
          The whole sampler is a loop of six lines.
        </p>

        <Derivation title="Where √η comes from, and why it is not η">
          <p>
            A Brownian motion <M math="W_t" /> has independent increments with{" "}
            <M math="W_{t+h} - W_t \sim \mathcal{N}(0, h I)" />. So over a step of length{" "}
            <M math="\eta" />, the noise contributes a Gaussian of variance{" "}
            <M math="\eta" />, i.e. standard deviation <M math="\sqrt{\eta}" />. Writing{" "}
            <M math="\sqrt{\eta}\,\epsilon" /> with <M math="\epsilon \sim \mathcal{N}(0,I)" />{" "}
            reproduces that exactly.
          </p>
          <p>
            The asymmetry matters. Halve <M math="\eta" /> and the drift term halves, but
            the noise term only falls by a factor <M math="\sqrt{2} \approx 1.41" />. The
            ratio of noise to drift therefore grows as{" "}
            <M math="\sqrt{\eta}/\eta = 1/\sqrt{\eta}" /> as the step shrinks. Small steps
            are <em>more</em> noise-dominated per step, not less — which is exactly right,
            because a correct sampler must keep wandering however finely you resolve time.
            If the noise scaled as <M math="\eta" /> it would vanish relative to the drift
            and the scheme would silently turn into gradient descent in the limit.
          </p>
          <p>
            This is also why you cannot &ldquo;anneal the noise to zero&rdquo; and still
            claim to be sampling. Annealing noise to zero is a well-known and useful
            heuristic for finding modes. It is not Langevin dynamics, and the thing it
            converges to is not <M math="p_\theta" />.
          </p>
        </Derivation>

        <h3 className="pt-2 text-base font-medium text-stone-900">
          Why this is not gradient descent
        </h3>
        <p>
          Delete <M math="\sqrt{\eta}\,\epsilon_t" /> from the update and what is left is
          gradient descent on <M math="E_\theta" /> with learning rate{" "}
          <M math="\eta/2" />. It converges, it stops, and where it stops is a local
          minimum of the energy. The noise term is the entire difference between finding
          the best <M math="x" /> and drawing a representative one, and the figure below
          is built so you can watch that difference happen: set the noise scale to 0 and
          the histogram of visited states collapses to a spike.
        </p>

        <Langevin1D />

        <p>
          Three things that figure is worth using to check:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            On the <strong>single well</strong>, where <M math="E(x) = x^2/2" /> makes{" "}
            <M math="p" /> exactly a standard normal, the bars converge on the line. This
            is the one case where you can confirm the sampler is right rather than merely
            plausible.
          </li>
          <li>
            On the <strong>asymmetric double well</strong>, the chain visits both basins
            but spends more time in the deeper one. Gradient descent would report only the
            deeper one and would be wrong by an entire mode.
          </li>
          <li>
            On the <strong>three wells</strong>, with a small step size, the chain gets
            stuck. The histogram looks clean and confident and is missing most of the
            distribution. Nothing in the chain&rsquo;s own output signals this — the only
            reason you can see the error is that the target line is drawn alongside, and
            in any real problem it would not be.
          </li>
        </ul>
        <p>
          That last failure is the one that scales badly, so it is worth seeing in two
          dimensions, where barriers can be gone round as well as over.
        </p>

        <Langevin2D />

        <h3 className="pt-2 text-base font-medium text-stone-900">
          The practical choices, and how each one fails
        </h3>
        <p>
          There are four knobs, and every one of them breaks the sampler in a different
          direction.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="caption-bottom pt-2 text-left text-[11px] leading-snug text-stone-400">
              The four decisions a Langevin sampler forces, and what going wrong looks
              like in each direction.
            </caption>
            <thead>
              <tr className="border-b border-stone-300 text-left">
                <th scope="col" className="py-2 pr-3 font-medium text-stone-900">Knob</th>
                <th scope="col" className="py-2 pr-3 font-medium text-stone-900">Too small</th>
                <th scope="col" className="py-2 font-medium text-stone-900">Too large</th>
              </tr>
            </thead>
            <tbody className="align-top text-stone-600">
              <tr className="border-b border-stone-200">
                <th scope="row" className="py-2 pr-3 text-left font-medium text-stone-800">
                  step size <M math="\eta" />
                </th>
                <td className="py-2 pr-3">
                  Each step is faithful but tiny. The chain never crosses a barrier and
                  never leaves the basin it started in.
                </td>
                <td className="py-2">
                  The linear approximation behind Euler–Maruyama stops holding. The chain
                  overshoots, oscillates, and in the worst case diverges. The stationary
                  distribution is no longer <M math="p_\theta" /> and nothing warns you.
                </td>
              </tr>
              <tr className="border-b border-stone-200">
                <th scope="row" className="py-2 pr-3 text-left font-medium text-stone-800">
                  steps <M math="K" />
                </th>
                <td className="py-2 pr-3">
                  The chain has not forgotten where it started, so the &ldquo;sample&rdquo;
                  is mostly a function of the initialisation.
                </td>
                <td className="py-2">
                  Nothing goes wrong statistically; it just costs <M math="K" /> forward
                  and backward passes per sample, which during training means{" "}
                  <M math="K" /> times the cost of every update.
                </td>
              </tr>
              <tr className="border-b border-stone-200">
                <th scope="row" className="py-2 pr-3 text-left font-medium text-stone-800">
                  noise scale
                </th>
                <td className="py-2 pr-3">
                  Below <M math="\sqrt{\eta}" /> the chain is biased towards modes: too
                  sharp, too few distinct outputs. At zero it is gradient descent.
                </td>
                <td className="py-2">
                  The chain cannot hold onto structure the gradient is trying to build.
                  Samples look like noise with a faint shape in them.
                </td>
              </tr>
              <tr>
                <th scope="row" className="py-2 pr-3 text-left font-medium text-stone-800">
                  initialisation
                </th>
                <td className="py-2 pr-3" colSpan={2}>
                  From noise: unbiased but slow, and with finite <M math="K" /> the chain
                  may never arrive. From data: fast, but the chain never explores and you
                  end up measuring your own training set. From a{" "}
                  <strong>replay buffer</strong> of previous chains: the usual compromise,
                  and the one used in section 5.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Two failure modes deserve naming because they are easy to mistake for success.{" "}
          <strong>Slow mixing</strong> is the chain producing a confident, clean,
          self-consistent sample from one mode while silently ignoring the rest of the
          distribution — Figure 4&rsquo;s whole subject. <strong>Discretisation bias</strong>{" "}
          is the chain converging nicely to a stationary distribution that simply is not{" "}
          <M math="p_\theta" />, because <M math="\eta" /> was too large for the
          Euler–Maruyama approximation to hold. Both produce output that looks fine.
        </p>
        <Note title="There is a way to remove the second one.">
          Wrapping each Langevin step in a Metropolis–Hastings accept/reject test gives the{" "}
          <strong>Metropolis-adjusted Langevin algorithm</strong> (MALA), which is exact
          for any <M math="\eta" /> — proposals that the discretisation got wrong are
          simply rejected (
          <Ref href="https://doi.org/10.2307/3318418">Roberts and Tweedie, 1996</Ref>).
          It fixes discretisation bias and does nothing at all for slow mixing, and the
          accept/reject test needs <M math="E_\theta" /> itself rather than just its
          gradient — which is fine, since energy differences are computable. Almost no
          deep EBM code does this, because at 784 dimensions the acceptance rate collapses
          unless <M math="\eta" /> is made impractically small.
        </Note>
      </Section>

      {/* ================================================ 4 · TRAINING */}
      <Section id="training" title="4 · Training an EBM">
        <p>
          Maximum likelihood says: pick <M math="\theta" /> to maximise{" "}
          <M math="\log p_\theta(x)" /> averaged over your data. For an EBM,
        </p>
        <Formula math={String.raw`\log p_\theta(x) = -E_\theta(x) - \log Z_\theta`} />
        <p>
          and <M math="\log Z_\theta" /> is the thing we established cannot be computed.
          Dead end — except that we do not need <M math="\log Z_\theta" />, only its
          gradient, and its gradient turns out to be an expectation we can approximate.
          The result is one of the cleanest formulas in machine learning:
        </p>
        <Formula math={String.raw`\nabla_\theta \big[-\log p_\theta(x)\big] \;=\; \underbrace{\nabla_\theta E_\theta(x)}_{\text{data}} \;-\; \underbrace{\mathbb{E}_{x' \sim p_\theta}\big[\nabla_\theta E_\theta(x')\big]}_{\text{model}}`} />
        <p>
          Read it as an instruction. <strong>Push the energy down where the real data
          is</strong> (the positive phase). <strong>Push it up where the model currently
          thinks data is</strong> (the negative phase). Where the two agree the terms
          cancel and training stops — which is the correct fixed point, and also the
          reason that an EBM&rsquo;s loss going to zero tells you nothing about sample
          quality.
        </p>

        <Derivation title="The log-likelihood gradient, in full">
          <p>Start from the definition and differentiate the awkward term:</p>
          <Formula math={String.raw`\nabla_\theta \log Z_\theta = \frac{\nabla_\theta Z_\theta}{Z_\theta} = \frac{1}{Z_\theta}\nabla_\theta \int e^{-E_\theta(x')}\,dx'`} />
          <p>
            Exchange the derivative and the integral (legitimate when{" "}
            <M math="E_\theta" /> is differentiable in <M math="\theta" /> and the
            integrand is dominated by an integrable function — true for the networks used
            in practice, and an assumption worth stating rather than hiding):
          </p>
          <Formula math={String.raw`= \frac{1}{Z_\theta}\int \nabla_\theta e^{-E_\theta(x')}\,dx' = \frac{1}{Z_\theta}\int e^{-E_\theta(x')}\big(-\nabla_\theta E_\theta(x')\big)\,dx'`} />
          <p>
            Now recognise <M math="e^{-E_\theta(x')}/Z_\theta" /> as{" "}
            <M math="p_\theta(x')" /> itself:
          </p>
          <Formula math={String.raw`= -\int p_\theta(x')\,\nabla_\theta E_\theta(x')\,dx' = -\,\mathbb{E}_{x' \sim p_\theta}\big[\nabla_\theta E_\theta(x')\big]`} />
          <p>So the gradient of the negative log-likelihood of a data point is</p>
          <Formula math={String.raw`\nabla_\theta\big[E_\theta(x) + \log Z_\theta\big] = \nabla_\theta E_\theta(x) - \mathbb{E}_{x' \sim p_\theta}\big[\nabla_\theta E_\theta(x')\big]`} />
          <p>
            The intractable constant has become a tractable-looking expectation. The catch
            is that the expectation is over <M math="p_\theta" /> — the very distribution
            we cannot sample from exactly. Every EBM training method is a different answer
            to &ldquo;how do I approximate that expectation?&rdquo;, and{" "}
            <strong>contrastive divergence</strong> is the answer &ldquo;run a short
            Markov chain and pretend&rdquo;.
          </p>
        </Derivation>

        <TrainingDiagram />

        <h3 className="pt-2 text-base font-medium text-stone-900">
          Contrastive divergence, and the lie inside it
        </h3>
        <p>
          <Ref href="https://doi.org/10.1162/089976602760128018">Hinton (2002)</Ref>{" "}
          proposed replacing the exact expectation with the output of a Markov chain run
          for only a few steps. The original CD-<M math="k" /> starts each chain{" "}
          <em>from a data point</em> and runs <M math="k" /> steps.{" "}
          <Ref href="https://doi.org/10.1145/1390156.1390290">Tieleman (2008)</Ref>{" "}
          improved on it with <strong>persistent contrastive divergence</strong>: keep a
          buffer of chains alive across parameter updates, so that although each update
          only advances them <M math="K" /> steps, the chains themselves have been running
          for thousands. That is what the MNIST model below does, with a buffer of{" "}
          {config.buffer.toLocaleString("en-GB")} chains, {config.langevin.steps} steps per
          update and {(config.reinit * 100).toFixed(0)}% of chains restarted from noise
          each time so the buffer cannot calcify.
        </p>
        <p>
          The lie is worth stating plainly, because a lot of writing about EBMs glides
          over it. The gradient above requires samples from <M math="p_\theta" />. A chain
          run for {config.langevin.steps} steps has not converged to{" "}
          <M math="p_\theta" /> and nobody claims it has. So contrastive divergence
          descends an <em>approximation</em> to the log-likelihood gradient, with an error
          that is not small, not bounded by anything you can compute, and not even
          guaranteed to be the gradient of any objective function at all.{" "}
          <Ref href="https://arxiv.org/abs/1904.09770">Nijkamp et al. (2019)</Ref> showed
          that short-run chains are better understood as a learned generator in their own
          right than as an approximate sampler for the energy — the model and the sampler
          co-adapt, and the energy function you end up with is partly an artefact of the
          sampler you trained it with. Section 5&rsquo;s Figure 10 is a direct measurement
          of exactly that.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">
          Keeping the energies finite
        </h3>
        <p>
          Section 2 showed that adding a constant to every energy changes nothing about{" "}
          <M math="p_\theta" />. The contrastive loss inherits that: it depends only on
          the difference <M math="\bar{E}(x^+) - \bar{E}(x^-)" />, so driving all energies
          to −10<sup>9</sup> is free. In practice the optimiser finds that, and float32
          stops cooperating. The standard remedy (
          <Ref href="https://arxiv.org/abs/1903.08689">Du and Mordatch, 2019</Ref>) is an
          L2 penalty on the energies themselves:
        </p>
        <Formula math={String.raw`\mathcal{L}(\theta) \;=\; \underbrace{\overline{E_\theta(x^+)} - \overline{E_\theta(x^-)}}_{\text{contrastive}} \;+\; \alpha\,\underbrace{\tfrac{1}{2}\big(\overline{E_\theta(x^+)^2} + \overline{E_\theta(x^-)^2}\big)}_{\text{keep the scale sane}}`} />
        <p>
          with <M math={String.raw`\alpha = ${config.alpha}`} /> here. It is a hack, but an unusually
          harmless one: it penalises a degree of freedom that provably has no effect on
          the modelled distribution. It does bias <M math="E" /> towards zero, which is
          why every energy quoted in this post sits in a narrow band around it, and why
          the only meaningful comparisons are between energies from the same model.
        </p>

        <p>
          You do not have to take any of this on trust. The figure below is a complete
          EBM — energy{" "}
          <M math="E_\theta(x) = \sum_k \theta_k \phi_k(x)" /> over 24 fixed Gaussian
          bumps — trained by exactly the algorithm just described, in your browser, with
          every intermediate quantity on screen.
        </p>

        <CdTrainer />

        <p>
          The experiment worth running there is to set <strong>K = 1</strong> and press
          reset. With a single Langevin step the negatives never travel far enough to find
          the wells the model has dug, so the up-push lands in the wrong place, the wells
          get deeper, and the negatives become even less able to escape them. Run both to
          600 updates and the difference is stark: around 60% agreement with the data at
          K = 1 against the high eighties at K = 20, with energy wells roughly twice as
          deep as the data justifies. That is under-sampled contrastive divergence, and on
          images it produces exactly the high-contrast structured garbage an under-trained
          EBM is famous for — garbage the model itself scores as excellent, because its own
          sampler never showed it otherwise.
        </p>

        <Derivation kind="Alternatives" title="Three other ways to train an EBM">
          <p>
            Contrastive divergence is not the only option, and for some problems it is not
            the best one.
          </p>
          <p>
            <strong>Score matching</strong> (
            <Ref href="https://www.jmlr.org/papers/v6/hyvarinen05a.html">
              Hyvärinen, 2005
            </Ref>
            ) sidesteps sampling entirely. Instead of matching{" "}
            <M math="p_\theta" /> to <M math="p_{\text{data}}" />, match their scores:
            minimise{" "}
            <M math="\mathbb{E}_{p_{\text{data}}}\big[\|\nabla_x \log p_\theta(x) - \nabla_x \log p_{\text{data}}(x)\|^2\big]" />.
            Integration by parts removes the unknown data score, leaving an objective in{" "}
            <M math="\nabla_x E_\theta" /> and its trace of second derivatives — no{" "}
            <M math="Z_\theta" />, no MCMC, but a Hessian trace that costs{" "}
            <M math="O(d)" /> backward passes. Sliced and denoising variants bring that
            down, and denoising score matching is the direct ancestor of diffusion models.
          </p>
          <p>
            <strong>Noise-contrastive estimation</strong> turns density estimation into
            classification: train a classifier to tell real data from samples of a known
            noise distribution, and the optimal classifier&rsquo;s logit recovers{" "}
            <M math="\log p_{\text{data}} - \log p_{\text{noise}}" />. It needs a noise
            distribution close enough to the data to make the problem non-trivial, which
            is hard for images.
          </p>
          <p>
            <strong>Treat a classifier as an EBM.</strong>{" "}
            <Ref href="https://arxiv.org/abs/1912.03263">Grathwohl et al. (2020)</Ref>{" "}
            observed that any classifier&rsquo;s logits already define a joint EBM over
            inputs and labels via <M math="E(x) = -\log\sum_y e^{f_\theta(x)[y]}" />, and
            that training this interpretation alongside the usual cross-entropy improves
            calibration and out-of-distribution detection.
          </p>
          <p>
            <Ref href="https://arxiv.org/abs/2101.03288">Song and Kingma (2021)</Ref>{" "}
            survey all of these properly and is the right next thing to read.
          </p>
        </Derivation>
      </Section>

      {/* ============================================ 5 · MNIST */}
      <Section id="mnist" title="5 · Training one on MNIST">
        <p>
          Everything above is theory until something is trained. What follows is a
          complete, runnable energy-based model on MNIST, trained for this post on{" "}
          {config.threads} CPU threads in <strong>{config.trainMinutes} minutes</strong>.
          The code is in{" "}
          <Ref href="https://github.com/senghok510/portfilo/tree/main/scripts/ebm-lab">
            scripts/ebm-lab
          </Ref>
          , every number below comes from that run, and every figure reads the JSON file
          the run wrote.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">Setup</h3>
        <p>
          Four dependencies, all pure Python wheels, no GPU required:
        </p>
        <Code>{installCode}</Code>
        <p>Then:</p>
        <Code>{`python3 scripts/ebm-lab/run.py`}</Code>
        <p>
          That trains for {config.epochs} epochs, evaluates, and writes{" "}
          <code>lib/ebm-lab/results.json</code> plus the PNGs in{" "}
          <code>public/ebm/</code>. Useful flags:
        </p>
        <Code>{`python3 scripts/ebm-lab/run.py --epochs 3        # a few minutes, to check it runs
python3 scripts/ebm-lab/run.py --dataset fashion  # Fashion-MNIST instead
python3 scripts/ebm-lab/run.py --device cuda      # if you have a GPU
python3 scripts/ebm-lab/run.py --steps 120        # longer Langevin chains`}</Code>
        <Note title="On reproducibility.">
          Every random draw is seeded, so re-running on the same machine reproduces the
          committed numbers. Across machines the last digit or two can move: float
          addition is not associative, BLAS kernels reorder sums differently depending on
          the thread count, and a Langevin chain amplifies any divergence over{" "}
          {config.langevin.steps} steps. The run was done with PyTorch{" "}
          {config.torch} on {config.device}.
        </Note>

        <h3 className="pt-2 text-base font-medium text-stone-900">The data</h3>
        <p>
          MNIST comes straight from{" "}
          <Ref href="https://huggingface.co/datasets/ylecun/mnist">
            Hugging Face Datasets
          </Ref>{" "}
          — {config.nTrain.toLocaleString("en-GB")} training images,{" "}
          {config.nVal.toLocaleString("en-GB")} validation images carved out of the same
          split so they are genuinely unseen, and{" "}
          {config.nTest.toLocaleString("en-GB")} test images. Pixels are scaled to{" "}
          <M math="[-1, 1]" />, which is not cosmetic: the Langevin step size and noise
          level are absolute numbers, so they are implicitly quoted in units of the pixel
          range. I first ran this on <M math="[0, 1]" /> data and the model never got off
          the ground — the effective step size was double what the recipe intends.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">The energy network</h3>
        <p>
          {config.params.toLocaleString("en-GB")} parameters, three strided convolutions
          and a two-layer head:
        </p>
        <Code>{modelCode}</Code>
        <p>
          Two choices here are load-bearing. <strong>Swish</strong> (
          <M math="x\,\sigma(x)" />) rather than ReLU, because Langevin dynamics moves
          along <M math="\nabla_x E" />, so the network&rsquo;s gradient field is the
          object being sampled with; ReLU&rsquo;s piecewise-constant gradient makes that
          field discontinuous. And <strong>no batch normalisation anywhere</strong>: batch
          norm would make <M math="E(x)" /> depend on the other images in the batch, and
          an energy that depends on its batch mates is not a function of <M math="x" />{" "}
          alone, so <M math="\nabla_x E" /> would not be the gradient of anything well
          defined.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">The sampler</h3>
        <Code>{samplerCode}</Code>
        <p>
          The settings used for training are <M math="K = " />
          {config.langevin.steps}, <M math="\eta = " />
          {config.langevin.stepSize}, noise standard deviation{" "}
          {config.langevin.noise}. That last number deserves a flag:{" "}
          <strong>it is not <M math="\sqrt{\eta}" /></strong>, which would be{" "}
          {config.langevin.theoryNoise}. Practical image EBMs almost universally decouple
          the noise from the step size this way, and it means the sampler is{" "}
          <em>not</em> the Langevin dynamics whose stationary distribution is{" "}
          <M math="p_\theta" />. It is a gradient descent with a small amount of jitter.
          What that costs is measurable, and Figure 10 measures it: the{" "}
          <M math="\sigma = \sqrt{\eta}" /> row is there precisely so the comparison is on
          the page rather than hidden in a footnote.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">The loss and the loop</h3>
        <Code>{lossCode}</Code>
        <Code>{loopCode}</Code>

        <h3 className="pt-2 text-base font-medium text-stone-900">What happened</h3>
        <TrainingFigure />
        <p>
          The first thing to say about that figure is that it contains no loss curve worth
          reading, and this is not a shortcoming of the plot. An EBM has no computable
          likelihood, so there is no validation loss to track. The contrastive loss itself
          is nearly useless as a progress signal: it measures the gap between real and
          fake energies, and the objective is <em>trying to close that gap</em>, so the
          number falls towards zero whether the model is learning something or merely
          learning to be indifferent.
        </p>
        <p>
          What can be tracked is where the energy function places three populations. By
          the end, held-out validation digits score{" "}
          <span className="font-mono">{last.eVal.toFixed(3)}</span>, the model&rsquo;s own
          buffered samples score <span className="font-mono">{last.eBuffer.toFixed(3)}</span>,
          and training digits score{" "}
          <span className="font-mono">{last.eTrain.toFixed(3)}</span>. That last pair is
          the overfitting check: validation and training energies agree to{" "}
          <span className="font-mono">{Math.abs(last.trainValGap).toFixed(4)}</span>, so
          the energy function is not memorising the{" "}
          {config.nTrain.toLocaleString("en-GB")} images it was shown.
        </p>

        <SamplesFigure />

        <p>
          Those are the pictures, and they are the weakest evidence on this page. Thirty-two
          images chosen by nothing more principled than &ldquo;the seed I fixed at the
          start&rdquo; cannot establish that a generative model is good. They can establish
          a direction of travel, which is why all six grids run the same chains from the
          same noise, and they can be checked against measurements that do not depend on
          taste.
        </p>

        <EnergyFigure />

        <p>
          That figure is the one I would keep if I could keep only one. Three readings
          from it:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>The model has learned structure, not brightness.</strong>{" "}
            Pixel-shuffled digits have an identical histogram of pixel values to real ones
            and score{" "}
            <span className="font-mono">{energy.shuffled.mean.toFixed(3)}</span> against
            the real digits&rsquo;{" "}
            <span className="font-mono">{energy.real.mean.toFixed(3)}</span>. Without that
            control, a model that had learned nothing but &ldquo;MNIST is mostly
            black&rdquo; would look identical on the other three curves.
          </li>
          <li>
            <strong>There is a measurable gap, and it is a number rather than an
            impression.</strong>{" "}
            <span className="font-mono">{(energy.overlap * 100).toFixed(0)}%</span> of
            generated samples score below the median real digit. That figure would be 50%
            if the model had learned the data distribution <em>and</em> the sampler drew
            from the model exactly. It does not separate the two failures — nothing cheap
            does — but it is a quantity that moves when either one gets better or worse,
            which is more than any sample grid offers.
          </li>
          <li>
            <strong>It is not copying, and it is also not close.</strong> Generated
            samples sit on average{" "}
            <span className="font-mono">{nearest.generatedMean.toFixed(2)}</span> away in
            L2 from their nearest training image, against{" "}
            <span className="font-mono">{nearest.testMean.toFixed(2)}</span> for genuine
            held-out digits. A memorising model would put the first number well below the
            second, so copying is ruled out. But the first number is{" "}
            <em>higher</em> than the second, which says the other thing too: a generated
            image is further from the nearest real digit than a real digit is. The model
            is not reproducing MNIST. It has learned enough of its structure to score it
            apart from three controls, and that is the claim the evidence supports.
          </li>
        </ul>

        <ChainsFigure />
        <SamplerSweep />

        <p>
          That sweep produced the three results I did not expect, and they are the most
          useful things on this page.
        </p>
        <p>
          <strong>One: the noise was never doing anything.</strong> Removing it entirely
          gives mean energy{" "}
          <span className="font-mono">{noiseless.meanEnergy.toFixed(3)}</span> against the
          trained sampler&rsquo;s{" "}
          <span className="font-mono">{trained.meanEnergy.toFixed(3)}</span> — identical
          to three decimals — and neighbour contrast that differs in the fourth. At{" "}
          <M math="\sigma = 0.005" /> the noise term is too small to matter next to a
          gradient step of <M math="\eta/2 = 5" />. So the sampler this model was trained
          with, and that produced every digit in Figure 7, is gradient descent. Section 3
          argued that the noise is the whole difference between a sampler and an
          optimiser; this measurement says that on the practical side of the field, that
          difference is routinely thrown away.
        </p>
        <p>
          <strong>Two: the most incorrect sampler gives the best pictures.</strong>{" "}
          Raising the step size tenfold, to <M math="\eta = 100" />, moves the
          discretisation <em>further</em> from the regime where Euler–Maruyama is valid.
          It also produces the lowest mean energy of any row —{" "}
          <span className="font-mono">{bigStep.meanEnergy.toFixed(3)}</span> — and, to my
          eye, clearly the most legible digits. A larger step is a better hill-descender,
          and this model is being read by a hill-descender, so a larger step wins. Nothing
          about that makes it a better approximation to <M math="p_\theta" />.
        </p>
        <p>
          <strong>Three: I could not make a faithful sampler work at all.</strong> Using{" "}
          <M math="\sigma = \sqrt{\eta}" /> as the derivation requires gives{" "}
          <span className="font-mono">{theory.meanEnergy.toFixed(3)}</span> at{" "}
          <M math="\eta = 10" />: on a <M math="[-1,1]" /> pixel scale that noise is
          larger than the image, and the chain is re-randomised every step. Shrinking{" "}
          <M math="\eta" /> to {theorySmall.stepSize} so the discretisation means
          something, and giving it {theorySmall.steps} steps to compensate, fails the
          other way — the drift is now far too weak to escape the noise it started in, and
          the result scores{" "}
          <span className="font-mono">{theorySmall.meanEnergy.toFixed(3)}</span> against
          uniform noise&rsquo;s{" "}
          <span className="font-mono">{energy.uniform.mean.toFixed(3)}</span>. I did not
          find a correct setting that works within a budget I was willing to spend on a
          laptop. I am not claiming none exists; I am reporting that the obvious ones do
          not, which is the part usually left out.
        </p>
        <p>
          Taken together these are the uncomfortable point the post has been circling. An
          energy function trained with a biased sampler is tuned to that biased sampler.
          Moving the sampler <em>towards</em> theoretical correctness made the output
          worse every time I tried it here. The model and its sampler are one object, and
          the honest way to report an EBM is to say which sampler produced the pictures —
          which is why Figure 10 exists and why the caption of Figure 7 names its settings.
        </p>
      </Section>

      {/* =========================================== 6 · EXERCISES */}
      <Section id="exercises" title="6 · Things to try">
        <p>
          Each of these is a one-flag change to the committed script, or a slider in one
          of the figures above. The &ldquo;what to expect&rdquo; toggles say what I found,
          so try to form a prediction before opening them.
        </p>

        <div className="space-y-3">
          <Exercise
            n={1}
            title="Starve the sampler"
            hint={
              <>
                <p>
                  <strong>Measured.</strong> Sampling the committed model with{" "}
                  {shortRun.steps} steps instead of {trained.steps} gives mean energy{" "}
                  <span className="font-mono">{shortRun.meanEnergy.toFixed(3)}</span>{" "}
                  against <span className="font-mono">{trained.meanEnergy.toFixed(3)}</span>{" "}
                  (Figure 10&rsquo;s <code>short</code> row). That is a short chain at{" "}
                  <em>sampling</em> time on a model trained with long ones.
                </p>
                <p>
                  <strong>Predicted, not measured here.</strong> Training with{" "}
                  <code>--steps 10</code> is a different and worse thing, and I did not
                  run it for this post. The mechanism is the one Figure 5 lets you watch
                  at K = 1: negatives that never reach the model&rsquo;s own low-energy
                  regions put the up-push in the wrong place, so those regions keep
                  deepening unchallenged. Nijkamp et al. document where this ends up on
                  images — the chain becomes a generator in its own right and the energy
                  function stops being a meaningful density. Run it and see which part of
                  that you can detect from the outputs alone.
                </p>
              </>
            }
          >
            <p>
              Run <code>python3 scripts/ebm-lab/run.py --steps 10</code>. Before you look:
              will the samples get worse because the chains do not travel far enough, or
              will the model compensate by making the energy landscape steeper? Check both
              the sample grids and the energy histogram, and compare against{" "}
              <code>--steps 120</code>.
            </p>
          </Exercise>

          <Exercise
            n={2}
            title="Use the theoretically correct noise"
            hint={
              <>
                <p>
                  Both directions failed for me, and in different ways.{" "}
                  <M math="\sigma = \sqrt{\eta}" /> at{" "}
                  <M math={String.raw`\eta = ${config.langevin.stepSize}`} /> gives mean energy{" "}
                  <span className="font-mono">{theory.meanEnergy.toFixed(3)}</span> and
                  neighbour contrast{" "}
                  <span className="font-mono">{theory.sharpness.toFixed(3)}</span>: the
                  noise is larger than the pixel range, so the chain is re-randomised
                  every step. Shrinking <M math="\eta" /> to {theorySmall.stepSize} and
                  raising the budget to {theorySmall.steps} steps fixes the discretisation
                  and breaks the travel — the drift is now too weak to leave the noise,
                  and the result scores{" "}
                  <span className="font-mono">{theorySmall.meanEnergy.toFixed(3)}</span>{" "}
                  against uniform noise&rsquo;s{" "}
                  <span className="font-mono">{energy.uniform.mean.toFixed(3)}</span>.
                  There is presumably a middle ground; I did not find it inside a
                  laptop-sized budget. If you do, that is a better result than anything in
                  this post, and the two numbers to beat are mean energy{" "}
                  <span className="font-mono">{trained.meanEnergy.toFixed(3)}</span> with
                  recognisable digits.
                </p>
              </>
            }
          >
            <p>
              Set <code>noise=None</code> in the <code>LangevinConfig</code> used for
              training, which makes the sampler use{" "}
              <M math="\sigma = \sqrt{\eta}" /> as the derivation says it should. Predict
              what happens before running it. Then try to rescue it by lowering{" "}
              <code>--step-size</code> and raising <code>--steps</code> together.
            </p>
          </Exercise>

          <Exercise
            n={3}
            title="Remove the replay buffer"
            hint={
              <>
                <p>
                  Set <code>--reinit 1.0</code> so every chain restarts from noise. Each
                  update&rsquo;s negatives then get only {config.langevin.steps} steps from
                  scratch rather than inheriting thousands of steps of history, which is
                  the difference between CD-{config.langevin.steps} and{" "}
                  <em>persistent</em> CD. Expect slower progress and blurrier samples for
                  the same wall-clock time. The opposite extreme, <code>--reinit 0</code>,
                  lets the buffer calcify around whatever modes it found early.
                </p>
              </>
            }
          >
            <p>
              The buffer is the only reason {config.langevin.steps} steps per update is
              enough. Measure how much it is actually contributing by turning it off.
            </p>
          </Exercise>

          <Exercise
            n={4}
            title="Delete the energy regulariser"
            hint={
              <>
                <p>
                  Section 2 proved that adding a constant to every energy leaves{" "}
                  <M math="p_\theta" /> unchanged, and the contrastive loss only sees
                  differences — so the overall scale is a free parameter the optimiser can
                  send anywhere. With <code>--alpha 0</code> expect the printed energies
                  to drift steadily away from zero. Whether it diverges outright depends
                  on the gradient clipping; either way, watch the magnitudes rather than
                  the loss.
                </p>
              </>
            }
          >
            <p>
              Run with <code>--alpha 0</code> and watch the <code>E(train)</code> and{" "}
              <code>E(buffer)</code> columns. Does the model get worse, or just
              numerically awkward? Which of the two would you detect from the loss alone?
            </p>
          </Exercise>

          <Exercise
            n={5}
            title="Change the dataset"
            hint={
              <>
                <p>
                  Fashion-MNIST has far more within-class texture than MNIST and much less
                  empty background, so the energy function has to work harder and the
                  samples are correspondingly less convincing at the same budget. It is a
                  useful reminder that &ldquo;works on MNIST&rdquo; is close to no
                  evidence at all.
                </p>
              </>
            }
          >
            <p>
              <code>--dataset fashion</code> swaps MNIST for{" "}
              <Ref href="https://huggingface.co/datasets/zalando-datasets/fashion_mnist">
                Fashion-MNIST
              </Ref>
              , same shape, same code path. How much of the apparent success on MNIST
              survives?
            </p>
          </Exercise>

          <Exercise
            n={6}
            title="Break mixing on purpose (no training required)"
            hint={
              <>
                <p>
                  With <M math="\eta" /> below about 0.02, chains on the three-well
                  landscape essentially never cross. The histogram still looks like a
                  clean unimodal density — which is the point. In Figure 4, starting all
                  six chains from one corner makes the same failure visible as a
                  disagreement between the two bars.
                </p>
              </>
            }
          >
            <p>
              In Figure 3, pick the three-well landscape, set the step size to its
              minimum, and run the chain to 4,000 steps. How much of the distribution does
              the chain find? Now ask what you would conclude if the black target line
              were not drawn — which, in any real model, it is not.
            </p>
          </Exercise>
        </div>
      </Section>

      {/* =========================================== 7 · PROOFS */}
      <Section id="proofs" title="7 · Proofs and deeper details">
        <p>
          Everything in this section is optional for using an EBM and necessary for
          trusting one. Notation throughout: <M math="x \in \mathbb{R}^d" />,{" "}
          <M math="E_\theta : \mathbb{R}^d \to \mathbb{R}" /> is twice continuously
          differentiable, <M math="p_\theta = e^{-E_\theta}/Z_\theta" /> with{" "}
          <M math="Z_\theta < \infty" />, and all densities are with respect to Lebesgue
          measure.
        </p>

        <div className="space-y-3">
          <Derivation
            kind="Proof"
            title="Langevin dynamics has p_θ as its stationary distribution"
          >
            <p>
              <strong>Claim.</strong> For the SDE{" "}
              <M math="\mathrm{d}X_t = -\tfrac{1}{2}\nabla E(X_t)\,\mathrm{d}t + \mathrm{d}W_t" />,
              the density <M math="p \propto e^{-E}" /> is stationary.
            </p>
            <p>
              <strong>Setup.</strong> The density <M math="\rho(x, t)" /> of a diffusion{" "}
              <M math="\mathrm{d}X_t = b(X_t)\,\mathrm{d}t + \sqrt{2D}\,\mathrm{d}W_t" />{" "}
              evolves according to the Fokker–Planck equation
            </p>
            <Formula math={String.raw`\frac{\partial \rho}{\partial t} = -\nabla \cdot \big(b\,\rho\big) + D\,\nabla^2 \rho`} />
            <p>
              Our SDE has <M math="b = -\tfrac{1}{2}\nabla E" /> and{" "}
              <M math="\sqrt{2D} = 1" />, i.e. <M math="D = \tfrac{1}{2}" />. So
            </p>
            <Formula math={String.raw`\frac{\partial \rho}{\partial t} = \nabla \cdot \Big(\tfrac{1}{2}\rho\,\nabla E\Big) + \tfrac{1}{2}\nabla^2 \rho = \tfrac{1}{2}\,\nabla \cdot \Big(\rho\,\nabla E + \nabla \rho\Big)`} />
            <p>
              <strong>Substitute.</strong> Stationarity means the bracket&rsquo;s
              divergence vanishes. Put <M math="\rho = p = e^{-E}/Z" />. Then
            </p>
            <Formula math={String.raw`\nabla p = \frac{1}{Z}\nabla e^{-E} = \frac{1}{Z}e^{-E}\big(-\nabla E\big) = -p\,\nabla E`} />
            <p>and therefore</p>
            <Formula math={String.raw`p\,\nabla E + \nabla p = p\,\nabla E - p\,\nabla E = 0`} />
            <p>
              The bracket is identically zero, so its divergence is zero, so{" "}
              <M math="\partial p / \partial t = 0" />. <M math="p" /> is stationary.{" "}
              <span aria-hidden="true">∎</span>
            </p>
            <p>
              <strong>What this does and does not prove.</strong> It shows{" "}
              <M math="p_\theta" /> is <em>a</em> fixed point. Uniqueness, and convergence
              to it from an arbitrary start, need more: the process must be ergodic, which
              holds under conditions on <M math="E" /> such as a confinement condition
              ensuring the particle cannot escape to infinity. Even granted that, the rate
              of convergence can be exponentially slow in the height of the energy
              barriers — which is Figure 4&rsquo;s subject, and is not a technicality but
              the central practical obstacle.
              See <Ref href="https://doi.org/10.2307/3318418">Roberts and Tweedie (1996)</Ref>{" "}
              for the conditions and the discrete-time story.
            </p>
            <p>
              Notice also where the <M math="\tfrac{1}{2}" /> was used: it is exactly what
              made the drift term cancel the diffusion term. With drift{" "}
              <M math="-\nabla E" /> and the same noise, the stationary density would be{" "}
              <M math="e^{-2E}/Z'" /> instead — the same modes, the wrong temperature.
            </p>
          </Derivation>

          <Derivation
            kind="Proof"
            title="Why a shift in the energy cannot change anything observable"
          >
            <p>
              <strong>Claim.</strong> If <M math="E'(x) = E(x) + c" /> with{" "}
              <M math="c" /> constant, then <M math="p' = p" /> and the Langevin dynamics
              are identical.
            </p>
            <p>
              <strong>For the density.</strong>{" "}
              <M math="Z' = \int e^{-E(x)-c}dx = e^{-c}Z" />, so
            </p>
            <Formula math={String.raw`p'(x) = \frac{e^{-E(x)-c}}{e^{-c}Z} = \frac{e^{-E(x)}}{Z} = p(x)`} />
            <p>
              <strong>For the dynamics.</strong>{" "}
              <M math="\nabla_x E'(x) = \nabla_x E(x) + \nabla_x c = \nabla_x E(x)" />,
              since the gradient of a constant is zero. The update rule is unchanged, step
              for step, noise for noise. <span aria-hidden="true">∎</span>
            </p>
            <p>
              <strong>The consequence people trip over.</strong> This also means no
              training objective built only from <M math="\nabla_x E" /> or from energy{" "}
              <em>differences</em> can determine the overall level of <M math="E" />. The
              contrastive loss is such an objective. If you look at a trained EBM&rsquo;s
              energies and try to interpret the sign, or compare energies between two
              separately trained models, you are reading a number the training procedure
              never defined.
            </p>
          </Derivation>

          <Derivation
            kind="Detail"
            title="Discretisation bias: what Euler–Maruyama actually costs"
          >
            <p>
              The continuous process has <M math="p_\theta" /> as its stationary
              distribution. The discretised chain does not. Taking a step of finite size{" "}
              <M math="\eta" /> evaluates the gradient at <M math="x_t" /> and then
              pretends it is constant over the whole step, which is wrong by{" "}
              <M math="O(\eta^2)" /> per step wherever the energy has curvature.
            </p>
            <p>
              Concretely, for the Gaussian case <M math="E(x) = x^2/2" /> — where{" "}
              <M math="p = \mathcal{N}(0,1)" /> — the update is{" "}
              <M math="x_{t+1} = (1 - \eta/2)x_t + \sqrt{\eta}\,\epsilon_t" />. This is an
              AR(1) process with coefficient <M math="a = 1 - \eta/2" /> and innovation
              variance <M math="\eta" />, so its stationary variance is
            </p>
            <Formula math={String.raw`\mathrm{Var}[x_\infty] = \frac{\eta}{1 - a^2} = \frac{\eta}{1 - (1-\eta/2)^2} = \frac{\eta}{\eta - \eta^2/4} = \frac{1}{1 - \eta/4}`} />
            <p>
              The true variance is 1. The chain&rsquo;s variance is too large by a factor{" "}
              <M math="1/(1-\eta/4)" />: about 2.6% too large at{" "}
              <M math="\eta = 0.1" />, 33% at <M math="\eta = 1" />, and the chain diverges
              outright for <M math="\eta \geq 4" />, where <M math="|a| \geq 1" />. You can
              confirm the 1D case numerically in Figure 3 with the single-well landscape
              and a large step size: the bars get visibly fatter than the line.
            </p>
            <p>
              Three honest responses to this. Shrink <M math="\eta" /> and pay in mixing
              speed. Add a Metropolis accept/reject test (MALA) and pay in acceptance rate
              as dimension grows. Or accept the bias, which is what almost all deep EBM
              code does — including the model in section 5, which additionally uses a
              noise level far below <M math="\sqrt{\eta}" /> and is therefore biased
              towards the modes on top of everything else.
            </p>
          </Derivation>

          <Derivation
            kind="Detail"
            title="Why Z is hard, quantitatively"
          >
            <p>
              &ldquo;Intractable&rdquo; is doing a lot of work in most write-ups, so here
              is the arithmetic. Suppose you approximate{" "}
              <M math="Z = \int e^{-E(x)}dx" /> on a regular grid with <M math="m" />{" "}
              points per dimension. In <M math="d" /> dimensions you need{" "}
              <M math="m^d" /> evaluations. For a 28 × 28 image,{" "}
              <M math="d = 784" />, and even a derisory <M math="m = 2" /> needs{" "}
              <M math="2^{784} \approx 10^{236}" /> forward passes. The observable
              universe holds roughly <M math="10^{80}" /> atoms.
            </p>
            <p>
              Monte Carlo does better in principle — <M math="Z = \mathbb{E}_{q}[e^{-E(x)}/q(x)]" />{" "}
              for any proposal <M math="q" /> you can sample — but the variance of that
              estimator is governed by how well <M math="q" /> matches{" "}
              <M math="e^{-E}" />, and in high dimensions a mismatched proposal gives an
              estimator dominated by a handful of enormous weights. Annealed importance
              sampling makes this practical for careful evaluation of trained models, at a
              cost of many chains each run for many steps; it is a benchmarking tool, not
              something you can put inside a training loop.
            </p>
            <p>
              This is why the field measures EBMs the way section 5 does — with energy
              comparisons, controls, nearest-neighbour checks and sample inspection —
              rather than reporting a likelihood. Any paper quoting a likelihood for a
              deep EBM is quoting an estimate with its own error bars, and those bars are
              rarely shown.
            </p>
          </Derivation>

          <Derivation
            kind="Detail"
            title="Temperature, and what it does to an EBM"
          >
            <p>
              Writing <M math="p_T(x) \propto e^{-E(x)/T}" /> introduces a temperature. At{" "}
              <M math="T = 1" /> this is the model. As <M math="T \to 0" /> the
              distribution concentrates entirely on the global minimum of{" "}
              <M math="E" />; as <M math="T \to \infty" /> it flattens towards uniform.
              Figure 1&rsquo;s temperature slider is exactly this.
            </p>
            <p>
              In the sampler, temperature enters as a scaling of the noise relative to the
              drift: <M math="x_{t+1} = x_t - \tfrac{\eta}{2}\nabla E + \sqrt{\eta T}\,\epsilon" />.
              So a practical sampler that uses noise{" "}
              <M math="\sigma < \sqrt{\eta}" /> — like the one in section 5, with{" "}
              {config.langevin.noise} instead of {config.langevin.theoryNoise} — is not
              merely &ldquo;approximate&rdquo;. It is, to the extent the chain equilibrates
              at all, sampling a different distribution: a{" "}
              <em>cold</em> version of the model, with{" "}
              <M math="T = \sigma^2/\eta \ll 1" />, concentrated near the modes. That is a
              precise statement of what the common engineering shortcut is doing, and it
              explains why its samples look sharper and less diverse than a faithful
              sampler&rsquo;s.
            </p>
          </Derivation>
        </div>
      </Section>

      {/* =========================================== 8 · REVIEW */}
      <Section id="review" title="8 · Review">
        <h3 className="text-base font-medium text-stone-900">The argument in six lines</h3>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            An energy function <M math="E_\theta(x)" /> scores plausibility — low is
            plausible — and defines a distribution through{" "}
            <M math="p_\theta(x) = e^{-E_\theta(x)}/Z_\theta" />. The exponential is not
            arbitrary: it is the maximum-entropy distribution given a fixed average
            energy, which is also why physics arrives at the same formula.
          </li>
          <li>
            Any network at all can be an energy function. The price is{" "}
            <M math="Z_\theta" />, an integral over the whole input space that is
            genuinely, permanently uncomputable for images.
          </li>
          <li>
            You never need it. Only energy <em>differences</em> affect anything, and the
            score <M math="\nabla_x \log p_\theta(x) = -\nabla_x E_\theta(x)" /> is one
            backward pass.
          </li>
          <li>
            Langevin dynamics turns that gradient into samples:{" "}
            <M math="x_{t+1} = x_t - \tfrac{\eta}{2}\nabla_x E_\theta(x_t) + \sqrt{\eta}\,\epsilon_t" />.
            The drift finds the valleys; the noise is what keeps it a sampler rather than
            an optimiser. Drop the noise and you have gradient descent and one picture.
          </li>
          <li>
            Training pushes energy down on real data and up on the model&rsquo;s own
            samples. Getting those samples needs the sampler, inside the training loop,
            which is why EBMs cost roughly <M math="K" /> times a normal model to train —
            and why the energy you end up with is partly an artefact of the sampler you
            used.
          </li>
          <li>
            Everything that looks like success here should be checked against a control.
            Pixel-shuffled images, nearest-neighbour distances, and the same chains run
            under different sampler settings each caught something the sample grids did
            not show.
          </li>
        </ul>

        <h3 className="pt-4 text-base font-medium text-stone-900">Glossary</h3>
        <dl className="space-y-3">
          <Term word="Energy function">
            A map <M math="E_\theta : \mathbb{R}^d \to \mathbb{R}" />, learned, with no
            architectural constraints. Low values mean the model finds the input
            plausible. Only differences are meaningful.
          </Term>
          <Term word="Boltzmann distribution">
            <M math="p \propto e^{-E/k_BT}" />, the equilibrium distribution of a physical
            system at temperature <M math="T" />. An EBM is this formula with{" "}
            <M math="k_BT = 1" /> and <M math="E" /> learned rather than given by physics.
          </Term>
          <Term word="Partition function Z">
            <M math="\int e^{-E(x)}dx" />, the constant that normalises{" "}
            <M math="e^{-E}" /> into a density. Depends on <M math="\theta" /> but not on{" "}
            <M math="x" />. Intractable in any interesting dimension.
          </Term>
          <Term word="Unnormalised density">
            <M math="\tilde{p}(x) = e^{-E(x)}" />, computable in one forward pass. The
            ratio <M math="\tilde{p}(x_1)/\tilde{p}(x_2)" /> equals{" "}
            <M math="p(x_1)/p(x_2)" /> exactly.
          </Term>
          <Term word="Score">
            <M math="\nabla_x \log p(x)" />, which for an EBM is{" "}
            <M math="-\nabla_x E(x)" />. A vector field pointing uphill in probability.
            Computable without <M math="Z" />, and the only handle Langevin dynamics
            needs.
          </Term>
          <Term word="Langevin dynamics">
            The stochastic process{" "}
            <M math="\mathrm{d}X_t = -\tfrac{1}{2}\nabla E(X_t)\mathrm{d}t + \mathrm{d}W_t" />,
            whose stationary distribution is <M math="e^{-E}/Z" />. Discretised, it is the
            update rule this post uses throughout.
          </Term>
          <Term word="Euler–Maruyama">
            The simplest way to discretise an SDE: freeze the drift over a step of length{" "}
            <M math="\eta" /> and draw the noise from{" "}
            <M math="\mathcal{N}(0, \eta I)" />. Introduces an <M math="O(\eta)" /> bias
            in the stationary distribution.
          </Term>
          <Term word="Mixing">
            How quickly a Markov chain forgets where it started and starts producing
            genuinely independent samples. Slow mixing is the dominant practical failure
            of Langevin sampling, and it is invisible from the chain&rsquo;s own output.
          </Term>
          <Term word="Contrastive divergence">
            Training by replacing the intractable{" "}
            <M math="\mathbb{E}_{p_\theta}" /> in the likelihood gradient with the output
            of a short Markov chain. &ldquo;Persistent&rdquo; CD keeps those chains alive
            between parameter updates.
          </Term>
          <Term word="Positive and negative samples">
            Positive: real data, whose energy is pushed down. Negative: the model&rsquo;s
            own samples, whose energy is pushed up. The names come from the two terms of
            the likelihood gradient, not from labels.
          </Term>
          <Term word="Replay buffer">
            A pool of Langevin chain states carried across training steps, so that each
            update can advance chains that are already thousands of steps old rather than
            starting fresh from noise.
          </Term>
        </dl>

        <h3 className="pt-4 text-base font-medium text-stone-900">Check yourself</h3>
        <div className="space-y-3">
          <Check
            n={1}
            question={
              <>
                Two inputs have energies <M math="E(x_1) = -2" /> and{" "}
                <M math="E(x_2) = 1" />. How much more probable is <M math="x_1" />? What
                if you add 100 to both?
              </>
            }
          >
            <p>
              <M math="p(x_1)/p(x_2) = e^{-(-2)}/e^{-(1)} = e^{2}/e^{-1} = e^{3} \approx 20.1" />.
              Adding 100 to both leaves the ratio at <M math="e^{3}" />: the shift
              multiplies both unnormalised densities by <M math="e^{-100}" />, and{" "}
              <M math="Z" /> by the same factor, so it cancels three times over.
            </p>
          </Check>

          <Check
            n={2}
            question="Why can we sample from an EBM without ever computing Z, when we cannot evaluate its density without Z?"
          >
            <p>
              Because sampling only needs the score,{" "}
              <M math="\nabla_x \log p_\theta(x) = -\nabla_x E_\theta(x)" />, and{" "}
              <M math="\log Z_\theta" /> is constant in <M math="x" />, so it
              differentiates away. Evaluating <M math="p_\theta(x)" /> as an absolute
              number requires the constant itself; comparing two points, or moving in the
              direction of increasing density, does not.
            </p>
          </Check>

          <Check
            n={3}
            question="You set the noise term to zero and run many Langevin chains from random starts. What do you get, and in what sense is it wrong?"
          >
            <p>
              Gradient descent on <M math="E" />: each chain converges to a local minimum
              and stops. You get a small set of distinct outputs, each a mode of{" "}
              <M math="p_\theta" />, with the proportion landing on each one determined by
              the basins of attraction of your initialisation — which has no relationship
              to the probability mass of those modes.
            </p>
            <p>
              Figure 3 shows this cleanly in one dimension, where the histogram collapses
              to a spike. The MNIST model gives a sharper lesson: removing the noise
              changes its mean sample energy from{" "}
              <span className="font-mono">{trained.meanEnergy.toFixed(3)}</span> to{" "}
              <span className="font-mono">{noiseless.meanEnergy.toFixed(3)}</span>, which
              is no change at all. At <M math="\sigma = 0.005" /> against a gradient step
              of 5, that sampler was already gradient descent. If you expected the answer
              to be &ldquo;the samples get noticeably worse&rdquo;, the real answer is
              worse than that: for this model, nothing happens, because the noise was
              never contributing in the first place.
            </p>
          </Check>

          <Check
            n={4}
            question={
              <>
                The update uses <M math="\sqrt{\eta}" /> for the noise but{" "}
                <M math="\eta/2" /> for the drift. Why the square root?
              </>
            }
          >
            <p>
              Because a Brownian increment over time <M math="h" /> has variance{" "}
              <M math="h" />, hence standard deviation <M math="\sqrt{h}" />. If the noise
              scaled as <M math="\eta" /> it would shrink faster than the drift as the
              step size fell, and in the limit the process would become deterministic
              gradient flow — the wrong thing. The square root is what keeps the sampler a
              sampler at every resolution.
            </p>
          </Check>

          <Check
            n={5}
            question="During training the contrastive loss goes to zero. Is the model good?"
          >
            <p>
              Unknown, and the loss cannot tell you. The loss measures{" "}
              <M math="\overline{E(x^+)} - \overline{E(x^-)}" /> and the objective is
              explicitly trying to close that gap, so zero is the fixed point. It is
              reached both by a model that has learned the data and by a model that has
              become indifferent to everything. This is why section 5 reports sample
              grids, four energy histograms including two controls, and a
              nearest-neighbour check, instead of a loss curve.
            </p>
          </Check>

          <Check
            n={6}
            question="A chain produces clean, confident, self-consistent samples that all look alike. What should you suspect?"
          >
            <p>
              Slow mixing, or a sampler biased towards the modes, or both. A correct
              sampler produces <em>typical</em> samples, which in a multi-modal
              distribution means visiting different modes in proportion to their mass. Too
              little diversity usually means the noise is too small relative to{" "}
              <M math="\sqrt{\eta}" /> (sampling a cold version of the model) or the
              chains are too short to cross barriers. Neither shows up in the energy
              numbers, which is exactly why they are dangerous.
            </p>
          </Check>
        </div>
      </Section>

      <Section title="Running it yourself">
        <p>
          The code is in{" "}
          <Ref href="https://github.com/senghok510/portfilo/tree/main/scripts/ebm-lab">
            scripts/ebm-lab
          </Ref>
          : <code>data.py</code> (Hugging Face Datasets to tensors),{" "}
          <code>model.py</code> (the energy network, the Langevin sampler, the replay
          buffer and the loss) and <code>run.py</code>, which trains, evaluates and writes
          the JSON file plus the PNGs every figure in section 5 reads.
        </p>
        <Code>{`pip install "torch>=2.2" "datasets>=2.18" "numpy>=1.26" "pillow>=10"
python3 scripts/ebm-lab/run.py`}</Code>
        <p>
          The committed run: {config.nTrain.toLocaleString("en-GB")} MNIST images,{" "}
          {config.epochs} epochs, batch {config.batch},{" "}
          {config.params.toLocaleString("en-GB")} parameters, Adam at {config.lr},{" "}
          <M math="K = " />{config.langevin.steps} Langevin steps at{" "}
          <M math="\eta = " />{config.langevin.stepSize} with noise{" "}
          {config.langevin.noise}, a replay buffer of{" "}
          {config.buffer.toLocaleString("en-GB")} chains,{" "}
          {config.trainMinutes} minutes on {config.threads} CPU threads, seed{" "}
          {config.seed}.
        </p>
        <p>
          The browser figures need nothing: the one- and two-dimensional landscapes, the
          Langevin chains and the live contrastive-divergence trainer are all in{" "}
          <Ref href="https://github.com/senghok510/portfilo/tree/main/lib/ebm-lab">
            lib/ebm-lab
          </Ref>
          , in a few hundred lines of TypeScript with a seeded PRNG so every figure is
          identical on every visit.
        </p>
      </Section>

      <Section title="References">
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li>
            Hinton,{" "}
            <Ref href="https://doi.org/10.1162/089976602760128018">
              Training Products of Experts by Minimizing Contrastive Divergence
            </Ref>
            , <em>Neural Computation</em> 14(8):1771–1800, 2002. Where contrastive
            divergence comes from.
          </li>
          <li>
            Tieleman,{" "}
            <Ref href="https://doi.org/10.1145/1390156.1390290">
              Training Restricted Boltzmann Machines using Approximations to the
              Likelihood Gradient
            </Ref>
            , ICML 2008. Persistent CD — the replay buffer.
          </li>
          <li>
            LeCun, Chopra, Hadsell, Ranzato and Huang, <em>A Tutorial on Energy-Based
            Learning</em>, in <em>Predicting Structured Data</em>, MIT Press, 2006. The
            reference that named the field.
          </li>
          <li>
            Roberts and Tweedie,{" "}
            <Ref href="https://doi.org/10.2307/3318418">
              Exponential convergence of Langevin distributions and their discrete
              approximations
            </Ref>
            , <em>Bernoulli</em> 2(4):341–363, 1996. Discretisation bias, MALA, and the
            conditions for convergence.
          </li>
          <li>
            Welling and Teh, <em>Bayesian Learning via Stochastic Gradient Langevin
            Dynamics</em>, ICML 2011. The paper that brought Langevin dynamics into
            large-scale machine learning.
          </li>
          <li>
            Hyvärinen,{" "}
            <Ref href="https://www.jmlr.org/papers/v6/hyvarinen05a.html">
              Estimation of Non-Normalized Statistical Models by Score Matching
            </Ref>
            , <em>JMLR</em> 6:695–709, 2005. Training without sampling at all.
          </li>
          <li>
            Du and Mordatch,{" "}
            <Ref href="https://arxiv.org/abs/1903.08689">
              Implicit Generation and Generalization in Energy-Based Models
            </Ref>
            , 2019 (NeurIPS 2019). The modern recipe the MNIST model here follows: replay
            buffer, gradient clipping, L2 regularisation on the energies.
          </li>
          <li>
            Nijkamp, Hill, Zhu and Wu,{" "}
            <Ref href="https://arxiv.org/abs/1904.09770">
              Learning Non-Convergent Non-Persistent Short-Run MCMC Toward Energy-Based
              Model
            </Ref>
            , 2019. The clearest account of what short-run chains actually learn, and the
            source of this post&rsquo;s insistence that the model and the sampler are one
            object.
          </li>
          <li>
            Song and Ermon,{" "}
            <Ref href="https://arxiv.org/abs/1907.05600">
              Generative Modeling by Estimating Gradients of the Data Distribution
            </Ref>
            , 2019. Annealed Langevin dynamics across noise scales — the fix for slow
            mixing that became diffusion models.
          </li>
          <li>
            Song, Sohl-Dickstein, Kingma, Kumar, Ermon and Poole,{" "}
            <Ref href="https://arxiv.org/abs/2011.13456">
              Score-Based Generative Modeling through Stochastic Differential Equations
            </Ref>
            , 2021. The continuous-time view that unifies score matching, Langevin
            dynamics and diffusion.
          </li>
          <li>
            Grathwohl, Wang, Jacobsen, Duvenaud, Norouzi and Swersky,{" "}
            <Ref href="https://arxiv.org/abs/1912.03263">
              Your Classifier is Secretly an Energy Based Model and You Should Treat it
              Like One
            </Ref>
            , 2020.
          </li>
          <li>
            Song and Kingma,{" "}
            <Ref href="https://arxiv.org/abs/2101.03288">
              How to Train Your Energy-Based Models
            </Ref>
            , 2021. A survey of every training method mentioned here, and the best single
            next read.
          </li>
          <li>
            Lippe,{" "}
            <Ref href="https://uvadlc-notebooks.readthedocs.io/en/latest/tutorial_notebooks/tutorial8/Deep_Energy_Models.html">
              UvA Deep Learning Tutorial 8: Deep Energy-Based Generative Models
            </Ref>
            . The hyperparameters in section 5 — Swish, <M math="\eta = 10" />, noise
            0.005, gradient clipping at 0.03, <M math="\alpha = 0.1" /> — follow this
            tutorial&rsquo;s settings, which in turn follow Du and Mordatch.
          </li>
          <li>
            LeCun, Bottou, Bengio and Haffner,{" "}
            <Ref href="https://doi.org/10.1109/5.726791">
              Gradient-based learning applied to document recognition
            </Ref>
            , <em>Proceedings of the IEEE</em> 86(11):2278–2324, 1998. MNIST, used here
            via its{" "}
            <Ref href="https://huggingface.co/datasets/ylecun/mnist">
              Hugging Face dataset card
            </Ref>
            .
          </li>
          <li>
            Xiao, Rasul and Vollgraf,{" "}
            <Ref href="https://arxiv.org/abs/1708.07747">
              Fashion-MNIST: a Novel Image Dataset for Benchmarking Machine Learning
              Algorithms
            </Ref>
            , 2017. The <code>--dataset fashion</code> option, via its{" "}
            <Ref href="https://huggingface.co/datasets/zalando-datasets/fashion_mnist">
              dataset card
            </Ref>
            .
          </li>
        </ol>
        <p className="pt-2 text-sm text-stone-500">
          Every figure on this page was drawn for this post. There are no third-party
          images.
        </p>
      </Section>
    </article>
  );
}
