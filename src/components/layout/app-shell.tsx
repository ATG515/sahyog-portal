"use client";

import type { ReactNode } from "react";
import { PageSkeleton } from "@/components/ui/states";
import { useRequireRole } from "@/lib/hooks/session";
import type { Role } from "@/lib/types";
import { PageTransition } from "@/components/motion/page-transition";
import { DashboardHeader } from "./dashboard-header";
import { Lines } from "@/components/motion/lines";

/** Page frame for signed-in screens: tint, header, and the role guard. */
export function AppShell({ role, children }: { role: Role; children: ReactNode }) {
  const { ready } = useRequireRole(role);
  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <DashboardHeader />
      <main className="shell flex flex-1 flex-col pt-6 pb-20 md:pt-8 md:pb-24">
        <PageTransition>{ready ? children : <PageSkeleton />}</PageTransition>
      </main>
    </div>
  );
}

/** "Hi, Kameng Hostel" greeting in H2 with the name in italic. */
export function Greeting({ name }: { name: string }) {
  return (
    <Lines as="h1" className="text-h2">
      Hi, <em>{name}</em>
    </Lines>
  );
}
