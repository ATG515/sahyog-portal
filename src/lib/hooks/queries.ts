"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

/** Query keys in one place so mutations can refresh the right screens. */
export const keys = {
  season: ["public", "season"] as const,
  problems: ["public", "problems"] as const,
  problem: (id: string) => ["public", "problem", id] as const,
  clubs: ["public", "clubs"] as const,
  organisers: ["public", "organisers"] as const,
  archive: ["public", "archive"] as const,
  hostel: ["hostel"] as const,
  judge: ["judge"] as const,
  club: ["club"] as const,
  convener: ["convener"] as const,
};

export const useSeason = () => useQuery({ queryKey: keys.season, queryFn: () => api.public.season() });
export const useProblems = () => useQuery({ queryKey: keys.problems, queryFn: () => api.public.problemStatements() });
export const useProblem = (id: string) =>
  useQuery({ queryKey: keys.problem(id), queryFn: () => api.public.problemStatement(id) });
export const useClubs = () => useQuery({ queryKey: keys.clubs, queryFn: () => api.public.clubs() });
export const useOrganisers = () => useQuery({ queryKey: keys.organisers, queryFn: () => api.public.organisers() });
export const useArchive = () =>
  useQuery({ queryKey: keys.archive, queryFn: () => api.public.archive(), staleTime: Infinity });
