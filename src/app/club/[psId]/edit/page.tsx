import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ClubEditor } from "@/components/club/editor";
import { PageSkeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Problem statement" };

export default function Page({ params }: PageProps<"/club/[psId]/edit">) {
  return (
    <AppShell role="club">
      <Suspense fallback={<PageSkeleton />}>
        <ClubEditor params={params} />
      </Suspense>
    </AppShell>
  );
}
