"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { api } from "@/lib/api";
import type { Credentials, Role } from "@/lib/types";

export const HOME_FOR: Record<Role, string> = {
  hostel: "/hostel",
  judge: "/judge",
  club: "/club",
  convener: "/convener",
};

export function useSession() {
  return useQuery({
    queryKey: ["session"],
    queryFn: () => api.auth.session(),
    staleTime: Infinity,
  });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (c: Credentials) => api.auth.login(c),
    onSuccess: (session) => {
      qc.clear();
      qc.setQueryData(["session"], session);
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: () => api.auth.logout(),
    onSuccess: () => {
      qc.clear();
      qc.setQueryData(["session"], null);
      router.push("/");
    },
  });
}

/**
 * Keeps signed-in pages for one role. Sends anyone else to log in, or to
 * their own dashboard.
 */
export function useRequireRole(role: Role) {
  const session = useSession();
  const router = useRouter();
  const s = session.data;
  useEffect(() => {
    if (session.isPending) return;
    if (!s) router.replace(`/login?role=${role}`);
    else if (s.role !== role) router.replace(HOME_FOR[s.role]);
  }, [session.isPending, s, role, router]);
  return {
    session: s && s.role === role ? s : null,
    ready: !!s && s.role === role,
  };
}
