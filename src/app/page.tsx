import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Fingerprint,
  Layers3,
  ScanLine,
  Sprout,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { getDemoAnalysis } from "@/lib/demo/analysis";
import { EvidenceBadge, EvidenceDrawer } from "@/components/analysis/evidence";

const steps = [
  {
    number: "01",
    icon: Layers3,
    title: "Bring the pieces together.",
    copy: "Journal entries, project notes, calendar exports. Start with the records that hold your year.",
  },
  {
    number: "02",
    icon: ScanLine,
    title: "Find the thread.",
    copy: "Explore monthly patterns and trace each finding back to its source evidence.",
  },
  {
    number: "03",
    icon: Sprout,
    title: "Move forward, intentionally.",
    copy: "Planning and story sharing are planned for a later phase. Start by understanding the records you have.",
  },
];

export default async function Home() {
  const snapshot = await getDemoAnalysis();
  const preview = snapshot.interpretation!.insights.find(
    (item) => item.id === "demo_garden_shift",
  )!;
  return (
    <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-20">
      <header className="flex min-h-24 flex-wrap items-center justify-between gap-4 border-b border-border py-5">
        <Brand />
        <nav
          aria-label="Main navigation"
          className="flex items-center gap-3 sm:gap-7"
        >
          <Link
            href="#how-it-works"
            className="hidden text-sm text-muted-foreground hover:text-foreground sm:block"
          >
            The approach
          </Link>
          <Button asChild variant="outline">
            <Link href="/demo">
              Check demo/sample data <ArrowUpRight />
            </Link>
          </Button>
        </nav>
      </header>
      <main id="main-content">
        <section className="grid items-center gap-4 pb-14 pt-16 lg:min-h-[660px] lg:grid-cols-[1.15fr_1fr] lg:py-20">
          <div className="relative z-10">
            <p className="eyebrow mb-7 flex items-center gap-3 text-primary">
              <span className="size-1.5 rounded-full bg-primary" />
              Your first review is free
            </p>
            <h1 className="editorial max-w-2xl text-6xl leading-[1.06] tracking-[-0.055em] sm:text-7xl xl:text-[88px]">
              Your year,
              <br />
              understood.
              <br />
              <span className="italic text-primary">Your next year,</span>
              <br />
              <span className="italic text-primary">intentional.</span>
            </h1>
            <p className="mt-8 max-w-md text-base leading-7 text-muted-foreground">
              Upload a few records and get one evidence-backed Gemini review
              before deciding whether to create an account.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/new">
                  Review my year free <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/demo">
                  Check demo/sample data <ArrowUpRight />
                </Link>
              </Button>
            </div>
          </div>
          <div
            aria-hidden="true"
            className="orbit-art relative mx-auto flex aspect-square w-full max-w-[480px] items-center justify-center overflow-hidden"
          >
            <div className="absolute size-[88%] rounded-full border border-border/60" />
            <div className="absolute size-[69%] rounded-full border border-border" />
            <div className="absolute size-[49%] rounded-full border border-primary/25" />
            <div className="absolute h-[1px] w-[94%] -rotate-45 bg-border/70" />
            <span className="absolute top-[10%] left-[36%] size-2 rounded-full bg-primary" />
            <span className="absolute right-[16%] bottom-[25%] size-3 rounded-full bg-[#b7a188]" />
            <div className="relative -rotate-6 rounded-sm border border-[#777969] bg-[#282b22] px-10 py-12 shadow-2xl sm:px-14">
              <p className="eyebrow text-primary">A moment to reflect</p>
              <p className="editorial my-8 text-5xl leading-tight tracking-tight">
                Look back.
                <br />
                <span className="italic text-primary">See more.</span>
              </p>
              <div className="h-px bg-primary/25" />
              <p className="mt-5 text-[10px] tracking-[0.22em] text-muted-foreground">
                THE NEXT CHAPTER STARTS HERE
              </p>
            </div>
            <span className="absolute right-[2%] bottom-[9%] font-serif text-sm italic text-muted-foreground">
              Every year has a thread.
            </span>
          </div>
        </section>
        <section
          aria-label="Try inspecting an insight"
          className="mb-14 grid gap-6 rounded-xl border border-border bg-card p-6 sm:p-10 md:grid-cols-2"
        >
          <div>
            <p className="eyebrow mb-5 text-primary">
              Fictional demo / Curated example
            </p>
            <EvidenceBadge level={preview.evidenceLevel} />
            <h2 className="editorial mt-5 text-3xl">{preview.title}</h2>
          </div>
          <div className="space-y-5">
            <p className="analysis-copy">{preview.explanation}</p>
            <p className="analysis-copy text-muted-foreground">
              {preview.limitations}
            </p>
            <EvidenceDrawer
              snapshot={snapshot}
              ids={preview.evidenceIds}
              title={preview.title}
            />
          </div>
        </section>
        <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-6">
          <p className="text-sm text-muted-foreground">
            Less hindsight bias.{" "}
            <span className="text-foreground">More honest perspective.</span>
          </p>
          <a
            href="#how-it-works"
            className="eyebrow flex min-h-11 items-center gap-3 text-muted-foreground"
          >
            Discover the approach <ArrowDown size={14} />
          </a>
        </div>
        <section id="how-it-works" className="scroll-mt-8 py-20">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="eyebrow mb-4 text-primary">
                From scattered records to a clearer picture
              </p>
              <h2 className="editorial text-4xl tracking-tight sm:text-5xl">
                A reflection with roots.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-muted-foreground">
              The experience we’re building connects your evidence, your
              questions, and your next chapter.
            </p>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {steps.map(({ number, icon: Icon, title, copy }) => (
              <article key={number} className="border-t border-border pt-6">
                <div className="mb-9 flex items-center justify-between">
                  <span className="font-mono text-xs text-muted-foreground">
                    {number} /
                  </span>
                  <Icon size={20} className="text-primary" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-medium tracking-tight">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  {copy}
                </p>
              </article>
            ))}
          </div>
        </section>
        <section className="mb-20 flex flex-col gap-6 rounded-xl border border-border bg-card p-8 sm:flex-row sm:items-start sm:p-10">
          <Fingerprint
            className="shrink-0 text-primary"
            size={30}
            aria-hidden="true"
          />
          <div>
            <p className="eyebrow mb-3 text-primary">
              Built around evidence. Guided by you.
            </p>
            <h2 className="editorial text-3xl">
              Your life deserves more than a confident guess.
            </h2>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">
              Our guiding principles: make evidence visible, acknowledge what is
              missing, and let you challenge the interpretation. Sharing will
              always be an explicit choice.
            </p>
          </div>
        </section>
      </main>
      <footer className="flex flex-col justify-between gap-5 border-t border-border py-8 sm:flex-row sm:items-center">
        <Brand />
        <p className="text-xs text-muted-foreground">
          A little reflection. A more intentional tomorrow.
        </p>
        <Link href="/demo" className="text-xs text-primary hover:underline">
          Check demo/sample data{" "}
          <ArrowRight className="ml-1 inline" size={13} />
        </Link>
      </footer>
    </div>
  );
}
