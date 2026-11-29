import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Formula } from "@/components/formula";
import {
  AngerConcentration,
  AngerTrajectories,
  LeaderboardProgress,
} from "@/components/hiparis/charts";
import { PreprocessingSteps, StatTiles } from "@/components/hiparis/diagrams";

export const metadata: Metadata = {
  title: "Hi!ckathon #7 — AI & Democracy",
  description:
    "Hi! PARIS Hi!ckathon #7, Group 48: predicting valence and arousal for 1.24M parliamentary excerpts without official labels, and AGORA, an observatory of emotional dynamics in parliamentary debate.",
};

const PDF = "/hiparis/paper-and-whitebook.pdf";
const REPO = "https://github.com/senghok510/hackathon_hiparis_gr48";
const APP = "https://ashotakopov.github.io/agorametrics/";
const DIAGRAM = "/hiparis/architecture.drawio";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-12">
      <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-stone-400">
        {title}
      </h2>
      <div className="mt-4 space-y-4 leading-relaxed text-stone-700">
        {children}
      </div>
    </section>
  );
}

function ChartFigure({
  label,
  title,
  note,
  children,
  caption,
}: {
  label: string;
  title: string;
  note?: string;
  children: React.ReactNode;
  caption: React.ReactNode;
}) {
  return (
    <figure className="my-7">
      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-stone-100 px-4 py-3 sm:px-5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">
            {label}
          </span>
          <span className="text-sm font-medium text-stone-900">{title}</span>
          {note ? (
            <span className="ml-auto text-[11px] text-stone-400">{note}</span>
          ) : null}
        </div>
        <div className="px-4 py-4 sm:px-5 sm:py-5">{children}</div>
      </div>
      <figcaption className="mt-3 text-sm leading-relaxed text-stone-500">
        {caption}
      </figcaption>
    </figure>
  );
}

function Remark({ children }: { children: React.ReactNode }) {
  return (
    <p>
      <span className="font-medium text-stone-900">Remark.</span> {children}
    </p>
  );
}

function SourceLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      {...(external
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
      className="break-words underline decoration-stone-300 underline-offset-4 hover:text-stone-900 hover:decoration-stone-500"
    >
      {children}
    </a>
  );
}

export default function HiParisHackathonPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-6 py-12">
      <Link
        href="/projects"
        className="text-sm text-stone-500 transition-colors hover:text-stone-900"
      >
        ← Projects
      </Link>

      <header className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#075078]">
          Hi! PARIS Hi!ckathon #7 · AI &amp; Democracy
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance">
          Reading Parliamentary Affect with Few Labels
        </h1>
        <p className="mt-3 text-stone-500">
          Group 48 · November 2026 · with Artem Zakharenko, Ashot Akopov, Aymen
          Ouerghi, Bunrong Ban and Mohamed Missaoui
        </p>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-500">
          <SourceLink href={PDF}>Paper &amp; white book (PDF)</SourceLink>
          <SourceLink href={REPO}>GitHub repository</SourceLink>
          <SourceLink href={APP}>AgoraMetrics (live app)</SourceLink>
        </p>
      </header>

      <Section title="Overview">
        <p>
          The <strong>Hi!ckathon</strong> is the annual AI and data-science
          competition run by <strong>Hi! PARIS</strong>, the centre founded by
          HEC Paris and Institut Polytechnique de Paris and joined by Inria in
          2026. Its seventh edition took <em>AI &amp; Democracy</em> as its
          theme, and handed every team the same raw material: over a million
          excerpts of parliamentary speech, in two languages, with{" "}
          <strong>no sentiment labels at all</strong>.
        </p>
        <p>
          The event runs two tasks in parallel. <strong>Task 1</strong> is a
          scored machine-learning challenge: predict the emotional{" "}
          <em>valence</em> (negative ↔ positive) and <em>arousal</em> (calm ↔
          agitated) of each excerpt, judged on a hidden leaderboard.{" "}
          <strong>Task 2</strong> asks for something different — a societal
          deliverable, written for a non-technical audience, that uses the data
          to say something a citizen should care about. Our six-person team
          submitted both: a short paper for the modelling work, and{" "}
          <strong>AGORA</strong>, a white book and web observatory on how
          emotional rhetoric actually moves through democratic debate.
        </p>
        <p>
          Our best scores were <strong>CCC .63 for valence</strong> and{" "}
          <strong>CCC .69 for arousal</strong> — and, as it turned out, they
          came from two entirely different models, one of which never saw a
          label in its life.
        </p>
      </Section>

      <Section title="The challenge">
        <StatTiles
          items={[
            {
              value: "869,896",
              label: "training excerpts",
              note: "no sentiment labels",
            },
            {
              value: "372,812",
              label: "test excerpts",
              note: "hidden leaderboard",
            },
            {
              value: "4",
              label: "parliaments",
              note: "FR · UK · US",
            },
            {
              value: "622",
              label: "excerpts we annotated",
              note: "the only labels we had",
            },
          ]}
        />
        <p>
          Every excerpt comes from the French <em>Assemblée nationale</em> or{" "}
          <em>Sénat</em>, the UK House of Commons, or the US Congress. For each
          one we predict two continuous scores in [0, 1]. The organisers
          supplied 214 numeric features per row — punctuation and surface
          statistics, NRC VAD lexicon aggregates, GloVe means, rhetoric
          counters in both the native language and an English view, and
          context statistics — but nothing to fit them against.
        </p>
        <p>
          Submissions are scored with <strong>Lin&apos;s concordance
          correlation coefficient</strong>, computed per target:
        </p>
        <Formula math="\mathrm{CCC} = \frac{2\,\mathrm{Cov}(p, y)}{\mathrm{Var}(p) + \mathrm{Var}(y) + (\bar p - \bar y)^2}" />
        <p>
          That denominator is the whole story of the competition. CCC punishes
          errors in <em>location</em> and <em>scale</em>, not just in ranking —
          so a model that orders excerpts perfectly but centres them at the
          wrong mean is heavily penalised. A great deal of our leaderboard
          movement came from fixing that rather than from better features.
        </p>
        <Remark>
          Word-level affect is a weak proxy for what we were asked to predict.
          On our own annotated sample, the supplied NRC means correlate with
          human judgement at only <em>r</em> = .21 (valence) and .17 (arousal):
          with a median of 23 matched words per excerpt, about a third of the
          variance is word-sampling noise alone. Politeness formulas are
          lexically positive but flat, and negation and stance escape word
          lists entirely.
        </Remark>
      </Section>

      <Section title="Data &amp; preprocessing">
        <p>
          Two families documented in the data dictionary were simply absent
          from the CSVs, and one of the supplied feature views turned out to
          have been computed on a machine translation we had to identify and
          reproduce. Most of our first day went into the five steps below.
        </p>
        <ChartFigure
          label="Figure 1"
          title="From raw CSVs to a modellable feature table"
          note="five preprocessing stages"
          caption="The pipeline every route shares. Steps 1–2 recover features that were described but missing or language-dependent; steps 3–4 make the fit leak-safe; step 5 adapts the output to the metric."
        >
          <PreprocessingSteps />
        </ChartFigure>
        <p>
          The result is a table of <strong>8 feature views</strong> — surface
          and punctuation (A), NRC VAD statistics (B), GloVe means (D), word
          TF-IDF/SVD (E), native-language rhetoric (F), English-view rhetoric
          (G), emotional context (H) and character TF-IDF/SVD (I). Keeping
          those families <em>separate</em> rather than concatenating them is
          what makes the label-free route possible at all.
        </p>
      </Section>

      <Section title="Architecture">
        <p>
          With no labels, we ran two routes over one shared pipeline. They are
          not an ensemble of the same idea — they disagree about where the
          signal lives, and each won a different target.
        </p>
        <ChartFigure
          label="Figure 2"
          title="Two routes to a prediction"
          note="blue: no labels · orange: 622 annotations"
          caption={
            <>
              Route A distils linguistic evidence across feature views and never
              sees a label. Route B fits a small supervised head on excerpts the
              team annotated by hand. Both are calibrated to the working target
              moments before submission.{" "}
              <SourceLink href={DIAGRAM}>Editable draw.io source</SourceLink>.
            </>
          }
        >
          <Image
            src="/hiparis/architecture.png"
            alt="System architecture. TRAIN (869,896 unlabelled excerpts) and TEST (372,812) both enter one shared feature pipeline of four stages: rebuilding the missing TF-IDF/SVD families E and I, reverse-engineering the English view with opus-mt-fr-en, a FrozenView mid-rank transform, and a leak-safe split by text hash. The pipeline emits eight feature views, which fan out to two routes. Route A, in blue and using no labels, runs signed linguistic anchors into leave-family-out ridge students and averages the experts. Route B, in orange, combines a token encoder trained from scratch with 622 hand annotations in a RidgeCV plus LightGBM blend. Both routes pass through moment calibration for CCC, giving best arousal CCC .69 from Route A and best valence CCC .63 from Route B."
            width={2264}
            height={2220}
            className="h-auto w-full"
          />
        </ChartFigure>
        <p>
          <span className="font-medium text-stone-900">
            Route A — feature-taught experts.
          </span>{" "}
          We hand-pick <em>signed anchors</em>: columns whose direction we can
          argue for a priori, such as NRC valence quantiles (positive) or
          confrontation density (negative). Each anchor is mid-rank
          transformed, signed and averaged within its own feature family into a
          composite <em>teacher</em> score. Then, for each family{" "}
          <em>k</em>, a ridge regression is trained on <em>k</em>&apos;s
          features to predict the average teacher of all the{" "}
          <em>other</em> families:
        </p>
        <Formula math="T_{-k} = \operatorname*{mean}_{f \neq k} c_f, \qquad \hat s(x) = \operatorname*{mean}_{k \in K} z_k\!\left(\beta_k^{\top}\phi_k(x)\right)" />
        <p>
          The leave-family-out structure is the point: no view can learn to
          echo its own anchor, so the experts have to agree <em>across</em>{" "}
          evidence types rather than memorise one. It is Dawes&apos; improper
          linear model, applied to feature families — robustness comes from
          structure, not from tuning.
        </p>
        <p>
          <span className="font-medium text-stone-900">
            Route B — limited supervision.
          </span>{" "}
          In parallel, the six of us annotated 622 excerpts (145–165 per
          parliament) on a 0.1 grid. Those feed a RidgeCV and a shallow
          LightGBM over 636 features, blended with weights picked by 10-fold
          CV. The extra 264 features come from a token encoder we trained{" "}
          <em>from scratch</em> — 6 layers, width 256, 17.8 M parameters —
          on masked-language modelling, punctuation restoration and masked-NRC
          regression. Restoring a deleted &ldquo;!&rdquo; teaches the model to
          read agitation from wording, which bridges parliaments whose
          transcription conventions differ wildly.
        </p>
        <Remark>
          Nothing here runs a pretrained language model at prediction time. The
          translation model runs once (about 80 minutes), the token encoder
          trains in roughly 40 GPU-minutes, the experts are 15 ridge
          regressions, and the supervised head fits in seconds on a CPU. That
          frugality was a judged criterion, not an accident — and it is why the
          whole pipeline reproduces on a laptop.
        </Remark>
      </Section>

      <Section title="Results">
        <ChartFigure
          label="Figure 3"
          title="Leaderboard CCC across our submissions"
          note="hidden test set"
          caption="Calibration, not modelling, produced the single largest gain: matching the target mean and SD lifted arousal from .23 to .60 overnight. The final two scores come from different models — the label-free experts take arousal, the annotated blend takes valence."
        >
          <LeaderboardProgress />
        </ChartFigure>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-stone-300 text-left">
                <th className="py-2 pr-3 font-medium text-stone-900">
                  Model (labels used)
                </th>
                <th className="py-2 px-2 text-right font-medium text-stone-900">
                  r<sub>V</sub>
                </th>
                <th className="py-2 px-2 text-right font-medium text-stone-900">
                  r<sub>A</sub>
                </th>
                <th className="py-2 px-2 text-right font-medium text-stone-900">
                  LB V
                </th>
                <th className="py-2 pl-2 text-right font-medium text-stone-900">
                  LB A
                </th>
              </tr>
            </thead>
            <tbody className="text-stone-600 [&_td]:py-2 [&_td]:tabular-nums">
              <tr className="border-b border-stone-200">
                <td className="pr-3">NRC lexicon mean (none)</td>
                <td className="px-2 text-right">.21</td>
                <td className="px-2 text-right">.17</td>
                <td className="px-2 text-right">—</td>
                <td className="pl-2 text-right">—</td>
              </tr>
              <tr className="border-b border-stone-200">
                <td className="pr-3">Feature-taught experts (none)</td>
                <td className="px-2 text-right">.43</td>
                <td className="px-2 text-right">.68</td>
                <td className="px-2 text-right">—</td>
                <td className="pl-2 text-right font-medium text-stone-900">
                  .69
                </td>
              </tr>
              <tr className="border-b border-stone-200">
                <td className="pr-3">…with tanh-shaped A output</td>
                <td className="px-2 text-right">—</td>
                <td className="px-2 text-right">.71</td>
                <td className="px-2 text-right">—</td>
                <td className="pl-2 text-right">.66</td>
              </tr>
              <tr className="border-b border-stone-200">
                <td className="pr-3">Annotated blend, no token encoder (622)</td>
                <td className="px-2 text-right">.70†</td>
                <td className="px-2 text-right">.79†</td>
                <td className="px-2 text-right">—</td>
                <td className="pl-2 text-right">—</td>
              </tr>
              <tr>
                <td className="pr-3">Annotated blend, final (622)</td>
                <td className="px-2 text-right">.72†</td>
                <td className="px-2 text-right">.81†</td>
                <td className="px-2 text-right font-medium text-stone-900">
                  .63
                </td>
                <td className="pl-2 text-right">.59</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-sm text-stone-500">
          Pearson <em>r</em> against our 622 annotations († out-of-fold) and
          leaderboard CCC. The two columns disagree: our own labels prefer the
          supervised model for arousal, the hidden scorer prefers the label-free
          experts.
        </p>
        <Remark>
          That disagreement is the most interesting result we got. The two
          dimensions genuinely call for different routes. Arousal has overt
          surface correlates — exclamations, interruptions, intensifiers —
          which signed anchors capture directly, so a model fitted to <em>no</em>{" "}
          labels beats one fitted to ours. Valence turns on stance and
          negation, where a few hundred real labels are worth more than any
          amount of lexicon. The gap also exposes our annotations: six people
          converging on a team-specific notion of agitation (mean .33 against a
          target mean of .52) overfits a definition the organisers did not
          share.
        </Remark>
      </Section>

      <Section title="Task 2 — AGORA: the emotional dynamics of democracy">
        <p>
          The second deliverable asks a different question, and does not use
          our models at all. Heated interventions dominate how parliament is
          perceived — but is a chamber actually becoming more confrontational,
          or are we watching a shift in agenda, debate format, or measurement?{" "}
          <strong>AGORA</strong> scores 1.31 M interventions across five
          institutions in four countries on eight emotions, using Widmann and
          Wich&apos;s political-emotion mDeBERTa and the parliament-adapted
          ParlaCAP topic model, and assigns each speech to one of 22 policy
          areas.
        </p>
        <ChartFigure
          label="Figure 4"
          title="Anger is concentrated, not ubiquitous"
          note="583,364 speeches · 99 matched months"
          caption="Share of total predicted anger score held by the top 10% of interventions, July 2007 – December 2018. This is a property of the score distribution, not proof that a minority of politicians causes polarisation."
        >
          <AngerConcentration />
        </ChartFigure>
        <p>
          Across every country, the angriest tenth of speeches carries 84.6% to
          92.5% of all predicted anger. A &ldquo;national anger level&rdquo; is
          therefore an average over a distribution with a very long tail —
          which is exactly the kind of statistic that survives being quoted and
          loses all of its meaning on the way.
        </p>
        <p>
          <span className="font-medium text-stone-900">
            National rankings conceal context.
          </span>{" "}
          When we restrict comparisons to shared named policy topics in
          identical months, <strong>five of six pairwise anger gaps reverse
          sign</strong>. The France–US gap is the clearest case:
        </p>
        <div className="my-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-stone-200 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.1em] text-stone-400">
              All speeches
            </p>
            <p className="mt-1 text-2xl font-semibold text-stone-900">
              +0.0298
            </p>
            <p className="text-xs text-stone-500">France above the US</p>
          </div>
          <div className="rounded-lg border border-stone-200 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.1em] text-stone-400">
              Shared named topics
            </p>
            <p className="mt-1 text-2xl font-semibold text-stone-900">
              −0.0208
            </p>
            <p className="text-xs text-stone-500">France below the US</p>
          </div>
          <div className="rounded-lg border border-stone-200 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.1em] text-stone-400">
              Retained topic mass
            </p>
            <p className="mt-1 text-2xl font-semibold text-stone-900">
              12.3<span className="text-lg text-stone-400"> / </span>17.9%
            </p>
            <p className="text-xs text-stone-500">
              the comparison is narrow by construction
            </p>
          </div>
        </div>
        <p>
          Over the same 82 months, the ranking flips entirely depending on
          whether you compare what parliaments <em>said</em> or what they said{" "}
          <em>about the same things</em>. Removing repeated texts moves France
          above the UK in the raw ranking as well. Selection, not temperament,
          is doing much of the work.
        </p>
        <ChartFigure
          label="Figure 5"
          title="There is no universal trajectory"
          note="early vs late covered years"
          caption="Change in mean anger score between each institution's early and late covered years. Anger rises in the US and Italy and falls in the French chambers and the UK Commons — the white book reports a single combined figure for the latter group. Descriptive associations, not causal effects."
        >
          <AngerTrajectories />
        </ChartFigure>
        <p>
          The &ldquo;parliaments are getting angrier&rdquo; narrative does not
          survive contact with five institutions. Soft-topic decomposition
          finds a positive agenda component in all five — but the within-topic
          component is larger in absolute value in each, so composition and
          conduct pull in different directions. Crises differ too: around the
          Yellow Vests reference date the French National Assembly rises .0314
          while the Senate is nearly unchanged; around the first lockdown both
          decline.
        </p>
        <p>
          The practical output is an observatory rather than an index. The live
          app lets you filter by chamber, topic, emotion and period, compare raw
          against context-adjusted scores, and return to the transcripts where
          available.
        </p>
        <p className="text-sm">
          <SourceLink href={APP}>
            → AgoraMetrics: Parliamentary Discourse Observatory
          </SourceLink>
        </p>
      </Section>

      <Section title="What the patterns survive">
        <p>
          Several headline trends partly dissolve under methodological
          controls, which we think is the most useful thing the paper reports.
          Ceremonial speech — tributes, congratulations — grew from 4.7% to
          15.7% of Congress excerpts and scores +2.0 SD in valence; controlling
          for it cuts the Congress trend to +.10 SD per decade, so roughly{" "}
          <strong>40% of the &ldquo;warming&rdquo; is a shift in genre</strong>,
          not in debate tone. The Sénat&apos;s apparent calming (−.13 SD per
          decade) vanishes to −.01 once excerpt length and the share of
          transcribed &ldquo;!&rdquo; are controlled — and that share fell from
          41% of transcripts in 2012 to 18% in 2024, while a single
          &ldquo;!&rdquo; is worth +1.1 SD of arousal in our labels.
        </p>
        <p>
          What survives is behavioural: excerpts carrying an interruption cue
          score +.43 SD (Commons) to +.96 SD (Congress) higher in arousal even
          under the annotation-trained blend. But such cues nearly vanish from
          Assemblée transcripts after 2013 — 2–4.5% of excerpts in 2007–2013,
          at most 0.3% since 2014. Transcription practice shapes{" "}
          <em>measured</em> emotionality at least as much as politics does.
        </p>
      </Section>

      <Section title="Limitations">
        <p>
          <span className="font-medium text-stone-900">On the models.</span>{" "}
          Our 622 labels have unquantified reliability — single-annotator,
          produced under time pressure — and the arousal mismatch shows how a
          small self-labelled set can mislead model choice; multi-annotator
          labels aligned with the organisers&apos; definition are the priority.
          Our best valence and arousal scores come from{" "}
          <strong>separate submissions</strong>, and the combined file was
          never scored. The reconstructed English view degrades on long
          excerpts, where the chunk-weighted target is undefined. All reported
          trends are descriptive, not causal.
        </p>
        <p>
          <span className="font-medium text-stone-900">On AGORA.</span> The
          emotion scores are model outputs, not calibrated human measures.
          Corpus representativeness, cross-language equivalence and overlap
          with the scoring models&apos; own training corpora remain unverified,
          and historical coverage differs by institution. Independent
          multilingual human validation is still required. Scores should never
          be used to rank or sanction individuals — the observatory is built to
          send you back to the transcript, not to replace it.
        </p>
      </Section>

      <Section title="Sources">
        <ul className="space-y-2">
          <li>
            <SourceLink href={PDF}>
              Paper and white book (PDF)
            </SourceLink>{" "}
            — <em>Reading Parliamentary Affect with Few Labels</em> (Task 1) and{" "}
            <em>AGORA: Beyond anger — decoding the emotional dynamics of
            democracy</em> (Task 2 white book). A. Zakharenko, A. Akopov, A.
            Ouerghi, H. Seng, B. Ban, M. Missaoui, Hi!ckathon 2026.
          </li>
          <li>
            <SourceLink href={REPO}>
              github.com/senghok510/hackathon_hiparis_gr48
            </SourceLink>{" "}
            — full pipeline, configs and leaderboard log. MIT licensed; the
            one-command demo reproduces a run in about 15 seconds on a laptop
            CPU.
          </li>
          <li>
            <SourceLink href={APP}>AgoraMetrics</SourceLink> — the live Task 2
            observatory.
          </li>
          <li>
            <SourceLink href={DIAGRAM}>architecture.drawio</SourceLink> — the
            editable draw.io source for Figure 2, openable at diagrams.net.
          </li>
        </ul>
      </Section>

      <Section title="References">
        <ol className="space-y-1.5 text-sm text-stone-600">
          <li>
            L. I-K. Lin, &ldquo;A concordance correlation coefficient to
            evaluate reproducibility,&rdquo; <em>Biometrics</em>, 45(1):255–268,
            1989.
          </li>
          <li>
            S. M. Mohammad, &ldquo;NRC VAD Lexicon v2,&rdquo; arXiv:2503.23547,
            2025.
          </li>
          <li>
            J. Pennington, R. Socher and C. D. Manning, &ldquo;GloVe: Global
            vectors for word representation,&rdquo; <em>EMNLP</em>, 2014.
          </li>
          <li>
            J. Tiedemann and S. Thottingal, &ldquo;OPUS-MT: Building open
            translation services for the world,&rdquo; <em>EAMT</em>, 2020.
          </li>
          <li>
            J. Devlin, M.-W. Chang, K. Lee and K. Toutanova, &ldquo;BERT:
            Pre-training of deep bidirectional transformers for language
            understanding,&rdquo; <em>NAACL</em>, 2019.
          </li>
          <li>
            R. M. Dawes, &ldquo;The robust beauty of improper linear models in
            decision making,&rdquo; <em>American Psychologist</em>,
            34(7):571–582, 1979.
          </li>
          <li>
            G. Ke et al., &ldquo;LightGBM: A highly efficient gradient boosting
            decision tree,&rdquo; <em>NeurIPS</em>, 2017.
          </li>
          <li>
            T. Widmann and M. Wich, &ldquo;Creating and comparing dictionary,
            word embedding, and transformer-based models to measure discrete
            emotions in German political text,&rdquo;{" "}
            <em>Political Analysis</em>.
          </li>
          <li>ParlaCAP, arXiv:2602.16516.</li>
        </ol>
      </Section>
    </article>
  );
}
