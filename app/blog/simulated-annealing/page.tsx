import type { Metadata } from "next";
import Link from "next/link";
import { Formula, M } from "@/components/formula";
import { AcceptanceRule } from "@/components/annealing/acceptance-rule";
import { ResultsFigure } from "@/components/annealing/results-figure";
import { ScheduleDiagram } from "@/components/annealing/schedule-diagram";
import { SearchRace } from "@/components/annealing/search-race";
import { SoftmaxTemperature } from "@/components/annealing/softmax-temperature";
import { TemperatureChain } from "@/components/annealing/temperature-chain";
import { TspAnnealer } from "@/components/annealing/tsp-annealer";
import { config, results } from "@/lib/annealing-lab/data";
import { formatDate, posts } from "@/lib/posts";

const post = posts.find((p) => p.slug === "simulated-annealing")!;

const { exact, budget, temperature, big, recorded, exactInstance } = results;
const hill = exact.hill;
const geo = exact.geometric;
const logSched = exact.log;
const fixed = exact.constant;
const restart = exact.restart;
const firstBudget = budget[0];
const lastBudget = budget[budget.length - 1];
const hottest = temperature[0];
const coldest = temperature[temperature.length - 1];

export const metadata: Metadata = {
  title: post.title,
  description: post.summary,
};

function Section({
  title,
  id,
  children,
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
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="underline decoration-stone-300 underline-offset-4 hover:decoration-stone-500"
    >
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
  title,
  children,
  kind = "Derivation",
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
  n,
  question,
  children,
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
        <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">{children}</div>
      </details>
    </div>
  );
}

/** An experiment to run against the committed code. */
function Exercise({
  n,
  title,
  children,
  hint,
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
  ["stuck", "1 · Why downhill is not enough"],
  ["metropolis", "2 · The Metropolis rule"],
  ["temperature", "3 · What the temperature is for"],
  ["annealing", "4 · Simulated annealing"],
  ["watch", "5 · Watching it run"],
  ["measured", "6 · Does it actually work?"],
  ["ai", "7 · Where this turns up in AI"],
  ["proofs", "8 · Proofs and deeper details"],
  ["review", "9 · Review"],
] as const;

const ruleCode = `def accept(delta, T, u):
    """The Metropolis acceptance rule.

    delta is E(new) - E(old). A move that lowers the energy is always
    taken. A move that raises it is taken with probability
    exp(-delta / T), compared against a uniform draw u.
    """
    if delta <= 0:
        return True
    if T <= 0:               # hill climbing is this rule at T = 0
        return False
    return u < np.exp(-delta / T)`;

const loopCode = `tour = rng.permutation(n)            # start anywhere
length = tour_length(d, tour)

for s in range(steps):
    T = temp_of(s / (steps - 1))     # the cooling schedule
    i, j = random_move(rng, n)       # propose: reverse tour[i..j]
    delta = two_opt_delta(d, tour, i, j)

    if accept(delta, T, rng.random()):
        tour = two_opt_apply(tour, i, j)
        length += delta              # O(1): four distances, not n`;

const deltaCode = `def two_opt_delta(d, tour, i, j):
    """Change in tour length from reversing tour[i:j+1]. O(1), not O(n).

    Edges (i-1, i) and (j, j+1) are removed; (i-1, j) and (i, j+1)
    are added. Everything else about the tour is unchanged, so the
    whole length never has to be recomputed.
    """
    n = len(tour)
    a, b = tour[i - 1], tour[i]
    c, e = tour[j], tour[(j + 1) % n]
    if a == c or b == e:
        return 0.0
    return d[a, c] + d[b, e] - d[a, b] - d[c, e]`;

const T0Code = `def auto_T0(d, target=0.5, samples=2000, seed=0):
    """Pick a starting temperature from the instance, not by taste.

    Sample random moves, take the mean energy increase of the uphill
    ones, and solve exp(-mean_uphill / T) = target for T, where target
    is the uphill acceptance rate you want at the start of the run.
    """
    ...
    mean_up = float(np.mean(ups)) if ups else 1.0
    return float(-mean_up / np.log(target))`;

const installCode = `# numpy is the only dependency
pip install "numpy>=1.26"

# ~4 minutes on one CPU core; writes lib/annealing-lab/results.json
python scripts/annealing-lab/run.py

# smaller and faster, for a first look
python scripts/annealing-lab/run.py --seeds 50 --big-seeds 5`;

export default function SimulatedAnnealingPost() {
  return (
    <article className="mx-auto w-full max-w-3xl px-6 py-12">
      <header>
        <p className="text-sm text-stone-500">
          {formatDate(post.date)} · {post.readingTime}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
          {post.title}
        </h1>
        <p className="mt-4 leading-relaxed text-stone-600">{post.summary}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-stone-200 px-2.5 py-0.5 text-stone-500"
            >
              {tag}
            </span>
          ))}
        </div>
      </header>

      <nav className="mt-8 rounded-xl border border-stone-200 bg-stone-50/60 px-5 py-4">
        <p className="text-[11px] font-semibold tracking-[0.12em] text-stone-400 uppercase">
          Contents
        </p>
        <ol className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {CONTENTS.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="text-stone-600 underline decoration-stone-300 underline-offset-4 hover:text-stone-900"
              >
                {label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* ------------------------------------------------------------- 1 */}

      <Section id="stuck" title="1 · Why downhill is not enough">
        <p>
          Here is a problem you can state in one sentence and not solve in a lifetime. You
          have {big.n} cities and you want the shortest route that visits each one and comes
          home. There are <M math={String.raw`({big.n}-1)!/2`} /> distinct tours, a number
          with eighty digits, so you are not going to look at all of them.
        </p>
        <p>
          The obvious thing to try is local search. Start with any tour. Make a small change
          — pick two edges, delete them, and reconnect the tour the other way round, which
          reverses the segment between them. If the new tour is shorter, keep it. If it is
          longer, throw it away. Repeat until no small change helps any more.
        </p>
        <p>
          This works, for a while, and then it stops. It stops at a <em>local minimum</em>:
          a tour that no single move can improve, which is not the shortest tour. The search
          is still running. It is still proposing moves. It simply cannot accept any of them
          — every direction is uphill, and uphill is forbidden. In the experiment later in
          this post, hill climbing on a {config.n}-city instance finds the true shortest tour
          in {(hill.hitRate * 100).toFixed(0)}% of runs, and giving it{" "}
          {Math.round(lastBudget.steps / firstBudget.steps)} times more compute changes that
          number from {(firstBudget.hill * 100).toFixed(0)}% to{" "}
          {(lastBudget.hill * 100).toFixed(0)}% and then nothing.
        </p>
        <p>
          The fix is almost offensively simple: <strong>sometimes accept a worse tour</strong>.
          Not at random, and not always — with a probability that depends on how much worse
          it is, and on a number you shrink as the search goes on. That is simulated
          annealing, and the rest of this post is about why that rule and not some other one,
          what the number you shrink actually means, and what it does when you measure it.
        </p>
        <Note title="Where the name comes from.">
          In metallurgy, annealing means heating a metal and cooling it slowly so its atoms
          settle into a low-energy crystal instead of freezing into a stressed, defective
          arrangement. Cool it too fast — quench it — and you lock in the defects.{" "}
          <Ref href="https://doi.org/10.1126/science.220.4598.671">
            Kirkpatrick, Gelatt and Vecchi (1983)
          </Ref>{" "}
          noticed that a simulation technique from statistical physics could be read as the
          same process applied to an optimisation problem, and{" "}
          <Ref href="https://doi.org/10.1007/BF00940812">Černý (1985)</Ref> arrived at the
          same idea independently, with the travelling salesman as the example. The metaphor
          is genuinely useful but it is still a metaphor; everything below stands on its own.
        </Note>
      </Section>

      {/* ------------------------------------------------------------- 2 */}

      <Section id="metropolis" title="2 · The Metropolis rule">
        <p>
          Let <M math="E(x)" /> be the thing you want to make small — tour length, scheduling
          cost, how badly a configuration violates your constraints. Call it the{" "}
          <em>energy</em> of the state <M math="x" />, borrowing the physics word because the
          physics is where the rule comes from.
        </p>
        <p>
          You are at <M math="x" />. You propose a nearby state <M math="x'" />, and it
          changes the energy by <M math="\Delta E = E(x') - E(x)" />. The rule is:
        </p>
        <Formula math={String.raw`P(\text{accept } x') = \min\!\left(1,\; e^{-\Delta E / T}\right)`} />
        <p>
          If the move improves things, <M math="\Delta E \le 0" />, the exponential is at
          least 1, the minimum is 1, and you always take it. If the move makes things worse,
          you take it anyway with probability <M math="e^{-\Delta E/T}" />: a little worse is
          usually accepted, a lot worse almost never, and the parameter <M math="T" /> — the{" "}
          <em>temperature</em> — sets where the boundary between those lies.
        </p>

        <AcceptanceRule />

        <p>
          That is the whole algorithm. In code it is seven lines, and hill climbing is the
          same seven lines with <M math="T = 0" />:
        </p>
        <Code>{ruleCode}</Code>

        <h3 className="pt-2 text-base font-medium text-stone-900">
          Why <em>that</em> rule?
        </h3>
        <p>
          You could invent a dozen rules that sometimes accept worse states. Accept uphill
          moves 10% of the time. Accept anything less than 5% worse. Why this particular
          exponential?
        </p>
        <p>
          Because it is the unique choice that makes the search converge to something you can
          name. Run the rule long enough at a fixed <M math="T" />, and the chain stops being
          a search at all and becomes a <em>sampler</em>: the fraction of time it spends in
          state <M math="x" /> settles down to
        </p>
        <Formula math={String.raw`p_T(x) \;=\; \frac{e^{-E(x)/T}}{Z_T}, \qquad Z_T = \sum_{x'} e^{-E(x')/T}`} />
        <p>
          the <strong>Boltzmann distribution</strong> at temperature <M math="T" />. This is
          not an approximation or a limit that holds under conditions; it is exactly what the
          chain does, and the reason is a symmetry built into the acceptance rule called
          detailed balance. The derivation is short and worth reading once:
        </p>

        <Derivation title="Why the Metropolis rule has the Boltzmann distribution as its stationary point">
          <p>
            Write <M math="q(x \to x')" /> for the probability of <em>proposing</em>{" "}
            <M math="x'" /> from <M math="x" />, and assume for now that proposals are
            symmetric, <M math="q(x \to x') = q(x' \to x)" />. Reversing a random segment of a
            tour has this property: the move that undoes it is the same move.
          </p>
          <p>
            The probability of actually moving from <M math="x" /> to a different state{" "}
            <M math="x'" /> is the probability of proposing it times the probability of
            accepting it:
          </p>
          <Formula math={String.raw`P(x \to x') = q(x \to x') \, \min\!\left(1, e^{-(E(x') - E(x))/T}\right)`} />
          <p>
            A chain is said to satisfy <em>detailed balance</em> with respect to a
            distribution <M math="p" /> if, for every pair of states,
          </p>
          <Formula math={String.raw`p(x)\, P(x \to x') \;=\; p(x')\, P(x' \to x)`} />
          <p>
            — in words, at equilibrium the traffic from <M math="x" /> to <M math="x'" /> is
            exactly balanced by the traffic back. Let us check it for{" "}
            <M math="p_T(x) \propto e^{-E(x)/T}" />. Take any pair and suppose without loss of
            generality that <M math="E(x') > E(x)" />, so the move up is the one that can be
            rejected. Then the acceptance probabilities are{" "}
            <M math="e^{-(E(x')-E(x))/T}" /> going up and <M math="1" /> coming down, and the
            two sides of detailed balance are
          </p>
          <Formula math={String.raw`\underbrace{\tfrac{1}{Z_T}e^{-E(x)/T} \cdot q \cdot e^{-(E(x')-E(x))/T}}_{x \to x'} \;=\; \tfrac{q}{Z_T}\,e^{-E(x')/T} \;=\; \underbrace{\tfrac{1}{Z_T}e^{-E(x')/T} \cdot q \cdot 1}_{x' \to x}`} />
          <p>
            They are equal. Notice what cancelled: the normaliser <M math="Z_T" /> appears on
            both sides and divides out, and so does the proposal probability{" "}
            <M math="q" />. <strong>This is the thing that makes the method usable.</strong>{" "}
            Computing <M math="Z_T" /> means summing over every tour, which is the
            intractable problem you started with — and you never need it, because the rule
            only ever sees the <em>ratio</em> of two probabilities, in which{" "}
            <M math="Z_T" /> cancels. The rule only needs <M math="\Delta E" />, and{" "}
            <M math="\Delta E" /> is four distance lookups.
          </p>
          <p>
            Detailed balance implies that <M math="p_T" /> is <em>stationary</em>: if the
            chain is distributed as <M math="p_T" />, one more step leaves it distributed as{" "}
            <M math="p_T" />. Summing both sides over <M math="x" /> gives exactly{" "}
            <M math="\sum_x p_T(x) P(x \to x') = p_T(x')" />. Whether the chain actually{" "}
            <em>reaches</em> <M math="p_T" /> from wherever it started is a separate question
            — it needs the chain to be able to get from anywhere to anywhere (irreducible)
            and to not cycle with a fixed period (aperiodic). Random 2-opt moves on tours
            satisfy both.
          </p>
        </Derivation>

        <p>
          The rule is due to{" "}
          <Ref href="https://doi.org/10.1063/1.1699114">
            Metropolis, Rosenbluth, Rosenbluth, Teller and Teller (1953)
          </Ref>
          , who were simulating equations of state for interacting molecules on the MANIAC
          computer at Los Alamos. It was a tool for physics for thirty years before anyone
          used it to optimise anything.
        </p>

        <Note title="Metropolis–Hastings, in one line.">
          The symmetry assumption above is a real restriction: many useful proposals are not
          symmetric. <Ref href="https://doi.org/10.1093/biomet/57.1.97">Hastings (1970)</Ref>{" "}
          removed it by multiplying the acceptance ratio by the ratio of proposal
          probabilities, giving{" "}
          <M math={String.raw`\min\left(1, \frac{p(x')q(x' \to x)}{p(x)q(x \to x')}\right)`} />
          . When the proposal is symmetric the extra factor is 1 and you are back to
          Metropolis. Almost everything called &ldquo;Metropolis&rdquo; in machine learning is
          really Metropolis–Hastings, because the proposals are usually something clever and
          asymmetric.
        </Note>
      </Section>

      {/* ------------------------------------------------------------- 3 */}

      <Section id="temperature" title="3 · What the temperature is for">
        <p>
          Now that we know a fixed temperature targets <M math="p_T(x) \propto e^{-E(x)/T}" />
          , we can ask what that distribution looks like, and the answer explains both why
          annealing works and why it fails.
        </p>
        <p>
          Divide the top and bottom by the best energy and the picture is clear. At large{" "}
          <M math="T" /> every exponent is near zero, every state has nearly the same
          probability, and the distribution is almost uniform — the chain ignores the energy
          and wanders. At small <M math="T" />, the ratio between two states,
        </p>
        <Formula math={String.raw`\frac{p_T(x_1)}{p_T(x_2)} = e^{-(E(x_1) - E(x_2))/T}`} />
        <p>
          blows up: a state even slightly lower in energy becomes overwhelmingly more likely.
          In the limit <M math="T \to 0" />, all the probability collapses onto the global
          minimum. <strong>That is the entire idea.</strong> &ldquo;Find the minimum of{" "}
          <M math="E" />&rdquo; and &ldquo;sample from <M math="p_T" /> at a very low{" "}
          <M math="T" />&rdquo; are the same request, and we know how to do the second one.
        </p>

        <TemperatureChain />

        <p>
          Except the figure also shows the catch, and it is not a small one. Drag the
          temperature down and two things happen at the same time. The black curve — the
          distribution you are aiming at — sharpens onto the answer, which is what you want.
          And the grey bars — where the chain actually went — stop matching it, which is not.
        </p>
        <p>
          At low temperature almost every uphill move is rejected, so the chain can no longer
          cross the ridges between basins. It is still targeting the right distribution; it
          just needs astronomically many moves to get there. Setting <M math="T" /> very low
          and waiting does not work: you have converted a search problem into a sampling
          problem that is exactly as hard.
        </p>
        <Note title="The honest statement of the trade-off.">
          High temperature: the target is uninformative but the chain mixes fast. Low
          temperature: the target is exactly what you want but the chain mixes too slowly to
          reach it. Neither fixed temperature is any good. Annealing is the observation that
          you do not have to pick one.
        </Note>
      </Section>

      {/* ------------------------------------------------------------- 4 */}

      <Section id="annealing" title="4 · Simulated annealing">
        <p>
          The algorithm is now a one-line addition to section 2: run the Metropolis rule, and
          lower <M math="T" /> as you go.
        </p>
        <Code>{loopCode}</Code>
        <p>
          Start hot, so the chain roams the whole space and finds the promising regions
          without getting attached to any of them. Finish cold, so it settles into the bottom
          of whichever basin it is in. The hope is that by the time it can no longer escape a
          basin, it is in the right one.
        </p>

        <SearchRace />

        <p>
          Three things have to be chosen, and they matter in roughly this order.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">The move set</h3>
        <p>
          This is the part people skip and should not. The temperature decides which proposed
          moves get accepted; the move set decides which moves exist at all. If your
          neighbourhood cannot reach the optimum in a reasonable number of steps, no
          temperature schedule will save you. For tours, 2-opt is the standard choice because
          the length change can be read off four distances rather than recomputed from
          scratch — and that matters, because the inner loop runs tens of thousands of times:
        </p>
        <Code>{deltaCode}</Code>
        <p>
          In Figure 3 you can see the move set competing with the temperature directly. Raise
          the proposal size and hill climbing improves too, because bigger jumps let even a
          greedy search hop between basins. The lesson is that &ldquo;annealing beats
          greedy&rdquo; is a statement about a <em>particular</em> neighbourhood, not a law.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">The cooling schedule</h3>
        <ScheduleDiagram />
        <p>
          Geometric cooling, <M math="T_k = T_0 \alpha^k" />, is the default and usually fine.
          Linear cooling spends most of the run hot and then drops through the useful
          temperature range too quickly. The logarithmic schedule is the interesting one,
          because it is the one with a theorem attached.
        </p>
        <p>
          <Ref href="https://doi.org/10.1109/TPAMI.1984.4767596">Geman and Geman (1984)</Ref>{" "}
          proved, in the course of work on image restoration, that a schedule cooling no
          faster than <M math="T_k \ge c / \log(1 + k)" /> makes the chain converge in
          probability to the set of global minima.{" "}
          <Ref href="https://doi.org/10.1287/moor.13.2.311">Hajek (1988)</Ref> sharpened this
          considerably: convergence holds exactly when <M math="c" /> is at least the depth of
          the deepest local minimum that is not global. Both results are true and both are
          nearly useless as advice, because to run the schedule you would need to know that
          depth — which requires understanding the landscape you are searching — and because
          logarithmic cooling is impossibly slow. Over the {recorded.steps.toLocaleString()}{" "}
          moves in Figure 4 it cools by about one order of magnitude.
        </p>
        <Note title="What to take from the convergence theorems.">
          Not a schedule. What they tell you is that the difficulty of the problem has a
          specific shape: it is the depth of the worst non-global basin, because that is the
          barrier the chain must be hot enough to climb. A problem with shallow local minima
          anneals easily at any sensible schedule; one with a deep trap next to the answer is
          hard no matter what you do.
        </Note>

        <h3 className="pt-2 text-base font-medium text-stone-900">The starting temperature</h3>
        <p>
          A good default is to derive it from the problem rather than guess. Sample random
          moves, look at how much the uphill ones cost, and pick <M math="T_0" /> so that a
          chosen fraction of them would be accepted at the start:
        </p>
        <Code>{T0Code}</Code>
        <p>
          The folklore says to start hot enough that most uphill moves are accepted. In the
          sweep below that advice turned out not to matter much, and where it did matter it
          pointed the other way: across a {(hottest.T0 / coldest.T0).toFixed(0)}-fold range of
          starting temperatures the hit rate ran from{" "}
          {(hottest.hitRate * 100).toFixed(0)}% to{" "}
          {(Math.max(...temperature.map((t) => t.hitRate)) * 100).toFixed(0)}%, and the
          hottest start was the worst of the six. Starting too hot wastes budget shuffling at
          random; this instance did not need much of that.
        </p>
      </Section>

      {/* ------------------------------------------------------------- 5 */}

      <Section id="watch" title="5 · Watching it run">
        <p>
          Here is the algorithm on a real instance, one move at a time, in your browser.
          Everything is computed live: there is no recorded animation.
        </p>

        <TspAnnealer />

        <p>
          The thing to watch is the grey line in the trace, which is the current tour. It
          does not descend steadily. It keeps jumping back up, and it does so most while the
          temperature is high — in twenty runs of the settings above, the current length rose
          at roughly a quarter of the sampled moments, in every single run. Each of those
          rises is an accepted uphill move. This is the algorithm working, not failing: they
          are what buys the escape from whichever local minimum the search first stumbles
          into. As the temperature falls the rises become rarer and then stop, and the grey
          line settles onto the blue one.
        </p>
        <p>
          In the recorded run that produced the numbers below,{" "}
          {(recorded.acceptedFraction * 100).toFixed(0)}% of all proposed moves were accepted
          over the whole run, and {(recorded.uphillFraction * 100).toFixed(0)}% of all
          proposals were uphill moves that were accepted anyway. That second number is the one
          hill climbing sets to zero by definition.
        </p>
      </Section>

      {/* ------------------------------------------------------------- 6 */}

      <Section id="measured" title="6 · Does it actually work?">
        <p>
          &ldquo;Annealing found a better tour than hill climbing&rdquo; is a weak claim if
          you have nothing to compare either against. So the experiment is built around
          instances small enough to solve <em>exactly</em>: for {config.n} cities, the optimal
          tour can be computed by dynamic programming over subsets (the Held–Karp
          algorithm,{" "}
          <M math="O(n^2 2^n)" />
          ), which is hopeless beyond about fifteen cities and perfectly fine here. That turns
          &ldquo;how good is it&rdquo; from a comparison between heuristics into a fact.
        </p>

        <ResultsFigure />

        <p>
          Three results are worth stating plainly.
        </p>
        <p>
          <strong>One: hill climbing does not get better with more compute.</strong> It goes
          from {(firstBudget.hill * 100).toFixed(0)}% to {(lastBudget.hill * 100).toFixed(0)}%
          over a {Math.round(lastBudget.steps / firstBudget.steps)}-fold increase in budget and
          then stops. Annealing, given the same moves, reaches{" "}
          {(lastBudget.geometric * 100).toFixed(0)}%. That flat line is the clearest picture of
          a local minimum I know of: the search has not crashed, it is still proposing
          thousands of moves a second, and not one of them can be accepted.
        </p>
        <p>
          <strong>Two: a fixed temperature is much worse than either.</strong> It found the
          optimum in {fixed.hits} of {fixed.runs} runs — far worse than plain hill climbing —
          and on the {big.n}-city instance its mean tour was{" "}
          +{big.methods.constant.excessMean.toFixed(0)}% above the best found. It explores
          beautifully and never commits to anything. Cooling is not a refinement of
          Metropolis; without it you do not have an optimiser at all.
        </p>
        <p>
          <strong>Three: restarts are a real competitor, until the problem gets bigger.</strong>{" "}
          Ten independent hill climbs from fresh random tours found the optimum{" "}
          {(restart.hitRate * 100).toFixed(0)}% of the time on the small instance, close behind
          annealing&rsquo;s {(geo.hitRate * 100).toFixed(0)}%. On the {big.n}-city instance the
          same idea <em>hurt</em>: restarts came in at +
          {big.methods.restart.excessMean.toFixed(1)}% versus +
          {big.methods.hill.excessMean.toFixed(1)}% for a single long hill climb, because
          splitting the budget ten ways leaves each run too short to get anywhere. Annealing
          does not have this problem because it never throws its progress away.
        </p>

        <Note title="Something I did not expect.">
          The logarithmic schedule — the impractically slow one — came first on both
          instances: {logSched.hits}/{logSched.runs} on the small one and +
          {big.methods.log.excessMean.toFixed(2)}% on the large one, against +
          {big.methods.geometric.excessMean.toFixed(2)}% for geometric. I would not read this
          as a vindication of the convergence theory. Over these budgets the logarithmic
          schedule barely cools, so what it is really doing is spending the whole run at a
          moderate temperature that happens to suit these instances, and it is not far outside
          the error bars on the small instance. It is a reminder that schedule choice is an
          empirical question on your problem, not a settled one.
        </Note>

        <h3 className="pt-2 text-base font-medium text-stone-900">What these numbers do not show</h3>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Three instances of one kind of problem.</strong> Uniform random points in
            a square is the easy case for the travelling salesman; clustered or structured
            instances behave differently.
          </li>
          <li>
            <strong>No claim about wall-clock competitiveness.</strong> A serious TSP solver
            uses Lin–Kernighan moves and branch-and-bound, and would beat everything here by a
            wide margin. The comparison is between temperature policies on a fixed move set,
            not between this and the state of the art.
          </li>
          <li>
            <strong>The error bars are the point of the error bars.</strong> They are Wilson
            95% intervals. Where two of them overlap — geometric and logarithmic on the small
            instance nearly do — the ordering is not evidence of anything.
          </li>
        </ul>

        <h3 className="pt-2 text-base font-medium text-stone-900">Running it yourself</h3>
        <p>
          The whole experiment is {config.instances} instances, {config.seeds} runs per method
          per instance, {config.steps.toLocaleString()} moves each, and it takes about{" "}
          {Math.round(config.runtimeSeconds / 60)} minutes on a single CPU core. The only
          dependency is numpy.
        </p>
        <Code>{installCode}</Code>
        <p className="text-sm text-stone-600">
          The code is in <code className="font-mono text-[13px]">scripts/annealing-lab/</code>:{" "}
          <code className="font-mono text-[13px]">tsp.py</code> (instances, moves, the exact
          solver), <code className="font-mono text-[13px]">anneal.py</code> (the acceptance
          rule and the schedules), and{" "}
          <code className="font-mono text-[13px]">run.py</code> (the experiments). Every number
          quoted in this post is read out of the{" "}
          <code className="font-mono text-[13px]">results.json</code> it writes, so if you
          re-run it with different settings the figures and the prose follow.
        </p>

        <div className="space-y-3 pt-2">
          <Exercise
            n={1}
            title="Break the move set instead of the temperature"
            hint={
              <>
                <p>
                  Not measured here, so treat this as a question rather than a prediction. The
                  reason to expect a large effect is that a swap changes four edges in a way
                  that is rarely an improvement, while a 2-opt reversal changes two and
                  directly un-crosses the tour, so the swap neighbourhood is both noisier and
                  less connected towards good tours.
                </p>
                <p>
                  You can get a cheap read on the same question without changing any code, by
                  moving the proposal-size slider in Figure 3: hill climbing improves there
                  too, because a bigger neighbourhood is doing some of the work the
                  temperature was doing.
                </p>
              </>
            }
          >
            <p>
              Replace the 2-opt move with a weaker one: swap the positions of two cities in the
              tour, leaving the rest of the order alone. Keep everything else identical and
              re-run the exact benchmark.
            </p>
            <p>
              Which matters more on this problem — the temperature schedule or the
              neighbourhood?
            </p>
          </Exercise>
          <Exercise
            n={2}
            title="Find the budget where restarts win"
            hint={
              <>
                <p>
                  Measured in this post: at {config.n} cities and{" "}
                  {config.steps.toLocaleString()} moves, ten restarts reach{" "}
                  {(restart.hitRate * 100).toFixed(0)}% against{" "}
                  {(hill.hitRate * 100).toFixed(0)}% for one long climb; at {big.n} cities and{" "}
                  {big.steps.toLocaleString()} moves, restarts are worse (+
                  {big.methods.restart.excessMean.toFixed(1)}% against +
                  {big.methods.hill.excessMean.toFixed(1)}%).
                </p>
                <p>
                  The crossover itself is not measured here. The quantity to think about is how
                  many moves one climb needs before it stops improving — the budget sweep in
                  Figure 6 shows hill climbing flattening at roughly{" "}
                  {budget[2].steps.toLocaleString()} moves for {config.n} cities — because
                  restarts only pay once each climb has that many moves to spare.
                </p>
              </>
            }
          >
            <p>
              Section 6 reports that ten restarts beat a single hill climb on {config.n} cities
              and lose on {big.n}. Sweep the number of restarts at both sizes and find where the
              crossover is.
            </p>
          </Exercise>
          <Exercise
            n={3}
            title="Reheat it"
            hint={
              <>
                <p>
                  Not measured here. Reheating is standard practice and the argument for it is
                  that it combines the two things that worked separately in section 6 — a
                  restart&rsquo;s fresh exploration and annealing&rsquo;s refusal to throw away
                  progress — but whether it beats plain geometric cooling is instance-dependent
                  and worth checking rather than assuming.
                </p>
                <p>
                  Compare at equal total moves, and report the distribution over seeds rather
                  than the best run, for the reason in question 5.
                </p>
              </>
            }
          >
            <p>
              Implement a schedule that cools geometrically, then jumps back up to{" "}
              <M math="T_0/2" /> halfway through and cools again. This is standard practice
              under the name <em>reheating</em> or <em>restarts in temperature</em>. Measure it
              against plain geometric cooling at the same total budget.
            </p>
          </Exercise>
        </div>
      </Section>

      {/* ------------------------------------------------------------- 7 */}

      <Section id="ai" title="7 · Where this turns up in AI">
        <p>
          Simulated annealing has a reputation as a classical-AI relic, a thing from the 1980s
          that modern machine learning left behind. That is half right. Nobody trains a neural
          network with it. But the Metropolis rule and the Boltzmann distribution it targets
          are load-bearing in several places in current practice, and in one of them the
          connection is not an analogy at all.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">
          The temperature in a language model is this temperature
        </h3>
        <p>
          When a language model picks the next token it produces a score — a logit —{" "}
          <M math="z_i" /> for every token in its vocabulary, and converts those into
          probabilities with a softmax at temperature <M math="T" />:
        </p>
        <Formula math={String.raw`p_i = \frac{e^{z_i/T}}{\sum_j e^{z_j/T}}`} />
        <p>
          Set <M math="E_i = -z_i" /> and that is <M math="p_i = e^{-E_i/T}/Z_T" />, the
          Boltzmann distribution, with <M math="Z_T" /> the partition function. It is the same
          formula, not a similar one. Greedy decoding — always take the highest-scoring token
          — is this distribution at <M math="T \to 0" />, which is exactly the sense in which
          hill climbing is the Metropolis rule at <M math="T = 0" />. Both collapse onto the
          single best option and lose the ability to consider anything else.
        </p>

        <SoftmaxTemperature />

        <p>
          This is why sampling temperature behaves the way it does, and why the failure modes
          at both ends are the ones you would predict from section 3. Too cold and generation
          is repetitive and degenerate — the well-documented tendency of
          low-temperature and greedy decoding to fall into loops, examined in{" "}
          <Ref href="https://arxiv.org/abs/1904.09751">
            Holtzman et al. (2020), &ldquo;The Curious Case of Neural Text Degeneration&rdquo;
          </Ref>
          , which proposed nucleus sampling partly in response. Too hot and the model&rsquo;s
          preferences stop mattering. The same formula, used with a temperature fitted on held-out
          data rather than chosen for style, is also the standard fix for overconfident
          classifiers —{" "}
          <Ref href="https://arxiv.org/abs/1706.04599">
            Guo et al. (2017)
          </Ref>{" "}
          call it temperature scaling.
        </p>
        <Note title="One thing the identity does not give you.">
          Decoding temperature controls a distribution over the <em>next token</em>, chosen
          left to right and never revisited. It is not a search over whole sentences, and
          lowering it does not find the most likely sentence — that is a different and much
          harder problem. The connection is that the per-token distribution is Boltzmann, not
          that decoding is annealing.
        </Note>

        <h3 className="pt-2 text-base font-medium text-stone-900">
          Metropolis–Hastings as a decoding algorithm
        </h3>
        <p>
          If you want to search over whole sentences, you can use the actual algorithm. The
          state is a sentence, the energy combines fluency under a language model with
          whatever constraints you want to impose, and the moves are edits.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <Ref href="https://arxiv.org/abs/1811.10996">
              CGMH (Miao et al., AAAI 2019)
            </Ref>{" "}
            generates sentences containing required keywords by running Metropolis–Hastings
            over word-level replace, insert and delete moves, with the stationary distribution
            built to encode the constraints. They apply it to keyword-to-sentence generation,
            unsupervised paraphrasing and error correction.
          </li>
          <li>
            <Ref href="https://arxiv.org/abs/2203.13299">
              Mix and Match (Mireshghallah et al., ACL 2022)
            </Ref>{" "}
            treats controllable generation as sampling from an energy-based model whose energy
            is a sum of scores from off-the-shelf black-box models — fluency, attribute
            classifier, faithfulness — and samples it with a Gibbs sampler plus a
            Metropolis–Hastings correction, proposing edits from a masked language model.
            Nothing is trained or fine-tuned.
          </li>
          <li>
            <Ref href="https://arxiv.org/abs/2202.11705">
              COLD decoding (Qin et al., NeurIPS 2022)
            </Ref>{" "}
            does the continuous-relaxation version: it defines an energy over soft token
            sequences and runs Langevin dynamics on it instead of discrete
            Metropolis–Hastings. If you have read{" "}
            <Link
              href="/blog/energy-based-models"
              className="underline decoration-stone-300 underline-offset-4 hover:decoration-stone-500"
            >
              the post on energy-based models
            </Link>
            , this is the same gradient-plus-noise sampler applied to text.
          </li>
        </ul>
        <p>
          The relationship to this post is direct: these methods use the Metropolis rule to
          sample, and where they want a single good output rather than a representative one,
          lowering the temperature is how they ask for it.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">Annealing the prompt</h3>
        <p>
          Prompt optimisation is a discrete search over text with an expensive, non-differentiable
          objective and a landscape full of local optima — close to the textbook setting for a
          metaheuristic.{" "}
          <Ref href="https://arxiv.org/abs/2311.08364">
            Plum (Pan et al., 2024)
          </Ref>{" "}
          frames prompt learning as exactly that and evaluates six classical metaheuristics,
          simulated annealing among them, noting that a temperature scheduler is needed to
          regulate the annealing speed.{" "}
          <Ref href="https://arxiv.org/abs/2503.13413">
            DLPO (Peng et al., Findings of EMNLP 2025)
          </Ref>{" "}
          goes further and anneals the prompt text itself, under the name Textual Simulated
          Annealing: training accuracy plays the role of energy, and worse prompts are accepted
          with a probability that decays over the run, for the usual reason — to escape local
          optima.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">
          Annealing to compute something you cannot otherwise compute
        </h3>
        <p>
          A different use of the same ladder of temperatures:{" "}
          <Ref href="https://arxiv.org/abs/physics/9803008">
            annealed importance sampling (Neal, 2001)
          </Ref>{" "}
          interpolates between a distribution you can sample easily and the one you care
          about, running short Markov chains at each intermediate temperature and accumulating
          importance weights. It is one of the standard ways of estimating a partition
          function — the normaliser <M math="Z" /> that cancels out of the Metropolis rule but
          very much does not cancel when you want a likelihood. If you have wondered how
          anyone evaluates an energy-based model, this is usually how.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">The historical link</h3>
        <p>
          The connection is older than any of this. The Boltzmann machine of{" "}
          <Ref href="https://doi.org/10.1207/s15516709cog0901_7">
            Ackley, Hinton and Sejnowski (1985)
          </Ref>{" "}
          is a neural network whose units are updated by exactly this rule, whose equilibrium
          distribution is Boltzmann by construction, and which the authors ran with simulated
          annealing to reach low-energy configurations. The modern descendant of that line is
          the energy-based model, and the modern sampler of choice is Langevin dynamics rather
          than Metropolis — the gradient tells you which way to step, so you do not have to
          guess and check. Discrete spaces, where there is no gradient to follow, are still
          Metropolis country; see{" "}
          <Ref href="https://arxiv.org/abs/2102.04509">
            Grathwohl et al. (2021)
          </Ref>{" "}
          for a modern treatment that uses gradients to build better discrete proposals.
        </p>

        <Note title="A name collision worth knowing about.">
          &ldquo;Cosine annealing&rdquo; and the learning-rate schedules in{" "}
          <Ref href="https://arxiv.org/abs/1608.03983">SGDR (Loshchilov and Hutter, 2017)</Ref>{" "}
          borrow the word and nothing else. There is no acceptance test, no Boltzmann
          distribution and no stationary distribution being targeted — it is a decaying step
          size. The same caution applies to the temperature annealed in{" "}
          <Ref href="https://arxiv.org/abs/1611.01144">Gumbel-softmax</Ref>, which is a
          relaxation parameter controlling how close a continuous sample is to a discrete one.
          Both are reasonable uses of the metaphor; neither is simulated annealing.
        </Note>
      </Section>

      {/* ------------------------------------------------------------- 8 */}

      <Section id="proofs" title="8 · Proofs and deeper details">
        <p>
          Notation, for everything below: <M math="x" /> is a state in a finite space{" "}
          <M math="\mathcal{X}" />, <M math="E : \mathcal{X} \to \mathbb{R}" /> is the energy,{" "}
          <M math="T > 0" /> the temperature, <M math="q(x \to x')" /> the proposal
          distribution, and{" "}
          <M math={String.raw`p_T(x) = e^{-E(x)/T}/Z_T`} /> the Boltzmann distribution.
        </p>

        <Derivation title="Why the Boltzmann distribution, and not some other function of energy">
          <p>
            Suppose all you know about a system is the average energy{" "}
            <M math={String.raw`\langle E \rangle`} />. Which distribution should you assume?
            The maximum-entropy answer is: the one that commits to nothing else. Maximise{" "}
            <M math={String.raw`H(p) = -\sum_x p(x)\log p(x)`} /> subject to{" "}
            <M math={String.raw`\sum_x p(x) = 1`} /> and{" "}
            <M math={String.raw`\sum_x p(x) E(x) = \langle E \rangle`} />.
          </p>
          <p>With multipliers <M math="\lambda" /> and <M math="\beta" />, the Lagrangian is</p>
          <Formula math={String.raw`\mathcal{L} = -\sum_x p(x)\log p(x) - \lambda\Big(\sum_x p(x) - 1\Big) - \beta\Big(\sum_x p(x)E(x) - \langle E\rangle\Big)`} />
          <p>
            Differentiating with respect to a single <M math="p(x)" /> and setting it to zero
            gives <M math={String.raw`-\log p(x) - 1 - \lambda - \beta E(x) = 0`} />, so{" "}
            <M math={String.raw`p(x) \propto e^{-\beta E(x)}`} />. Normalising fixes{" "}
            <M math="\lambda" />, and writing <M math={String.raw`\beta = 1/T`} /> gives the
            Boltzmann form. The exponential is not a modelling choice; it is what you get when
            you assume nothing beyond the mean energy.
          </p>
          <p>
            One consequence worth internalising: adding a constant to every energy changes
            nothing. <M math={String.raw`E \to E + c`} /> multiplies numerator and denominator
            by <M math={String.raw`e^{-c/T}`} />. Only energy <em>differences</em> are
            meaningful, which is why the whole algorithm runs on <M math="\Delta E" />.
          </p>
        </Derivation>

        <Derivation title="The acceptance rule is not unique — but it is the best of its family">
          <p>
            Detailed balance requires only that the acceptance function{" "}
            <M math="A(\Delta)" /> satisfies{" "}
            <M math={String.raw`A(\Delta)/A(-\Delta) = e^{-\Delta/T}`} />. The Metropolis
            choice <M math={String.raw`A(\Delta) = \min(1, e^{-\Delta/T})`} /> satisfies it,
            but so does the <em>Barker</em> or heat-bath choice
          </p>
          <Formula math={String.raw`A_{\text{Barker}}(\Delta) = \frac{e^{-\Delta/T}}{1 + e^{-\Delta/T}}`} />
          <p>
            and so does an infinite family of others. Among all of them, Metropolis maximises
            the acceptance probability pointwise, and{" "}
            <Ref href="https://doi.org/10.1093/biomet/60.3.607">Peskun (1973)</Ref> showed that
            this makes it optimal in the sense of minimising the asymptotic variance of
            estimates from the chain. Accepting more means moving more means mixing faster.
          </p>
          <p>
            Checking that Barker satisfies the condition is one line:{" "}
            <M math={String.raw`A(\Delta)/A(-\Delta) = \frac{e^{-\Delta/T}}{1+e^{-\Delta/T}} \cdot \frac{1+e^{\Delta/T}}{e^{\Delta/T}} = e^{-\Delta/T}`} />
            , using <M math={String.raw`1 + e^{\Delta/T} = e^{\Delta/T}(1 + e^{-\Delta/T})`} />.
          </p>
        </Derivation>

        <Derivation title="What the convergence theorems actually say" kind="Theory">
          <p>
            Annealing makes the chain <em>inhomogeneous</em>: the transition kernel changes
            with <M math="k" /> because <M math="T_k" /> does. Stationarity arguments no longer
            apply directly — at no point is the chain at equilibrium with the current
            temperature, which is precisely why cooling too fast fails.
          </p>
          <p>
            <Ref href="https://doi.org/10.1109/TPAMI.1984.4767596">Geman and Geman (1984)</Ref>{" "}
            showed that if <M math={String.raw`T_k \ge c/\log(1+k)`} /> for a large enough
            constant <M math="c" />, the distribution of the state converges to the uniform
            distribution over global minima.{" "}
            <Ref href="https://doi.org/10.1287/moor.13.2.311">Hajek (1988)</Ref> gave the exact
            condition: writing <M math="d^*" /> for the depth of the deepest local minimum that
            is not a global minimum — the smallest energy you must climb to escape it —
            convergence holds if and only if{" "}
            <M math={String.raw`\sum_k e^{-d^*/T_k} = \infty`} />, which for the logarithmic
            family means <M math={String.raw`c \ge d^*`} />.
          </p>
          <p>
            Two things follow. First, the quantity governing difficulty is a property of the
            landscape, not of the algorithm. Second, the guarantee is asymptotic: it says the
            chain gets there eventually, and eventually can be longer than enumerating the
            state space. In practice everyone uses geometric cooling, which has no such
            guarantee, and checks the answer empirically — which is what section 6 does.
          </p>
        </Derivation>

        <Derivation title="Why best-so-far and final-state can disagree">
          <p>
            Implementations almost always keep the best state ever visited, separately from
            the current state. That bookkeeping is free and strictly helps, but it makes
            benchmarks easy to misread, which is why Figure 3 reports both numbers.
          </p>
          <p>
            A chain at a high fixed temperature has a stationary distribution close to uniform.
            Over <M math="K" /> steps it will visit a wide swathe of the space, so on a small
            problem the chance that it passes <em>through</em> the global minimum at some point
            is high — and &ldquo;best so far&rdquo; records it. But its final state is a draw
            from that near-uniform distribution, so it is almost certainly somewhere else.
          </p>
          <p>
            On a problem whose state space is too large to stumble across the optimum — like
            the {big.n}-city instance, where a fixed temperature came in{" "}
            +{big.methods.constant.excessMean.toFixed(0)}% above the best tour found — the two
            numbers agree again, and agree that it is bad. The gap between them on small
            problems is a measurement artefact, not a property of the method.
          </p>
        </Derivation>

        <Derivation title="Annealing versus sampling: the same machinery, opposite goals">
          <p>
            It is worth being precise about something section 3 glosses. Simulated annealing is{" "}
            <em>not</em> a correct sampler, and is not trying to be. A correct MCMC sampler at
            temperature <M math="T" /> gives you states distributed as <M math="p_T" />; an
            annealing run gives you one state, from a chain that was never at equilibrium with
            any single temperature, and whose distribution has no clean closed form.
          </p>
          <p>
            The two uses pull in opposite directions. For sampling, you want the chain to keep
            moving and to forget where it started. For optimisation, you want it to stop
            moving, in the right place. The Metropolis rule serves both because the temperature
            interpolates between them: it is a sampler at every fixed <M math="T" />, and an
            optimiser in the limit as <M math="T" /> goes to zero. Annealing is a schedule
            through that family, not a point in it.
          </p>
        </Derivation>
      </Section>

      {/* ------------------------------------------------------------- 9 */}

      <Section id="review" title="9 · Review">
        <p>
          Hill climbing fails for one reason: it cannot accept a worse state, so it stops at
          the first local minimum. The Metropolis rule fixes this by accepting worse states
          with probability <M math={String.raw`e^{-\Delta E/T}`} /> — the unique form that
          makes the chain settle into the Boltzmann distribution{" "}
          <M math={String.raw`p_T(x) \propto e^{-E(x)/T}`} />, and one that never requires the
          intractable normaliser because it cancels. That distribution concentrates on the
          global minimum as <M math="T \to 0" />, but the chain also stops mixing there, so no
          single temperature works. Simulated annealing runs the rule while lowering{" "}
          <M math="T" />: hot enough to explore at the start, cold enough to commit at the end.
        </p>
        <p>
          Measured against tours proved optimal, that took hill climbing&rsquo;s{" "}
          {(hill.hitRate * 100).toFixed(0)}% to {(geo.hitRate * 100).toFixed(0)}%, and — more
          tellingly — turned a method that cannot use extra compute into one that can.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">Glossary</h3>
        <dl className="space-y-3">
          <Term word="Energy">
            The quantity you want to minimise, written <M math="E(x)" />. Nothing physical is
            implied; it is tour length, cost, or negative log-probability.
          </Term>
          <Term word="Boltzmann distribution">
            <M math={String.raw`p_T(x) = e^{-E(x)/T}/Z_T`} />. The distribution a Metropolis
            chain at fixed <M math="T" /> converges to. Concentrates on minima as{" "}
            <M math="T \to 0" />, becomes uniform as <M math="T \to \infty" />.
          </Term>
          <Term word="Partition function">
            The normaliser <M math={String.raw`Z_T = \sum_x e^{-E(x)/T}`} />. A sum over the
            entire state space, so almost never computable — and never needed, because it
            cancels in every ratio the algorithm forms.
          </Term>
          <Term word="Metropolis rule">
            Accept a proposed move with probability{" "}
            <M math={String.raw`\min(1, e^{-\Delta E/T})`} />. Always accept improvements.
          </Term>
          <Term word="Metropolis–Hastings">
            The generalisation to asymmetric proposals: multiply the ratio by{" "}
            <M math="q(x' \to x)/q(x \to x')" />. Reduces to Metropolis when proposals are
            symmetric.
          </Term>
          <Term word="Detailed balance">
            <M math={String.raw`p(x)P(x \to x') = p(x')P(x' \to x)`} />. A sufficient condition
            for <M math="p" /> to be stationary, and the property the acceptance rule is built
            to satisfy.
          </Term>
          <Term word="Cooling schedule">
            The function giving <M math="T" /> at each step. Geometric in practice,
            logarithmic in the theorems.
          </Term>
          <Term word="Move set / neighbourhood">
            Which states count as one step from the current one. Decides what is reachable at
            all, and matters at least as much as the schedule.
          </Term>
          <Term word="2-opt">
            For tours: remove two edges and reconnect the other way, reversing a segment. Its
            length change costs four lookups rather than a full recomputation.
          </Term>
          <Term word="Quenching">
            Cooling so fast that the chain freezes before it has explored. The failure mode
            annealing exists to avoid, and what hill climbing is in the limit.
          </Term>
        </dl>

        <h3 className="pt-2 text-base font-medium text-stone-900">Check yourself</h3>
        <div className="space-y-3">
          <Check
            n={1}
            question={
              <>
                The Metropolis rule needs <M math="p_T(x')/p_T(x)" />, and{" "}
                <M math="p_T" /> contains a sum over every state. Why is the algorithm
                nonetheless cheap to run?
              </>
            }
          >
            <p>
              Because the sum cancels. <M math={String.raw`p_T(x')/p_T(x) = e^{-(E(x')-E(x))/T}`} />{" "}
              — the <M math="Z_T" /> in each appears once on top and once on the bottom. The
              rule only ever sees <M math="\Delta E" />, which for a 2-opt move on a tour is
              four distance lookups regardless of how many cities there are.
            </p>
            <p>
              This is the single most important practical fact about the method, and it is why
              the same rule works for energy-based models, where the normaliser is just as
              unavailable.
            </p>
          </Check>
          <Check
            n={2}
            question={
              <>
                If low temperature is what you want, why not just set <M math="T" /> very small
                from the start and run for a long time?
              </>
            }
          >
            <p>
              Because the chain would be correct and useless. At small <M math="T" /> the
              Boltzmann distribution <em>is</em> concentrated on the global minimum, so the
              chain is targeting the right thing. But almost every uphill move is rejected, so
              it cannot cross between basins, and the time it needs to reach that distribution
              grows exponentially in the barrier heights. You have swapped a hard optimisation
              problem for an equally hard sampling problem. Figure 2 shows the two effects
              happening at once: as <M math="T" /> falls, the target sharpens onto the answer
              and the chain&rsquo;s histogram stops matching the target.
            </p>
          </Check>
          <Check
            n={3}
            question={
              <>
                A colleague reports that their fixed-temperature Metropolis search &ldquo;found
                the optimum&rdquo; on a small benchmark. Why should you be suspicious, and what
                would you ask for?
              </>
            }
          >
            <p>
              Because &ldquo;found&rdquo; almost certainly means <em>best state ever
              visited</em>, and a hot chain on a small problem visits a large fraction of the
              space — so it passes through the optimum without ever settling there. Ask what
              its <em>final</em> state was. In Figure 3 you can watch those two numbers come
              apart on exactly this kind of chain.
            </p>
            <p>
              In the measured experiment, a fixed temperature ended on the optimal tour in{" "}
              {fixed.hits} of {fixed.runs} runs — worse than plain hill climbing — and on the{" "}
              {big.n}-city instance, where the space is far too large to stumble across the
              answer, it was +{big.methods.constant.excessMean.toFixed(0)}% above the best tour
              found.
            </p>
          </Check>
          <Check
            n={4}
            question={
              <>
                In what precise sense is greedy decoding from a language model the same
                operation as hill climbing?
              </>
            }
          >
            <p>
              Both are the <M math="T \to 0" /> limit of a Boltzmann distribution. A language
              model&rsquo;s softmax over logits, <M math={String.raw`p_i \propto e^{z_i/T}`} />,
              is the Boltzmann distribution with <M math="E_i = -z_i" />; at{" "}
              <M math="T \to 0" /> all its mass sits on the single highest-scoring token, which
              is greedy decoding. The Metropolis rule at <M math="T = 0" /> accepts only
              improvements, which is hill climbing. The shared consequence is the shared
              failure mode: no ability to take a locally worse option, and so no ability to
              reach anything that requires one.
            </p>
            <p>
              The sense in which they are <em>not</em> the same: decoding chooses tokens left to
              right and never revisits them, so it is not a search over whole sentences.
              Methods like CGMH and Mix and Match are what you get when you make it one.
            </p>
          </Check>
          <Check
            n={5}
            question={
              <>
                You run annealing twice with identical settings and get different answers. Is
                something wrong?
              </>
            }
          >
            <p>
              No — it is a randomised algorithm, and the variation is the thing worth measuring.
              A single run tells you very little. That is why every number in section 6 is over{" "}
              {hill.runs} runs with Wilson intervals attached, and why the worst annealed run in
              that benchmark was still +{geo.worstGap.toFixed(1)}% above optimal even though the
              median run was exactly on it. If you need one answer, the standard practice is to
              run several times and keep the best, which is a use of parallelism rather than a
              change to the algorithm.
            </p>
          </Check>
        </div>

        <h3 className="pt-2 text-base font-medium text-stone-900">Where to go next</h3>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>
            <Ref href="https://doi.org/10.1063/1.1699114">
              Metropolis, Rosenbluth, Rosenbluth, Teller &amp; Teller (1953)
            </Ref>
            , &ldquo;Equation of State Calculations by Fast Computing Machines&rdquo;,{" "}
            <em>J. Chem. Phys.</em> 21(6), 1087. The original rule.
          </li>
          <li>
            <Ref href="https://doi.org/10.1093/biomet/57.1.97">Hastings (1970)</Ref>,
            &ldquo;Monte Carlo sampling methods using Markov chains and their
            applications&rdquo;, <em>Biometrika</em> 57(1), 97. The generalisation to
            asymmetric proposals.
          </li>
          <li>
            <Ref href="https://doi.org/10.1126/science.220.4598.671">
              Kirkpatrick, Gelatt &amp; Vecchi (1983)
            </Ref>
            , &ldquo;Optimization by Simulated Annealing&rdquo;, <em>Science</em> 220(4598),
            671, and{" "}
            <Ref href="https://doi.org/10.1007/BF00940812">Černý (1985)</Ref>,{" "}
            <em>J. Optim. Theory Appl.</em> 45, 41. The two independent inventions.
          </li>
          <li>
            <Ref href="https://doi.org/10.1109/TPAMI.1984.4767596">
              Geman &amp; Geman (1984)
            </Ref>
            , <em>IEEE TPAMI</em> 6(6), 721, and{" "}
            <Ref href="https://doi.org/10.1287/moor.13.2.311">Hajek (1988)</Ref>,{" "}
            <em>Math. of OR</em> 13(2), 311. The convergence theory.
          </li>
          <li>
            <Ref href="https://doi.org/10.1207/s15516709cog0901_7">
              Ackley, Hinton &amp; Sejnowski (1985)
            </Ref>
            , &ldquo;A Learning Algorithm for Boltzmann Machines&rdquo;,{" "}
            <em>Cognitive Science</em> 9(1), 147. Where this met neural networks.
          </li>
          <li>
            <Ref href="https://arxiv.org/abs/physics/9803008">Neal (2001)</Ref>,
            &ldquo;Annealed Importance Sampling&rdquo;, <em>Statistics and Computing</em> 11,
            125. Annealing used to estimate partition functions.
          </li>
          <li>
            <Ref href="https://arxiv.org/abs/1811.10996">Miao et al. (2019)</Ref>, CGMH, and{" "}
            <Ref href="https://arxiv.org/abs/2203.13299">Mireshghallah et al. (2022)</Ref>, Mix
            and Match. Metropolis–Hastings over sentences.
          </li>
          <li>
            <Ref href="https://arxiv.org/abs/2202.11705">Qin et al. (2022)</Ref>, COLD
            decoding, and{" "}
            <Ref href="https://arxiv.org/abs/2102.04509">Grathwohl et al. (2021)</Ref>,
            &ldquo;Oops I Took A Gradient&rdquo;. Gradient-based samplers for text and for
            discrete distributions.
          </li>
          <li>
            <Ref href="https://arxiv.org/abs/2311.08364">Pan et al. (2024)</Ref>, Plum, and{" "}
            <Ref href="https://arxiv.org/abs/2503.13413">Peng et al. (2025)</Ref>, DLPO.
            Metaheuristics, including annealing, applied to prompt optimisation.
          </li>
          <li>
            <Ref href="https://arxiv.org/abs/1904.09751">Holtzman et al. (2020)</Ref>, &ldquo;The
            Curious Case of Neural Text Degeneration&rdquo;, and{" "}
            <Ref href="https://arxiv.org/abs/1706.04599">Guo et al. (2017)</Ref>, &ldquo;On
            Calibration of Modern Neural Networks&rdquo;. Two things the decoding temperature
            does.
          </li>
          <li>
            On this site:{" "}
            <Link
              href="/blog/energy-based-models"
              className="underline decoration-stone-300 underline-offset-4 hover:decoration-stone-500"
            >
              Energy-Based Models and Langevin Dynamics
            </Link>{" "}
            — the same Boltzmann distribution, sampled with gradients instead of guesses, and
            the partition function problem in full.
          </li>
        </ul>

        <p className="pt-2 text-sm text-stone-500">
          The experiment in section 6 is {config.instances} instances of {config.n} cities
          solved exactly plus one of {big.n} solved approximately,{" "}
          {config.seeds} runs per method per instance,{" "}
          {Math.round(config.runtimeSeconds / 60)} minutes on one CPU core. Code in{" "}
          <code className="font-mono text-[13px]">scripts/annealing-lab/</code>; the optimal
          tour for the instance drawn in Figure 5 has length{" "}
          {exactInstance.optimalLength.toFixed(4)}.
        </p>
      </Section>

      <footer className="mt-12 border-t border-stone-200 pt-6">
        <Link
          href="/blog"
          className="text-sm text-stone-600 underline decoration-stone-300 underline-offset-4 hover:text-stone-900"
        >
          ← All posts
        </Link>
      </footer>
    </article>
  );
}
