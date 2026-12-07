/**
 * REST adapter for the real backend. Each method maps to one endpoint, so
 * wiring the backend means implementing these routes on the server. Set
 * NEXT_PUBLIC_API_MODE=http and NEXT_PUBLIC_API_URL to use it.
 *
 * The server returns errors as { code, message, fields } with a 4xx status,
 * which become ApiError here so screens handle both adapters the same way.
 */

import { ApiError, type Api, type ApiErrorCode } from "./contract";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api";

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: "include",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    let err: { code?: ApiErrorCode; message?: string; fields?: Record<string, string> } = {};
    try {
      err = await res.json();
    } catch {
      // Not JSON: fall back to the status.
    }
    const code: ApiErrorCode =
      err.code ??
      (res.status === 401
        ? "unauthorised"
        : res.status === 403
          ? "forbidden"
          : res.status === 404
            ? "not_found"
            : res.status === 409
              ? "conflict"
              : "invalid");
    throw new ApiError(code, err.message ?? "Something went wrong. Try again.", err.fields);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const get = <T>(p: string) => request<T>("GET", p);
const post = <T>(p: string, b?: unknown) => request<T>("POST", p, b ?? {});
const put = <T>(p: string, b: unknown) => request<T>("PUT", p, b);
const del = <T>(p: string) => request<T>("DELETE", p);
const e = encodeURIComponent;

export const httpApi: Api = {
  now: () => get<{ now: string }>("/now").then((r) => r.now),

  auth: {
    session: () => get("/auth/session"),
    login: (c) => post("/auth/login", c),
    logout: () => post("/auth/logout"),
  },

  public: {
    season: () => get("/season"),
    problemStatements: () => get("/problem-statements"),
    problemStatement: (id) => get(`/problem-statements/${e(id)}`),
    clubs: () => get("/clubs"),
    organisers: () => get("/organisers"),
    archive: () => get("/archive"),
  },

  hostel: {
    dashboard: () => get("/hostel/problem-statements"),
    register: (ps) => post(`/hostel/problem-statements/${e(ps)}/register`),
    workspace: (ps) => get(`/hostel/problem-statements/${e(ps)}/entry`),
    saveTeam: (ps, team) => put(`/hostel/problem-statements/${e(ps)}/entry/team`, { team }),
    // The real upload sends multipart data; the prototype only needs names and sizes.
    addFiles: (ps, files) => post(`/hostel/problem-statements/${e(ps)}/entry/files`, { files }),
    removeFile: (ps, id) => del(`/hostel/problem-statements/${e(ps)}/entry/files/${e(id)}`),
    saveSubmission: (ps, d) => put(`/hostel/problem-statements/${e(ps)}/entry`, d),
    submit: (ps) => post(`/hostel/problem-statements/${e(ps)}/entry/submit`),
  },

  judge: {
    dashboard: () => get("/judge/problem-statements"),
    problem: (ps) => get(`/judge/problem-statements/${e(ps)}`),
    entry: (ps, id) => get(`/judge/problem-statements/${e(ps)}/entries/${e(id)}`),
    saveScore: (ps, id, s) => put(`/judge/problem-statements/${e(ps)}/entries/${e(id)}/score`, s),
    submitScores: (ps) => post(`/judge/problem-statements/${e(ps)}/submit`),
    review: (ps) => get(`/judge/problem-statements/${e(ps)}/review`),
  },

  club: {
    dashboard: () => get("/club/problem-statements"),
    createDraft: () => post("/club/problem-statements"),
    editor: (ps) => get(`/club/problem-statements/${e(ps)}`),
    saveDraft: (ps, input) => put(`/club/problem-statements/${e(ps)}`, input),
    publish: (ps) => post(`/club/problem-statements/${e(ps)}/publish`),
    deleteDraft: (ps) => del(`/club/problem-statements/${e(ps)}`),
    tracking: (ps) => get(`/club/problem-statements/${e(ps)}/tracking`),
    entries: (ps) => get(`/club/problem-statements/${e(ps)}/entries`),
    downloadEntry: async (ps, id) => `${BASE}/club/problem-statements/${e(ps)}/entries/${e(id)}/download`,
    downloadAll: async (ps) => `${BASE}/club/problem-statements/${e(ps)}/entries/download`,
  },

  convener: {
    overview: () => get("/convener/overview"),
    problem: (ps) => get(`/convener/problem-statements/${e(ps)}`),
    settings: () => get("/convener/settings"),
    saveSettings: (s) => put("/convener/settings", s),
    judges: () => get("/convener/judges"),
    assignablePS: () => get("/convener/assignable-problem-statements"),
    addJudge: (input) => post("/convener/judges", input),
    updateJudge: (id, input) => put(`/convener/judges/${e(id)}`, input),
    removeJudge: (id) => del(`/convener/judges/${e(id)}`),
    results: () => get("/convener/results"),
    resultsSheet: async () => `${BASE}/convener/results.csv`,
  },
};
