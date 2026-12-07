import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { HostelWorkspace } from "@/components/hostel/workspace";
import { PageSkeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Submission" };

export default function WorkspacePage({ params }: PageProps<"/hostel/[psId]">) {
  return (
    <AppShell role="hostel">
      <Suspense fallback={<PageSkeleton />}>
        <HostelWorkspace params={params} />
      </Suspense>
    </AppShell>
  );
}
