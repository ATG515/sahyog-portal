import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { PublicPage } from "@/components/layout/public-page";
import { PSList } from "@/components/public/ps-list";

export const metadata: Metadata = { title: "Problem statements" };

export default function ProblemStatementsPage() {
  return (
    <PublicPage active="problems">
      <PageHeader
        title={
          <>
            Problem <em>statements</em>
          </>
        }
        intro="Real problems set by the clubs of the Students’ Welfare Board. Pick the ones your hostel can move."
      />
      <PSList />
    </PublicPage>
  );
}
