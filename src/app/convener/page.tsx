import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ConvenerHome } from "@/components/convener/convener";
import { PageSkeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Convener" };

export default function ConvenerPage() {
  return (
    <AppShell role="convener">
      <Suspense fallback={<PageSkeleton />}>
        <ConvenerHome />
      </Suspense>
    </AppShell>
  );
}
