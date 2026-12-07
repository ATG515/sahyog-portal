import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { PublicPage } from "@/components/layout/public-page";
import { ResultsView } from "@/components/public/results";

export const metadata: Metadata = { title: "Last year’s results" };

export default function ResultsPage() {
  return (
    <PublicPage active="results">
      <PageHeader
        title={
          <>
            Last year’s <em>results</em>
          </>
        }
        intro="How the hostels finished in Sahyog 2024–25, overall and problem by problem."
      />
      <ResultsView />
    </PublicPage>
  );
}
