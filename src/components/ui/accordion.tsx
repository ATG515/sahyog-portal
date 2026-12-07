"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ArrowDown } from "./icons";

/**
 * FAQ-style list: an index, a question in H3 and an arrow. Answers open
 * and close by easing their height (a 0fr to 1fr grid row) while the text
 * fades and lifts; the arrow turns over.
 */
export function Accordion({
  items,
  defaultOpen = 0,
}: {
  items: { question: string; answer: ReactNode; meta?: string }[];
  defaultOpen?: number | null;
}) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  const base = useId();
  return (
    <div className="flex flex-col border-b border-ink">
      {items.map((item, i) => {
        const on = open === i;
        const id = `${base}-${i}`;
        return (
          <div key={item.question} data-reveal="up" className="border-t border-ink">
            <h3>
              <button
                type="button"
                aria-expanded={on}
                aria-controls={id}
                onClick={() => setOpen(on ? null : i)}
                className="flex w-full flex-col gap-2 py-5 text-left md:flex-row md:items-start md:gap-0 md:py-8"
              >
                <span className="flex gap-2 text-small text-muted md:w-[469px] md:shrink-0 md:pt-1 md:text-ink">
                  <span>/ {String(i + 1).padStart(2, "0")}</span>
                  {item.meta && <span className="text-ink md:text-small">{item.meta}</span>}
                </span>
                <span className="flex flex-1 items-start justify-between gap-4">
                  <span className="text-h4 md:text-h3">{item.question}</span>
                  <ArrowDown
                    size={20}
                    className={cn("mt-1 shrink-0 transition-transform duration-500 ease-out", on && "rotate-180")}
                  />
                </span>
              </button>
            </h3>
            <div
              id={id}
              role="region"
              inert={!on}
              aria-hidden={!on}
              className={cn(
                "grid transition-[grid-template-rows,margin] duration-500 ease-out",
                // The answer tucks up under the question; the pull sits outside the clip so no text is cut.
                on ? "grid-rows-[1fr] md:-mt-2" : "grid-rows-[0fr]",
              )}
            >
              <div className="min-h-0 overflow-hidden">
                <div
                  className={cn(
                    "pb-6 transition-[opacity,translate] duration-500 ease-out md:pb-8 md:pl-[469px]",
                    on ? "translate-y-0 opacity-100 delay-75" : "-translate-y-2 opacity-0 duration-300",
                  )}
                >
                  <div className="max-w-[460px] text-small md:text-body">{item.answer}</div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
