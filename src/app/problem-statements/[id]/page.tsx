import { Suspense } from "react";
import { PublicPage } from "@/components/layout/public-page";
import { PSDetailView } from "@/components/public/ps-detail";

export default function ProblemStatementPage({ params }: PageProps<"/problem-statements/[id]">) {
  return (
    <PublicPage back="/problem-statements">
      <Suspense>
        <PSDetailView params={params} />
      </Suspense>
    </PublicPage>
  );
}
