/**
 * The one entry point screens use for data. Pick the adapter with
 * NEXT_PUBLIC_API_MODE: "mock" (default, in-browser) or "http" (backend).
 */

import type { Api, DemoControls } from "./contract";
import { httpApi } from "./http";
import { mockApi, mockDemo } from "./mock";

export const API_MODE = process.env.NEXT_PUBLIC_API_MODE === "http" ? "http" : "mock";

export const api: Api = API_MODE === "http" ? httpApi : mockApi;

/** Demo clock and reset. Null against the real backend. */
export const demo: (DemoControls & { subscribe(fn: () => void): () => void }) | null =
  API_MODE === "mock" ? mockDemo : null;

export * from "./contract";
