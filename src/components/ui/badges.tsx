import type React from "react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Tinted pill for categories such as the prep level. */
export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full bg-inset px-2.5 py-[7px] text-tag text-ink",
        className,
      )}
    >
      {children}
    </span>
  );
}

export type Tone = "success" | "warning" | "info" | "neutral" | "error";

const TONE: Record<Tone, string> = {
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  info: "bg-info-bg text-info",
  neutral: "bg-neutral-bg text-neutral",
  error: "bg-error-bg text-error",
};

/** Status pill with a dot. Rows are never tinted: status lives here. */
export function StatusBadge({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 whitespace-nowrap rounded-full py-[7px] pr-3.5 pl-3 text-tag",
        TONE[tone],
        className,
      )}
    >
      <span aria-hidden className="size-2 rounded-full bg-current" />
      {children}
    </span>
  );
}

/** Filter chip: sentence case, Inter 14, outlined; the selected chip takes the panel colour. */
export function Chip({
  selected,
  onClick,
  children,
  ...rest
}: {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
} & Omit<React.ComponentProps<"button">, "onClick" | "children">) {
  return (
    <button
      type="button"
      aria-pressed={rest["aria-haspopup"] ? undefined : selected}
      {...rest}
      onClick={onClick}
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full border border-ink px-5 py-[9px] text-small transition-colors",
        selected ? "border-panel bg-panel" : "hover:bg-tint",
      )}
    >
      {children}
    </button>
  );
}

/** Section kicker: a theme dot and up to three words. */
export function Eyebrow({
  children,
  inverse,
  className,
}: {
  children: ReactNode;
  inverse?: boolean;
  className?: string;
}) {
  return (
    <p className={cn("flex items-center gap-2.5 text-eyebrow", inverse ? "text-white" : "text-ink", className)}>
      <span aria-hidden className="size-2.5 rounded-full bg-dot" />
      {children}
    </p>
  );
}
