import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { JudgeProblem } from "@/components/judge/judge";
import { PageSkeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Score entries" };

export default function Page({ params }: PageProps<"/judge/[psId]">) {
  return (
    <AppShell role="judge">
      <Suspense fallback={<PageSkeleton />}>
        <JudgeProblem params={params} />
      </Suspense>
    </AppShell>
  );
}
