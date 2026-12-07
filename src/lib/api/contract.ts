/**
 * The API contract every screen talks to.
 *
 * Screens never touch storage or fetch directly: they call `api` from
 * `@/lib/api`. Two adapters implement this interface:
 *   - `mock`: in-browser data with localStorage, used by the prototype.
 *   - `http`: a REST client stub for the real backend (see http.ts).
 * Switch with NEXT_PUBLIC_API_MODE=mock|http.
 *
 * Methods return view models shaped for the screens, so the backend owns
 * the business rules (status, anonymity, scoring) rather than the UI.
 */

import type {
  Archive,
  Club,
  CoreTeamMember,
  Credentials,
  Criterion,
  Entry,
  Hostel,
  ISODate,
  Judge,
  PrepLevel,
  ProblemStatement,
  Resource,
  Score,
  Season,
  Session,
  SubmissionFile,
  TeamMember,
} from "../types";

/* ---------- Errors ---------- */

export type ApiErrorCode = "unauthorised" | "forbidden" | "not_found" | "invalid" | "closed" | "conflict";

export class ApiError extends Error {
  constructor(
    public code: ApiErrorCode,
    message: string,
    /** Field-level messages keyed by input name. */
    public fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/* ---------- View models ---------- */

export type PublicPSStatus = { kind: "open" } | { kind: "coming_soon"; opensAt: ISODate } | { kind: "closed" };

export interface PSCard {
  id: string;
  code: string;
  title: string;
  /** "Food waste", for tight tables and tags. */
  shortTitle: string;
  prep: PrepLevel;
  coverImage: string | null;
  club: Pick<Club, "id" | "name" | "shortName">;
  status: PublicPSStatus;
}

export interface PSDetail extends PSCard {
  summary: string;
  problem: string;
  deliverables: string[];
  rubric: Criterion[];
  resources: Resource[];
  points: number;
  maxTeam: number;
  releaseAt: ISODate | null;
  deadline: ISODate | null;
  midEvaluationAt: ISODate | null;
  presentationsStart: ISODate;
  presentationsEnd: ISODate;
  /** Present only for a signed-in hostel. */
  viewer?: { role: "hostel"; state: HostelPSState };
}

export interface Organisers {
  core: CoreTeamMember[];
  clubs: (Club & { psCodes: string[] })[];
}

/* Hostel */

export type HostelPSState =
  | { kind: "coming_soon"; opensAt: ISODate }
  | { kind: "not_registered" }
  | { kind: "registered" }
  | { kind: "draft" }
  | { kind: "submitted"; late: boolean }
  | { kind: "missed" }
  /** Closed before the hostel registered. */
  | { kind: "closed" };

export interface HostelPSRow {
  ps: PSCard;
  deadline: ISODate | null;
  state: HostelPSState;
}

export interface Workspace {
  ps: PSCard & { deadline: ISODate | null; maxTeam: number; deliverables: string[] };
  entry: Entry;
  /** False once the submission window closes. */
  editable: boolean;
  /** Set when inside the late window: penalty applies. */
  lateBy: number | null;
  closesAt: ISODate | null;
}

export interface SubmissionDraft {
  prototypeUrl: string;
  videoUrl: string;
  summary: string;
}

/* Judge */

export type JudgePSState =
  | { kind: "not_open"; opensAt: ISODate | null }
  | { kind: "to_score" }
  | { kind: "in_progress" }
  | { kind: "submitted" };

export interface JudgePSRow {
  ps: PSCard;
  scored: number;
  total: number;
  dueAt: ISODate;
  state: JudgePSState;
}

export interface JudgeEntryRow {
  entryId: string;
  label: string;
  total: number | null; // null = not scored yet
  max: number;
}

export interface JudgePSView {
  ps: PSCard;
  rubric: Criterion[];
  rows: JudgeEntryRow[];
  dueAt: ISODate;
  submittedAt: ISODate | null;
  /** All entries scored, not yet submitted. */
  canSubmit: boolean;
}

export interface JudgeEntryView {
  ps: PSCard;
  rubric: Criterion[];
  entryId: string;
  label: string;
  files: SubmissionFile[];
  links: { label: string; url: string }[];
  summary: string;
  score: Pick<Score, "marks" | "comment"> | null;
  locked: boolean;
  /** Next unscored entry, for "Save and next". */
  nextEntryId: string | null;
}

export interface JudgeReview {
  ps: PSCard;
  rubric: Criterion[];
  rows: { label: string; marks: Record<string, number>; total: number }[];
  submittedAt: ISODate;
  scored: number;
  total: number;
}

/* Club */

export type ClubPSState =
  | { kind: "draft"; step: number }
  | { kind: "scheduled"; opensAt: ISODate }
  | { kind: "live"; daysLeft: number }
  | { kind: "closed" };

export interface ClubPSSummary {
  ps: PSCard;
  state: ClubPSState;
  registered: number;
  submitted: number;
  deadline: ISODate | null;
}

export interface PSInput {
  title: string;
  prep: PrepLevel;
  coverImage: string | null;
  summary: string;
  problem: string;
  deliverables: string[];
  resources: Resource[];
  releaseAt: ISODate | null;
  deadline: ISODate | null;
  rubric: Criterion[];
}

export interface PSEditor {
  ps: ProblemStatement;
  /** Published problem statements can be edited until release. */
  editable: boolean;
}

export interface ClubTracking {
  ps: PSCard;
  state: ClubPSState;
  deadline: ISODate | null;
  stats: { registered: number; submitted: number; draft: number; daysLeft: number };
  /** Before the deadline: who has submitted, not what. */
  hostels: { name: string; teamSize: number; status: Entry["status"]; updatedAt: ISODate }[];
}

export interface ClubEntries {
  ps: PSCard;
  stats: { entries: number; late: number; missed: number };
  entries: {
    entryId: string;
    label: string;
    submittedAt: ISODate;
    fileCount: number;
    late: boolean;
  }[];
}

/* Convener */

export type ConvenerPSStage = "coming_soon" | "open" | "judging" | "judged";

export interface ConvenerOverview {
  seasonName: string;
  stats: { problems: number; hostels: number; entries: number; scoredPercent: number };
  rows: {
    ps: PSCard;
    entries: number;
    registered: number;
    scoredPercent: number;
    stage: ConvenerPSStage;
  }[];
}

export interface ConvenerPSDetail {
  ps: PSCard;
  stage: ConvenerPSStage;
  judges: { name: string; scored: number; total: number; submitted: boolean }[];
  entries: {
    label: string;
    hostel: string;
    status: Entry["status"] | "missed";
    submittedAt: ISODate | null;
    late: boolean;
    meanScore: number | null;
    points: number | null;
  }[];
}

export interface SeasonSettings {
  prepLevels: { level: PrepLevel; releaseAt: ISODate | null; deadline: ISODate | null }[];
  lateWindowMinutes: number;
  latePenaltyPercent: number;
}

export interface JudgeInput {
  name: string;
  email: string;
  psIds: string[];
}

export interface ResultsView {
  seasonName: string;
  /** False until at least one problem statement has scores. */
  ready: boolean;
  standings: {
    rank: number;
    hostel: Pick<Hostel, "id" | "name" | "photo">;
    points: number;
    bestPS: string | null;
  }[];
}

/* ---------- The contract ---------- */

export interface Api {
  /** Server time. The mock adapter can move it for demos. */
  now(): Promise<ISODate>;

  auth: {
    session(): Promise<Session | null>;
    login(credentials: Credentials): Promise<Session>;
    logout(): Promise<void>;
  };

  public: {
    season(): Promise<Season>;
    problemStatements(): Promise<PSCard[]>;
    problemStatement(id: string): Promise<PSDetail>;
    clubs(): Promise<Pick<Club, "id" | "name" | "shortName">[]>;
    organisers(): Promise<Organisers>;
    archive(): Promise<Archive>;
  };

  hostel: {
    dashboard(): Promise<HostelPSRow[]>;
    register(psId: string): Promise<void>;
    workspace(psId: string): Promise<Workspace>;
    saveTeam(psId: string, team: TeamMember[]): Promise<Entry>;
    addFiles(psId: string, files: { name: string; sizeBytes: number }[]): Promise<Entry>;
    removeFile(psId: string, fileId: string): Promise<Entry>;
    saveSubmission(psId: string, draft: SubmissionDraft): Promise<Entry>;
    submit(psId: string): Promise<Entry>;
  };

  judge: {
    dashboard(): Promise<JudgePSRow[]>;
    problem(psId: string): Promise<JudgePSView>;
    entry(psId: string, entryId: string): Promise<JudgeEntryView>;
    saveScore(psId: string, entryId: string, score: { marks: Record<string, number>; comment: string }): Promise<void>;
    submitScores(psId: string): Promise<void>;
    review(psId: string): Promise<JudgeReview>;
  };

  club: {
    dashboard(): Promise<{ club: Club; items: ClubPSSummary[] }>;
    createDraft(): Promise<ProblemStatement>;
    editor(psId: string): Promise<PSEditor>;
    saveDraft(psId: string, input: Partial<PSInput>): Promise<ProblemStatement>;
    publish(psId: string): Promise<ProblemStatement>;
    deleteDraft(psId: string): Promise<void>;
    tracking(psId: string): Promise<ClubTracking>;
    entries(psId: string): Promise<ClubEntries>;
    /** Returns a URL the browser can download. */
    downloadEntry(psId: string, entryId: string): Promise<string>;
    downloadAll(psId: string): Promise<string>;
  };

  convener: {
    overview(): Promise<ConvenerOverview>;
    problem(psId: string): Promise<ConvenerPSDetail>;
    settings(): Promise<SeasonSettings>;
    saveSettings(settings: SeasonSettings): Promise<SeasonSettings>;
    judges(): Promise<(Judge & { psTitles: string[] })[]>;
    assignablePS(): Promise<PSCard[]>;
    addJudge(input: JudgeInput): Promise<Judge>;
    updateJudge(id: string, input: JudgeInput): Promise<Judge>;
    removeJudge(id: string): Promise<void>;
    results(): Promise<ResultsView>;
    resultsSheet(): Promise<string>;
  };
}

/** Demo-only controls, offered by the mock adapter. */
export interface DemoControls {
  setNow(iso: ISODate | null): void;
  getNow(): ISODate;
  reset(): void;
}
