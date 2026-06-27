import type { ReactNode } from "react";
import Link from "next/link";
import { ListChecksIcon, PlusIcon, ShieldCheckIcon, SproutIcon } from "lucide-react";
import { Logo } from "@/components/logo";
import { PhotoTile, type Photo } from "@/components/photo-tile";
import {
  CheckInPreview,
  DraftPreview,
  HeatmapPreview,
  LevelPreview,
  StreakPreview,
  TinyPreview,
  WorldPreview,
} from "@/components/preview/feature-previews";
import { TodayPreview } from "@/components/preview/today-preview";
import { Reveal } from "@/components/reveal";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import { FULL_XP, TINY_XP } from "@/lib/habits/progression";
import { MILESTONES } from "@/lib/habits/world";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const assurances = [
  { icon: ListChecksIcon, text: "Up to seven habits, so the list stays short" },
  { icon: ShieldCheckIcon, text: "One missed day won't break your streak" },
  { icon: SproutIcon, text: "Your garden never wilts on a missed day" },
];

const faqs = [
  {
    q: "What happens if I miss a day?",
    a: "Your streak holds for one missed day. Miss a second scheduled day in a row and it starts over. Days you didn't schedule never count against you. Habits you do a few times a week count their streak in weeks, and one missed week is forgiven.",
  },
  {
    q: "How many habits can I track?",
    a: "Up to seven at a time. You can archive a habit once it sticks and restore it later. Its history and the XP it earned stay with you.",
  },
  {
    q: "Do habits have to be daily?",
    a: "No. Pick every day, weekdays, or one to six days a week. A habit can be done or not, or a count like pages or glasses of water. Partial progress on a count still earns some XP.",
  },
  {
    q: "How does my world grow?",
    a: "Choose one of three companions. Each check-in moves it one step through eight regions and grows a plant for that habit. You can set up to three goals, and up to three quests arrive each week. Both pay bonus XP and steps. Leveling up grows your companion and unlocks accessories and skies. A missed day only pauses things.",
  },
  {
    q: "What does the AI do?",
    a: "One optional thing. When you add a habit, you can describe it in a sentence and AI fills in the form. Only that sentence is sent. You check the details and add the habit yourself, or skip the AI and fill in the form by hand.",
  },
];

function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <Reveal>
      <h2 className="text-center font-heading text-[44px] leading-none tracking-[-0.02em] text-balance sm:text-6xl">
        {children}
      </h2>
    </Reveal>
  );
}

function Step({ n, title, text, photo, tile }: { n: number; title: string; text: string; photo: Photo; tile: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PhotoTile
        photo={photo}
        sizes="(max-width: 1024px) 450px, 400px"
        className="flex min-h-[420px] items-center justify-center px-4 py-7 xl:px-6"
      >
        {tile}
      </PhotoTile>
      <div className="grid grid-cols-[28px_1fr] gap-y-1.5">
        <span aria-hidden className="text-lg leading-7 text-muted-foreground">{n}</span>
        <h3 className="text-lg leading-7 font-semibold tracking-[-0.01em]">{title}</h3>
        <p className="col-start-2 text-[15px] leading-[22px] text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

function Feature({ title, text, children, className }: { title: string; text: string; children: ReactNode; className?: string }) {
  return (
    <article className={cn("flex flex-col gap-4", className)}>
      {children}
      <div className="flex max-w-sm flex-col gap-1.5">
        <h3 className="text-lg leading-7 font-semibold tracking-[-0.01em]">{title}</h3>
        <p className="text-[15px] leading-[22px] text-muted-foreground">{text}</p>
      </div>
    </article>
  );
}

const tileClass = "flex min-h-[340px] items-center justify-center p-5 sm:p-10 md:min-h-[440px] md:p-5 lg:p-10";

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="flex flex-col gap-24 pb-24 sm:gap-32 sm:pb-32">
        <section className="mx-auto grid w-full max-w-[1280px] items-center gap-12 px-5 pt-8 sm:px-8 lg:grid-cols-2 lg:pt-12">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <h1 className="max-w-[560px] font-heading text-[52px] leading-[1.02] tracking-[-0.02em] text-balance motion-safe:animate-rise sm:text-7xl xl:text-[80px]">
              Small habits you can actually keep.
            </h1>
            <p className="mt-6 max-w-[480px] text-lg leading-7 text-pretty motion-safe:animate-rise motion-safe:[animation-delay:180ms]">
              Habitum is a calm habit tracker. Check off what you did today, build a streak that
              forgives the odd missed day, and watch a small world grow with you.
            </p>
            <Link href={routes.signup} className={cn(buttonVariants({ size: "lg" }), "mt-8 motion-safe:animate-rise motion-safe:[animation-delay:360ms]")}>
              Get started
            </Link>
            <ul className="mt-10 flex flex-col gap-3 text-left text-[13px] text-foreground/85 motion-safe:animate-rise motion-safe:[animation-delay:540ms] lg:mt-20">
              {assurances.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3">
                  <Icon aria-hidden className="size-4 shrink-0" strokeWidth={1.6} />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <PhotoTile
            photo="blossom"
            preload
            sizes="(max-width: 1024px) 100vw, 600px"
            className="flex items-center justify-center rounded-[28px] px-4 py-10 motion-safe:animate-rise motion-safe:[animation-delay:280ms] sm:rounded-[40px] sm:py-16 lg:min-h-[620px] lg:px-10"
          >
            <TodayPreview />
          </PhotoTile>
        </section>

        <section id="how-it-works" className="mx-auto flex w-full max-w-[1280px] scroll-mt-24 flex-col gap-12 px-5 sm:px-8">
          <SectionHeading>A minute a day.</SectionHeading>
          <ol className="mx-auto grid w-full max-w-md gap-12 lg:max-w-none lg:grid-cols-3 lg:gap-6 xl:gap-10">
            <Reveal as="li" delay={0}>
              <Step
                n={1}
                title="Add a habit"
                text="Fill in a short form, or describe the habit in a sentence and let AI fill in the target, schedule and cue for you to check."
                photo="lavender"
                tile={<DraftPreview />}
              />
            </Reveal>
            <Reveal as="li" delay={180}>
              <Step
                n={2}
                title="Check in"
                text={`Open Today and log what you did. A check-in earns ${FULL_XP} XP and keeps your streak going.`}
                photo="sunflowers"
                tile={<CheckInPreview />}
              />
            </Reveal>
            <Reveal as="li" delay={360}>
              <Step
                n={3}
                title="Watch it grow"
                text="Travel with a companion who grows as you level up. Set goals and finish weekly quests for bonus XP and steps."
                photo="lake"
                tile={<WorldPreview />}
              />
            </Reveal>
          </ol>
        </section>

        <section id="features" className="mx-auto flex w-full max-w-[1104px] scroll-mt-24 flex-col gap-12 px-5 sm:px-8">
          <SectionHeading>Built to keep you going.</SectionHeading>
          <div className="grid items-start gap-x-6 gap-y-12 md:grid-cols-2 lg:gap-x-12">
            <div className="flex flex-col gap-12">
              <Reveal>
                <Feature
                  title="Miss once, keep the streak."
                  text="Life gets in the way. A single missed day is forgiven automatically, so one off day doesn't undo weeks of effort."
                >
                  <PhotoTile photo="tulips" className={cn(tileClass, "lg:min-h-[500px]")}>
                    <StreakPreview />
                  </PhotoTile>
                </Feature>
              </Reveal>
              <Reveal>
                <Feature
                  title="Progress without the pressure."
                  text={`Earn XP, level up and collect ${MILESTONES.length} achievements. There are no leaderboards and nothing to buy.`}
                >
                  <PhotoTile photo="wheat" className={cn(tileClass, "min-h-[320px] md:min-h-[380px]")}>
                    <LevelPreview />
                  </PhotoTile>
                </Feature>
              </Reveal>
            </div>
            <div className="flex flex-col gap-12 md:pt-20">
              <Reveal delay={180}>
                <Feature
                  title="See the bigger picture."
                  text="Every habit has a 90-day heatmap, your best streak and your completion rates, which say more than a streak alone."
                >
                  <PhotoTile photo="grass" className={tileClass}>
                    <HeatmapPreview />
                  </PhotoTile>
                </Feature>
              </Reveal>
              <Reveal delay={180}>
                <Feature
                  title="A fallback for busy days."
                  text={`Give any habit a tiny version. On a packed evening, two pages still keep your streak and earn ${TINY_XP} XP.`}
                >
                  <PhotoTile photo="fern" className={cn(tileClass, "min-h-[320px] md:min-h-[380px]")}>
                    <TinyPreview />
                  </PhotoTile>
                </Feature>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto flex w-full max-w-3xl scroll-mt-24 flex-col gap-10 px-5 sm:px-8">
          <SectionHeading>Questions</SectionHeading>
          <Reveal>
            <div className="divide-y border-y">
              {faqs.map(({ q, a }) => (
                <details key={q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-medium transition-opacity duration-200 hover:opacity-70 [&::-webkit-details-marker]:hidden">
                    {q}
                    <PlusIcon aria-hidden className="size-4 shrink-0 transition-transform duration-400 group-open:rotate-45 motion-reduce:transition-none" />
                  </summary>
                  <p className="max-w-xl pb-5 text-[15px] leading-6 text-muted-foreground motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-400">{a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </section>

        <section className="mx-auto w-full max-w-[1280px] px-5 sm:px-8">
          <Reveal>
            <PhotoTile
              photo="shore"
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="flex items-center justify-center rounded-[28px] px-4 py-16 text-center sm:rounded-[40px] sm:py-24"
            >
              <div className="flex max-w-xl flex-col items-center gap-8 rounded-[28px] bg-card px-6 py-10 shadow-float sm:px-14 sm:py-14">
                <SectionHeading>Start with one habit today.</SectionHeading>
                <Link href={routes.signup} className={buttonVariants({ size: "lg" })}>
                  Get started
                </Link>
              </div>
            </PhotoTile>
          </Reveal>
        </section>
      </main>

      <footer className="bg-secondary">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
            <a href="#how-it-works" className="transition-opacity duration-200 hover:opacity-60">How it works</a>
            <a href="#features" className="transition-opacity duration-200 hover:opacity-60">Features</a>
            <a href="#faq" className="transition-opacity duration-200 hover:opacity-60">FAQ</a>
            <Link href={routes.login} className="transition-opacity duration-200 hover:opacity-60">Sign in</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
