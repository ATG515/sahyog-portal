"use client";

import { AppShell } from "@/components/layout/app-shell";
import { HostelDashboard } from "@/components/hostel/dashboard";

export default function HostelPage() {
  return (
    <AppShell role="hostel">
      <HostelDashboard />
    </AppShell>
  );
}
