"use client";

import { AppShell } from "@/components/layout/app-shell";
import { ClubDashboard } from "@/components/club/club";

export default function ClubPage() {
  return (
    <AppShell role="club">
      <ClubDashboard />
    </AppShell>
  );
}
