"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { demo } from "@/lib/api";
import { cn } from "@/lib/cn";
import { fmtDayTime, fromIst } from "@/lib/format";
import { useNow } from "@/lib/hooks/now";

/**
 * Prototype-only control for moving through the season. Not part of the
 * product design: it sits in a corner, styled apart from the portal.
 */
const PRESETS = [
  {
    label: "Season opens",
    note: "High prep is live",
    at: fromIst(2027, 1, 8, 10, 0),
  },
  {
    label: "Mid prep live",
    note: "Two levels open",
    at: fromIst(2027, 1, 20, 18, 0),
  },
  {
    label: "Before the deadline",
    note: "Kameng is drafting",
    at: fromIst(2027, 2, 12, 21, 38),
  },
  {
    label: "Late window",
    note: "Submissions take a penalty",
    at: fromIst(2027, 2, 15, 0, 20),
  },
  {
    label: "Judging",
    note: "Scores coming in",
    at: fromIst(2027, 2, 17, 16, 0),
  },
  {
    label: "After judging",
    note: "Results ready",
    at: fromIst(2027, 3, 1, 10, 0),
  },
];

const ACCOUNTS = [
  ["Hostel", "hws.kameng"],
  ["Judge", "meera.saikia@iitg.ac.in"],
  ["Club", "ssc"],
  ["Convener", "convener"],
];

const DESIGN_LINKS = [
  ["Figma design", "https://www.figma.com/design/SnVs6JQWqpgqe9gtiaQju2/Sahyog-Portal"],
  ["FigJam research board", "https://www.figma.com/board/XHFa3RQTlX14MDvkHoeUNY/Sahyog-Portal-Research"],
];

export function DemoBar() {
  const now = useNow();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const controls = demo;
  if (!controls || !now) return null;

  const set = (iso: string) => {
    controls.setNow(iso);
    qc.invalidateQueries();
  };

  return (
    <div className="fixed right-3 bottom-3 z-[60] flex flex-col items-end font-sans text-[12px] leading-[1.4] print:hidden">
      {open && (
        <div className="mb-2 w-[300px] rounded-[14px] bg-[#1d1d1b] p-3 text-white">
          <div className="mb-2 flex items-center justify-between">
            <p className="tracking-[0.06em] text-white/60 uppercase">Prototype clock</p>
            <button type="button" onClick={() => setOpen(false)} className="text-white/60 hover:text-white">
              Hide
            </button>
          </div>
          <ul className="flex flex-col gap-1">
            {PRESETS.map((p) => (
              <li key={p.at}>
                <button
                  type="button"
                  onClick={() => set(p.at)}
                  className="flex w-full items-baseline justify-between gap-3 rounded-[8px] px-2.5 py-2 text-left hover:bg-white/10"
                >
                  <span>
                    {p.label}
                    <span className="block text-white/50">{p.note}</span>
                  </span>
                  <span className="shrink-0 text-white/70">{fmtDayTime(p.at)}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 mb-1 tracking-[0.06em] text-white/60 uppercase">Accounts · any password</p>
          <ul className="mb-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 px-2.5">
            {ACCOUNTS.map(([r, u]) => (
              <li key={r} className="contents">
                <span className="text-white/50">{r}</span>
                <span className="truncate">{u}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 mb-1 tracking-[0.06em] text-white/60 uppercase">Design files</p>
          <ul className="mb-3 flex flex-col gap-0.5 px-2.5">
            {DESIGN_LINKS.map(([label, href]) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
                  {label} ↗
                </a>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              if (confirm("Reset all demo data and the clock?")) {
                controls.reset();
                qc.clear();
                // Full reload so every screen starts from the fresh seed.
                window.location.replace(window.location.origin);
              }
            }}
            className="w-full rounded-[8px] border border-white/25 px-2.5 py-2 hover:bg-white/10"
          >
            Reset demo data
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={cn(
          "flex items-center gap-2 rounded-full bg-[#1d1d1b] py-2 pr-3.5 pl-3 text-white shadow-[0_2px_10px_rgb(0_0_0/0.2)]",
        )}
      >
        <span className="size-1.5 rounded-full bg-[#9fd08a]" aria-hidden />
        Demo · {fmtDayTime(now)}
      </button>
    </div>
  );
}
