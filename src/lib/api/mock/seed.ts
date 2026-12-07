/**
 * Seed data for the mock adapter. In production these records come from the
 * backend: hostel, club and judge accounts are created there, not in the UI.
 *
 * Some records are timestamped after the default demo time (for example
 * judges' scores). The mock adapter hides anything dated in the future, so
 * moving the demo clock forward reveals the season as it would unfold.
 */

import { entryLabel } from "@/lib/domain";
import type {
  Archive,
  Club,
  Convener,
  CoreTeamMember,
  Entry,
  Hostel,
  Judge,
  ProblemStatement,
  Score,
  ScoreSubmission,
  Season,
  TeamMember,
} from "@/lib/types";

/** ISO timestamp in India time. Month is 1-based. */
export function ist(y: number, m: number, d: number, h = 0, min = 0): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${y}-${pad(m)}-${pad(d)}T${pad(h)}:${pad(min)}:00+05:30`;
}

/** Default demo time: two days before the final deadline. */
export const DEFAULT_NOW = ist(2027, 2, 12, 21, 38);

export interface Db {
  version: number;
  season: Season;
  hostels: Hostel[];
  clubs: Club[];
  judges: Judge[];
  convener: Convener;
  core: CoreTeamMember[];
  problems: ProblemStatement[];
  entries: Entry[];
  scores: Score[];
  scoreSubmissions: ScoreSubmission[];
  archive: Archive;
}

export const DB_VERSION = 8;

const season: Season = {
  id: "s2026",
  name: "Sahyog 2026",
  registrationClosesAt: ist(2027, 1, 10, 23, 59),
  midEvaluationAt: ist(2027, 1, 24, 10, 0),
  finalDeadline: ist(2027, 2, 14, 23, 59),
  presentationsStart: ist(2027, 2, 21, 9, 0),
  presentationsEnd: ist(2027, 2, 22, 18, 0),
  resultsAt: ist(2027, 2, 28, 18, 0),
  judgingDueAt: ist(2027, 2, 20, 18, 0),
  lateWindowMinutes: 60,
  latePenaltyPercent: 10,
  rulebookUrl: "/files/sahyog-rulebook.pdf",
  prepLevels: [
    {
      level: "high",
      points: 600,
      maxTeam: 8,
      duration: "4 to 10 weeks",
      releaseAt: ist(2027, 1, 3, 9, 0),
      deadline: ist(2027, 2, 14, 23, 59),
    },
    {
      level: "mid",
      points: 400,
      maxTeam: 6,
      duration: "2 to 4 weeks",
      releaseAt: ist(2027, 1, 17, 9, 0),
      deadline: ist(2027, 2, 14, 23, 59),
    },
    {
      level: "low",
      points: 250,
      maxTeam: 4,
      duration: "4 to 7 days",
      releaseAt: ist(2027, 2, 7, 9, 0),
      deadline: ist(2027, 2, 14, 23, 59),
    },
    {
      level: "none",
      points: 150,
      maxTeam: 2,
      duration: "Solved on the spot",
      releaseAt: ist(2027, 2, 21, 9, 0),
      deadline: ist(2027, 2, 21, 17, 0),
    },
  ],
};

const hostelNames = [
  "Kameng",
  "Barak",
  "Lohit",
  "Brahmaputra",
  "Dihing",
  "Siang",
  "Manas",
  "Umiam",
  "Dhansiri",
  "Kapili",
  "Subansiri",
  "Dibang",
  "Disang",
  "Gaurang",
];

const hostelPhotos: Record<string, string> = {
  Kameng: "/images/hostel-kameng.png",
  Barak: "/images/hostel-barak.png",
  Brahmaputra: "/images/hostel-brahmaputra.png",
  Lohit: "/images/ps-campus-events.png",
  Siang: "/images/ps-electricity.png",
};

/** Group photos for hostels without their own, so the podium never shows a blank. */
const fallbackPhotos = [
  "/images/photo-on-campus.png",
  "/images/photo-mess-drive.png",
  "/images/photo-workshop.png",
  "/images/ps-lost-found.png",
];

const hostels: Hostel[] = hostelNames.map((name, i) => ({
  id: name.toLowerCase(),
  name,
  username: `hws.${name.toLowerCase()}`,
  photo: hostelPhotos[name] ?? fallbackPhotos[i % fallbackPhotos.length],
}));

const clubs: Club[] = [
  {
    id: "ssc",
    name: "Social Service Club",
    shortName: "SSC",
    description: "Runs drives and long-term projects that serve the campus and the villages around it.",
    email: "ssc@iitg.ac.in",
    instagram: "https://instagram.com",
    username: "ssc",
  },
  {
    id: "yec",
    name: "Youth Empowerment Club",
    shortName: "YEC",
    description: "Builds programmes that help students lead, organise and take ideas to the hostels.",
    email: "yec@iitg.ac.in",
    instagram: "https://instagram.com",
    username: "yec",
  },
  {
    id: "awareness",
    name: "Saathi Counselling Club",
    shortName: "SCC",
    description: "Runs peer support and counselling outreach for mental health and wellbeing across the hostels.",
    email: "awareness@iitg.ac.in",
    instagram: "https://instagram.com",
    username: "awareness",
  },
  {
    id: "aic",
    name: "Academic Initiative Club",
    shortName: "AIC",
    description: "Runs academic support, peer learning and study-space initiatives across the hostels.",
    email: "aic@iitg.ac.in",
    instagram: "https://instagram.com",
    username: "aic",
  },
  {
    id: "swb",
    name: "Students’ Welfare Board",
    shortName: "SWB",
    description: "The board that runs Sahyog.",
    email: "swb@iitg.ac.in",
    username: "swb",
    isBoard: true,
  },
];

const standardRubric = (prefix: string) => [
  { id: `${prefix}-c1`, name: "Understanding of the problem", points: 20 },
  { id: `${prefix}-c2`, name: "Feasibility on campus", points: 30 },
  { id: `${prefix}-c3`, name: "Impact", points: 30 },
  { id: `${prefix}-c4`, name: "Presentation", points: 20 },
];

const MB = 1024 * 1024;
/** Neutral file names: hostels keep their name out of every file. */
const DECKS = ["Pitch_deck.pdf", "Final_deck.pdf", "Proposal.pdf", "Presentation.pdf", "Solution_deck.pdf"];
const KB = 1024;

const problems: ProblemStatement[] = [
  {
    id: "food-waste",
    code: "PS-01",
    title: "Reduce food waste across hostel messes",
    shortTitle: "Food waste",
    summary: "Find out how much your mess throws away and why, then build a fix that lasts a whole semester.",
    problem:
      "Every hostel mess cooks for a few hundred students twice a day, and a share of it ends up in the bin. Measure how much your mess wastes and why, then build a fix that sticks for the whole semester.\n\nGood solutions change what happens in the mess, not only what people know. Run a pilot in your own hostel before the final deadline.",
    deliverables: [
      "A short report, up to 10 pages as a PDF, with your waste data from before and after the pilot.",
      "A working pilot in at least one hostel mess, shown with photos or video.",
      "A 7 minute presentation for the judges on 21 Feb.",
    ],
    prep: "high",
    clubId: "ssc",
    coverImage: "/images/ps-food-waste.png",
    releaseAt: ist(2027, 1, 3, 9, 0),
    deadline: ist(2027, 2, 14, 23, 59),
    rubric: standardRubric("fw"),
    resources: [
      { id: "fw-r1", name: "Mess waste data 2025", kind: "file", format: "XLSX", sizeBytes: 860 * KB },
      { id: "fw-r2", name: "Problem brief", kind: "file", format: "PDF", sizeBytes: 1.2 * MB },
      {
        id: "fw-r3",
        name: "Mess waste report 2025",
        kind: "link",
        format: "Link",
        url: "https://swb.iitg.ac.in",
      },
    ],
    publishState: "published",
    updatedAt: ist(2026, 12, 20, 18, 0),
  },
  {
    id: "electricity",
    code: "PS-02",
    title: "Cut electricity waste in hostel common rooms",
    shortTitle: "Electricity",
    summary: "Common rooms stay lit and cooled when nobody is in them. Find the waste and stop it.",
    problem:
      "Lights, fans and air conditioners in common rooms, TV rooms and corridors often run through the night. Nobody owns the switch, so nobody turns it off.\n\nMeasure how much power your hostel's shared spaces use, find where it goes to waste, and put a fix in place that does not depend on people remembering.",
    deliverables: [
      "A report, up to 8 pages as a PDF, with meter readings from before and after.",
      "A working fix in at least two shared spaces of your hostel.",
      "A 7 minute presentation for the judges on 21 Feb.",
    ],
    prep: "high",
    clubId: "aic",
    coverImage: "/images/ps-electricity.png",
    releaseAt: ist(2027, 1, 3, 9, 0),
    deadline: ist(2027, 2, 14, 23, 59),
    rubric: standardRubric("el"),
    resources: [
      { id: "el-r1", name: "Hostel meter readings 2025", kind: "file", format: "XLSX", sizeBytes: 540 * KB },
      { id: "el-r2", name: "Energy audit guide", kind: "link", format: "Link", url: "https://iitg.ac.in" },
    ],
    publishState: "published",
    updatedAt: ist(2026, 12, 21, 12, 0),
  },
  {
    id: "lost-found",
    code: "PS-03",
    title: "A lost and found that actually returns things",
    shortTitle: "Lost and found",
    summary: "Things go missing every day and most never find their way back. Build a system that returns them.",
    problem:
      "ID cards, bottles, chargers and umbrellas are lost across campus every day. Messages in group chats get buried and most items are never claimed.\n\nDesign and run a lost and found that people actually use, from the moment something is found to the moment it is back with its owner.",
    deliverables: [
      "A working lost and found service run from your hostel for at least two weeks.",
      "A short report with how many items were logged and returned.",
      "A 7 minute presentation for the judges on 21 Feb.",
    ],
    prep: "high",
    clubId: "yec",
    coverImage: "/images/ps-lost-found.png",
    releaseAt: ist(2027, 1, 3, 9, 0),
    deadline: ist(2027, 2, 14, 23, 59),
    rubric: standardRubric("lf"),
    resources: [
      { id: "lf-r1", name: "Security office log, Jan 2026", kind: "file", format: "PDF", sizeBytes: 2.1 * MB },
    ],
    publishState: "published",
    updatedAt: ist(2026, 12, 22, 12, 0),
  },
  {
    id: "campus-events",
    code: "PS-04",
    title: "Make campus events reach every hostel",
    shortTitle: "Campus events",
    summary: "Good events go half empty because word never reaches some hostels. Close that gap.",
    problem:
      "Clubs put real work into talks, workshops and drives, yet some hostels hear about them late or not at all. Posters and group forwards reach the same people every time.\n\nFind out how news travels into your hostel today, then build a way for every resident to hear about the events that matter to them.",
    deliverables: [
      "A working channel or system tried in your hostel for at least three weeks.",
      "Attendance numbers from before and after, in a short PDF.",
      "A 7 minute presentation for the judges on 21 Feb.",
    ],
    prep: "high",
    clubId: "awareness",
    coverImage: "/images/ps-campus-events.png",
    releaseAt: ist(2027, 1, 3, 9, 0),
    deadline: ist(2027, 2, 14, 23, 59),
    rubric: standardRubric("ce"),
    resources: [{ id: "ce-r1", name: "Event attendance 2025", kind: "file", format: "XLSX", sizeBytes: 410 * KB }],
    publishState: "published",
    updatedAt: ist(2026, 12, 23, 12, 0),
  },
  {
    id: "mental-health",
    code: "PS-05",
    title: "Mental health check-ins students actually use",
    shortTitle: "Mental health",
    summary: "Help exists on campus, but few students reach for it. Design check-ins people will use.",
    problem:
      "Counselling and peer support exist on campus, yet many students only reach out when things are already hard. Asking for help still feels like a big step.\n\nDesign a regular, low-pressure way for students in your hostel to check in on themselves and each other, and point them to help when they need it.",
    deliverables: [
      "A check-in format tried with at least 30 residents of your hostel.",
      "A short PDF on what you tried, who used it and what changed.",
      "A 7 minute presentation for the judges on 21 Feb.",
    ],
    prep: "mid",
    clubId: "awareness",
    coverImage: "/images/ps-mental-health.png",
    releaseAt: ist(2027, 1, 17, 9, 0),
    deadline: ist(2027, 2, 14, 23, 59),
    rubric: standardRubric("mh"),
    resources: [
      { id: "mh-r1", name: "Counselling centre contacts", kind: "link", format: "Link", url: "https://iitg.ac.in" },
    ],
    publishState: "published",
    updatedAt: ist(2026, 12, 24, 12, 0),
  },
  {
    id: "cycle-sharing",
    code: "PS-06",
    title: "Fair cycle sharing between hostels",
    shortTitle: "Cycle sharing",
    summary: "Shared cycles pile up at some hostels and vanish from others. Make sharing fair.",
    problem:
      "Shared cycles end up parked where rides finish, so some hostels always have them and others never do. Broken cycles stay broken.\n\nDesign a sharing scheme that keeps cycles spread fairly between hostels and keeps them in working order.",
    deliverables: [
      "A scheme tried between your hostel and at least one other for two weeks.",
      "Ride and availability numbers in a short PDF.",
      "A 7 minute presentation for the judges on 21 Feb.",
    ],
    prep: "mid",
    clubId: "yec",
    coverImage: "/images/ps-cycle-sharing.png",
    releaseAt: ist(2027, 1, 17, 9, 0),
    deadline: ist(2027, 2, 14, 23, 59),
    rubric: standardRubric("cs"),
    resources: [],
    publishState: "published",
    updatedAt: ist(2026, 12, 24, 13, 0),
  },
  {
    id: "night-route",
    code: "PS-07",
    title: "A safer night route from Core to hostels",
    shortTitle: "Night route",
    summary: "The walk back from the academic area after dark has dark stretches. Make it safer.",
    problem:
      "Students walk back from labs and the library late at night. Some stretches of the route are poorly lit and empty.\n\nMap the route as it is after dark, find the weak spots, and propose fixes the administration can act on.",
    deliverables: [
      "A map of the route with the problem spots marked, as a PDF.",
      "A short list of fixes, each with an estimated cost.",
    ],
    prep: "low",
    clubId: "ssc",
    coverImage: "/images/ps-night-route.png",
    releaseAt: ist(2027, 2, 7, 9, 0),
    deadline: ist(2027, 2, 14, 23, 59),
    rubric: standardRubric("nr"),
    resources: [],
    publishState: "published",
    updatedAt: ist(2026, 12, 26, 12, 0),
  },
  {
    id: "presentation-day",
    code: "PS-08",
    title: "Revealed on presentation day",
    shortTitle: "No prep",
    summary: "The No prep problem is revealed on the day. Teams of two solve it on the spot.",
    problem:
      "This problem stays sealed until the morning of presentations. Teams of up to two get the brief at 9 AM and present a solution the same afternoon.",
    deliverables: ["A solution presented to the judges on 21 Feb."],
    prep: "none",
    clubId: "swb",
    coverImage: "/images/ps-presentation-day.png",
    releaseAt: ist(2027, 2, 21, 9, 0),
    deadline: ist(2027, 2, 21, 17, 0),
    rubric: standardRubric("pd"),
    resources: [],
    publishState: "published",
    updatedAt: ist(2026, 12, 27, 12, 0),
  },
];

/* ---------- Entries ---------- */

const firstNames = ["Aarav", "Riya", "Kabir", "Ananya", "Ishaan", "Meghna", "Rohan", "Tanvi", "Nikhil", "Pooja"];
const lastNames = ["Sharma", "Das", "Nath", "Bora", "Gogoi", "Singh", "Kalita", "Iyer", "Roy", "Medhi"];

/** Short stable code so seeded links don’t name the hostel. */
function hashCode(s: string): string {
  let h = 7;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h.toString(36).slice(0, 5);
}

function team(seed: number, size: number): TeamMember[] {
  return Array.from({ length: size }, (_, i) => {
    const k = seed * 7 + i * 3;
    return {
      name: `${firstNames[k % firstNames.length]} ${lastNames[(k + i) % lastNames.length]}`,
      roll: String(220101000 + ((seed * 131 + i * 977) % 89999)),
    };
  });
}

interface EntrySpec {
  hostel: string;
  status: Entry["status"];
  size: number;
  submittedAt?: string;
}

function makeEntries(psId: string, specs: EntrySpec[]): Entry[] {
  return specs.map((s, i) => {
    const submitted = s.status === "submitted";
    return {
      id: `${psId}--${s.hostel}`,
      psId,
      hostelId: s.hostel,
      label: entryLabel(i),
      status: s.status,
      team: team(i + psId.length, s.size),
      files:
        s.status === "registered"
          ? []
          : [
              { id: `${psId}-${s.hostel}-f1`, name: DECKS[i % DECKS.length], format: "PDF", sizeBytes: 4.2 * MB },
              ...(i % 2 === 0
                ? [{ id: `${psId}-${s.hostel}-f2`, name: "Survey_data.xlsx", format: "XLSX", sizeBytes: 860 * KB }]
                : []),
              ...(i % 3 === 0
                ? [{ id: `${psId}-${s.hostel}-f3`, name: "Demo_video.mp4", format: "MP4", sizeBytes: 38 * MB }]
                : []),
            ],
      prototypeUrl: s.status === "registered" ? "" : `https://figma.com/proto/${psId}-${hashCode(s.hostel)}`,
      videoUrl: "",
      summary:
        s.status === "registered"
          ? ""
          : "We measured the problem for two weeks, ran a pilot in our hostel and tracked what changed.",
      version: submitted ? 1 + (i % 2) : 1,
      registeredAt: ist(2027, 1, 5 + (i % 4), 18, 0),
      updatedAt: s.submittedAt ?? ist(2027, 2, 10, 20, 0),
      submittedAt: s.submittedAt ?? null,
    };
  });
}

const entries: Entry[] = [
  // PS-01: 14 registered, 9 submitted, 5 still in draft.
  ...makeEntries("food-waste", [
    { hostel: "barak", status: "submitted", size: 6, submittedAt: ist(2027, 2, 12, 21, 41) },
    { hostel: "brahmaputra", status: "submitted", size: 5, submittedAt: ist(2027, 2, 11, 16, 10) },
    { hostel: "siang", status: "submitted", size: 6, submittedAt: ist(2027, 2, 9, 23, 20) },
    { hostel: "umiam", status: "submitted", size: 4, submittedAt: ist(2027, 2, 11, 20, 5) },
    { hostel: "dhansiri", status: "submitted", size: 3, submittedAt: ist(2027, 2, 11, 18, 55) },
    { hostel: "kapili", status: "submitted", size: 5, submittedAt: ist(2027, 2, 10, 12, 30) },
    { hostel: "subansiri", status: "submitted", size: 4, submittedAt: ist(2027, 2, 12, 10, 15) },
    { hostel: "dibang", status: "submitted", size: 2, submittedAt: ist(2027, 2, 12, 19, 0) },
    { hostel: "gaurang", status: "submitted", size: 3, submittedAt: ist(2027, 2, 8, 17, 45) },
    { hostel: "kameng", status: "draft", size: 3 },
    // Still drafts on 12 Feb; they submit near the deadline, one of them late.
    { hostel: "lohit", status: "submitted", size: 3, submittedAt: ist(2027, 2, 14, 20, 5) },
    { hostel: "dihing", status: "submitted", size: 2, submittedAt: ist(2027, 2, 14, 23, 20) },
    { hostel: "manas", status: "submitted", size: 4, submittedAt: ist(2027, 2, 15, 0, 32) },
    { hostel: "disang", status: "registered", size: 0 },
  ]),
  // PS-02: Kameng has submitted.
  ...makeEntries("electricity", [
    { hostel: "kameng", status: "submitted", size: 4, submittedAt: ist(2027, 2, 10, 21, 41) },
    { hostel: "barak", status: "submitted", size: 5, submittedAt: ist(2027, 2, 11, 13, 20) },
    { hostel: "lohit", status: "submitted", size: 3, submittedAt: ist(2027, 2, 9, 19, 0) },
    { hostel: "brahmaputra", status: "submitted", size: 6, submittedAt: ist(2027, 2, 12, 11, 30) },
    { hostel: "dihing", status: "submitted", size: 4, submittedAt: ist(2027, 2, 8, 22, 10) },
    { hostel: "siang", status: "submitted", size: 5, submittedAt: ist(2027, 2, 12, 8, 45) },
    { hostel: "manas", status: "submitted", size: 4, submittedAt: ist(2027, 2, 11, 23, 5) },
    { hostel: "umiam", status: "submitted", size: 3, submittedAt: ist(2027, 2, 10, 15, 40) },
    { hostel: "dhansiri", status: "submitted", size: 2, submittedAt: ist(2027, 2, 12, 20, 20) },
    { hostel: "kapili", status: "draft", size: 3 },
  ]),
  // PS-04: Kameng registered, not started.
  ...makeEntries("campus-events", [
    { hostel: "lohit", status: "submitted", size: 5, submittedAt: ist(2027, 2, 11, 17, 0) },
    { hostel: "siang", status: "submitted", size: 4, submittedAt: ist(2027, 2, 12, 9, 0) },
    { hostel: "manas", status: "submitted", size: 6, submittedAt: ist(2027, 2, 10, 14, 0) },
    { hostel: "dihing", status: "submitted", size: 3, submittedAt: ist(2027, 2, 9, 20, 0) },
    { hostel: "kameng", status: "registered", size: 0 },
    { hostel: "barak", status: "draft", size: 4 },
  ]),
  ...makeEntries("lost-found", [
    { hostel: "dihing", status: "submitted", size: 4, submittedAt: ist(2027, 2, 12, 12, 0) },
    { hostel: "barak", status: "submitted", size: 6, submittedAt: ist(2027, 2, 11, 12, 0) },
    { hostel: "siang", status: "submitted", size: 3, submittedAt: ist(2027, 2, 10, 12, 0) },
    { hostel: "umiam", status: "draft", size: 2 },
  ]),
  ...makeEntries("mental-health", [
    { hostel: "brahmaputra", status: "submitted", size: 4, submittedAt: ist(2027, 2, 12, 15, 0) },
    { hostel: "lohit", status: "submitted", size: 4, submittedAt: ist(2027, 2, 11, 15, 0) },
    { hostel: "umiam", status: "draft", size: 3 },
  ]),
  ...makeEntries("cycle-sharing", [
    { hostel: "manas", status: "submitted", size: 3, submittedAt: ist(2027, 2, 12, 16, 0) },
    { hostel: "brahmaputra", status: "submitted", size: 5, submittedAt: ist(2027, 2, 10, 16, 0) },
  ]),
];

// Kameng's PS-01 draft, as in the designs.
const kamengDraft = entries.find((e) => e.id === "food-waste--kameng")!;
Object.assign(kamengDraft, {
  team: [
    { name: "Aarav Sharma", roll: "220101004" },
    { name: "Riya Das", roll: "220102031" },
    { name: "Kabir Nath", roll: "230104112" },
  ],
  files: [
    { id: "kfw-f1", name: "Food_waste_deck.pdf", format: "PDF", sizeBytes: 4.2 * MB },
    { id: "kfw-f2", name: "Mess_survey_data.xlsx", format: "XLSX", sizeBytes: 860 * KB },
  ],
  prototypeUrl: "figma.com/proto/mess-waste",
  videoUrl: "",
  summary: "We weigh leftover food at each mess counter and show the daily number on a board outside the mess.",
  updatedAt: ist(2027, 2, 12, 21, 38),
});

/* ---------- Judges and scores ---------- */

const judges: Judge[] = [
  { id: "meera", name: "Dr. Meera Saikia", email: "meera.saikia@iitg.ac.in", psIds: ["food-waste", "electricity"] },
  { id: "baruah", name: "Prof. R. Baruah", email: "r.baruah@iitg.ac.in", psIds: ["campus-events"] },
  { id: "anil", name: "Dr. Anil Kumar", email: "anil.k@iitg.ac.in", psIds: ["food-waste", "lost-found"] },
  { id: "priya", name: "Ms. Priya Das", email: "priya.das@iitg.ac.in", psIds: ["mental-health"] },
  {
    id: "bora",
    name: "Dr. S. Bora",
    email: "s.bora@iitg.ac.in",
    psIds: ["electricity", "cycle-sharing", "night-route"],
  },
];

/** Deterministic marks so the demo looks the same every time. */
function marksFor(ps: ProblemStatement, seed: number): Record<string, number> {
  const out: Record<string, number> = {};
  ps.rubric.forEach((c, i) => {
    const r = ((seed * 37 + i * 53) % 100) / 100; // 0..1
    out[c.id] = Math.round(c.points * (0.55 + r * 0.4));
  });
  return out;
}

function seedScores(): { scores: Score[]; submissions: ScoreSubmission[] } {
  const scores: Score[] = [];
  const submissions: ScoreSubmission[] = [];
  for (const judge of judges) {
    for (const psId of judge.psIds) {
      const ps = problems.find((p) => p.id === psId)!;
      const psEntries = entries.filter((e) => e.psId === psId && e.status === "submitted");
      // Dr. Saikia is part-way through PS-01: 6 of 9 scored, not submitted.
      const partial = judge.id === "meera" && psId === "food-waste";
      const toScore = partial ? psEntries.slice(0, 6) : psEntries;
      toScore.forEach((entry, i) => {
        scores.push({
          id: `${judge.id}--${entry.id}`,
          judgeId: judge.id,
          psId,
          entryId: entry.id,
          marks: marksFor(ps, i + judge.id.length * 3 + psId.length),
          comment: "",
          savedAt: ist(2027, 2, 16 + (i % 3), 11 + i, 0),
        });
      });
      if (!partial && toScore.length > 0) {
        submissions.push({ judgeId: judge.id, psId, submittedAt: ist(2027, 2, 19, 17, 12) });
      }
    }
  }
  return { scores, submissions };
}

const { scores, submissions } = seedScores();

const core: CoreTeamMember[] = [
  {
    id: "convener",
    name: "Convener name",
    role: "Sahyog Convener",
    email: "convener@iitg.ac.in",
    photo: "/images/core-1.png",
  },
  {
    id: "gensec",
    name: "Name Surname",
    role: "General Secretary, SWB",
    email: "gensec_swb@iitg.ac.in",
    photo: "/images/core-2.png",
  },
  { id: "coord-1", name: "Name Surname", role: "Coordinator", email: "name@iitg.ac.in", photo: "/images/core-3.png" },
  { id: "coord-2", name: "Name Surname", role: "Coordinator", email: "name@iitg.ac.in", photo: "/images/core-4.png" },
];

const archive: Archive = {
  seasonName: "Sahyog 2024–25",
  standings: [
    { rank: 1, hostel: "Brahmaputra", problemsEntered: 6, bestFinish: "1st · PS-1", points: 1480 },
    { rank: 2, hostel: "Kameng", problemsEntered: 6, bestFinish: "2nd · PS-3", points: 1320 },
    { rank: 3, hostel: "Barak", problemsEntered: 5, bestFinish: "1st · PS-4", points: 1190 },
    { rank: 4, hostel: "Umiam", problemsEntered: 5, bestFinish: "2nd · PS-1", points: 1060 },
    { rank: 5, hostel: "Manas", problemsEntered: 5, bestFinish: "3rd · PS-2", points: 940 },
    { rank: 6, hostel: "Dihing", problemsEntered: 4, bestFinish: "2nd · PS-5", points: 860 },
    { rank: 7, hostel: "Kapili", problemsEntered: 4, bestFinish: "3rd · PS-4", points: 780 },
    { rank: 8, hostel: "Siang", problemsEntered: 4, bestFinish: "4th · PS-3", points: 700 },
    { rank: 9, hostel: "Lohit", problemsEntered: 3, bestFinish: "3rd · PS-5", points: 610 },
    { rank: 10, hostel: "Dibang", problemsEntered: 3, bestFinish: "5th · PS-1", points: 540 },
    { rank: 11, hostel: "Subansiri", problemsEntered: 2, bestFinish: "4th · PS-2", points: 450 },
    { rank: 12, hostel: "Dhansiri", problemsEntered: 2, bestFinish: "6th · PS-3", points: 380 },
  ],
  byProblem: [
    {
      code: "01",
      club: "Youth Empowerment Club",
      prep: "High prep",
      title: "Cut single-use plastic in hostel canteens",
      podium: [
        { hostel: "Brahmaputra", points: 560 },
        { hostel: "Umiam", points: 520 },
        { hostel: "Kameng", points: 480 },
      ],
      winningEntryUrl: "https://swb.iitg.ac.in",
    },
    {
      code: "02",
      club: "Saathi Counselling Club",
      prep: "Mid prep",
      title: "Peer support for first-year students",
      podium: [
        { hostel: "Kameng", points: 380 },
        { hostel: "Dihing", points: 350 },
        { hostel: "Manas", points: 330 },
      ],
      winningEntryUrl: "https://swb.iitg.ac.in",
    },
    {
      code: "03",
      club: "Students’ Welfare Board",
      prep: "High prep",
      title: "A campus podcast on student wellbeing",
      podium: [
        { hostel: "Barak", points: 570 },
        { hostel: "Kameng", points: 540 },
        { hostel: "Siang", points: 470 },
      ],
      winningEntryUrl: "https://swb.iitg.ac.in",
    },
    {
      code: "04",
      club: "Social Service Club",
      prep: "Mid prep",
      title: "Safer cycling lanes on the main road",
      podium: [
        { hostel: "Barak", points: 390 },
        { hostel: "Brahmaputra", points: 360 },
        { hostel: "Kapili", points: 320 },
      ],
      winningEntryUrl: "https://swb.iitg.ac.in",
    },
    {
      code: "05",
      club: "Academic Initiative Club",
      prep: "Low prep",
      title: "Low-cost fixes for hostel water leaks",
      podium: [
        { hostel: "Umiam", points: 240 },
        { hostel: "Dihing", points: 220 },
        { hostel: "Lohit", points: 200 },
      ],
      winningEntryUrl: "https://swb.iitg.ac.in",
    },
  ],
};

export function createSeed(): Db {
  // Deep copy so the seed constants are never mutated.
  return structuredClone({
    version: DB_VERSION,
    season,
    hostels,
    clubs,
    judges,
    convener: { id: "convener", name: "Sahyog Convener", username: "convener" },
    core,
    problems,
    entries,
    scores,
    scoreSubmissions: submissions,
    archive,
  });
}
