import { Fragment } from "react";
import { cn } from "@/lib/cn";
import { Check } from "./icons";

/**
 * Step pills joined by a hairline. Done steps can be clicked to go back.
 * On mobile only the current step's label shows.
 */
export function StepIndicator({
  steps,
  current,
  onStep,
  maxReachable = current,
}: {
  steps: string[];
  current: number; // 0-based
  onStep?: (i: number) => void;
  maxReachable?: number;
}) {
  return (
    <ol className="flex w-full items-center md:w-auto" aria-label="Progress">
      {steps.map((label, i) => {
        const state = i < current ? "done" : i === current ? "current" : "upcoming";
        const clickable = !!onStep && i !== current && i <= maxReachable;
        const Tag = clickable ? "button" : "span";
        return (
          <Fragment key={label}>
            {i > 0 && (
              <li aria-hidden className="relative h-px min-w-3 flex-1 overflow-hidden bg-line md:w-12 md:flex-none">
                <span
                  className={cn(
                    "absolute inset-0 origin-left bg-ink transition-transform duration-500 ease-out",
                    i <= current ? "scale-x-100" : "scale-x-0",
                  )}
                />
              </li>
            )}
            <li aria-current={state === "current" ? "step" : undefined} className="shrink-0">
              <Tag
                {...(clickable ? { type: "button" as const, onClick: () => onStep!(i) } : {})}
                className={cn(
                  "flex items-center gap-2 rounded-full border py-1 pr-1 pl-1 text-small transition-[color,background-color,border-color,padding] duration-300 ease-out md:pr-[18px]",
                  state === "done" && "border-ink text-ink",
                  state === "current" && "border-ink bg-ink pr-[18px] text-white",
                  state === "upcoming" && "border-focus text-disabled",
                  clickable && "hover:bg-tint",
                )}
              >
                <span
                  className={cn(
                    "flex size-[26px] items-center justify-center rounded-full text-caption transition-colors duration-300",
                    state === "done" && "bg-ink text-white",
                    state === "current" && "bg-white text-ink",
                    state === "upcoming" && "border border-focus",
                  )}
                >
                  {state === "done" ? <Check size={14} strokeWidth={1.8} /> : i + 1}
                </span>
                <span className={cn(state !== "current" && "sr-only md:not-sr-only")}>{label}</span>
              </Tag>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
