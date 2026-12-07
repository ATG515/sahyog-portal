/**
 * Business rules shared by the data adapters. A real backend would own these;
 * the mock adapter imports them so the prototype behaves like the product.
 */

import type { Entry, PrepLevel, ProblemStatement, Score, Season } from "./types";

export const PREP_LABEL: Record<PrepLevel, string> = {
  high: "High prep",
  mid: "Mid prep",
  low: "Low prep",
  none: "No prep",
};

export const PREP_ORDER: PrepLevel[] = ["high", "mid", "low", "none"];

/** Public lifecycle of a published problem statement. */
export type PSPhase = "draft" | "scheduled" | "open" | "closed";

export function psPhase(ps: ProblemStatement, now: Date): PSPhase {
  if (ps.publishState === "draft") return "draft";
  if (!ps.releaseAt || new Date(ps.releaseAt) > now) return "scheduled";
  if (ps.deadline && new Date(ps.deadline) <= now) return "closed";
  return "open";
}

export function prepRules(season: Season, prep: PrepLevel) {
  const r = season.prepLevels.find((p) => p.level === prep);
  if (!r) throw new Error(`No rules for prep level ${prep}`);
  return r;
}

export function rubricTotal(ps: Pick<ProblemStatement, "rubric">): number {
  return ps.rubric.reduce((s, c) => s + c.points, 0);
}

export function scoreTotal(score: Pick<Score, "marks">): number {
  return Object.values(score.marks).reduce((s, n) => s + (Number.isFinite(n) ? n : 0), 0);
}

/** Minutes an entry was submitted after the deadline; 0 when on time. */
export function minutesLate(entry: Entry, ps: ProblemStatement): number {
  if (!entry.submittedAt || !ps.deadline) return 0;
  const diff = new Date(entry.submittedAt).getTime() - new Date(ps.deadline).getTime();
  return diff > 0 ? Math.ceil(diff / 60_000) : 0;
}

/** Hostels can submit until the deadline plus the late window. */
export function submissionClosesAt(ps: ProblemStatement, season: Season): Date | null {
  if (!ps.deadline) return null;
  return new Date(new Date(ps.deadline).getTime() + season.lateWindowMinutes * 60_000);
}

/** Judges see entries once the problem statement closes. */
export function judgingOpen(ps: ProblemStatement, season: Season, now: Date): boolean {
  const closes = submissionClosesAt(ps, season);
  return !!closes && closes <= now;
}

/** Labels entries "Entry A", "Entry B" in a stable order per problem statement. */
export function entryLabel(index: number): string {
  let n = index;
  let s = "";
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return `Entry ${s}`;
}

/**
 * GC points an entry earns: the problem's max points scaled by the mean judge
 * score, less the late penalty.
 */
export function entryPoints(args: {
  ps: ProblemStatement;
  entry: Entry;
  scores: Score[];
  season: Season;
}): number | null {
  const { ps, entry, scores, season } = args;
  if (scores.length === 0) return null;
  const max = rubricTotal(ps) || 100;
  const mean = scores.reduce((s, sc) => s + scoreTotal(sc), 0) / scores.length;
  const pts = prepRules(season, ps.prep).points * (mean / max);
  const penalty = minutesLate(entry, ps) > 0 ? season.latePenaltyPercent / 100 : 0;
  return Math.round(pts * (1 - penalty));
}

/** Short label for tight tables: the seeded short title, or the first words. */
export function shortTitle(ps: Pick<ProblemStatement, "title" | "shortTitle">): string {
  return ps.shortTitle ?? ps.title.split(" ").slice(0, 3).join(" ");
}
