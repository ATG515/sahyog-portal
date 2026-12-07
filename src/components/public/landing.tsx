"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Lines } from "@/components/motion/lines";
import { LinkButton } from "@/components/ui/button";
import { Accordion } from "@/components/ui/accordion";
import { ArrowRight } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/states";
import { RULEBOOK_URL } from "@/components/layout/nav-links";
import type { PSCard as PSCardData } from "@/lib/api";
import { cn } from "@/lib/cn";
import { PREP_LABEL, PREP_ORDER } from "@/lib/domain";
import { fmtDay, fmtDayRange, fmtDayTime, fmtMonthYear } from "@/lib/format";
import { useNow } from "@/lib/hooks/now";
import { useProblems, useSeason } from "@/lib/hooks/queries";
import type { Season } from "@/lib/types";
import { PSCard } from "./ps-card";

/* ---------- Hero ---------- */

const HERO_PHOTOS = [
  {
    src: "/images/photo-workshop.png",
    w: 230,
    h: 300,
    rotate: 6,
    desk: "left-[1%] top-[120px] origin-top-left",
    mob: "left-0 top-[14px] w-[140px] h-[178px]",
  },
  {
    src: "/images/ps-presentation-day.png",
    w: 250,
    h: 180,
    rotate: -5,
    desk: "right-[1%] top-[68px] origin-top-right",
    mob: "right-0 top-0 w-[150px] h-[104px]",
  },
  {
    src: "/images/photo-mess-drive.png",
    w: 240,
    h: 310,
    rotate: 4,
    desk: "right-[2%] top-[520px] origin-bottom-right",
    mob: "left-[124px] top-[40px] w-[118px] h-[150px]",
  },
  {
    src: "/images/photo-on-campus.png",
    w: 220,
    h: 160,
    rotate: -7,
    desk: "left-[3.5%] top-[583px] origin-bottom-left",
    mob: "right-[2px] top-[128px] w-[136px] h-[96px]",
  },
];

/** What the hero counts down to: the next release, else the next milestone. */
function nextCountdown(season: Season, now: Date): { label: string; at: string } | null {
  const releases = PREP_ORDER.map((l) => season.prepLevels.find((p) => p.level === l)!)
    .filter((p) => p.releaseAt && new Date(p.releaseAt) > now)
    .sort((a, b) => a.releaseAt!.localeCompare(b.releaseAt!));
  const r = releases[0];
  if (r && r.level !== "none")
    return {
      label: `${PREP_LABEL[r.level]} problems drop in`,
      at: r.releaseAt!,
    };
  const milestones = [
    { label: "Submissions close in", at: season.finalDeadline },
    { label: "Presentations start in", at: season.presentationsStart },
    { label: "Results in", at: season.resultsAt },
  ];
  return milestones.find((m) => new Date(m.at) > now) ?? null;
}

function Countdown({ season }: { season: Season }) {
  const now = useNow();
  if (!now) return <div className="h-[50px]" />;
  const next = nextCountdown(season, now);
  if (!next) return <div className="h-[50px]" />;
  const ms = Math.max(0, new Date(next.at).getTime() - now.getTime());
  const days = Math.floor(ms / 86_400_000);
  const hrs = Math.floor((ms % 86_400_000) / 3_600_000);
  const min = Math.floor((ms % 3_600_000) / 60_000);
  const chips = [
    [days, "days"],
    [hrs, "hrs"],
    [min, "min"],
  ] as const;
  return (
    <div className="flex flex-col items-center gap-3 md:flex-row" aria-live="off">
      <p className="text-small text-muted">{next.label}</p>
      <div className="flex gap-3" aria-label={`${days} days, ${hrs} hours, ${min} minutes`}>
        {chips.map(([n, unit]) => (
          <span key={unit} className="flex items-baseline gap-1 rounded-sm bg-panel px-3 py-1.5">
            <span className="text-h4">{String(n).padStart(2, "0")}</span>
            <span className="text-caption">{unit}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function Hero({ season }: { season: Season | undefined }) {
  return (
    <section className="relative mx-auto w-full max-w-[1440px] overflow-hidden lg:h-[860px]">
      {/* Desktop photos, scattered around the wordmark */}
      <div aria-hidden className="hidden lg:block">
        {HERO_PHOTOS.map((p) => (
          <div key={p.src} data-reveal="up" className={cn("absolute scale-[0.78] xl:scale-100", p.desk)}>
            <Image
              src={p.src}
              alt=""
              width={p.w}
              height={p.h}
              priority
              className="rounded-md object-cover"
              style={{
                width: p.w,
                height: p.h,
                transform: `rotate(${p.rotate}deg)`,
              }}
            />
          </div>
        ))}
      </div>

      <div className="relative flex flex-col items-center gap-12 px-4 pt-10 pb-16 text-center md:pt-16 lg:absolute lg:top-1/2 lg:left-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:gap-20 lg:p-0">
        <div className="flex flex-col items-center gap-6 md:gap-8">
          <Lines as="h1" className="text-display">
            Sahyog
          </Lines>
          <Lines as="p" className="text-h2 md:whitespace-nowrap">
            Solve for the campus.
            <br className="md:hidden" /> <em>Win for your hostel.</em>
          </Lines>
        </div>
        <div data-reveal="up" className="flex w-full flex-col gap-3 md:w-auto md:flex-row">
          <LinkButton href="/problem-statements" variant="filled" size="lg" icon="arrow" full className="md:w-auto">
            Explore problem statements
          </LinkButton>
          <LinkButton href={RULEBOOK_URL} target="_blank" size="lg" icon="download" full className="md:w-auto">
            Download rulebook
          </LinkButton>
        </div>
        <div data-reveal="up">{season ? <Countdown season={season} /> : <div className="h-[50px]" />}</div>
      </div>

      {/* Mobile and tablet collage */}
      <div aria-hidden className="relative mx-4 mb-16 h-[240px] sm:mx-auto sm:w-[400px] lg:hidden">
        {HERO_PHOTOS.map((p) => (
          <div key={p.src} data-reveal="up" className={cn("absolute", p.mob)}>
            <div
              className="relative size-full overflow-hidden rounded-md"
              style={{ transform: `rotate(${p.rotate}deg)` }}
            >
              <Image src={p.src} alt="" fill sizes="150px" className="object-cover" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- What is Sahyog ---------- */

function WhatIs() {
  return (
    <section className="bg-panel px-4 py-14 md:px-[141px] md:py-[120px]">
      <div
        data-reveal="up"
        className="mx-auto flex min-h-[560px] max-w-[700px] flex-col items-center justify-center gap-6 rounded-[200px] bg-surface px-8 py-20 text-center md:aspect-square md:rounded-full md:px-[70px] md:py-0"
      >
        <Lines as="h2" className="max-w-[560px] text-h2">
          The GC event where <em>helping</em> the campus is the competition
        </Lines>
        <Lines as="p" className="max-w-[480px] text-body">
          Clubs of the Students’ Welfare Board set real problems about student life and social impact. Each hostel picks
          the ones it can move, builds a solution, presents it to judges and earns GC points for its tally.
        </Lines>
      </div>
    </section>
  );
}

/* ---------- Problems ---------- */

/** One problem per prep level, so the section shows the range. */
function pickProblems(all: PSCardData[]): PSCardData[] {
  const picked = PREP_ORDER.slice(0, 3)
    .map((l) => all.find((p) => p.prep === l))
    .filter((p): p is PSCardData => !!p);
  for (const p of all) if (picked.length < 3 && !picked.includes(p)) picked.push(p);
  return picked;
}

const STAGE = [
  { pos: "left-[40px] top-[262px]", tilt: "-rotate-4 hover:-rotate-1" },
  { pos: "left-[399px] top-[283px]", tilt: "rotate-2 hover:rotate-0" },
  { pos: "left-[758px] top-[246px]", tilt: "-rotate-5 hover:-rotate-2" },
];

function Problems() {
  const { data } = useProblems();
  const cards = data ? pickProblems(data) : [];
  const track = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);

  return (
    <section className="flex flex-col items-center gap-6 overflow-hidden px-4 py-16 md:gap-10 md:px-[141px] md:py-[120px]">
      {/* Desktop stage */}
      <div className="relative hidden h-[800px] w-[1158px] xl:block">
        <Lines as="p" aria-hidden className="absolute top-0 left-[207px] text-display">
          Problems
        </Lines>
        <h2 className="sr-only">Problems</h2>
        {cards.map((ps, i) => (
          <div key={ps.id} data-reveal="up" className={cn("absolute w-[360px]", STAGE[i].pos)}>
            <PSCard ps={ps} tilt={STAGE[i].tilt} />
          </div>
        ))}
        {!data &&
          STAGE.map((s, i) => <Skeleton key={i} className={cn("absolute h-[560px] w-[360px] rounded-md", s.pos)} />)}
      </div>

      {/* Mobile and tablet carousel */}
      <div className="flex w-full flex-col items-center gap-6 xl:hidden">
        <Lines as="h2" className="text-display">
          Problems
        </Lines>
        <div
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            const w = el.firstElementChild?.clientWidth ?? 1;
            setSlide(Math.round(el.scrollLeft / (w + 12)));
          }}
          className="-mx-4 flex w-[calc(100%+32px)] snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none]"
        >
          {cards.map((ps) => (
            <div key={ps.id} data-reveal="up" className="w-[300px] shrink-0 snap-start md:w-[360px]">
              <PSCard ps={ps} tilt="" className="h-full" />
            </div>
          ))}
          {!data && <Skeleton className="h-[460px] w-[300px] shrink-0 rounded-md" />}
        </div>
        <div className="flex gap-1.5" aria-hidden>
          {cards.map((ps, i) => (
            <span
              key={ps.id}
              className={cn("h-1.5 rounded-full transition-all", i === slide ? "w-[18px] bg-ink" : "w-1.5 bg-disabled")}
            />
          ))}
        </div>
      </div>

      <div data-reveal="up" className="flex w-full justify-center">
        <LinkButton href="/problem-statements" variant="filled" size="lg" fullMobile>
          View all problem statements
        </LinkButton>
      </div>
    </section>
  );
}

/* ---------- Season timeline ---------- */

const DAY = 86_400_000;
const CANVAS = 1158;
/** Below this width the chart keeps its full size and scrolls sideways (mobile). */
const FIT_MIN = 940;
const LABEL_COL = 150;

function Timeline({ season }: { season: Season }) {
  const now = useNow();
  const scroller = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0.33);
  // On wide screens the chart fits its column, so it never scrolls inside the section.
  const [cw, setCw] = useState(CANVAS);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = Math.floor(e.contentRect.width);
      setCw(w >= FIT_MIN ? w : CANVAS);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const levels = PREP_ORDER.map((l) => season.prepLevels.find((p) => p.level === l)!);
  const firstRelease =
    levels
      .map((l) => l.releaseAt)
      .filter(Boolean)
      .sort()[0] ?? season.registrationClosesAt;
  const startD = new Date(firstRelease);
  // Start on the 1st of the month of the first release, in India time.
  const start = new Date(Date.UTC(startD.getUTCFullYear(), startD.getUTCMonth(), 1) - 5.5 * 3_600_000).getTime();
  const end = new Date(season.resultsAt).getTime() + DAY;
  const pxPerDay = (cw - LABEL_COL) / ((end - start) / DAY);
  const x = (iso: string | Date) => LABEL_COL + ((new Date(iso).getTime() - start) / DAY) * pxPerDay;

  const milestones = [
    {
      label: "Registration closes",
      short: "Registration closes",
      at: season.registrationClosesAt,
      show: fmtDay(season.registrationClosesAt),
    },
    {
      label: "Mid evaluation · High prep",
      short: "Mid evaluation",
      at: season.midEvaluationAt,
      show: fmtDay(season.midEvaluationAt),
    },
    {
      label: "Final deadline · all prep levels",
      short: "Final deadline",
      at: season.finalDeadline,
      show: fmtDayTime(season.finalDeadline),
    },
    {
      label: "Presentations and No prep round",
      short: "Presentations",
      at: season.presentationsStart,
      show: fmtDayRange(season.presentationsStart, season.presentationsEnd),
    },
    {
      label: "Results",
      short: "Results",
      at: season.resultsAt,
      show: fmtDay(season.resultsAt),
    },
  ];
  const nextIdx = now ? milestones.findIndex((m) => new Date(m.at) > now) : -1;

  const months: { label: string; x: number }[] = [];
  for (let t = start; t < end;) {
    const d = new Date(t + 5.5 * 3_600_000);
    const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - 5.5 * 3_600_000;
    const mid = Math.min(next, end);
    // Skip a sliver of a month at the end; its label would crowd Results.
    if ((mid - t) / DAY >= 10)
      months.push({
        label: fmtMonthYear(new Date(t + DAY)).split(" ")[0],
        x: x(new Date((t + mid) / 2)),
      });
    t = next;
  }
  const ticks: number[] = [];
  for (let t = start; t <= end; t += 7 * DAY) ticks.push(x(new Date(t)));

  useEffect(() => {
    // On small screens, start the chart scrolled to today.
    const el = scroller.current;
    if (!el || !now || el.scrollWidth <= el.clientWidth) return;
    el.scrollLeft = Math.max(0, x(now) - el.clientWidth / 2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now === null]);

  return (
    <section className="bg-surface px-4 py-16 md:px-[141px] md:py-[120px]">
      <div className="mx-auto flex max-w-[1158px] flex-col gap-12 md:gap-20">
        <div className="flex flex-col gap-10 lg:flex-row lg:gap-24">
          <div className="flex flex-1 flex-col gap-6">
            <Lines as="h2" className="text-h2 md:max-w-[460px]">
              One season, <em>four clocks</em>
            </Lines>
            <Lines as="p" className="text-body md:max-w-[440px]">
              Problem statements release by preparation level. The bigger the problem, the earlier it opens and the
              longer you get. Every level shares one final deadline, and No prep is solved on the day of presentations.
            </Lines>
          </div>
          <ol className="flex flex-col lg:w-[620px]">
            {milestones.map((m, i) => (
              <li
                key={m.label}
                data-reveal="up"
                className={cn(
                  "flex items-center gap-4 border-t border-ink py-[18px] md:gap-6",
                  i === nextIdx && "rounded-sm bg-panel px-4",
                )}
              >
                <span className="flex-1 text-h5 md:text-h4">{m.label}</span>
                {i === nextIdx && <span className="rounded-full bg-ink px-2.5 py-[5px] text-tag text-white">Next</span>}
                <span className="shrink-0 text-right text-small md:w-[140px]">{m.show}</span>
              </li>
            ))}
          </ol>
        </div>

        <div data-reveal="up">
          <div
            ref={scroller}
            onScroll={(e) => {
              const el = e.currentTarget;
              const max = el.scrollWidth - el.clientWidth;
              setProgress(max > 0 ? Math.min(1, (el.scrollLeft + el.clientWidth) / el.scrollWidth) : 1);
            }}
            className={cn(
              "-mx-4 px-4 [scrollbar-width:none] md:mx-0 md:px-0",
              cw === CANVAS ? "overflow-x-auto" : "overflow-x-visible",
            )}
          >
            <div
              className="relative h-[368px]"
              style={{ width: cw, minWidth: cw }}
              role="img"
              aria-label="Season timeline by prep level"
            >
              {[72, 136, 200, 264].map((top) => (
                <div key={top} className="absolute left-0 h-px w-full bg-grey-300" style={{ top }} />
              ))}
              <div className="absolute top-[328px] left-0 h-px w-full bg-disabled" />
              {ticks.map((tx) => (
                <div key={tx} className="absolute top-[328px] h-2 w-px bg-disabled" style={{ left: tx }} />
              ))}
              {months.map((m) => (
                <p
                  key={m.label}
                  className="absolute top-[344px] -translate-x-1/2 text-tag text-muted"
                  style={{ left: m.x }}
                >
                  {m.label}
                </p>
              ))}

              {/* Milestone lines */}
              {milestones.map((m, i) => {
                const mx = x(m.at);
                const last = i === milestones.length - 1;
                return (
                  <div key={m.label}>
                    <div className="absolute top-10 h-[288px] border-l border-dashed border-ink" style={{ left: mx }} />
                    <div
                      className={cn("absolute flex flex-col gap-0.5 text-caption", last ? "top-[336px]" : "top-0")}
                      style={last ? { right: Math.max(0, cw - mx - 18) } : { left: mx + 6 }}
                    >
                      <span>{m.short}</span>
                      <span className="text-muted">{last ? fmtDay(m.at) : m.show.split(",")[0]}</span>
                    </div>
                  </div>
                );
              })}

              {/* Level rows */}
              {levels.map((l, i) => {
                const top = 72 + i * 64;
                const open =
                  !!now && !!l.releaseAt && new Date(l.releaseAt) <= now && !!l.deadline && new Date(l.deadline) > now;
                const closed = !!now && !!l.deadline && new Date(l.deadline) <= now;
                const left = l.releaseAt ? x(l.releaseAt) : 0;
                const right = l.deadline ? x(l.deadline) : left;
                const width = Math.max(right - left, 20);
                const range = l.releaseAt && l.deadline ? fmtDayRange(l.releaseAt, l.deadline) : "";
                const label = closed
                  ? width > 200
                    ? `Closed · ${range}`
                    : "Closed"
                  : open
                    ? width > 200
                      ? `Open now · ${range}`
                      : range
                    : width > 200
                      ? `Opens ${fmtDay(l.releaseAt!)} · due ${fmtDay(l.deadline!)}`
                      : range;
                return (
                  <div key={l.level}>
                    <div className="absolute left-0 flex flex-col gap-0.5 bg-surface pr-2" style={{ top: top + 15 }}>
                      <span className="text-eyebrow">{PREP_LABEL[l.level]}</span>
                      <span className="text-caption text-muted">{l.points} pts</span>
                    </div>
                    {l.level === "none" ? (
                      <div className="absolute flex items-center gap-2" style={{ left: left - 10, top: top + 14 }}>
                        <span
                          className={cn(
                            "size-5 rounded-full border border-ink",
                            open ? "bg-panel" : closed ? "bg-subtle" : "bg-surface",
                          )}
                        />
                        <span className="text-small">{fmtDay(l.releaseAt!)}</span>
                      </div>
                    ) : (
                      <div
                        className={cn(
                          "absolute flex h-10 items-center overflow-hidden rounded-full px-4 text-small whitespace-nowrap",
                          open ? "bg-panel" : closed ? "bg-subtle text-muted" : "border border-ink bg-surface",
                        )}
                        style={{ left, top: top + 12, width }}
                      >
                        {label}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Today */}
              {now && x(now) > LABEL_COL && x(now) < cw && (
                <>
                  <div className="absolute top-16 h-[272px] w-0.5 bg-ink" style={{ left: x(now) - 1 }} />
                  <div
                    className="absolute top-[43px] -translate-x-1/2 rounded-full bg-ink px-2.5 py-1 text-tag whitespace-nowrap text-white"
                    style={{ left: x(now) }}
                  >
                    Today · {fmtDay(now)}
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-4 md:hidden">
            <div className="h-[3px] w-full rounded-full bg-grey-300">
              <div className="h-full rounded-full bg-ink" style={{ width: `${progress * 100}%` }} />
            </div>
            <p className="flex items-center gap-2 text-small text-muted">
              Swipe to see the whole season <ArrowRight size={14} />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Rules ---------- */

function Rules({ season }: { season: Season }) {
  const levels = PREP_ORDER.map((l) => season.prepLevels.find((p) => p.level === l)!);
  return (
    <section className="px-4 py-16 md:px-[141px] md:py-[120px]">
      <div
        data-reveal="up"
        className="mx-auto flex max-w-[1158px] flex-col gap-8 rounded-lg bg-surface p-5 md:gap-12 md:p-16"
      >
        <div className="flex flex-col gap-6">
          <Lines as="h2" className="text-h2">
            Points follow <em>preparation</em>
          </Lines>
        </div>
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {levels.map((l) => (
              <div key={l.level} data-reveal="up" className="flex flex-col gap-3 rounded-md bg-page p-4 md:p-6">
                <p className="text-small">{PREP_LABEL[l.level]}</p>
                <p className="text-h2">{l.points} pts</p>
                <div className="h-px w-full bg-ink" />
                <p className="text-small">
                  {l.duration}
                  <br />
                  Teams of up to {l.maxTeam}
                </p>
              </div>
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div data-reveal="up" className="flex flex-col gap-3 rounded-md bg-page p-4 md:p-8">
              <h3 className="text-h4">Deadlines are firm</h3>
              <p className="text-small md:max-w-[440px]">
                Up to {season.lateWindowMinutes} minutes late: −{season.latePenaltyPercent}% on points. After that the
                portal closes.
              </p>
            </div>
            <div data-reveal="up" className="flex flex-col gap-3 rounded-md bg-page p-4 md:p-8">
              <h3 className="text-h4">Fair play</h3>
              <p className="text-small md:max-w-[440px]">
                No hostel name, logo or colours in your files. Original work only; cite every source and tool.
              </p>
            </div>
          </div>
        </div>
        <div data-reveal="up" className="flex">
          <LinkButton href={RULEBOOK_URL} target="_blank" variant="filled" size="lg" icon="download" fullMobile>
            Download the rulebook (PDF)
          </LinkButton>
        </div>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */

function Faq({ season }: { season: Season | undefined }) {
  const late = season ? `${season.lateWindowMinutes} minutes` : "an hour";
  return (
    <section className="px-4 pt-8 pb-24 md:px-[141px] md:pt-[120px] md:pb-[160px]">
      <div className="mx-auto flex max-w-[1158px] flex-col gap-8 md:gap-12">
        <div className="flex flex-col gap-6">
          <Lines as="h2" className="text-h2">
            Questions hostels ask <em>first</em>
          </Lines>
        </div>
        <Accordion
          items={[
            {
              question: "Who logs in for my hostel?",
              answer: "The Hostel Welfare Secretary gets the hostel’s credentials by email.",
            },
            {
              question: "Do all problem statements open together?",
              answer:
                "No. High prep opens first, then Mid prep and Low prep. No prep opens on presentation day. Every level shares one final deadline.",
            },
            {
              question: "Can we edit after submitting?",
              answer: `Yes, until the deadline. Each new submission replaces the last. The late window of ${late} takes a penalty.`,
            },
            {
              question: "What can we submit?",
              answer:
                "Files up to 200 MB each, a prototype link and a video link, plus a short summary. Your team is added at submission.",
            },
            {
              question: "Where are updates posted?",
              answer: "On the SWB Instagram and by email to every Hostel Welfare Secretary.",
            },
          ]}
        />
      </div>
    </section>
  );
}

/* ---------- Page ---------- */

export function Landing() {
  const { data: season } = useSeason();
  return (
    <>
      <Hero season={season} />
      <WhatIs />
      <Problems />
      {season ? (
        <>
          <Timeline season={season} />
          <Rules season={season} />
        </>
      ) : (
        <div className="h-[900px] bg-surface" />
      )}
      <Faq season={season} />
    </>
  );
}
