import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** White card on a tinted page. */
/*
 * Card spacing system (Figma): equal padding of 32 on desktop and 16 on
 * mobile; image inset by the same padding, then a 32/16 gap to the text.
 * The text column holds groups (head, stats, buttons) 24/16 apart, with
 * 12/8 inside a group.
 */
export const CARD_PAD = "p-4 md:p-8";
/** Panel-coloured card with a 3:2 image beside (or above) a text column. */
export const MEDIA_CARD = "flex flex-col gap-4 rounded-lg bg-panel p-4 md:gap-8 md:p-8 lg:flex-row lg:items-start";
export const MEDIA_TEXT = "flex min-w-0 flex-1 flex-col gap-4 md:gap-6";
export const GROUP = "flex flex-col gap-2 md:gap-3";

export function Panel({
  children,
  className,
  title,
  action,
  as: As = "section",
  surface = "white",
}: {
  children: ReactNode;
  className?: string;
  title?: ReactNode;
  action?: ReactNode;
  as?: "section" | "div" | "aside";
  /** "page" for a card nested inside a white panel. */
  surface?: "white" | "page";
}) {
  return (
    <As
      data-reveal="up"
      className={cn(
        "flex flex-col gap-4 rounded-lg p-4 md:gap-6 md:p-8",
        surface === "page" ? "bg-page" : "bg-surface",
        className,
      )}
    >
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          {title && <h2 className="text-h4">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </As>
  );
}

/** Big number with a label under it. */
export function Stat({
  value,
  label,
  highlight,
  surface = "white",
  className,
}: {
  value: ReactNode;
  label: string;
  highlight?: boolean;
  surface?: "white" | "page";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-lg p-4 md:p-8",
        highlight ? "bg-panel" : surface === "page" ? "bg-page" : "bg-surface",
        className,
      )}
    >
      <p className="text-h2 leading-none">{value}</p>
      <p className="text-small md:text-body">{label}</p>
    </div>
  );
}

/** Label and value pairs split by hairlines, as in the side panels. */
export function Facts({ rows, className }: { rows: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("flex flex-col", className)}>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-4 border-t border-line py-3 text-small">
          <dt>{r.label}</dt>
          <dd className="text-right">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Tinted inner card used inside white panels. */
export function Inset({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-lg bg-page p-5 md:p-8", className)}>{children}</div>;
}
