import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { HostelReceipt } from "@/components/hostel/receipt";
import { PageSkeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Receipt" };

export default function ReceiptPage({ params }: PageProps<"/hostel/[psId]/receipt">) {
  return (
    <AppShell role="hostel">
      <Suspense fallback={<PageSkeleton />}>
        <HostelReceipt params={params} />
      </Suspense>
    </AppShell>
  );
}
