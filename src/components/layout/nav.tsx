"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LinkButton } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Close, Menu } from "@/components/ui/icons";
import { usePresence } from "@/components/motion/presence";
import { useHideOnScroll } from "@/components/motion/use-hide-on-scroll";
import { cn } from "@/lib/cn";
import { HOME_FOR, useSession } from "@/lib/hooks/session";
import { Brand } from "./brand";
import { NAV_LINKS, RULEBOOK_URL, type NavKey } from "./nav-links";
import { Socials } from "./socials";

/**
 * Public navigation. Wordmark left, a white pill of links right. Signed-in
 * visitors get their account and Dashboard instead of Log in. Detail pages
 * pass `back` to show a Back pill before the wordmark.
 */
export function Nav({ active, back }: { active?: NavKey; back?: string }) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const menu = usePresence(open, 220);
  const tucked = useHideOnScroll({ pinned: open });

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const dashboard = session ? HOME_FOR[session.role] : null;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 bg-page transition-[translate] duration-500 ease-out",
        tucked && "-translate-y-full",
      )}
    >
      <div className="flex h-20 items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex items-center gap-4 md:gap-6">
          {back && (
            <Link
              href={back}
              className="group inline-flex h-11 items-center gap-2 rounded-full border border-ink px-4 text-btn-sm transition-colors duration-150 hover:bg-tint active:scale-[0.97]"
            >
              <ArrowLeft
                size={16}
                className="transition-transform duration-300 ease-out group-hover:-translate-x-0.5"
              />
              Back
            </Link>
          )}
          <Brand className={cn(back && "hidden sm:flex")} />
        </div>

        {/* Desktop */}
        <nav
          aria-label="Main"
          className={cn(
            "hidden items-center gap-7 rounded-full bg-surface py-1.5 pr-1.5 lg:flex",
            back ? "pl-1.5" : "pl-7",
          )}
        >
          {!back &&
            NAV_LINKS.map((l) => (
              <Link
                key={l.key}
                href={l.href}
                aria-current={active === l.key ? "page" : undefined}
                className={cn(
                  "relative text-btn-sm transition-colors duration-300",
                  "after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:origin-left after:bg-current after:transition-transform after:duration-500 after:ease-out",
                  active === l.key
                    ? "text-nav-active after:scale-x-0"
                    : "text-ink after:scale-x-0 hover:text-nav-active hover:after:scale-x-100",
                )}
              >
                {l.label}
              </Link>
            ))}
          <div className="flex items-center gap-2">
            <LinkButton href={RULEBOOK_URL} size="sm" target="_blank" icon="download">
              Rulebook
            </LinkButton>
            {session && dashboard ? (
              <Link
                href={dashboard}
                className="flex h-10 items-center gap-2 rounded-full bg-ink py-1 pr-5 pl-1 text-btn-sm text-white transition-[background-color,scale] duration-150 hover:bg-ink-hover active:scale-[0.97]"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-panel text-caption text-ink">
                  {session.initials}
                </span>
                Dashboard
              </Link>
            ) : (
              <LinkButton href="/login" size="sm" variant="filled">
                Log in
              </LinkButton>
            )}
          </div>
        </nav>

        {/* Mobile */}
        <div className="flex items-center gap-2 lg:hidden">
          {session && dashboard ? (
            <LinkButton href={dashboard} size="sm" variant="filled">
              Dashboard
            </LinkButton>
          ) : (
            <LinkButton href="/login" size="sm" variant="filled">
              Log in
            </LinkButton>
          )}
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            className="flex size-10 items-center justify-center rounded-full border border-ink transition-[background-color,scale] duration-150 hover:bg-tint active:scale-[0.94]"
          >
            <Menu size={20} />
          </button>
        </div>
      </div>

      {menu.mounted && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className={cn(
            "fixed inset-0 z-50 flex flex-col bg-page lg:hidden",
            menu.leaving
              ? "animate-[sheet-out_220ms_var(--ease-in)_forwards]"
              : "animate-[sheet-in_420ms_var(--ease-out)]",
          )}
        >
          <div className="flex h-20 shrink-0 items-center justify-between px-4">
            <Brand onClick={() => setOpen(false)} />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              autoFocus
              className="flex size-10 items-center justify-center rounded-full bg-ink text-white"
            >
              <Close size={18} />
            </button>
          </div>
          <nav aria-label="Main" className="flex-1 overflow-y-auto px-4 pt-6">
            <ul>
              {NAV_LINKS.map((l, i) => {
                const on = active === l.key;
                return (
                  <li
                    key={l.key}
                    className="animate-[item-in_700ms_var(--ease-out)_both] border-b border-ink"
                    style={{ animationDelay: `${80 + i * 60}ms` }}
                  >
                    <Link
                      href={l.href}
                      onClick={() => setOpen(false)}
                      aria-current={on ? "page" : undefined}
                      className="flex items-center justify-between gap-4 py-4"
                    >
                      <span className="flex items-center gap-3 text-h2">
                        {on && <span aria-hidden className="size-2.5 rounded-full bg-dot" />}
                        <span className={cn(on && "italic")}>{l.mobileLabel}</span>
                      </span>
                      {!on && <ArrowRight size={20} />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="flex shrink-0 animate-[item-in_700ms_var(--ease-out)_320ms_both] flex-col gap-3 px-4 pt-6 pb-6">
            {session && dashboard ? (
              <LinkButton href={dashboard} variant="filled" size="lg" full>
                Dashboard
              </LinkButton>
            ) : (
              <LinkButton href="/login" variant="filled" size="lg" full>
                Log in
              </LinkButton>
            )}
            <LinkButton href={RULEBOOK_URL} target="_blank" size="lg" icon="download" full>
              Read the rulebook
            </LinkButton>
            <div className="mt-6 flex items-center justify-between gap-4">
              <p className="text-small text-muted">
                Students’ Welfare Board
                <br />
                IIT Guwahati
              </p>
              <Socials size={36} />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
