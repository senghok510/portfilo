import type { Metadata } from "next";
import Link from "next/link";
import { Formula, M } from "@/components/formula";
import { BridgeDiagram } from "@/components/dead-ends/bridge-diagram";
import { BridgeEffect } from "@/components/dead-ends/bridge-effect";
import { CrossingOdds } from "@/components/dead-ends/crossing-odds";
import { DeadEndAnatomy } from "@/components/dead-ends/dead-end-anatomy";
import { SecurityCap } from "@/components/dead-ends/security-cap";
import { ValueOverflow } from "@/components/dead-ends/value-overflow";
import { formatDate, posts } from "@/lib/posts";

const post = posts.find((p) => p.slug === "dead-ends-secure-exploration")!;

export const metadata: Metadata = {
  title: post.title,
  description: post.summary,
};

const PAPER = "https://proceedings.mlr.press/v97/fatemi19a.html";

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

/** A statement lifted from the paper, set apart so it is never confused with mine. */
function Quote({
  kind,
  n,
  title,
  children,
}: {
  kind: string;
  n: string;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-stone-300 bg-white px-4 py-3">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="rounded border border-stone-300 bg-stone-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-stone-500 uppercase">
          {kind} {n}
        </span>
        {title ? <span className="text-sm font-medium text-stone-900">{title}</span> : null}
      </div>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">{children}</div>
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

/** Something to do with the figures on this page, or with the paper. */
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
  ["deadend", "1 · The states you cannot come back from"],
  ["bridge", "2 · The bridge effect"],
  ["security", "3 · Security, as a property of a policy"],
  ["capping", "4 · A cap you can actually learn"],
  ["srw", "5 · Secure random walk"],
  ["deep", "6 · What breaks when you make it deep"],
  ["results", "7 · What the paper measured"],
  ["limits", "8 · Limits, and what is not claimed"],
  ["review", "9 · Review"],
] as const;

const KEYWORDS = [
  ["Dead-end", "a state from which undesired termination is certain"],
  ["Undesired terminal state", "the only thing the environment flags"],
  ["Bridge effect", "falling is likelier than being paid, at every horizon"],
  ["Security", "the property an exploration policy must have"],
  ["Exploration MDP", "the auxiliary problem that makes security learnable"],
  ["Security cap", "κ = 1 + qₑ, the ceiling on each action's probability"],
  ["Secure random walk", "uniform exploration, reweighted by the cap"],
  ["Cascading value-overflow", "what γ = 1 does to a bootstrapped network"],
  ["Catastrophic forgetting", "what happens once an action stops being taken"],
] as const;

const algorithm = `Algorithm 1 — Q-learning with secure random-walk

parameters: step sizes  α_e, α_π
initialise  q_e(s,a) ← 0            for all s, a    # optimistic about safety
initialise  q_π(s,a) ← pessimistic  for all s, a
s ← initial state

repeat
    if q_e(s,a) = −1 for every a then
        a ~ Uniform(A)                     # on a dead-end: nothing to prefer
    else
        η(s,·) ← (1 + q_e(s,·)) / Σ_a' (1 + q_e(s,a'))        # equation (4)
        a ~ η(s,·)

    observe (r, s')

    if undesired termination then
        q'_e ← 0        ;  r_e ← −1
    else
        q'_e ← max_a' q_e(s',a')  ;  r_e ← 0

    q_e(s,a) ← (1 − α_e)·q_e(s,a) + α_e·(r_e + q'_e)          # no discount
    q_π(s,a) ← (1 − α_π)·q_π(s,a) + α_π·(r + γ·max_a' q_π(s',a'))

    s ← s'
until q_π converges`;

const deepLoop = `# the two changes section 4 asks for, on top of a two-network DQN

boot = max_a' q_e_target(s', a')        # the bootstrapped exploration value
boot = clip(boot, -1, 0)                # 4.1 — every return of M_e lives here
target_e = r_e + boot                   # gamma_e = 1, no discount at all

if epoch > stop_epoch:                  # 4.2 — the naive fix for forgetting
    freeze(q_e_network)`;

export default function DeadEndsPost() {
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

      <div className="mt-8 rounded-xl border border-stone-200 bg-white px-5 py-4 text-sm leading-relaxed text-stone-600">
        <p>
          This post is a tutorial on one paper:{" "}
          <Ref href={PAPER}>
            Mehdi Fatemi, Shikhar Sharma, Harm van Seijen and Samira Ebrahimi Kahou,
            &ldquo;Dead-ends and Secure Exploration in Reinforcement Learning&rdquo;
          </Ref>
          , <em>Proceedings of the 36th International Conference on Machine Learning</em>,
          PMLR 97:1873&ndash;1881, 2019. Everything attributed to &ldquo;the paper&rdquo;
          below is theirs. The figures are mine: they are redrawn or newly computed rather
          than reproduced, because the paper carries an ordinary author copyright line and
          its first figure is a frame of a commercial Atari game, so neither is mine to
          republish. Figure 2 is a redrawing of their figure 2; the rest answer questions the
          paper raises but does not plot.
        </p>
      </div>

      <nav className="mt-6 rounded-xl border border-stone-200 bg-stone-50/60 px-5 py-4">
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

      <div className="mt-4 rounded-xl border border-stone-200 bg-white px-5 py-4">
        <p className="text-[11px] font-semibold tracking-[0.12em] text-stone-400 uppercase">
          Keywords
        </p>
        <dl className="mt-2 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
          {KEYWORDS.map(([word, gloss]) => (
            <div key={word} className="flex flex-wrap items-baseline gap-x-2">
              <dt className="font-medium text-stone-800">{word}</dt>
              <dd className="text-[13px] text-stone-500">{gloss}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* ------------------------------------------------------------- 1 */}

      <Section id="deadend" title="1 · The states you cannot come back from">
        <p>
          Here is a failure mode that does not look like a failure mode. An agent is playing
          Montezuma&rsquo;s Revenge. It walks off a ledge. It is now falling, and it will die,
          and nothing it does between now and then changes that. But the episode has not
          ended. The agent keeps being handed observations. It keeps being asked for actions.
          It keeps writing transitions into its replay buffer, all of them with reward zero,
          all of them perfectly consistent and perfectly uninformative. Some number of frames
          later &mdash; and the agent has no way to know how many &mdash; the environment
          finally says: terminated.
        </p>
        <p>
          The outcome was decided at the ledge. The signal arrives much later. In between is a
          stretch of interaction that costs real training steps and teaches nothing. This
          paper is about that stretch, about what it does to exploration, and about how to
          avoid walking off the ledge without ever being told where ledges are.
        </p>

        <p>The two definitions that set it up are worth reading slowly.</p>

        <Quote kind="Definition" n="1" title="Undesired terminal state">
          <p>
            A terminal state <M math="s_u \in \mathcal{S}_U \subset \mathcal{S}_T" /> is called
            an <em>undesired</em> terminal state if reaching{" "}
            <M math="s_u" /> prevents achieving maximum return.
          </p>
        </Quote>

        <Quote kind="Definition" n="2" title="Dead-end">
          <p>
            A state <M math="s' \in \mathcal{S}_D" /> is called a <em>dead-end</em> if all the
            trajectories starting from <M math="s'" /> reach an undesired terminal state with
            probability 1 in some finite (possibly random) number of steps.
          </p>
        </Quote>

        <p>
          Read Definition 2 again and notice what it does <em>not</em> say. It does not say the
          agent gets a bad reward. It does not say the agent is in danger. It says the question
          is already settled: from here, every trajectory ends the same way, whatever the agent
          chooses, and the only thing still undetermined is how many steps it takes. A dead-end
          is a state where the agent&rsquo;s agency has ended but its interaction has not.
        </p>
        <p>
          The immediate consequence, which the paper notes can be proved by induction, is that
          dead-ends come in blocks:
        </p>

        <Quote kind="Proposition" n="1">
          <p>
            If a state is dead-end, then so are all the states after that on all the possible
            trajectories.
          </p>
        </Quote>

        <Derivation title="Proposition 1, by induction on the trajectory" kind="Proof sketch">
          <p>
            Let <M math="s' \in \mathcal{S}_D" /> and let <M math="s''" /> be any state
            reachable from <M math="s'" /> in one step with non-zero probability. Take any
            trajectory <M math="\tau" /> starting at <M math="s''" />. Prefixing it with the
            transition <M math="s' \to s''" /> gives a trajectory starting at{" "}
            <M math="s'" />, which by Definition 2 reaches an undesired terminal state with
            probability 1 in finitely many steps. That terminal state cannot be the prefixed
            transition itself, since <M math="s''" /> was reached and so{" "}
            <M math="s'" /> was not terminal; so it lies on <M math="\tau" />. Hence every
            trajectory from <M math="s''" /> terminates undesirably with probability 1, which
            is Definition 2 for <M math="s''" />. Induction along the trajectory does the rest.
          </p>
          <p>
            The practical reading: the <em>entrance</em> to a dead-end is a single transition,
            and everything downstream of it is already inside. If the agent could identify
            entrances it would need nothing else. The rest of the paper is about identifying
            entrances.
          </p>
        </Derivation>

        <DeadEndAnatomy />

        <p>
          So why not just give the agent a negative reward when it dies? The paper takes this
          seriously enough to argue against it, and the argument is the reason the whole
          construction exists. A negative reward on undesired termination is not a generic
          solution, because those negative values become <em>ubiquitous</em> in whole regions
          of the environment. Under function approximation they generalise outwards, and the
          agent becomes reluctant to go anywhere near a region it may have to pass through to
          reach anything good. The paper notes this is a known enough problem that designers
          routinely avoid negative rewards, and points at{" "}
          <Ref href="https://arxiv.org/abs/1901.10995">Ecoffet et al. (2019)</Ref> for a
          discussion of the adverse effects.
        </p>
        <p>
          The move the paper makes instead is to stop trying to express danger in the reward
          function at all. Danger becomes a constraint on the <em>exploration policy</em>,
          computed in a separate problem, and the reward function of the task is left exactly
          as it was.
        </p>
      </Section>

      {/* ------------------------------------------------------------- 2 */}

      <Section id="bridge" title="2 · The bridge effect">
        <p>
          Dead-ends on their own are survivable. What makes them lethal to <em>learning</em> is
          a particular combination: lots of dead-ends, and the only positive reward a long way
          from the start. The paper names this, and the name is the best thing in the paper
          because it tells you exactly what the picture is.
        </p>

        <Quote kind="Definition" n="3" title="Bridge effect">
          <p>
            Bridge effect exists in an environment if under uniform policy, the probability of
            reaching a positive reward in <M math="N" /> steps is less than that of
            transitioning into a dead-end, for all <M math="N > 1" />.
          </p>
        </Quote>

        <p>
          The image is a footbridge. Almost every action tips you off it. The prize is at the
          far end. You are not being asked to be clever; you are being asked to take the same
          dull correct action many times in a row while a random number generator tries to push
          you over the side. The paper&rsquo;s test environment is exactly that, a variant of
          the classical cliff-walking problem with cliffs on both sides.
        </p>

        <BridgeDiagram />

        <p>
          The paper proves the thing you would hope is true about this environment: there is
          nothing subtle to learn.
        </p>

        <Quote kind="Proposition" n="2">
          <p>
            If <M math="r_B" /> is sufficiently large and <M math="\gamma < 1" />, the optimal
            policy is <M math="\pi(s, a_0) = 1" />, for all the bridge states{" "}
            <M math="s" />.
          </p>
        </Quote>

        <p>
          Always go forward. That is the entire optimal policy. Which means that when a
          standard method takes millions of episodes on this environment, not one of those
          episodes is being spent on a hard credit-assignment problem. They are being spent
          waiting for a random walk to get lucky. The bridge game is a pure exploration
          benchmark, and that is both its strength as an argument and the main thing to hold
          against it.
        </p>
        <p>
          Figure 3 computes Definition 3 directly, with no sampling: it pushes the distribution
          over bridge positions forward one step at a time and reads off the two probabilities
          at every horizon. The dashed pair is the policy section 5 builds &mdash; you can
          ignore it until then, or look now and see where this is going.
        </p>

        <BridgeEffect />

        <p>
          At the paper&rsquo;s own settings &mdash; a bridge of 15, a 1% chance of slipping
          when you step forward, three actions of which one steps straight off &mdash; a
          uniformly exploring agent reaches the reward in a given episode with probability
          roughly <M math="1.7 \times 10^{-6}" />. It will see the reward about once in six
          hundred thousand episodes. Everything downstream of that number is a consequence of
          it: no value-based method can propagate a signal it has not received, and no amount
          of smarter backups fixes a reward you never saw.
        </p>
        <p>
          The mechanism is worth stating in one sentence, because it is the whole paper.{" "}
          <strong>
            Every lethal action in the action set costs the agent a constant fraction of its
            forward probability at every single step, and the bridge has{" "}
            <M math="L" /> steps, so the cost compounds geometrically in{" "}
            <M math="L" />.
          </strong>{" "}
          Removing those actions does not change the <em>shape</em> of the decay &mdash; it is
          exponential either way &mdash; it changes the <em>rate</em>. That turns out to be
          enough, and section 5 shows how much.
        </p>

        <Derivation title="Why the decay is exponential in L, whatever the policy">
          <p>
            Collapse the policy into three numbers at a bridge cell: the probability{" "}
            <M math="p" /> of moving one step towards the goal, <M math="q" /> of moving one
            step back, and <M math="f = 1 - p - q" /> of falling. Let{" "}
            <M math="h_i" /> be the probability of reaching <M math="B" /> before falling,
            starting from position <M math="i" />. Then
          </p>
          <Formula math="h_i = p\, h_{i+1} + q\, h_{i-1}, \qquad h_L = 1," />
          <p>
            a linear recurrence whose characteristic equation is{" "}
            <M math="p r^2 - r + q = 0" />, with roots
          </p>
          <Formula math="r_{\pm} = \frac{1 \pm \sqrt{1 - 4pq}}{2p}." />
          <p>
            Whenever <M math="f > 0" /> we have <M math="p + q < 1" />, so{" "}
            <M math="4pq \le (p+q)^2 < 1" /> and both roots are real and positive with{" "}
            <M math="r_+ > 1" />. The boundary condition at the far end forces the growing root
            to dominate, so <M math="h_0 \approx r_+^{-L}" />: the chance of crossing decays
            like <M math="e^{-L \ln r_+}" />.
          </p>
          <p>
            A policy change cannot escape this. It can only change <M math="r_+" />, and
            therefore the slope of a straight line on a log axis. With the paper&rsquo;s
            settings the uniform policy gives <M math="r_+ \approx 2.65" /> and the secure one{" "}
            <M math="r_+ \approx 1.12" />, which is the difference between{" "}
            <M math="2.65^{-15}" /> and <M math="1.12^{-15}" />. Figure 5 is this calculation
            done exactly, by a tridiagonal solve rather than an asymptotic argument, for every
            bridge length at once.
          </p>
        </Derivation>
      </Section>

      {/* ------------------------------------------------------------- 3 */}

      <Section id="security" title="3 · Security, as a property of a policy">
        <p>
          The paper&rsquo;s first move is to insist on a distinction that is usually left
          implicit: there are two policies in the room. The <em>exploitation</em> policy{" "}
          <M math="\pi" /> is the greedy policy with respect to whatever value function has
          been learned, and it is what training is meant to converge to. The{" "}
          <em>exploration</em> policy <M math="\eta" /> is what actually gets executed while
          learning. In <M math="\varepsilon" />-greedy these are welded together; the paper
          pulls them apart and then asks what property <M math="\eta" /> ought to have.
        </p>

        <Quote kind="Property" n="1" title="Security">
          <p>
            A policy <M math="\eta(\cdot, \cdot)" /> is secure if for any{" "}
            <M math="\lambda \in [0,1]" /> the following condition holds:
          </p>
          <Formula math="\sum_{s' \in \mathcal{S}_D} T(s,a,s') \ge 1 - \lambda \;\Longrightarrow\; \eta(s,a) \le \lambda" />
          <p>
            for all <M math="s \in \mathcal{S} \setminus \mathcal{S}_D" />.
          </p>
        </Quote>

        <p>
          In words, and the paper puts it this way too: if taking <M math="a" /> at{" "}
          <M math="s" /> enters a dead-end with some level of certainty, then{" "}
          <M math="a" /> should be excluded from the exploration policy with the same level of
          certainty. An action that kills you half the time may be taken at most half the time.
          An action that kills you always may never be taken at all.
        </p>
        <p>
          Two things about this are easy to miss. First, Property 1 says nothing whatsoever
          about actions that are <em>not</em> dangerous &mdash; it is a ceiling, not a
          preference. It never tells the agent where to go. That is why the paper can describe
          security as orthogonal to exploration: you can hand it a count-based policy, a
          curiosity-driven policy, anything, and it will secure that policy without replacing
          its judgement. Second, the condition is stated over{" "}
          <M math="s \notin \mathcal{S}_D" />: once you are already inside a dead-end, the
          constraint is vacuous, because nothing you do matters.
        </p>

        <Derivation title="Property 1, in a form you can check">
          <p>
            Write <M math={String.raw`z(s,a) = \sum_{s' \in \mathcal{S}_D} T(s,a,s')`} /> for
            the probability that <M math="(s,a)" /> enters a dead-end. Property 1 quantifies
            over all <M math="\lambda" />, which looks like infinitely many conditions, but
            only one of them binds.
          </p>
          <p>
            The premise <M math="z(s,a) \ge 1 - \lambda" /> is equivalent to{" "}
            <M math="\lambda \ge 1 - z(s,a)" />. So the premise holds for every{" "}
            <M math="\lambda" /> above that value and for none below it, and the strongest
            conclusion is obtained at the smallest such <M math="\lambda" />, namely{" "}
            <M math="\lambda = 1 - z(s,a)" />. Every larger <M math="\lambda" /> gives a weaker
            bound that the smallest one already implies. Hence
          </p>
          <Formula math="\eta \text{ is secure} \iff \eta(s,a) \le 1 - z(s,a) \quad \text{for all } s \notin \mathcal{S}_D,\; a \in \mathcal{A}." />
          <p>
            That is the inequality Figure 4 draws as a grey band, and it is the form worth
            carrying around.
          </p>
          <p>
            It also makes one corollary immediate. Summing over actions, a secure policy needs{" "}
            <M math={String.raw`1 = \sum_a \eta(s,a) \le \sum_a \bigl(1 - z(s,a)\bigr)`} />. So
            if the caps sum to less than one, <em>no</em> policy at that state is secure. The
            paper makes the same observation in section 2.1: cutting and re-weighting{" "}
            <M math="\eta" /> is only possible if it is mathematically allowed, and if all the
            actions transition to some dead-end with sufficiently large probability, it is not.
          </p>
        </Derivation>

        <p>
          And now the problem. Property 1 is written in terms of{" "}
          <M math="T" /> and of <M math="\mathcal{S}_D" />. The agent has neither. It does not
          have the transition function, and it certainly does not have a list of which states
          are dead-ends &mdash; if it did, this would not be a paper. The paper calls this
          drawback twofold, and everything in the next section exists to remove both halves of
          it at once.
        </p>
      </Section>

      {/* ------------------------------------------------------------- 4 */}

      <Section id="capping" title="4 · A cap you can actually learn">
        <p>
          The trick is to invent a second MDP. It shares the state space, the action space and
          the transition function with the real problem, and differs only in what it pays:
        </p>

        <Quote kind="Property" n="2" title="The exploration MDP">
          <p>
            <M math="\mathcal{M}_e = (\mathcal{S}, \mathcal{A}, T, r_e, \gamma_e)" /> is
            characterised as follows.
          </p>
          <p>
            <strong>P2.1</strong> &nbsp;{" "}
            <M math="r_e = -1" /> if enter an undesired terminal state and{" "}
            <M math="r_e = 0" /> otherwise.
          </p>
          <p>
            <strong>P2.2</strong> &nbsp; No discount: <M math="\gamma_e = 1" />.
          </p>
        </Quote>

        <p>
          Both halves of that definition are load-bearing, and the second one is where the real
          insight is. Suppose you had instead tried to detect dead-ends using the value
          function of the <em>original</em> problem with a death penalty. The value of a
          dead-end state would then depend on how many steps of dead-end trajectory remain and
          on the discount factor: a death twenty steps away is worth{" "}
          <M math="-\gamma^{20}" />, which for any <M math="\gamma < 1" /> can be made
          arbitrarily close to zero. Dead-end values would be negative but <em>unboundedly
          small</em>, and no threshold could separate them from merely mediocre states. The
          paper says this outright: it is impossible in general to identify a dead-end
          trajectory&rsquo;s entrance based only on its value.
        </p>
        <p>
          Setting <M math="\gamma_e = 1" /> removes the dependence on length completely. With
          no discount and a single <M math="-1" /> at the end, every dead-end is worth exactly{" "}
          <M math="-1" />, however long it is, and everything else is worth something strictly
          greater. A fixed threshold works again.
        </p>

        <Derivation title="Why qₑ* is exactly −1 on dead-ends and nowhere else">
          <p>
            Under P2.1 and P2.2 the return of a trajectory is simply minus the number of
            undesired terminations it contains, which is 0 or 1 since termination ends the
            trajectory. So every return lies in <M math="\{-1, 0\}" /> and every value, being
            an expectation of returns, lies in <M math="[-1, 0]" />.
          </p>
          <p>
            If <M math="s" /> is a dead-end then by Definition 2 every trajectory from it ends
            undesirably with probability 1, so every policy collects exactly{" "}
            <M math="-1" />, and <M math={String.raw`q_e^*(s,a) = -1`} /> for every action. If{" "}
            <M math="s" /> is not a dead-end, some trajectory avoids undesired termination with
            non-zero probability, so some policy has expected return strictly above{" "}
            <M math="-1" />, and <M math={String.raw`v_e^*(s) > -1`} />.
          </p>
          <p>
            The quantity <M math={String.raw`\kappa^*(s,a) = 1 + q_e^*(s,a)`} /> therefore lies
            in <M math="[0,1]" />, is exactly 0 on an action that enters a dead-end with
            certainty, and is exactly 1 on an action that is certain to be survivable. It is,
            in other words, already shaped like a probability ceiling. That is the observation
            Theorem 1 turns into a theorem.
          </p>
        </Derivation>

        <Quote kind="Theorem" n="1">
          <p>
            Let <M math={String.raw`q_e^*`} /> be the optimal value function of{" "}
            <M math="\mathcal{M}_e" /> under P2.1 and P2.2. Let further{" "}
            <M math="\eta" /> be any arbitrary policy that satisfies the following:
          </p>
          <Formula math={String.raw`\eta(s,a) \le 1 + q_e^*(s,a), \quad \forall (s,a) \in \mathcal{S} \times \mathcal{A}`} />
          <p>
            where <M math={String.raw`q_e^*(s, \cdot) \ne -1`} /> at least for one action. Then{" "}
            <M math="\eta" /> is secure.
          </p>
        </Quote>

        <p>
          This is the result the paper is built on, and its importance is entirely about what
          it <em>deletes</em>. The left-hand side of Property 1 contained{" "}
          <M math="T" /> and <M math="\mathcal{S}_D" />. The left-hand side of Theorem 1
          contains <M math={String.raw`q_e^*`} />, which is a value function, and value
          functions are the one thing reinforcement learning already knows how to estimate
          without a model. The paper calls{" "}
          <M math="\kappa(s,a) = 1 + q_e(s,a)" /> the <strong>security cap</strong> and{" "}
          <M math={String.raw`\kappa^*(s,a) = 1 + q_e^*(s,a)`} /> the{" "}
          <strong>optimal security cap</strong>.
        </p>

        <Note title="η is not greedy with respect to qₑ*.">
          This catches people. The policy that maximises survival is{" "}
          <M math={String.raw`\arg\max_a q_e^*(s,a)`} />, and that is <em>not</em> what the
          paper wants &mdash; it is a policy that cowers. What it wants is a policy that
          explores as freely as possible <em>subject to</em> the cap. So{" "}
          <M math="\eta" /> is stochastic in general, and the paper is careful to say it is
          guided and corrected by <M math={String.raw`q_e^*`} /> rather than derived from it.
          The value function constrains; something else chooses.
        </Note>

        <SecurityCap />

        <p>
          There is a complementary result for the case where you want to remove an action
          outright rather than merely hold it down. Setting a threshold on{" "}
          <M math="q_e" /> below which the action is simply not taken requires knowing that
          some gap exists to put the threshold in &mdash; and crucially, that the gap does not
          shrink as dead-ends get longer, or no fixed threshold would work across an
          environment.
        </p>

        <Quote kind="Theorem" n="2">
          <p>
            Under P2.1 and P2.2, let <M math={String.raw`v_e^*`} /> and{" "}
            <M math={String.raw`q_e^*`} /> be the optimal state and state-action value
            functions of <M math="\mathcal{M}_e" />. Then there exists a gap between{" "}
            <M math={String.raw`v_e^*(s')`} /> and <M math={String.raw`q_e^*(s,a)`} /> for all{" "}
            <M math={String.raw`a \in \mathcal{A} \setminus \mathcal{A}_D(s)`} />,{" "}
            <M math={String.raw`s' \in \mathcal{S}_D`} /> and{" "}
            <M math={String.raw`s \in \mathcal{S} \setminus \mathcal{S}_D`} />. Furthermore,
            the gap is independent of dead-end&rsquo;s possible length.
          </p>
        </Quote>

        <p>
          Here <M math={String.raw`\mathcal{A}_D(s)`} /> is the set of actions at{" "}
          <M math="s" /> that transition to a dead-end with probability one. Theorem 2 says a
          single threshold separates those from the rest, and the paper gives the open interval
          it may be chosen from:
        </p>

        <Formula math={String.raw`I = \left(-1, \; \max_{s \in \mathcal{S} \setminus \mathcal{S}_D} \; \max_{a' \in \mathcal{A} \setminus \mathcal{A}_D(s)} \sum_{s' \in \mathcal{S}_D} T(s, a', s')\right)`} />

        <p>
          Note the honest footnote the paper attaches to this: the upper end of that interval
          still involves <M math="T" />, so it has to be known or guessed. The threshold is an
          optional extra, not part of the core method, and the core method needs no domain
          knowledge about dead-end lengths at all.
        </p>
      </Section>

      {/* ------------------------------------------------------------- 5 */}

      <Section id="srw" title="5 · Secure random walk">
        <p>
          Theorem 1 secures <em>any</em> policy that respects the cap. The paper then picks the
          simplest possible policy to secure, which is the uniform one, and the result is the
          algorithm the title is named after. Take the uniform distribution over actions,
          multiply each action by its security cap, and renormalise:
        </p>

        <Formula math={String.raw`\eta(s,a) \doteq \frac{1 + q_e(s,a)}{\sum_{a'} 1 + q_e(s,a')} = \frac{1 + q_e(s,a)}{n_a + \sum_{a'} q_e(s,a')} \tag{4}`} />

        <Quote kind="Definition" n="4" title="Secure random-walk">
          <p>
            Let <M math="q_e" /> be the value function (under training) with{" "}
            <em>zero-initialization</em>, corresponding to{" "}
            <M math="\mathcal{M}_e" /> under P2.1 and P2.2. The secure random-walk is defined
            as the following:
          </p>
          <Formula math={String.raw`\eta(s, \cdot) = \begin{cases} 1/n_a & \text{if } q_e(s,a') = -1, \forall a' \in \mathcal{A} \\[4pt] \dfrac{1 + q_e(s,\cdot)}{n_a + \sum_{a'} q_e(s,a')} & \text{otherwise} \end{cases}`} />
        </Quote>

        <p>
          The first case is the degenerate one: on a dead-end trajectory every{" "}
          <M math="q_e" /> has converged to <M math="-1" />, equation (4) divides by zero, and
          since nothing the agent does matters there anyway, it falls back to uniform.
        </p>

        <p>
          The zero-initialization is not a detail. It is a deliberate choice between two
          failure modes, and the paper walks through both.
        </p>

        <Derivation title="Why qₑ is initialised at 0 and not at −1">
          <p>
            <strong>Zero-initialization is secure once the entrance has been backed up.</strong>{" "}
            In the course of training, after the dead-end values have converged to{" "}
            <M math="-1" />, the Bellman equation for <M math="q_e" /> reads
          </p>
          <Formula math={String.raw`q_e(s,a) = -\sum_{s' \in \mathcal{S}_D} T(s,a,s') + \sum_{s' \notin \mathcal{S}_D} T(s,a,s') \max_{a'} q_e(s',a') \tag{5}`} />
          <p>
            Starting from zero, every update can only push <M math="q_e" /> down, so{" "}
            <M math={String.raw`\max_{a'} q_e(s',a') \le 0`} /> always. The second term of (5)
            is therefore non-positive, which gives{" "}
            <M math={String.raw`q_e(s,a) \le -\sum_{s' \in \mathcal{S}_D} T(s,a,s') \le -(1-\lambda)`} />,
            and so <M math="\eta(s,a) \le 1 + q_e(s,a) \le \lambda" />. The cap is valid, and
            the policy secure, even though <M math="q_e" /> has not finished converging.
          </p>
          <p>
            <strong>Minus-one initialization is secure from the first step and useless.</strong>{" "}
            It would make the bound hold immediately. But at the start every cap is 0,
            equation (4) is undefined, and a uniform policy has to be used instead. The moment
            any single <M math="q_e(s,a)" /> rises above <M math="-1" />, equation (4) assigns
            probability one to that action and zero to everything else. Exploration is
            forfeited entirely.
          </p>
          <p>
            So the choice is: assume everything is safe until proved otherwise, and explore;
            or assume everything is lethal, and do not. The paper takes the first, noting that
            any value in <M math="(-1, 0]" /> would work and trades early security for
            exploration. Figure 4&rsquo;s <em>backup progress</em> slider is this trade-off:
            drag it down and watch the figure correctly report that the policy is{" "}
            <em>not yet</em> secure.
          </p>
        </Derivation>

        <p>
          Two properties fall out of Definition 4 that are worth stating plainly. If there are
          no dead-ends in the environment, every <M math="q_e" /> stays at zero, every cap
          stays at one, and <M math="\eta" /> reduces to the uniform policy &mdash; which is to
          say, secure random walk degenerates into ordinary{" "}
          <M math="\varepsilon" />-greedy exploration. The paper puts this as being{" "}
          <em>theoretically guaranteed not to hurt performance if no dead-end is present</em>.
          And because <M math="q_e" /> is not affected by the discount factor of the real
          problem, the cap is equally sensitive to near and far dead-ends alike.
        </p>

        <p>Then the convergence question: is it safe to learn off a policy that refuses moves?</p>

        <Quote kind="Theorem" n="3">
          <p>If the followings hold:</p>
          <ol className="ml-4 list-decimal space-y-1">
            <li>States and actions are finite (tabular settings).</li>
            <li>
              Policy <M math="\eta" /> exists that satisfies Property 1, and is used as the
              sole behavioural policy. Furthermore, <M math="\eta" /> visits all the
              non-dead-end states infinitely often.
            </li>
            <li>
              <M math="q_\pi(\cdot,\cdot)" /> is initialized pessimistically and standard
              conditions are applied on the step-size{" "}
              <M math="\alpha_\pi" />.
            </li>
          </ol>
          <p>
            then, Q-learning of <M math="q_\pi(s,a)" /> converges to{" "}
            <M math={String.raw`q^*_\pi(s,a)`} /> for{" "}
            <M math={String.raw`s \in \mathcal{S} \setminus \mathcal{S}_D`} /> and{" "}
            <M math={String.raw`a \in \mathcal{A} \setminus \mathcal{A}_D(s)`} />.
          </p>
        </Quote>

        <p>
          The role of pessimistic initialization is the subtle part. Security means certain
          state-action pairs are never taken, so their <M math="q_\pi" /> values are never
          updated and stay at whatever they started at. If they started high, the greedy policy
          would happily point at them and the whole thing would be broken. Starting them low
          means the never-updated values can never win an{" "}
          <M math="\arg\max" />, so excluding them changes nothing about the greedy policy. The
          paper notes this is a strong result in that it holds for the fully off-policy case.
        </p>

        <p>Putting it together gives the tabular algorithm, in full:</p>

        <Code>{algorithm}</Code>

        <p>
          Two <M math="Q" /> functions, learned side by side off the same stream of experience:
          one that learns the task, one that learns what not to touch. The second one is the
          behaviour policy for the first. If you also want the hard threshold from Theorem 2,
          the paper notes it suffices to restrict the two selection lines to actions whose{" "}
          <M math="q_e" /> exceeds it.
        </p>

        <CrossingOdds />

        <p>
          Figure 5 is the argument for why any of this is worth the extra network. Both lines
          are straight, both environments are exponentially hard, and the only thing that
          changed is the slope &mdash; and the slope is the difference between an experiment
          you can run and one you cannot. Drag the mixture slider and watch what happens when
          security is applied only part of the time: it is not a graceful degradation. Half
          secure is barely better than not secure at all, because the unsecured half still
          puts a constant floor under the per-step chance of falling, and a floor under the
          fall probability is a multiplier on the exponent.
        </p>
      </Section>

      {/* ------------------------------------------------------------- 6 */}

      <Section id="deep" title="6 · What breaks when you make it deep">
        <p>
          The obvious way to scale Algorithm 1 is two{" "}
          <Ref href="https://doi.org/10.1038/nature14236">DQN</Ref>-style networks, one for{" "}
          <M math="q_e" /> and one for <M math="q_\pi" />. The paper reports two things that go
          wrong, and this section is the most practically useful part of the paper, because
          both are the kind of problem you would otherwise spend a fortnight on.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">
          6.1 &nbsp; Cascading value overflow
        </h3>

        <p>
          Here is the loop. A quadratic loss allows the estimated{" "}
          <M math="q" /> to be bigger than the Bellman target when the error is positive &mdash;
          it penalises overshoot and undershoot alike, and does not forbid either. The{" "}
          <M math="\max" /> operator in the next target then picks out whichever action
          overshot most, rather than averaging the errors away. That maximum is bootstrapped
          into the next target, weighted by <M math="\gamma" />. The result, in the paper&rsquo;s
          phrase, is a chain effect in which the values quickly grow larger.
        </p>
        <p>
          The paper is precise about the root cause, and it matters: the root of this problem is
          the quadratic loss, not the use of the same{" "}
          <M math="Q" />-table or network for bootstrapping and action-selection. Which means
          Double DQN, whose entire purpose is to decouple selection from evaluation, does not
          address it. Both{" "}
          <Ref href="https://arxiv.org/abs/1509.06461">van Hasselt et al. (2016)</Ref> and
          ordinary DQN are shown overflowing in the paper&rsquo;s own measurements.
        </p>
        <p>
          So why does nobody normally see this? Two accidents of standard practice. A small{" "}
          <M math="\gamma" /> hides it, because the bootstrapped value is exponentially decayed.
          And reward clipping diminishes it by keeping returns small. The paper reports that the
          commonly-used <M math="\gamma = 0.99" /> was sufficient to prevent the overflow in its
          experiments, though perhaps not anything larger.
        </p>
        <p>
          Security does not get either accident. P2.2 requires{" "}
          <M math="\gamma_e = 1" /> exactly &mdash; that was the whole point of the exploration
          MDP, the thing that made dead-end values length-independent. So the usual protection
          is unavailable by construction, and the overflow becomes, as the paper puts it, a
          large obstacle.
        </p>
        <p>
          The fix is one line, and it is a good example of a fix that is only obvious once you
          have the right auxiliary problem. Every return of{" "}
          <M math="\mathcal{M}_e" /> lies in <M math="[-1, 0]" />. So clip the bootstrapped
          value in the Bellman target to stay inside{" "}
          <M math="[-1, 0]" />. This discards no signal whatever &mdash; there is no signal
          outside that interval to discard &mdash; and it stops the cascade dead, because an
          overestimate can no longer be carried into the next target.
        </p>

        <Code>{deepLoop}</Code>

        <ValueOverflow />

        <h3 className="pt-2 text-base font-medium text-stone-900">
          6.2 &nbsp; Catastrophic forgetting
        </h3>

        <p>
          The second problem is a direct consequence of the method working. If{" "}
          <M math="a" /> is not secure at <M math="s" />, it will not be selected; if it is not
          selected it stops appearing in the replay buffer; and within a few epochs the{" "}
          <M math="q_e" /> network forgets that <M math="(s,a)" /> was dangerous. Worse, as{" "}
          <M math="\eta" /> gets better at staying secure, the buffer fills with
          zero-rewarding transitions and the <M math="q_e" /> network saturates on them.
        </p>
        <p>
          The paper does not solve this. It is admirably direct about that: it adopts the
          simple method of stopping training of the{" "}
          <M math="q_e" /> network after a specific number of epochs, notes that this
          introduces a new hyper-parameter, and names the dilemma it creates &mdash; early
          stopping means never learning the value of farther dead-ends, late stopping means
          forgetting the value of closer ones. It calls the forgetting issue a general problem
          in the deep learning community and leaves better approaches to future work.
        </p>
        <p>
          In the Montezuma&rsquo;s Revenge experiment this is not hypothetical. Training of the
          exploration network was stopped after two million steps, which the paper says{" "}
          <em>only guarantees security at the top two levels of the screen</em>. The headline
          result is produced by a method that is, by the authors&rsquo; own description, secure
          over part of the environment.
        </p>

        <Note title="One more consequence of the design.">
          In the absence of dead-ends the exploration network trains on nothing but zero
          rewards and learns to output zeros, so its effect reduces to{" "}
          <M math="\varepsilon" />-greedy &mdash; the same degeneracy as the tabular case, and
          for the same reason. Switching security on in an environment that does not need it is
          wasted compute, not a performance regression.
        </Note>
      </Section>

      {/* ------------------------------------------------------------- 7 */}

      <Section id="results" title="7 · What the paper measured">
        <p>
          Two experiments. I am reporting them as claims from the paper rather than redrawing
          its learning curves, because reading values off a published chart and presenting them
          as data would be inventing numbers. Where I give a number of my own below, it is
          computed exactly and you can reproduce it in the figures above.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">7.1 &nbsp; The bridge game</h3>

        <p>The setup, as specified:</p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          <li>
            <M math="z_0 = 1\%" />, and only one fall action, so{" "}
            <M math="n_a = 3" />. Bridge lengths from 11 to 25.
          </li>
          <li>
            Baselines: Q-learning with <M math="\varepsilon" />-greedy at{" "}
            <M math="\varepsilon = 0.1" />, with Boltzmann, and with a count-based bonus
            adding <M math={String.raw`1/(1 + \sqrt{N(s,a)})`} /> to{" "}
            <M math="q(s,a)" />, following{" "}
            <Ref href="https://arxiv.org/abs/1606.01868">Bellemare et al. (2016)</Ref>.
          </li>
          <li>
            Step sizes <M math="\alpha = 0.1, 0.01, 0.001" /> for Boltzmann, count-based and{" "}
            <M math="\varepsilon" />-greedy respectively, all without annealing, kept small
            enough for stability under the environment&rsquo;s stochasticity.
          </li>
          <li>Baselines averaged over 10 seeds; secure runs repeated for 10 different seeds.</li>
        </ul>

        <p>What the paper reports:</p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          <li>
            On a bridge of 15 &mdash; a <em>tiny</em> state space &mdash; the baselines still
            need tremendously many episodes to converge, which the paper calls a fact that is
            not directly expected.
          </li>
          <li>
            Secure random walk solves the bridge problem orders of magnitude faster than
            Q-learning with any of the three baseline explorations. For{" "}
            <M math="L = 15" />, three orders of magnitude.
          </li>
          <li>
            <M math="L = 20" /> and <M math="L = 25" /> require tens of millions of episodes to
            converge without secure exploration; <M math="L = 25" /> is solved in fewer than
            three thousand episodes with it.
          </li>
          <li>
            Mixing <M math="\pi" /> and <M math="\eta" /> with an{" "}
            <M math="\varepsilon" />-greedy mechanism: the best case is{" "}
            <M math="\varepsilon = 1" />, fully secure, and as{" "}
            <M math="\varepsilon" /> decreases it quickly deteriorates.
          </li>
        </ul>

        <Note title="The number the paper does not give, which you can check above.">
          Set Figure 3 to <M math="L = 15" />, <M math="z_0 = 1\%" />,{" "}
          <M math="n_a = 3" />. A uniformly exploring agent reaches{" "}
          <M math="B" /> in a given episode with probability{" "}
          <M math="1.65 \times 10^{-6}" />, so it needs about{" "}
          <strong>605,000 episodes</strong> to see the reward even once. Secure random walk
          needs about <strong>2.4</strong>. At <M math="L = 25" /> the two are{" "}
          <M math="9.7 \times 10^{-11}" /> and <M math="0.147" />: ten billion episodes against
          seven. This is not a replication of the paper&rsquo;s learning curves &mdash; it is a
          bound on how often a uniformly exploring learner receives the signal at all, which is
          the quantity underneath them.
        </Note>

        <h3 className="pt-2 text-base font-medium text-stone-900">
          7.2 &nbsp; Montezuma&rsquo;s Revenge
        </h3>

        <p>
          The paper observes that 5 of the 9 games at the bottom of the DQN score list in{" "}
          <Ref href="https://arxiv.org/abs/1509.06461">Mnih et al. (2015)</Ref> may benefit from
          secure exploration on the grounds of the bridge effect, and takes the hardest of them.
          The task is restricted: get the key on the first screen, with{" "}
          <M math="r_{key} = 100" />, something the paper describes as almost impossible for
          DQN without intrinsic rewards such as pseudo-counts.
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          <li>
            Baseline is DQN with identical structure and the same hyper-parameters. The
            implementation is deliberately very basic &mdash; no recurrent networks, no dueling
            architecture, no prioritized replay, no bonus-based exploration &mdash; in order to
            showcase the role of security rather than stack improvements on top of it.
          </li>
          <li>
            Training of the exploration network stops after 2M steps, which guarantees security
            only at the top two levels of the screen.
          </li>
          <li>Results averaged over five random seeds.</li>
          <li>
            The vanilla DQN line is omitted from the paper&rsquo;s figure because it is all
            zero.
          </li>
          <li>
            The paper reports a considerable boost from security, a large effect from the
            bootstrapping correction of section 6.1 on its own, and that with both together the
            agent always achieves the goal very robustly.
          </li>
        </ul>

        <p>
          Code for the paper is given as{" "}
          <Ref href="https://github.com/Maluuba/srw">github.com/Maluuba/srw</Ref>.
        </p>
      </Section>

      {/* ------------------------------------------------------------- 8 */}

      <Section id="limits" title="8 · Limits, and what is not claimed">
        <p>
          A tutorial that only restates a paper is not much use. Here is what I think a reader
          should hold in mind, including the places where I could not verify something myself.
        </p>

        <ul className="list-disc space-y-2.5 pl-5">
          <li>
            <strong>The proofs are not in the paper.</strong> All proofs of the theorems are in
            the supplementary materials, section S1, which is not part of the main PDF. Every
            derivation box on this page is my own argument from the definitions, and where one
            of them reconstructs a theorem, it is a sketch I believe rather than the
            authors&rsquo; proof. Theorems 1, 2 and 3 I have taken on trust.
          </li>
          <li>
            <strong>Security never tells the agent where to go.</strong> It is a ceiling on
            dangerous actions and nothing else. An agent with perfect security and no
            exploration drive will wander safely for ever. The paper is explicit that security
            is an additional process on top of any given policy and is orthogonal to criteria
            like information gain; it conjectures &mdash; and does not show &mdash; that
            securing a smarter exploration method would do better still.
          </li>
          <li>
            <strong>The guarantee is asymptotic in <M math="q_e" />, by choice.</strong>{" "}
            Zero-initialization means the agent is insecure until the entrance transition has
            been backed up. It has to fall off the bridge to learn that falling off the bridge
            is possible. For a simulator this is the right trade; for a physical robot the
            paper&rsquo;s own safe-RL related work is the more relevant literature, and it says
            so.
          </li>
          <li>
            <strong>Some states cannot be secured at all.</strong> If every action enters a
            dead-end with high enough probability that the caps sum below one, Property 1 is
            unsatisfiable by any distribution &mdash; Figure 4&rsquo;s{" "}
            <em>Every action risky</em> preset puts you there. The paper identifies this case
            in section 2.1. It also remarks that if{" "}
            <M math={String.raw`n_a + \sum_{a'} q_e(s,a') < 1`} />, the cap can be reapplied
            until the Theorem 1 inequality holds, though it is often not required in practice.
            Those two statements are in tension: repeated reweighting concentrates mass on the
            largest cap and so cannot bring a sum-below-one state into compliance. The section
            2.1 reading &mdash; such states admit no secure policy &mdash; is the one that
            survives.
          </li>
          <li>
            <strong>Catastrophic forgetting is open.</strong> The deep results rest on a
            hand-tuned early-stopping epoch, and the flagship Montezuma result is secure over
            the top two levels of the screen rather than the environment.
          </li>
          <li>
            <strong>The bridge game tests exactly one thing.</strong> Proposition 2 guarantees
            the optimal policy is &ldquo;always go forward&rdquo;, so there is no credit
            assignment, no representation learning, and no generalisation in it. That makes it
            a clean demonstration that the barrier is exploration and only exploration. It also
            means a three-orders-of-magnitude speed-up on it is a measurement of exploration
            efficiency and should not be read as a claim about anything else.
          </li>
          <li>
            <strong>It needs undesired termination to be flagged.</strong> The one assumption
            the paper does keep is that the environment signals undesired termination &mdash;
            losing a life, in Atari. The paper calls this a fair assumption and it is, but it
            is also a modelling decision: which terminations count as undesired is chosen by a
            human, and Definition 1 defines it in terms of maximum return, which the agent does
            not know either.
          </li>
          <li>
            <strong>There is no comparison against the hard-exploration state of the art.</strong>{" "}
            The Montezuma comparison is against the paper&rsquo;s own basic DQN with and
            without security, by design. It is not a comparison with pseudo-count methods, with{" "}
            <Ref href="https://arxiv.org/abs/1901.10995">Go-Explore</Ref>, or with anything else
            built for that game.
          </li>
        </ul>

        <div className="space-y-3 pt-2">
          <Check
            n={1}
            question={
              <>
                Why does the exploration MDP have to be undiscounted? What exactly breaks at{" "}
                <M math="\gamma_e = 0.99" />?
              </>
            }
          >
            <p>
              The <em>length-independence</em> breaks, and with it the ability to recognise a
              dead-end from its value. Under <M math="\gamma_e < 1" /> a dead-end whose
              trajectory still has <M math="k" /> steps to run is worth{" "}
              <M math="-\gamma_e^k" />, so a long dead-end is worth almost nothing and is
              indistinguishable from a merely unpromising state. At{" "}
              <M math="\gamma_e = 1" /> every dead-end is worth exactly{" "}
              <M math="-1" /> regardless of length, which is what makes{" "}
              <M math="1 + q_e" /> a usable probability cap and what makes Theorem 2&rsquo;s
              length-independent gap possible. The price is that the usual protection against
              cascading overflow is gone, which is why section 6.1 exists.
            </p>
          </Check>
          <Check
            n={2}
            question={<>Secure random walk refuses certain actions. Why does Q-learning still converge?</>}
          >
            <p>
              Because Q-learning is off-policy: it learns about the greedy policy while
              behaving according to <M math="\eta" />. The danger is not the refusal itself but
              the state-action values that are never updated as a result. Theorem 3 closes that
              hole with pessimistic initialization &mdash; a never-updated value stays at its
              low initial value and therefore never wins an{" "}
              <M math="\arg\max" />, so excluding it cannot change the greedy policy. Note the
              theorem&rsquo;s other condition, which is not free:{" "}
              <M math="\eta" /> must still visit all non-dead-end states infinitely often.
            </p>
          </Check>
          <Check
            n={3}
            question={
              <>
                A colleague proposes securing exploration 50% of the time to &ldquo;keep some
                diversity&rdquo;. What would you tell them?
              </>
            }
          >
            <p>
              That the cost is not 50% of the benefit. Mixing an unsecured policy back in puts
              a constant floor under the per-step probability of entering a dead-end, and the
              crossing probability decays like that floor compounded over{" "}
              <M math="L" /> steps &mdash; so a linear concession in the mixture weight buys an
              exponential loss in the exponent. In Figure 5 at the paper&rsquo;s settings,{" "}
              <M math="\varepsilon = 1" /> needs about 2 episodes to find the reward and{" "}
              <M math="\varepsilon = 0.9" /> needs about 32. The paper&rsquo;s own sweep over{" "}
              <M math="\varepsilon" /> reports the same shape: quick deterioration as{" "}
              <M math="\varepsilon" /> falls.
            </p>
          </Check>
          <Check
            n={4}
            question={
              <>
                Double DQN exists precisely to fix overestimation. Why does the paper say it
                does not fix this one?
              </>
            }
          >
            <p>
              Because the two overestimations have different causes. Double Q-learning targets
              the <em>maximization bias</em> that comes from using the same estimates to select
              and to evaluate an action. The paper attributes cascading overflow to the
              quadratic loss, which permits the estimate to sit above its target in the first
              place, and then to the{" "}
              <M math="\max" /> operator selecting whichever of those overshoots is largest and
              bootstrapping it forward. Decoupling selection from evaluation does not remove
              the overshoot; the paper reports DDQN overflowing too. Clipping the bootstrapped
              value into <M math="[-1, 0]" /> does remove it, because it caps what can be
              carried forward.
            </p>
          </Check>
          <Check
            n={5}
            question={
              <>
                In Figure 3, set <M math="n_a = 2" />. Security now does slightly{" "}
                <em>worse</em> than uniform. Is that a bug?
              </>
            }
          >
            <p>
              No, and it is a useful check on what the method actually does. With{" "}
              <M math="n_a = 2" /> there are no step-straight-off actions left to suppress. The
              only cap still doing anything is the one on{" "}
              <M math="a_0" />, whose cap is <M math="1 - z_0 = 0.99" /> against the retreat
              action&rsquo;s 1, so equation (4) shifts a sliver of probability from going
              forward to going back &mdash; which is very slightly worse for crossing. Security
              buys exactly as much as there is lethal action-space to remove. The paper&rsquo;s
              guarantee of no harm is stated for the case where no dead-end is present at all,
              which is <M math="z_0 = 0" />, and there the two policies are identical.
            </p>
          </Check>
        </div>
      </Section>

      {/* ------------------------------------------------------------- 9 */}

      <Section id="review" title="9 · Review">
        <p>
          The argument in five steps. Some environments have states from which failure is
          certain but not yet signalled, and the agent goes on interacting inside them for an
          unknown number of uninformative steps. When those states are common and the reward is
          distant, the probability of being paid falls below the probability of falling in at
          every horizon, which is the bridge effect, and it kills exploration exponentially in
          the distance to the reward. The property you want from an exploration policy is
          security: do not take an action more often than its chance of survival permits.
          Security as stated needs the transition function, but an auxiliary undiscounted MDP
          that pays <M math="-1" /> for undesired termination has optimal values of exactly{" "}
          <M math="-1" /> on dead-ends, so <M math="1 + q_e" /> is a learnable probability cap
          &mdash; that is Theorem 1, and it is the paper. Apply the cap to the uniform policy
          and you get secure random walk, which costs one extra value function and buys several
          orders of magnitude on the benchmark.
        </p>

        <h3 className="pt-2 text-base font-medium text-stone-900">Glossary</h3>
        <dl className="space-y-3">
          <Term word="Undesired terminal state">
            A terminal state whose reaching prevents achieving maximum return (Definition 1).
            The one thing the paper assumes the environment signals.
          </Term>
          <Term word="Dead-end">
            A state from which every trajectory reaches an undesired terminal state with
            probability 1 in finite, possibly random, time (Definition 2). Agency has ended;
            interaction has not.
          </Term>
          <Term word="Bridge effect">
            Under the uniform policy, the probability of reaching a positive reward within{" "}
            <M math="N" /> steps is below the probability of entering a dead-end, for every{" "}
            <M math="N > 1" /> (Definition 3).
          </Term>
          <Term word="Security">
            The property that <M math="\eta(s,a)" /> is at most{" "}
            <M math="\lambda" /> whenever <M math="(s,a)" /> enters a dead-end with probability
            at least <M math="1 - \lambda" /> (Property 1). Equivalently,{" "}
            <M math="\eta(s,a) \le 1 - z(s,a)" />.
          </Term>
          <Term word="Exploration MDP, ℳₑ">
            The same dynamics, paying <M math="-1" /> on undesired termination and 0 otherwise,
            with no discount (Property 2). Its optimal values are{" "}
            <M math="-1" /> exactly on the dead-ends.
          </Term>
          <Term word="Security cap, κ">
            <M math="\kappa(s,a) = 1 + q_e(s,a)" />, and{" "}
            <M math={String.raw`\kappa^*(s,a) = 1 + q_e^*(s,a)`} /> when{" "}
            <M math="q_e" /> is optimal. Lies in <M math="[0,1]" /> and is the ceiling Theorem
            1 licenses.
          </Term>
          <Term word="Secure random walk (SRW)">
            The uniform policy reweighted by the security cap and renormalised, with{" "}
            <M math="q_e" /> zero-initialised (Definition 4, equation 4).
          </Term>
          <Term word="𝒜_D(s)">
            The actions at <M math="s" /> that transition to a dead-end with probability one.
            Theorem 2 says a single threshold separates these from the rest, with a gap that
            does not depend on dead-end length.
          </Term>
          <Term word="Cascading value-overflow">
            Quadratic loss permits overshoot, the <M math="\max" /> operator selects it,
            bootstrapping carries it forward. Undiscounted learning cannot damp it; clipping
            the bootstrapped value into <M math="[-1,0]" /> stops it.
          </Term>
          <Term word="Pessimistic initialization">
            Starting <M math="q_\pi" /> low, so state-actions that security never selects keep
            values that can never win an <M math="\arg\max" />. A condition of Theorem 3.
          </Term>
        </dl>

        <h3 className="pt-2 text-base font-medium text-stone-900">Things to try</h3>
        <div className="space-y-3">
          <Exercise
            n={1}
            title="Find where the paper's own numbers come from"
            hint={
              <>
                <p>
                  The per-episode crossing probabilities at{" "}
                  <M math="L = 25" /> are <M math="9.7 \times 10^{-11}" /> uniform against{" "}
                  <M math="0.147" /> secure, a ratio of about{" "}
                  <M math="1.5 \times 10^{9}" />. The paper&rsquo;s reported gap is far
                  smaller than that &mdash; tens of millions against under three thousand is
                  around four orders of magnitude, not nine.
                </p>
                <p>
                  The difference is real and is worth understanding rather than explaining
                  away. These are different quantities: the figure computes how often a{" "}
                  <em>purely uniform</em> walk crosses, while the paper&rsquo;s baselines are
                  Q-learning agents that are only exploring randomly 10% of the time and are
                  otherwise following a value function that is itself being shaped by the
                  negative-free reward structure. The figure gives the exploration-only bound
                  underneath the paper&rsquo;s curves, not the curves.
                </p>
              </>
            }
          >
            <p>
              In Figure 3, set <M math="L = 15" />, <M math="z_0 = 1\%" />,{" "}
              <M math="n_a = 3" />, then raise <M math="L" /> to 25 while watching the green
              uniform curve. The paper reports that{" "}
              <M math="L = 25" /> needs tens of millions of episodes without security and under
              three thousand with it. Does the ratio of the two per-episode crossing
              probabilities account for that gap, or is some of it coming from somewhere else?
            </p>
          </Exercise>
          <Exercise
            n={2}
            title="Break the method on purpose"
            hint={
              <>
                <p>
                  Starting from <M math="z = (0.01,\, 0,\, 1,\, 1)" /> the caps sum to{" "}
                  <M math="0.99 + 1 + 0 + 0 = 1.99" />. Raising{" "}
                  <M math="a_1" />&rsquo;s dead-end probability to{" "}
                  <M math="z_1" /> makes the sum <M math="1.99 - z_1" />, so the verdict flips
                  the moment <M math="z_1" /> passes <M math="0.99" /> &mdash; which on a
                  slider stepping in whole percent means the very last step, 100%. At 99% the
                  caps sum to exactly 1, the policy is forced to be{" "}
                  <M math="\eta = \kappa" /> with no slack at all, and it is still secure.
                </p>
                <p>
                  That matches the inequality exactly: a secure policy needs{" "}
                  <M math={String.raw`\sum_a (1 - z_a) \ge 1`} />, because the left-hand side
                  is an upper bound on <M math={String.raw`\sum_a \eta(s,a) = 1`} />. The
                  figure is not applying a rule of thumb; it is checking that bound.
                </p>
              </>
            }
          >
            <p>
              In Figure 4, start from <em>A bridge cell</em> and raise{" "}
              <M math="a_1" />&rsquo;s dead-end probability until the verdict changes. Find the
              exact point at which no secure policy exists any more, and check it against the
              inequality in the section 3 derivation.
            </p>
          </Exercise>
          <Exercise
            n={3}
            title="Decide whether discounting would have been enough"
            hint={
              <>
                <p>
                  With the scaling error at zero the amber line converges to{" "}
                  <M math="\text{error} / (1 - \gamma)" />, so at the default error of 0.50 you
                  need <M math="\gamma" /> near 0.75 for a ceiling of 2 &mdash; below the
                  slider&rsquo;s range, which stops at 0.900 and a ceiling of 5. Put the
                  scaling error back and the growth factor becomes{" "}
                  <M math="\gamma + \text{scaling}" />, so the ceiling becomes{" "}
                  <M math={String.raw`\text{error} / (1 - \gamma - \text{scaling})`} /> and
                  there is no ceiling at all once{" "}
                  <M math="\gamma + \text{scaling} \ge 1" /> &mdash; which at the default
                  scaling of 0.05 covers every <M math="\gamma" /> from 0.950 up.
                </p>
                <p>
                  So the honest reading of the paper&rsquo;s claim is narrow. Discounting
                  bounds the overflow rather than preventing it, and the bound is{" "}
                  <M math="1/(1-\gamma)" /> times the per-update error &mdash; a hundred-fold
                  at <M math="\gamma = 0.99" />. That it was enough for their networks is a
                  statement about the size of their errors, not a general guarantee, and it is
                  unavailable to secure exploration either way.
                </p>
              </>
            }
          >
            <p>
              In Figure 6, set the error that scales with value to zero and move{" "}
              <M math="\gamma" /> down from 0.999. How low does{" "}
              <M math="\gamma" /> have to go before the amber line stays below 2 after 48
              epochs? Now put the scaling error back and try again. What does that tell you
              about the paper&rsquo;s claim that <M math="\gamma = 0.99" /> was sufficient in{" "}
              <em>its</em> experiments?
            </p>
          </Exercise>
        </div>

        <h3 className="pt-2 text-base font-medium text-stone-900">Where to go next</h3>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>
            <Ref href={PAPER}>Fatemi, Sharma, van Seijen &amp; Ebrahimi Kahou (2019)</Ref>,
            &ldquo;Dead-ends and Secure Exploration in Reinforcement Learning&rdquo;,{" "}
            <em>ICML</em>, PMLR 97:1873&ndash;1881. The paper itself; the proofs are in its
            supplementary section S1. Code at{" "}
            <Ref href="https://github.com/Maluuba/srw">github.com/Maluuba/srw</Ref>.
          </li>
          <li>
            <Ref href="https://www.jmlr.org/papers/v16/garcia15a.html">
              García &amp; Fernández (2015)
            </Ref>
            , &ldquo;A Comprehensive Survey on Safe Reinforcement Learning&rdquo;,{" "}
            <em>JMLR</em> 16:1437. The literature the paper distinguishes itself from: safety
            as a constraint on the optimisation criterion, rather than on exploration alone.
          </li>
          <li>
            <Ref href="https://arxiv.org/abs/1205.4810">Moldovan &amp; Abbeel (2012)</Ref>,
            &ldquo;Safe Exploration in Markov Decision Processes&rdquo;. Safety defined as the
            ability to return to the initial state &mdash; the closest classical relative of a
            dead-end.
          </li>
          <li>
            <Ref href="https://arxiv.org/abs/1606.01868">Bellemare et al. (2016)</Ref>,
            &ldquo;Unifying Count-Based Exploration and Intrinsic Motivation&rdquo;. The
            count-based baseline, and the method whose pseudo-counts made Montezuma&rsquo;s
            Revenge tractable in the first place.
          </li>
          <li>
            <Ref href="https://arxiv.org/abs/1901.10995">Ecoffet et al. (2019)</Ref>,
            Go-Explore. Cited here for its discussion of the adverse effects of negative
            rewards, and worth reading as the other answer to the same problem: remember where
            you have been rather than constrain where you may go.
          </li>
          <li>
            <Ref href="https://arxiv.org/abs/1509.06461">van Hasselt et al. (2016)</Ref>, Double
            DQN, and <Ref href="https://doi.org/10.1038/nature14236">Mnih et al. (2015)</Ref>,
            DQN. The architectures section 6 is about, and the score list the Montezuma
            experiment is chosen from.
          </li>
          <li>
            <Ref href="https://arxiv.org/abs/1207.4708">Bellemare et al. (2013)</Ref>, the
            Arcade Learning Environment. Where the hard-exploration games come from.
          </li>
          <li>
            <Ref href="https://arxiv.org/abs/1712.06924">Laroche et al. (2019)</Ref>, Safe
            Policy Improvement with Baseline Bootstrapping. One of the safe-RL threads the
            paper&rsquo;s related work separates itself from, by the same group.
          </li>
          <li>
            On this site:{" "}
            <Link
              href="/blog/simulated-annealing"
              className="underline decoration-stone-300 underline-offset-4 hover:decoration-stone-500"
            >
              Simulated Annealing
            </Link>{" "}
            &mdash; another method whose whole content is a rule for which moves you are
            allowed to make, and which also turns a hard search into a tractable one by
            changing a rate rather than a shape.
          </li>
        </ul>

        <p className="pt-2 text-sm text-stone-500">
          No experiment was run for this post and no model was trained. Every number quoted
          from Figures 3, 4, 5 and 6 is a closed-form or small linear-algebra computation that
          your browser performs as you move the controls; the bridge-game mathematics is in{" "}
          <code className="font-mono text-[13px]">lib/dead-ends/bridge.ts</code>, where the two
          independent routes to the crossing probability &mdash; a tridiagonal solve and a
          forward propagation of the position distribution &mdash; agree to six decimal places.
          Everything attributed to the paper in section 7 is quoted, not reproduced.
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
