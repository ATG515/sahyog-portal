import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { PublicPage } from "@/components/layout/public-page";
import { OrganisersView } from "@/components/public/organisers";

export const metadata: Metadata = { title: "Organisers" };

export default function OrganisersPage() {
  return (
    <PublicPage active="organisers">
      <PageHeader
        title={
          <>
            The <em>organisers</em>
          </>
        }
        intro="Sahyog is run by the Students’ Welfare Board. Its clubs set the problem statements and judge the entries."
      />
      <OrganisersView />
    </PublicPage>
  );
}
