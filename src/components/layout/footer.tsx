import Link from "next/link";
import { Eyebrow } from "@/components/ui/badges";
import { NAV_LINKS, RULEBOOK_URL } from "./nav-links";
import { Socials } from "./socials";

/** Ink footer with rounded top corners, on every public page. */
export function Footer() {
  return (
    <footer className="mt-auto rounded-t-[32px] bg-ink text-white md:rounded-t-xl">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-16 px-4 pt-14 pb-10 md:gap-24 md:px-[141px] md:pt-20 md:pb-12">
        <div className="flex flex-col justify-between gap-12 md:flex-row">
          <div className="flex flex-col gap-2">
            <p className="text-h2">Sahyog</p>
            <p className="text-small">The welfare vertical of the General Championship</p>
          </div>
          <div className="flex flex-col gap-6">
            <Eyebrow inverse>Contact</Eyebrow>
            <address className="flex flex-col gap-1.5 text-body not-italic">
              <span>Students’ Welfare Board, IIT Guwahati</span>
              <span>Guwahati, Assam 781039</span>
              <span>
                Sahyog convener ·{" "}
                <a href="mailto:convener@iitg.ac.in" className="underline-offset-4 hover:underline">
                  convener@iitg.ac.in
                </a>
              </span>
            </address>
            <Socials inverse />
          </div>
        </div>
        <div className="flex flex-col justify-between gap-8 text-small md:flex-row md:items-end">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-3">
              {NAV_LINKS.map((l) => (
                <li key={l.key}>
                  <Link href={l.href} className="underline-offset-4 hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={RULEBOOK_URL} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">
                  Rulebook
                </a>
              </li>
            </ul>
          </nav>
          <p>Built by the Students’ Web Committee for SWB</p>
        </div>
      </div>
    </footer>
  );
}
