/**
 * Mock adapter: the whole backend, in the browser.
 *
 * Data lives in localStorage so a demo survives reloads. The adapter keeps a
 * demo clock that starts at a chosen moment in the season and then ticks in
 * real time. Records dated after the clock (scores, late submissions) stay
 * hidden until the clock passes them, so one seed covers the whole season.
 */

import {
  entryLabel,
  entryPoints,
  judgingOpen,
  minutesLate,
  prepRules,
  psPhase,
  rubricTotal,
  scoreTotal,
  shortTitle,
  submissionClosesAt,
} from "@/lib/domain";
import { daysUntil, fileFormat, initials } from "@/lib/format";
import type {
  Club,
  Entry,
  ISODate,
  Judge,
  PrepLevel,
  ProblemStatement,
  Role,
  Score,
  Session,
  SubmissionFile,
  TeamMember,
} from "@/lib/types";
import {
  ApiError,
  type Api,
  type ClubPSState,
  type ConvenerPSStage,
  type DemoControls,
  type HostelPSState,
  type JudgeInput,
  type JudgePSState,
  type PSCard,
  type PSDetail,
  type PSInput,
  type SeasonSettings,
} from "../contract";
import { createSeed, DB_VERSION, DEFAULT_NOW, type Db } from "./seed";

/* ---------- Storage ---------- */

const DB_KEY = "sahyog.db";
const CLOCK_KEY = "sahyog.clock";
const SESSION_KEY = "sahyog.session";

const hasStorage = () => typeof window !== "undefined" && !!window.localStorage;

let memoryDb: Db | null = null;

function load(): Db {
  if (memoryDb) return memoryDb;
  if (hasStorage()) {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Db;
        if (parsed.version === DB_VERSION) {
          memoryDb = parsed;
          return parsed;
        }
      }
    } catch {
      // Corrupt storage: fall through to a fresh seed.
    }
  }
  memoryDb = createSeed();
  return memoryDb;
}

function save(db: Db) {
  memoryDb = db;
  if (hasStorage()) localStorage.setItem(DB_KEY, JSON.stringify(db));
}

/* ---------- Demo clock ---------- */

interface Clock {
  /** Demo time when the clock was set. */
  base: ISODate;
  /** Real time when the clock was set, so demo time keeps ticking. */
  setAt: number;
}

function readClock(): Clock {
  if (hasStorage()) {
    try {
      const raw = localStorage.getItem(CLOCK_KEY);
      if (raw) return JSON.parse(raw) as Clock;
    } catch {
      // ignore
    }
  }
  return { base: DEFAULT_NOW, setAt: Date.now() };
}

function clockNow(): Date {
  const c = readClock();
  return new Date(new Date(c.base).getTime() + (Date.now() - c.setAt));
}

function writeClock(base: ISODate) {
  if (hasStorage()) localStorage.setItem(CLOCK_KEY, JSON.stringify({ base, setAt: Date.now() }));
}

/* ---------- Helpers ---------- */

const delay = () => new Promise((r) => setTimeout(r, 120 + Math.random() * 160));

/** Runs an API call after a short, network-like delay. */
async function call<T>(fn: () => T): Promise<T> {
  await delay();
  return structuredClone(fn());
}

const after = (iso: ISODate | null | undefined, now: Date) => !!iso && new Date(iso) > now;

/** What an entry looked like at `now`: a submission dated later is still a draft. */
function entryAt(e: Entry, now: Date): Entry | null {
  if (after(e.registeredAt, now)) return null;
  if (e.status === "submitted" && after(e.submittedAt, now)) {
    return {
      ...e,
      status: e.team.length || e.files.length ? "draft" : "registered",
      submittedAt: null,
      version: Math.max(1, e.version - 1),
      updatedAt: after(e.updatedAt, now) ? e.registeredAt : e.updatedAt,
    };
  }
  return e;
}

function visibleEntries(db: Db, now: Date, psId?: string): Entry[] {
  return db.entries
    .filter((e) => !psId || e.psId === psId)
    .map((e) => entryAt(e, now))
    .filter((e): e is Entry => !!e);
}

function visibleScores(db: Db, now: Date): Score[] {
  return db.scores.filter((s) => !after(s.savedAt, now));
}

function visibleSubmission(db: Db, now: Date, judgeId: string, psId: string) {
  return db.scoreSubmissions.find((s) => s.judgeId === judgeId && s.psId === psId && !after(s.submittedAt, now));
}

/** Small stable hash, used to shuffle entries before labelling them. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Submitted entries for a problem, in a stable shuffled order with
 * anonymous labels. Alphabetical order would give hostels away.
 */
function labelledSubmissions(db: Db, now: Date, psId: string): (Entry & { label: string; key: string })[] {
  return visibleEntries(db, now, psId)
    .filter((e) => e.status === "submitted")
    .sort((a, b) => hash(a.id) - hash(b.id))
    .map((e, i) => ({ ...e, label: entryLabel(i), key: anonKey(e.id) }));
}

/**
 * Opaque id for an entry, used wherever judges and clubs address one.
 * Stored ids name the hostel, so they never leave the adapter.
 */
function anonKey(entryId: string): string {
  return `e${hash(`sahyog:${entryId}`).toString(36)}`;
}

function findPS(db: Db, psId: string): ProblemStatement {
  const ps = db.problems.find((p) => p.id === psId);
  if (!ps) throw new ApiError("not_found", "This problem statement doesn’t exist.");
  return ps;
}

function clubOf(db: Db, ps: ProblemStatement): Club {
  return db.clubs.find((c) => c.id === ps.clubId) ?? db.clubs[0];
}

function toCard(db: Db, ps: ProblemStatement, now: Date): PSCard {
  const phase = psPhase(ps, now);
  const club = clubOf(db, ps);
  return {
    id: ps.id,
    code: ps.code,
    title: ps.title,
    shortTitle: shortTitle(ps),
    prep: ps.prep,
    coverImage: ps.coverImage,
    club: { id: club.id, name: club.name, shortName: club.shortName },
    status:
      phase === "open"
        ? { kind: "open" }
        : phase === "closed"
          ? { kind: "closed" }
          : { kind: "coming_soon", opensAt: ps.releaseAt ?? db.season.finalDeadline },
  };
}

const published = (db: Db) =>
  db.problems.filter((p) => p.publishState === "published").sort((a, b) => a.code.localeCompare(b.code));

/** True between release and the end of the late window. */
function acceptingWork(db: Db, ps: ProblemStatement, now: Date): boolean {
  if (ps.publishState !== "published" || !ps.releaseAt || after(ps.releaseAt, now)) return false;
  const closes = submissionClosesAt(ps, db.season);
  return !!closes && closes > now;
}

/* ---------- Sessions ---------- */

interface StoredSession {
  role: Role;
  accountId: string;
}

function readSession(): StoredSession | null {
  if (!hasStorage()) return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

/** "Dr. Meera Saikia" -> "Meera"; "Prof. R. Baruah" -> "Baruah". */
function firstName(name: string): string {
  const words = name.replace(/^(dr|prof|ms|mrs|mr)\.?\s+/i, "").split(/\s+/);
  return words.find((w) => !/^[A-Z]\.$/.test(w)) ?? words[0];
}

function toSession(db: Db, s: StoredSession): Session | null {
  switch (s.role) {
    case "hostel": {
      const h = db.hostels.find((x) => x.id === s.accountId);
      if (!h) return null;
      const name = `${h.name} Hostel`;
      return { role: "hostel", accountId: h.id, displayName: name, greetingName: name, initials: initials(name) };
    }
    case "judge": {
      const j = db.judges.find((x) => x.id === s.accountId);
      if (!j) return null;
      return {
        role: "judge",
        accountId: j.id,
        displayName: j.name,
        greetingName: firstName(j.name),
        initials: initials(j.name),
      };
    }
    case "club": {
      const c = db.clubs.find((x) => x.id === s.accountId);
      if (!c) return null;
      return { role: "club", accountId: c.id, displayName: c.name, greetingName: c.name, initials: initials(c.name) };
    }
    case "convener":
      return {
        role: "convener",
        accountId: db.convener.id,
        displayName: db.convener.name,
        greetingName: "Convener",
        initials: initials(db.convener.name),
      };
  }
}

function requireRole(role: Role): { db: Db; now: Date; accountId: string } {
  const db = load();
  const s = readSession();
  if (!s) throw new ApiError("unauthorised", "Log in to continue.");
  if (s.role !== role) throw new ApiError("forbidden", "This page isn’t for your account.");
  if (!toSession(db, s)) throw new ApiError("unauthorised", "Log in to continue.");
  return { db, now: clockNow(), accountId: s.accountId };
}

/* ---------- Hostel ---------- */

function hostelState(db: Db, ps: ProblemStatement, entry: Entry | undefined, now: Date): HostelPSState {
  const phase = psPhase(ps, now);
  if (phase === "scheduled" || phase === "draft") {
    return { kind: "coming_soon", opensAt: ps.releaseAt ?? db.season.finalDeadline };
  }
  const open = acceptingWork(db, ps, now);
  if (!entry) return open ? { kind: "not_registered" } : { kind: "closed" };
  if (entry.status === "submitted") return { kind: "submitted", late: minutesLate(entry, ps) > 0 };
  if (!open) return { kind: "missed" };
  return { kind: entry.status };
}

function hostelEntry(db: Db, hostelId: string, psId: string): Entry {
  const e = db.entries.find((x) => x.psId === psId && x.hostelId === hostelId);
  if (!e) throw new ApiError("not_found", "Register for this problem statement first.");
  return e;
}

/** Brings a stored entry to its state at `now` before it is edited. */
function settle(e: Entry, now: Date) {
  const v = entryAt(e, now);
  if (v) Object.assign(e, v);
}

function editableEntry(db: Db, hostelId: string, psId: string, now: Date) {
  const ps = findPS(db, psId);
  const entry = hostelEntry(db, hostelId, psId);
  if (!acceptingWork(db, ps, now)) throw new ApiError("closed", "Submissions for this problem statement are closed.");
  settle(entry, now);
  return { ps, entry };
}

function touch(entry: Entry, now: Date) {
  entry.updatedAt = now.toISOString();
  if (entry.status === "registered") entry.status = "draft";
}

const ROLL = /^\d{9}$/;

function validateTeam(team: TeamMember[], maxTeam: number) {
  const fields: Record<string, string> = {};
  team.forEach((m, i) => {
    if (!m.name.trim()) fields[`team.${i}.name`] = "Add a name";
    if (!ROLL.test(m.roll.trim())) fields[`team.${i}.roll`] = "Use the 9-digit roll number";
  });
  const rolls = team.map((m) => m.roll.trim());
  rolls.forEach((r, i) => {
    if (r && rolls.indexOf(r) !== i) fields[`team.${i}.roll`] = "Already in the team";
  });
  if (team.length === 0) throw new ApiError("invalid", "Add at least one team member.");
  if (team.length > maxTeam) throw new ApiError("invalid", `Teams can have up to ${maxTeam} members.`);
  if (Object.keys(fields).length) throw new ApiError("invalid", "Check the team details.", fields);
}

const isUrl = (s: string) => /^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#]\S*)?$/i.test(s.trim());

/* ---------- Judge ---------- */

function judgeDue(db: Db, ps: ProblemStatement): ISODate {
  const closes = submissionClosesAt(ps, db.season);
  if (closes && closes >= new Date(db.season.judgingDueAt)) return db.season.presentationsEnd;
  return db.season.judgingDueAt;
}

function judgeFor(db: Db, judgeId: string, psId: string): { judge: Judge; ps: ProblemStatement } {
  const judge = db.judges.find((j) => j.id === judgeId);
  if (!judge || !judge.psIds.includes(psId)) {
    throw new ApiError("forbidden", "You aren’t judging this problem statement.");
  }
  return { judge, ps: findPS(db, psId) };
}

/* ---------- Club ---------- */

function draftStep(ps: ProblemStatement): number {
  if (!ps.title.trim() || !ps.coverImage) return 1;
  if (!ps.summary.trim() || !ps.problem.trim() || ps.deliverables.length === 0) return 2;
  if (!ps.releaseAt || !ps.deadline || ps.rubric.length === 0) return 3;
  return 4;
}

function clubState(db: Db, ps: ProblemStatement, now: Date): ClubPSState {
  const phase = psPhase(ps, now);
  if (phase === "draft") return { kind: "draft", step: draftStep(ps) };
  if (phase === "scheduled") return { kind: "scheduled", opensAt: ps.releaseAt ?? db.season.finalDeadline };
  if (phase === "open") return { kind: "live", daysLeft: ps.deadline ? daysUntil(ps.deadline, now) : 0 };
  return { kind: "closed" };
}

function ownPS(db: Db, clubId: string, psId: string): ProblemStatement {
  const ps = findPS(db, psId);
  if (ps.clubId !== clubId) throw new ApiError("forbidden", "This problem statement belongs to another club.");
  return ps;
}

function nextCode(db: Db): string {
  const max = db.problems.reduce((m, p) => Math.max(m, Number(p.code.replace(/\D/g, "")) || 0), 0);
  return `PS-${String(max + 1).padStart(2, "0")}`;
}

function validatePS(ps: ProblemStatement) {
  const fields: Record<string, string> = {};
  if (!ps.title.trim()) fields.title = "Add a title";
  if (!ps.coverImage) fields.coverImage = "Add a cover photo";
  if (!ps.summary.trim()) fields.summary = "Add a summary";
  if (!ps.problem.trim()) fields.problem = "Describe the problem";
  if (ps.deliverables.filter((d) => d.trim()).length === 0) fields.deliverables = "Add what hostels submit";
  if (!ps.releaseAt) fields.releaseAt = "Pick a release date";
  if (!ps.deadline) fields.deadline = "Pick a deadline";
  if (ps.releaseAt && ps.deadline && new Date(ps.deadline) <= new Date(ps.releaseAt)) {
    fields.deadline = "Must be after the release";
  }
  if (ps.rubric.length === 0) fields.rubric = "Add at least one criterion";
  if (Object.keys(fields).length) throw new ApiError("invalid", "Some details are missing.", fields);
}

/** Placeholder download, so buttons do something real in the prototype. */
function blobUrl(text: string, type = "text/plain"): string {
  if (typeof URL === "undefined" || typeof Blob === "undefined") return "#";
  return URL.createObjectURL(new Blob([text], { type }));
}

/* ---------- Convener ---------- */

function convenerStage(db: Db, ps: ProblemStatement, now: Date): ConvenerPSStage {
  const phase = psPhase(ps, now);
  if (phase === "scheduled" || phase === "draft") return "coming_soon";
  if (!judgingOpen(ps, db.season, now)) return "open";
  const judges = db.judges.filter((j) => j.psIds.includes(ps.id));
  const done = judges.length > 0 && judges.every((j) => visibleSubmission(db, now, j.id, ps.id));
  return done ? "judged" : "judging";
}

/** Each entry's GC points from the scores visible now. */
function pointsByEntry(db: Db, now: Date) {
  const scores = visibleScores(db, now);
  const out: { entry: Entry; ps: ProblemStatement; points: number }[] = [];
  for (const ps of published(db)) {
    for (const entry of visibleEntries(db, now, ps.id)) {
      if (entry.status !== "submitted") continue;
      const s = scores.filter((x) => x.entryId === entry.id);
      const points = entryPoints({ ps, entry, scores: s, season: db.season });
      if (points !== null) out.push({ entry, ps, points });
    }
  }
  return out;
}

function validateJudge(db: Db, input: JudgeInput, ignoreId?: string) {
  const fields: Record<string, string> = {};
  if (!input.name.trim()) fields.name = "Add a name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) fields.email = "Use a valid email";
  else if (db.judges.some((j) => j.id !== ignoreId && j.email.toLowerCase() === input.email.trim().toLowerCase())) {
    fields.email = "Already a judge";
  }
  if (input.psIds.length === 0) fields.psIds = "Pick at least one problem statement";
  if (Object.keys(fields).length) throw new ApiError("invalid", "Check the judge’s details.", fields);
}

/* ---------- The adapter ---------- */

export const mockApi: Api = {
  now: () => call(() => clockNow().toISOString()),

  auth: {
    session: () =>
      call(() => {
        const s = readSession();
        return s ? toSession(load(), s) : null;
      }),

    login: ({ role, username, password }) =>
      call(() => {
        const db = load();
        const fields: Record<string, string> = {};
        const user = username.trim().toLowerCase();
        if (!user) fields.username = "Enter your username";
        if (!password) fields.password = "Enter your password";
        if (Object.keys(fields).length) throw new ApiError("invalid", "Enter your details.", fields);

        let accountId: string | undefined;
        if (role === "hostel") {
          accountId = db.hostels.find((h) => h.username === user || h.id === user)?.id;
        } else if (role === "judge") {
          accountId = db.judges.find((j) => j.email.toLowerCase() === user || j.id === user)?.id;
        } else if (role === "club") {
          accountId = db.clubs.find((c) => !c.isBoard && (c.username === user || c.email === user))?.id;
        } else if (user === db.convener.username) {
          accountId = db.convener.id;
        }
        if (!accountId) {
          throw new ApiError("invalid", "Wrong username or password.", {
            password: "Wrong username or password",
          });
        }
        const stored = { role, accountId };
        if (hasStorage()) localStorage.setItem(SESSION_KEY, JSON.stringify(stored));
        return toSession(db, stored)!;
      }),

    logout: () =>
      call(() => {
        if (hasStorage()) localStorage.removeItem(SESSION_KEY);
      }),
  },

  public: {
    season: () => call(() => load().season),

    problemStatements: () =>
      call(() => {
        const db = load();
        const now = clockNow();
        return published(db).map((ps) => toCard(db, ps, now));
      }),

    problemStatement: (id) =>
      call(() => {
        const db = load();
        const now = clockNow();
        const ps = findPS(db, id);
        if (ps.publishState !== "published") throw new ApiError("not_found", "This problem statement doesn’t exist.");
        const rules = prepRules(db.season, ps.prep);
        const detail: PSDetail = {
          ...toCard(db, ps, now),
          summary: ps.summary,
          problem: ps.problem,
          deliverables: ps.deliverables,
          rubric: ps.rubric,
          resources: ps.resources,
          points: rules.points,
          maxTeam: rules.maxTeam,
          releaseAt: ps.releaseAt,
          deadline: ps.deadline,
          midEvaluationAt: ps.prep === "high" ? db.season.midEvaluationAt : null,
          presentationsStart: db.season.presentationsStart,
          presentationsEnd: db.season.presentationsEnd,
        };
        const s = readSession();
        if (s?.role === "hostel") {
          const entry = visibleEntries(db, now, ps.id).find((e) => e.hostelId === s.accountId);
          detail.viewer = { role: "hostel", state: hostelState(db, ps, entry, now) };
        }
        return detail;
      }),

    clubs: () =>
      call(() =>
        load()
          .clubs.filter((c) => !c.isBoard)
          .map(({ id, name, shortName }) => ({ id, name, shortName })),
      ),

    organisers: () =>
      call(() => {
        const db = load();
        return {
          core: db.core,
          clubs: db.clubs
            .filter((c) => !c.isBoard)
            .map((c) => ({
              ...c,
              psCodes: published(db)
                .filter((p) => p.clubId === c.id)
                .map((p) => p.code),
            })),
        };
      }),

    archive: () => call(() => load().archive),
  },

  hostel: {
    dashboard: () =>
      call(() => {
        const { db, now, accountId } = requireRole("hostel");
        const mine = visibleEntries(db, now).filter((e) => e.hostelId === accountId);
        return published(db).map((ps) => ({
          ps: toCard(db, ps, now),
          deadline: ps.deadline,
          state: hostelState(
            db,
            ps,
            mine.find((e) => e.psId === ps.id),
            now,
          ),
        }));
      }),

    register: (psId) =>
      call(() => {
        const { db, now, accountId } = requireRole("hostel");
        const ps = findPS(db, psId);
        if (!acceptingWork(db, ps, now) || (ps.deadline && !after(ps.deadline, now))) {
          throw new ApiError("closed", "Registration for this problem statement is closed.");
        }
        if (db.entries.some((e) => e.psId === psId && e.hostelId === accountId)) return;
        const iso = now.toISOString();
        db.entries.push({
          id: `${psId}--${accountId}`,
          psId,
          hostelId: accountId,
          label: entryLabel(db.entries.filter((e) => e.psId === psId).length),
          status: "registered",
          team: [],
          files: [],
          prototypeUrl: "",
          videoUrl: "",
          summary: "",
          version: 1,
          registeredAt: iso,
          updatedAt: iso,
          submittedAt: null,
        });
        save(db);
      }),

    workspace: (psId) =>
      call(() => {
        const { db, now, accountId } = requireRole("hostel");
        const ps = findPS(db, psId);
        const entry = entryAt(hostelEntry(db, accountId, psId), now);
        if (!entry) throw new ApiError("not_found", "Register for this problem statement first.");
        const rules = prepRules(db.season, ps.prep);
        const closes = submissionClosesAt(ps, db.season);
        const late =
          ps.deadline && !after(ps.deadline, now)
            ? Math.ceil((now.getTime() - new Date(ps.deadline).getTime()) / 60_000)
            : null;
        const editable = acceptingWork(db, ps, now);
        return {
          ps: { ...toCard(db, ps, now), deadline: ps.deadline, maxTeam: rules.maxTeam, deliverables: ps.deliverables },
          entry,
          editable,
          lateBy: editable ? late : null,
          closesAt: closes ? closes.toISOString() : null,
        };
      }),

    saveTeam: (psId, team) =>
      call(() => {
        const { db, now, accountId } = requireRole("hostel");
        const { ps, entry } = editableEntry(db, accountId, psId, now);
        const clean = team.map((m) => ({ name: m.name.trim(), roll: m.roll.trim() }));
        validateTeam(clean, prepRules(db.season, ps.prep).maxTeam);
        entry.team = clean;
        touch(entry, now);
        save(db);
        return entry;
      }),

    addFiles: (psId, files) =>
      call(() => {
        const { db, now, accountId } = requireRole("hostel");
        const { entry } = editableEntry(db, accountId, psId, now);
        const tooBig = files.find((f) => f.sizeBytes > 200 * 1024 * 1024);
        if (tooBig) throw new ApiError("invalid", `${tooBig.name} is over 200 MB.`);
        if (entry.files.length + files.length > 10) throw new ApiError("invalid", "Add up to 10 files.");
        const added: SubmissionFile[] = files.map((f, i) => ({
          id: `f-${now.getTime().toString(36)}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          name: f.name,
          format: fileFormat(f.name),
          sizeBytes: f.sizeBytes,
        }));
        entry.files.push(...added);
        touch(entry, now);
        save(db);
        return entry;
      }),

    removeFile: (psId, fileId) =>
      call(() => {
        const { db, now, accountId } = requireRole("hostel");
        const { entry } = editableEntry(db, accountId, psId, now);
        entry.files = entry.files.filter((f) => f.id !== fileId);
        touch(entry, now);
        save(db);
        return entry;
      }),

    saveSubmission: (psId, draft) =>
      call(() => {
        const { db, now, accountId } = requireRole("hostel");
        const { entry } = editableEntry(db, accountId, psId, now);
        const fields: Record<string, string> = {};
        if (draft.prototypeUrl.trim() && !isUrl(draft.prototypeUrl)) fields.prototypeUrl = "Use a full link";
        if (draft.videoUrl.trim() && !isUrl(draft.videoUrl)) fields.videoUrl = "Use a full link";
        if (draft.summary.length > 600) fields.summary = "Keep it under 600 characters";
        if (Object.keys(fields).length) throw new ApiError("invalid", "Check the links.", fields);
        entry.prototypeUrl = draft.prototypeUrl.trim();
        entry.videoUrl = draft.videoUrl.trim();
        entry.summary = draft.summary.trim();
        touch(entry, now);
        save(db);
        return entry;
      }),

    submit: (psId) =>
      call(() => {
        const { db, now, accountId } = requireRole("hostel");
        const { entry } = editableEntry(db, accountId, psId, now);
        if (entry.team.length === 0) throw new ApiError("invalid", "Add your team first.");
        if (entry.files.length === 0 && !entry.prototypeUrl) {
          throw new ApiError("invalid", "Add at least one file or a prototype link.");
        }
        if (!entry.summary) throw new ApiError("invalid", "Add a short summary.");
        const resubmit = entry.submittedAt !== null;
        entry.status = "submitted";
        entry.version = resubmit ? entry.version + 1 : 1;
        entry.submittedAt = now.toISOString();
        entry.updatedAt = entry.submittedAt;
        save(db);
        return entry;
      }),
  },

  judge: {
    dashboard: () =>
      call(() => {
        const { db, now, accountId } = requireRole("judge");
        const judge = db.judges.find((j) => j.id === accountId)!;
        const scores = visibleScores(db, now).filter((s) => s.judgeId === judge.id);
        return judge.psIds
          .map((id) => db.problems.find((p) => p.id === id))
          .filter((ps): ps is ProblemStatement => !!ps)
          .sort((a, b) => a.code.localeCompare(b.code))
          .map((ps) => {
            const subs = labelledSubmissions(db, now, ps.id);
            const scored = subs.filter((e) => scores.some((s) => s.entryId === e.id)).length;
            const open = judgingOpen(ps, db.season, now);
            const state: JudgePSState = !open
              ? { kind: "not_open", opensAt: submissionClosesAt(ps, db.season)?.toISOString() ?? null }
              : visibleSubmission(db, now, judge.id, ps.id)
                ? { kind: "submitted" }
                : scored > 0
                  ? { kind: "in_progress" }
                  : { kind: "to_score" };
            return {
              ps: toCard(db, ps, now),
              scored: open ? scored : 0,
              total: open ? subs.length : 0,
              dueAt: judgeDue(db, ps),
              state,
            };
          });
      }),

    problem: (psId) =>
      call(() => {
        const { db, now, accountId } = requireRole("judge");
        const { judge, ps } = judgeFor(db, accountId, psId);
        if (!judgingOpen(ps, db.season, now)) throw new ApiError("closed", "Entries open after the deadline.");
        const scores = visibleScores(db, now).filter((s) => s.judgeId === judge.id);
        const rows = labelledSubmissions(db, now, psId).map((e) => {
          const s = scores.find((x) => x.entryId === e.id);
          return { entryId: e.key, label: e.label, total: s ? scoreTotal(s) : null, max: rubricTotal(ps) };
        });
        const submission = visibleSubmission(db, now, judge.id, psId);
        return {
          ps: toCard(db, ps, now),
          rubric: ps.rubric,
          rows,
          dueAt: judgeDue(db, ps),
          submittedAt: submission?.submittedAt ?? null,
          canSubmit: !submission && rows.length > 0 && rows.every((r) => r.total !== null),
        };
      }),

    entry: (psId, entryId) =>
      call(() => {
        const { db, now, accountId } = requireRole("judge");
        const { judge, ps } = judgeFor(db, accountId, psId);
        if (!judgingOpen(ps, db.season, now)) throw new ApiError("closed", "Entries open after the deadline.");
        const subs = labelledSubmissions(db, now, psId);
        const idx = subs.findIndex((e) => e.key === entryId);
        if (idx < 0) throw new ApiError("not_found", "This entry doesn’t exist.");
        const entry = subs[idx];
        const scores = visibleScores(db, now).filter((s) => s.judgeId === judge.id);
        const score = scores.find((s) => s.entryId === entry.id) ?? null;
        const rotated = [...subs.slice(idx + 1), ...subs.slice(0, idx)];
        const next = rotated.find((e) => !scores.some((s) => s.entryId === e.id)) ?? null;
        const links = [
          ...(entry.prototypeUrl ? [{ label: "Prototype", url: entry.prototypeUrl }] : []),
          ...(entry.videoUrl ? [{ label: "Video", url: entry.videoUrl }] : []),
        ];
        return {
          ps: toCard(db, ps, now),
          rubric: ps.rubric,
          entryId,
          label: entry.label,
          files: entry.files,
          links,
          summary: entry.summary,
          score: score ? { marks: score.marks, comment: score.comment } : null,
          locked: !!visibleSubmission(db, now, judge.id, psId),
          nextEntryId: next?.key ?? null,
        };
      }),

    saveScore: (psId, entryKey, input) =>
      call(() => {
        const { db, now, accountId } = requireRole("judge");
        const { judge, ps } = judgeFor(db, accountId, psId);
        if (!judgingOpen(ps, db.season, now)) throw new ApiError("closed", "Entries open after the deadline.");
        if (visibleSubmission(db, now, judge.id, psId)) {
          throw new ApiError("closed", "You’ve already submitted scores for this problem statement.");
        }
        const target = labelledSubmissions(db, now, psId).find((e) => e.key === entryKey);
        if (!target) throw new ApiError("not_found", "This entry doesn’t exist.");
        const entryId = target.id;
        const fields: Record<string, string> = {};
        const marks: Record<string, number> = {};
        for (const c of ps.rubric) {
          const v = input.marks[c.id];
          if (v === undefined || v === null || !Number.isFinite(v)) fields[c.id] = "Add a score";
          else if (!Number.isInteger(v) || v < 0 || v > c.points) fields[c.id] = `0 to ${c.points}`;
          else marks[c.id] = v;
        }
        if (Object.keys(fields).length) throw new ApiError("invalid", "Score every criterion.", fields);
        // Drop any future-dated score for this entry so the saved one wins.
        db.scores = db.scores.filter((s) => !(s.judgeId === judge.id && s.entryId === entryId));
        db.scores.push({
          id: `${judge.id}--${entryId}`,
          judgeId: judge.id,
          psId,
          entryId,
          marks,
          comment: input.comment.trim(),
          savedAt: now.toISOString(),
        });
        save(db);
      }),

    submitScores: (psId) =>
      call(() => {
        const { db, now, accountId } = requireRole("judge");
        const { judge, ps } = judgeFor(db, accountId, psId);
        if (!judgingOpen(ps, db.season, now)) throw new ApiError("closed", "Entries open after the deadline.");
        if (visibleSubmission(db, now, judge.id, psId)) return;
        const scores = visibleScores(db, now).filter((s) => s.judgeId === judge.id);
        const subs = labelledSubmissions(db, now, psId);
        if (subs.some((e) => !scores.some((s) => s.entryId === e.id))) {
          throw new ApiError("invalid", "Score every entry before you submit.");
        }
        db.scoreSubmissions = db.scoreSubmissions.filter((s) => !(s.judgeId === judge.id && s.psId === psId));
        db.scoreSubmissions.push({ judgeId: judge.id, psId, submittedAt: now.toISOString() });
        save(db);
      }),

    review: (psId) =>
      call(() => {
        const { db, now, accountId } = requireRole("judge");
        const { judge, ps } = judgeFor(db, accountId, psId);
        const submission = visibleSubmission(db, now, judge.id, psId);
        if (!submission) throw new ApiError("not_found", "You haven’t submitted scores yet.");
        const scores = visibleScores(db, now).filter((s) => s.judgeId === judge.id);
        const subs = labelledSubmissions(db, now, psId);
        const rows = subs
          .map((e) => {
            const s = scores.find((x) => x.entryId === e.id);
            return s ? { label: e.label, marks: s.marks, total: scoreTotal(s) } : null;
          })
          .filter((r): r is NonNullable<typeof r> => !!r);
        return {
          ps: toCard(db, ps, now),
          rubric: ps.rubric,
          rows,
          submittedAt: submission.submittedAt,
          scored: rows.length,
          total: subs.length,
        };
      }),
  },

  club: {
    dashboard: () =>
      call(() => {
        const { db, now, accountId } = requireRole("club");
        const club = db.clubs.find((c) => c.id === accountId)!;
        const items = db.problems
          .filter((p) => p.clubId === club.id)
          .sort((a, b) => (a.code || "zz").localeCompare(b.code || "zz"))
          .map((ps) => {
            const entries = visibleEntries(db, now, ps.id);
            return {
              ps: toCard(db, ps, now),
              state: clubState(db, ps, now),
              registered: entries.length,
              submitted: entries.filter((e) => e.status === "submitted").length,
              deadline: ps.deadline,
            };
          });
        return { club, items };
      }),

    createDraft: () =>
      call(() => {
        const { db, now, accountId } = requireRole("club");
        const id = `ps-${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
        const rules = prepRules(db.season, "high");
        const ps: ProblemStatement = {
          id,
          code: "",
          title: "",
          summary: "",
          problem: "",
          deliverables: [],
          prep: "high",
          clubId: accountId,
          coverImage: null,
          releaseAt: rules.releaseAt,
          deadline: rules.deadline,
          rubric: [],
          resources: [],
          publishState: "draft",
          updatedAt: now.toISOString(),
        };
        db.problems.push(ps);
        save(db);
        return ps;
      }),

    editor: (psId) =>
      call(() => {
        const { db, now, accountId } = requireRole("club");
        const ps = ownPS(db, accountId, psId);
        const phase = psPhase(ps, now);
        return { ps, editable: phase === "draft" || phase === "scheduled" };
      }),

    saveDraft: (psId, input: Partial<PSInput>) =>
      call(() => {
        const { db, now, accountId } = requireRole("club");
        const ps = ownPS(db, accountId, psId);
        const phase = psPhase(ps, now);
        if (phase !== "draft" && phase !== "scheduled") {
          throw new ApiError("closed", "Live problem statements can’t be edited.");
        }
        if (input.prep && input.prep !== ps.prep) {
          // A new prep level brings that level's dates with it.
          const rules = prepRules(db.season, input.prep);
          ps.releaseAt = rules.releaseAt;
          ps.deadline = rules.deadline;
        }
        Object.assign(ps, input, { updatedAt: now.toISOString() });
        if (ps.publishState === "published") validatePS(ps);
        save(db);
        return ps;
      }),

    publish: (psId) =>
      call(() => {
        const { db, now, accountId } = requireRole("club");
        const ps = ownPS(db, accountId, psId);
        validatePS(ps);
        if (ps.publishState === "draft") {
          ps.publishState = "published";
          ps.code = nextCode(db);
        }
        ps.updatedAt = now.toISOString();
        save(db);
        return ps;
      }),

    deleteDraft: (psId) =>
      call(() => {
        const { db, accountId } = requireRole("club");
        const ps = ownPS(db, accountId, psId);
        if (ps.publishState !== "draft") throw new ApiError("forbidden", "Only drafts can be deleted.");
        db.problems = db.problems.filter((p) => p.id !== psId);
        save(db);
      }),

    tracking: (psId) =>
      call(() => {
        const { db, now, accountId } = requireRole("club");
        const ps = ownPS(db, accountId, psId);
        const entries = visibleEntries(db, now, psId);
        const name = (id: string) => db.hostels.find((h) => h.id === id)?.name ?? id;
        const order = { submitted: 0, draft: 1, registered: 2 } as const;
        return {
          ps: toCard(db, ps, now),
          state: clubState(db, ps, now),
          deadline: ps.deadline,
          stats: {
            registered: entries.length,
            submitted: entries.filter((e) => e.status === "submitted").length,
            draft: entries.filter((e) => e.status !== "submitted").length,
            daysLeft: ps.deadline ? daysUntil(ps.deadline, now) : 0,
          },
          hostels: entries
            .sort((a, b) => order[a.status] - order[b.status] || b.updatedAt.localeCompare(a.updatedAt))
            .map((e) => ({
              name: `${name(e.hostelId)} Hostel`,
              teamSize: e.team.length,
              status: e.status,
              updatedAt: e.updatedAt,
            })),
        };
      }),

    entries: (psId) =>
      call(() => {
        const { db, now, accountId } = requireRole("club");
        const ps = ownPS(db, accountId, psId);
        if (!judgingOpen(ps, db.season, now)) throw new ApiError("closed", "Entries open after the deadline.");
        const subs = labelledSubmissions(db, now, psId);
        const all = visibleEntries(db, now, psId);
        return {
          ps: toCard(db, ps, now),
          stats: {
            entries: subs.length,
            late: subs.filter((e) => minutesLate(e, ps) > 0).length,
            missed: all.length - subs.length,
          },
          entries: subs.map((e) => ({
            entryId: e.key,
            label: e.label,
            submittedAt: e.submittedAt!,
            fileCount: e.files.length,
            late: minutesLate(e, ps) > 0,
          })),
        };
      }),

    downloadEntry: (psId, entryId) =>
      call(() => {
        const { db, now, accountId } = requireRole("club");
        const ps = ownPS(db, accountId, psId);
        const e = labelledSubmissions(db, now, psId).find((x) => x.key === entryId);
        if (!e) throw new ApiError("not_found", "This entry doesn’t exist.");
        return blobUrl(
          [
            `${ps.code} · ${ps.title}`,
            e.label,
            "",
            "Files:",
            ...e.files.map((f) => `  ${f.name}`),
            e.prototypeUrl ? `Prototype: ${e.prototypeUrl}` : "",
            e.videoUrl ? `Video: ${e.videoUrl}` : "",
            "",
            e.summary,
            "",
            "Prototype download: the real portal serves a zip of the entry's files.",
          ].join("\n"),
        );
      }),

    downloadAll: (psId) =>
      call(() => {
        const { db, now, accountId } = requireRole("club");
        const ps = ownPS(db, accountId, psId);
        const subs = labelledSubmissions(db, now, psId);
        return blobUrl(
          [
            `${ps.code} · ${ps.title}`,
            `${subs.length} entries`,
            "",
            ...subs.map((e) => `${e.label}: ${e.files.map((f) => f.name).join(", ")}`),
            "",
            "Prototype download: the real portal serves one zip with every entry.",
          ].join("\n"),
        );
      }),
  },

  convener: {
    overview: () =>
      call(() => {
        const { db, now } = requireRole("convener");
        const scores = visibleScores(db, now);
        let needed = 0;
        let done = 0;
        const rows = published(db).map((ps) => {
          const entries = visibleEntries(db, now, ps.id);
          const subs = entries.filter((e) => e.status === "submitted");
          const judges = db.judges.filter((j) => j.psIds.includes(ps.id));
          const open = judgingOpen(ps, db.season, now);
          const need = open ? subs.length * judges.length : 0;
          const got = open ? scores.filter((s) => s.psId === ps.id && subs.some((e) => e.id === s.entryId)).length : 0;
          needed += need;
          done += got;
          return {
            ps: toCard(db, ps, now),
            entries: subs.length,
            registered: entries.length,
            scoredPercent: need ? Math.round((got / need) * 100) : 0,
            stage: convenerStage(db, ps, now),
          };
        });
        const all = visibleEntries(db, now);
        return {
          seasonName: db.season.name,
          stats: {
            problems: rows.length,
            hostels: new Set(all.map((e) => e.hostelId)).size,
            entries: all.filter((e) => e.status === "submitted").length,
            scoredPercent: needed ? Math.round((done / needed) * 100) : 0,
          },
          rows,
        };
      }),

    problem: (psId) =>
      call(() => {
        const { db, now } = requireRole("convener");
        const ps = findPS(db, psId);
        const scores = visibleScores(db, now).filter((s) => s.psId === psId);
        const labelled = labelledSubmissions(db, now, psId);
        const closed = judgingOpen(ps, db.season, now);
        const name = (id: string) => db.hostels.find((h) => h.id === id)?.name ?? id;
        const judges = db.judges
          .filter((j) => j.psIds.includes(psId))
          .map((j) => ({
            name: j.name,
            scored: closed
              ? labelled.filter((e) => scores.some((s) => s.judgeId === j.id && s.entryId === e.id)).length
              : 0,
            total: closed ? labelled.length : 0,
            submitted: !!visibleSubmission(db, now, j.id, psId),
          }));
        const entries = visibleEntries(db, now, psId).map((e) => {
          const l = labelled.find((x) => x.id === e.id);
          const s = scores.filter((x) => x.entryId === e.id);
          const mean = s.length ? s.reduce((a, x) => a + scoreTotal(x), 0) / s.length : null;
          return {
            label: l?.label ?? "",
            hostel: `${name(e.hostelId)} Hostel`,
            status: e.status !== "submitted" && closed ? ("missed" as const) : e.status,
            submittedAt: e.submittedAt,
            late: minutesLate(e, ps) > 0,
            meanScore: mean === null ? null : Math.round(mean * 10) / 10,
            points: l ? entryPoints({ ps, entry: e, scores: s, season: db.season }) : null,
          };
        });
        entries.sort((a, b) => (a.label || "~").localeCompare(b.label || "~") || a.hostel.localeCompare(b.hostel));
        return { ps: toCard(db, ps, now), stage: convenerStage(db, ps, now), judges, entries };
      }),

    settings: () =>
      call(() => {
        const { db } = requireRole("convener");
        return {
          prepLevels: db.season.prepLevels.map((p) => ({
            level: p.level,
            releaseAt: p.releaseAt,
            deadline: p.deadline,
          })),
          lateWindowMinutes: db.season.lateWindowMinutes,
          latePenaltyPercent: db.season.latePenaltyPercent,
        };
      }),

    saveSettings: (settings: SeasonSettings) =>
      call(() => {
        const { db } = requireRole("convener");
        const fields: Record<string, string> = {};
        for (const p of settings.prepLevels) {
          if (p.releaseAt && p.deadline && new Date(p.deadline) <= new Date(p.releaseAt)) {
            fields[`${p.level}.deadline`] = "Must be after the release";
          }
        }
        if (settings.lateWindowMinutes < 0 || settings.lateWindowMinutes > 24 * 60) {
          fields.lateWindowMinutes = "0 to 1,440 minutes";
        }
        if (settings.latePenaltyPercent < 0 || settings.latePenaltyPercent > 100) {
          fields.latePenaltyPercent = "0 to 100%";
        }
        if (Object.keys(fields).length) throw new ApiError("invalid", "Check the dates.", fields);
        for (const p of settings.prepLevels) {
          const rules = db.season.prepLevels.find((r) => r.level === p.level);
          if (!rules) continue;
          // Problems still on the level's old dates move with it.
          for (const ps of db.problems.filter((x) => x.prep === (p.level as PrepLevel))) {
            if (ps.releaseAt === rules.releaseAt) ps.releaseAt = p.releaseAt;
            if (ps.deadline === rules.deadline) ps.deadline = p.deadline;
          }
          rules.releaseAt = p.releaseAt;
          rules.deadline = p.deadline;
        }
        db.season.lateWindowMinutes = Math.round(settings.lateWindowMinutes);
        db.season.latePenaltyPercent = Math.round(settings.latePenaltyPercent);
        save(db);
        return settings;
      }),

    judges: () =>
      call(() => {
        const { db } = requireRole("convener");
        return db.judges.map((j) => ({
          ...j,
          psTitles: j.psIds
            .map((id) => db.problems.find((p) => p.id === id))
            .filter((p): p is ProblemStatement => !!p)
            .map((p) => shortTitle(p)),
        }));
      }),

    assignablePS: () =>
      call(() => {
        const { db, now } = requireRole("convener");
        return published(db).map((ps) => toCard(db, ps, now));
      }),

    addJudge: (input) =>
      call(() => {
        const { db } = requireRole("convener");
        validateJudge(db, input);
        const base = input.email
          .trim()
          .toLowerCase()
          .split("@")[0]
          .replace(/[^a-z0-9]+/g, "-");
        let id = base;
        for (let n = 2; db.judges.some((j) => j.id === id); n++) id = `${base}-${n}`;
        const judge: Judge = { id, name: input.name.trim(), email: input.email.trim(), psIds: input.psIds };
        db.judges.push(judge);
        save(db);
        return judge;
      }),

    updateJudge: (id, input) =>
      call(() => {
        const { db } = requireRole("convener");
        const judge = db.judges.find((j) => j.id === id);
        if (!judge) throw new ApiError("not_found", "This judge doesn’t exist.");
        validateJudge(db, input, id);
        Object.assign(judge, { name: input.name.trim(), email: input.email.trim(), psIds: input.psIds });
        save(db);
        return judge;
      }),

    removeJudge: (id) =>
      call(() => {
        const { db } = requireRole("convener");
        db.judges = db.judges.filter((j) => j.id !== id);
        db.scores = db.scores.filter((s) => s.judgeId !== id);
        db.scoreSubmissions = db.scoreSubmissions.filter((s) => s.judgeId !== id);
        save(db);
      }),

    results: () =>
      call(() => {
        const { db, now } = requireRole("convener");
        const pts = pointsByEntry(db, now);
        const standings = db.hostels
          .map((h) => {
            const mine = pts.filter((p) => p.entry.hostelId === h.id);
            const best = [...mine].sort((a, b) => b.points - a.points)[0];
            return {
              hostel: { id: h.id, name: h.name, photo: h.photo },
              points: mine.reduce((s, p) => s + p.points, 0),
              bestPS: best ? shortTitle(best.ps) : null,
            };
          })
          .filter((s) => s.points > 0)
          .sort((a, b) => b.points - a.points || a.hostel.name.localeCompare(b.hostel.name))
          .map((s, i) => ({ rank: i + 1, ...s }));
        return { seasonName: db.season.name, ready: standings.length > 0, standings };
      }),

    resultsSheet: () =>
      call(() => {
        const { db, now } = requireRole("convener");
        const pts = pointsByEntry(db, now);
        const lines = ["Hostel,Problem statement,Points"];
        for (const p of pts) {
          const h = db.hostels.find((x) => x.id === p.entry.hostelId)?.name ?? p.entry.hostelId;
          lines.push(`${h},"${p.ps.code} ${p.ps.title}",${p.points}`);
        }
        return blobUrl(lines.join("\n"), "text/csv");
      }),
  },
};

/* ---------- Demo controls ---------- */

const listeners = new Set<() => void>();

export const mockDemo: DemoControls & { subscribe(fn: () => void): () => void } = {
  getNow: () => clockNow().toISOString(),
  setNow: (iso) => {
    writeClock(iso ?? DEFAULT_NOW);
    listeners.forEach((fn) => fn());
  },
  reset: () => {
    memoryDb = null;
    if (hasStorage()) {
      localStorage.removeItem(DB_KEY);
      localStorage.removeItem(CLOCK_KEY);
    }
    listeners.forEach((fn) => fn());
  },
  subscribe: (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
