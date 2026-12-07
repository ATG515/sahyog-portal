import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ConvenerProblem } from "@/components/convener/convener";
import { PageSkeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Problem statement" };

export default function Page({ params }: PageProps<"/convener/[psId]">) {
  return (
    <AppShell role="convener">
      <Suspense fallback={<PageSkeleton />}>
        <ConvenerProblem params={params} />
      </Suspense>
    </AppShell>
  );
}
