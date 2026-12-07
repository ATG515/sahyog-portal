import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { JudgeSubmitted } from "@/components/judge/judge";
import { PageSkeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Scores submitted" };

export default function Page({ params }: PageProps<"/judge/[psId]/submitted">) {
  return (
    <AppShell role="judge">
      <Suspense fallback={<PageSkeleton />}>
        <JudgeSubmitted params={params} />
      </Suspense>
    </AppShell>
  );
}
