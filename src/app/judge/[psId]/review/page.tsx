import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { JudgeReviewView } from "@/components/judge/judge";
import { PageSkeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Your scores" };

export default function Page({ params }: PageProps<"/judge/[psId]/review">) {
  return (
    <AppShell role="judge">
      <Suspense fallback={<PageSkeleton />}>
        <JudgeReviewView params={params} />
      </Suspense>
    </AppShell>
  );
}
