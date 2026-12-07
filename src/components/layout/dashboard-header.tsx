"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useLogout, useSession } from "@/lib/hooks/session";
import { useHideOnScroll } from "@/components/motion/use-hide-on-scroll";
import { Brand } from "./brand";

/**
 * Top bar on every signed-in screen: wordmark left, account pill right.
 * The pill opens a small menu with the public site and Log out.
 */
export function DashboardHeader() {
  const { data: session } = useSession();
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const tucked = useHideOnScroll({ pinned: open });

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex h-20 items-center justify-between gap-4 bg-page px-4 transition-[translate] duration-500 ease-out md:px-6",
        tucked && "-translate-y-full",
      )}
    >
      <Brand />
      {session && (
        <div ref={ref} className="relative">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-haspopup="menu"
            aria-expanded={open}
            className="flex items-center gap-3 rounded-full bg-surface py-1.5 pr-1.5 pl-1.5 text-small transition-shadow duration-300 hover:shadow-[0_2px_12px_rgb(0_0_0/0.08)] md:pl-5"
          >
            <span className="hidden max-w-[220px] truncate md:inline">{session.displayName}</span>
            <span className="flex size-10 items-center justify-center rounded-full bg-panel">{session.initials}</span>
          </button>
          {open && (
            <div
              role="menu"
              className="pop-in absolute top-full right-0 z-30 mt-2 flex w-60 flex-col rounded-md border border-ink bg-surface p-2"
            >
              <p className="truncate px-3 pt-2 pb-3 text-small md:hidden">{session.displayName}</p>
              <Link
                role="menuitem"
                href="/"
                className="rounded-sm px-3 py-2.5 text-small transition-colors hover:bg-tint"
              >
                Public site
              </Link>
              <button
                role="menuitem"
                type="button"
                onClick={() => logout.mutate()}
                className={cn(
                  "rounded-sm px-3 py-2.5 text-left text-small transition-colors hover:bg-tint",
                  logout.isPending && "opacity-60",
                )}
              >
                Log out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
