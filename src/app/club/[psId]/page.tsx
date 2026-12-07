import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ClubTrackingView } from "@/components/club/club";
import { PageSkeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Tracking" };

export default function Page({ params }: PageProps<"/club/[psId]">) {
  return (
    <AppShell role="club">
      <Suspense fallback={<PageSkeleton />}>
        <ClubTrackingView params={params} />
      </Suspense>
    </AppShell>
  );
}
