"use client";

import { useEffect, useRef, useState } from "react";
import { Chip } from "@/components/ui/badges";
import { Check, ChevronDown } from "@/components/ui/icons";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { PREP_LABEL, PREP_ORDER } from "@/lib/domain";
import { useClubs, useProblems } from "@/lib/hooks/queries";
import type { PrepLevel } from "@/lib/types";
import { PSCard } from "./ps-card";

function ClubFilter({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const { data: clubs } = useClubs();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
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
  const current = clubs?.find((c) => c.id === value);
  const options = [
    { id: null as string | null, label: "All clubs" },
    ...(clubs ?? []).map((c) => ({ id: c.id as string | null, label: c.name })),
  ];
  return (
    <div ref={ref} className="relative">
      <Chip selected={!!value} onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-expanded={open}>
        <span className="flex items-center gap-1.5">
          {current ? current.name : "All clubs"}
          <ChevronDown size={14} className={cn("transition-transform duration-300 ease-out", open && "rotate-180")} />
        </span>
      </Chip>
      {open && (
        <ul
          role="listbox"
          aria-label="Club"
          className="pop-in absolute top-full right-0 z-30 mt-2 w-56 rounded-md border border-ink bg-surface p-2"
        >
          {options.map((o) => (
            <li key={o.label}>
              <button
                type="button"
                role="option"
                aria-selected={o.id === value}
                onClick={() => {
                  onChange(o.id);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-sm px-3 py-2.5 text-left text-small hover:bg-tint"
              >
                {o.label}
                {o.id === value && <Check size={14} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function PSList() {
  const { data, error, refetch } = useProblems();
  const [prep, setPrep] = useState<PrepLevel | null>(null);
  const [club, setClub] = useState<string | null>(null);

  const shown = (data ?? []).filter((p) => (!prep || p.prep === prep) && (!club || p.club.id === club));

  return (
    <div className="bg-surface px-4 pt-8 pb-20 md:px-[141px] md:pt-14 md:pb-[120px]">
      <div className="mx-auto flex max-w-[1158px] flex-col gap-6 md:gap-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div
            className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0"
            role="group"
            aria-label="Prep level"
          >
            <Chip selected={!prep} onClick={() => setPrep(null)}>
              All
            </Chip>
            {PREP_ORDER.map((l) => (
              <Chip key={l} selected={prep === l} onClick={() => setPrep(prep === l ? null : l)}>
                {PREP_LABEL[l]}
              </Chip>
            ))}
          </div>
          <div className="self-start md:self-auto">
            <ClubFilter value={club} onChange={setClub} />
          </div>
        </div>

        {error ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : !data ? (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-[480px] rounded-md" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <EmptyState
            title="No problem statements here"
            action={
              <Button
                size="sm"
                onClick={() => {
                  setPrep(null);
                  setClub(null);
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((ps, i) => (
              <div key={ps.id} data-reveal="up">
                <PSCard ps={ps} priority={i < 3} className="h-full" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
