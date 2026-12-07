import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * The one list pattern for every table in the portal: a tinted header bar,
 * then rows split by hairlines. Columns keep fixed widths on desktop; on
 * mobile each row stacks.
 */
export interface Column {
  label: string;
  /** Width on desktop, written with its prefix: "md:w-[180px]". Omit for the flexible column. */
  width?: string;
  align?: "right";
  /** Hide the header label but keep the column (for action buttons). */
  hideLabel?: boolean;
}

export function List({
  columns,
  children,
  className,
  label,
}: {
  columns: Column[];
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <div role="table" aria-label={label} className={cn("w-full", className)}>
      <div role="rowgroup" className="hidden pt-0 pb-1 md:block">
        <div role="row" className="flex items-center gap-5 rounded-md bg-inset px-4 py-3 text-small">
          {columns.map((c, i) => (
            <div
              key={i}
              role="columnheader"
              className={cn(c.width ?? "min-w-0 flex-1", c.width && "shrink-0", c.align === "right" && "text-right")}
            >
              <span className={cn(c.hideLabel && "sr-only")}>{c.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div role="rowgroup">{children}</div>
    </div>
  );
}

export function Row({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      role="row"
      className={cn(
        "flex flex-col gap-3 border-t border-line py-4 first:border-t-0 md:flex-row md:items-center md:gap-5 md:px-4",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Cell({
  children,
  width,
  className,
  align,
  mobileLabel,
}: {
  children?: ReactNode;
  width?: string;
  className?: string;
  align?: "right";
  /** Shown before the value on mobile, where the header is hidden. */
  mobileLabel?: string;
}) {
  return (
    <div
      role="cell"
      className={cn(
        "min-w-0",
        width ? cn("md:shrink-0", width) : "md:flex-1",
        align === "right" && "md:flex md:justify-end",
        className,
      )}
    >
      {mobileLabel && <span className="mr-2 text-caption text-muted md:hidden">{mobileLabel}</span>}
      {children}
    </div>
  );
}

/** Row title in Heading/H5, truncated to one line. */
export function RowTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("truncate text-h5", className)}>{children}</p>;
}

/** 60x40 rounded thumbnail used at the start of list rows. */
export function Thumb({ src, alt = "" }: { src: string | null; alt?: string }) {
  return (
    <span className="block h-10 w-[60px] shrink-0 overflow-hidden rounded-sm bg-inset">
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="size-full object-cover" />
      )}
    </span>
  );
}
