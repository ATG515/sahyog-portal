import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { JudgeEntry } from "@/components/judge/judge";
import { PageSkeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Score entry" };

export default function Page({ params }: PageProps<"/judge/[psId]/[entryId]">) {
  return (
    <AppShell role="judge">
      <Suspense fallback={<PageSkeleton />}>
        <JudgeEntry params={params} />
      </Suspense>
    </AppShell>
  );
}
