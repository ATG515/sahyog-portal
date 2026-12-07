/**
 * Domain model for the Sahyog portal.
 *
 * These types are the contract between the UI and the data layer. The mock
 * adapter and a future HTTP adapter both speak these shapes, so a backend can
 * plug in without touching screens. Dates are ISO 8601 strings.
 */

export type ISODate = string;

export type Role = "hostel" | "judge" | "club" | "convener";

export type PrepLevel = "high" | "mid" | "low" | "none";

export type ThemeName = "neutral" | "rose" | "clay" | "sage" | "sea";

/* ---------- People and accounts (seeded by the backend) ---------- */

export interface Hostel {
  id: string;
  name: string; // "Kameng"
  username: string; // "hws.kameng"
  photo?: string; // results podium photo
}

export interface Club {
  id: string;
  name: string; // "Social Service Club"
  shortName: string; // "SSC"
  description: string;
  email: string;
  instagram?: string;
  username: string;
  /** The board itself can set problems but has no club account. */
  isBoard?: boolean;
}

export interface Judge {
  id: string;
  name: string; // "Dr. Meera Saikia"
  email: string; // also the login username
  psIds: string[];
}

export interface Convener {
  id: string;
  name: string;
  username: string;
}

export interface CoreTeamMember {
  id: string;
  name: string;
  role: string;
  email: string;
  photo: string;
}

/* ---------- Season ---------- */

export interface PrepLevelRules {
  level: PrepLevel;
  points: number; // max GC points
  maxTeam: number;
  duration: string; // "4 to 10 weeks"
  releaseAt: ISODate | null;
  deadline: ISODate | null;
}

export interface Season {
  id: string;
  name: string; // "Sahyog 2026"
  registrationClosesAt: ISODate;
  midEvaluationAt: ISODate;
  finalDeadline: ISODate;
  presentationsStart: ISODate;
  presentationsEnd: ISODate;
  resultsAt: ISODate;
  judgingDueAt: ISODate;
  lateWindowMinutes: number;
  latePenaltyPercent: number;
  prepLevels: PrepLevelRules[];
  rulebookUrl: string;
}

/* ---------- Problem statements ---------- */

export interface Resource {
  id: string;
  name: string;
  kind: "file" | "link";
  /** File extension for files ("PDF", "XLSX"), "Link" for links. */
  format: string;
  sizeBytes?: number;
  url?: string;
}

export interface Criterion {
  id: string;
  name: string;
  /** What judges look for. */
  description?: string;
  points: number;
}

export type PSPublishState = "draft" | "published";

export interface ProblemStatement {
  id: string;
  code: string; // "PS-01"
  title: string;
  shortTitle?: string; // "Food waste", for tight tables
  summary: string; // one-line summary, shown under the title
  problem: string; // overview, paragraphs separated by blank lines
  deliverables: string[]; // what hostels submit
  prep: PrepLevel;
  clubId: string;
  coverImage: string | null;
  releaseAt: ISODate | null;
  deadline: ISODate | null;
  rubric: Criterion[];
  resources: Resource[];
  publishState: PSPublishState;
  updatedAt: ISODate;
}

/* ---------- Entries (one per hostel per problem statement) ---------- */

export interface TeamMember {
  name: string;
  roll: string;
}

export interface SubmissionFile {
  id: string;
  name: string;
  format: string; // "PDF"
  sizeBytes: number;
}

export type EntryStatus = "registered" | "draft" | "submitted";

export interface Entry {
  id: string;
  psId: string;
  hostelId: string;
  /** Anonymous label judges and clubs see, e.g. "Entry A". */
  label: string;
  status: EntryStatus;
  team: TeamMember[];
  files: SubmissionFile[];
  prototypeUrl: string;
  videoUrl: string;
  summary: string;
  version: number;
  registeredAt: ISODate;
  updatedAt: ISODate;
  submittedAt: ISODate | null;
}

/* ---------- Judging ---------- */

export interface Score {
  id: string;
  judgeId: string;
  psId: string;
  entryId: string;
  /** criterionId -> points given */
  marks: Record<string, number>;
  comment: string;
  savedAt: ISODate;
}

export interface ScoreSubmission {
  judgeId: string;
  psId: string;
  submittedAt: ISODate;
}

/* ---------- Last year (static archive) ---------- */

export interface ArchiveStanding {
  rank: number;
  hostel: string;
  problemsEntered: number;
  bestFinish: string; // "1st · PS-1"
  points: number;
}

export interface ArchivePSResult {
  code: string; // "01"
  club: string;
  prep: string;
  title: string;
  podium: { hostel: string; points: number }[];
  winningEntryUrl: string;
}

export interface Archive {
  seasonName: string; // "Sahyog 2024–25"
  standings: ArchiveStanding[];
  byProblem: ArchivePSResult[];
}

/* ---------- Session ---------- */

export interface Session {
  role: Role;
  accountId: string;
  displayName: string; // "Kameng Hostel"
  greetingName: string; // "Kameng Hostel" | "Meera"
  initials: string;
}

export interface Credentials {
  role: Role;
  username: string;
  password: string;
}
