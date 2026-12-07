"use client";

import { AppShell } from "@/components/layout/app-shell";
import { JudgeDashboard } from "@/components/judge/judge";

export default function JudgePage() {
  return (
    <AppShell role="judge">
      <JudgeDashboard />
    </AppShell>
  );
}
