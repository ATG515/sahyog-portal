import type { ReactNode } from "react";
import { PageTransition } from "@/components/motion/page-transition";
import { Footer } from "./footer";
import { Nav } from "./nav";
import type { NavKey } from "./nav-links";

/** Frame for public pages: nav on the tint, content, ink footer. */
export function PublicPage({ active, back, children }: { active?: NavKey; back?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <Nav active={active} back={back} />
      <PageTransition>
        <main className="flex flex-1 flex-col">{children}</main>
      </PageTransition>
      <Footer />
    </div>
  );
}
