import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ArrowLeft, ArrowRight, Download, Pencil, Plus, Trash } from "./icons";

export type ButtonVariant = "filled" | "outline" | "destructive" | "remove";
/** "auto" is Small on mobile and Large from tablet up, as the system asks. */
export type ButtonSize = "lg" | "sm" | "auto";

const ICONS = {
  arrow: ArrowRight,
  back: ArrowLeft,
  download: Download,
  plus: Plus,
  edit: Pencil,
  trash: Trash,
} as const;
export type ButtonIcon = keyof typeof ICONS;

interface StyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  full?: boolean;
  /** Full width on mobile only: a single button on mobile fills the row. */
  fullMobile?: boolean;
  icon?: ButtonIcon;
  iconLeft?: ButtonIcon;
}

export function buttonClass({
  variant = "outline",
  size = "auto",
  full,
  fullMobile,
}: Pick<StyleProps, "variant" | "size" | "full" | "fullMobile">) {
  return cn(
    "group inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border select-none",
    "transition-[color,background-color,border-color,opacity,scale] duration-200 ease-out active:scale-[0.97]",
    "disabled:pointer-events-none aria-disabled:pointer-events-none",
    size === "lg" && "h-[52px] px-7 text-btn",
    size === "sm" && "h-10 px-5 text-btn-sm",
    size === "auto" && "h-10 px-5 text-btn-sm md:h-[52px] md:px-7 md:text-btn",
    variant === "filled" &&
      "border-ink bg-ink text-white hover:border-ink-hover hover:bg-ink-hover disabled:border-disabled disabled:bg-disabled aria-disabled:border-disabled aria-disabled:bg-disabled",
    variant === "outline" &&
      "border-ink bg-transparent text-ink hover:bg-tint disabled:border-disabled disabled:text-disabled aria-disabled:border-disabled aria-disabled:text-disabled",
    variant === "destructive" &&
      "border-error bg-error text-white hover:opacity-90 disabled:border-disabled disabled:bg-disabled",
    variant === "remove" && "border-error bg-transparent text-error hover:bg-error-bg",
    full && "w-full",
    fullMobile && "w-full md:w-auto",
  );
}

/** Icons lean the way they point when the button is hovered. */
const NUDGE = "transition-transform duration-300 ease-out";
const NUDGE_FOR: Partial<Record<ButtonIcon, string>> = {
  arrow: "group-hover:translate-x-0.5",
  back: "group-hover:-translate-x-0.5",
  download: "group-hover:translate-y-0.5",
  plus: "group-hover:rotate-90",
};

function Inner({ children, icon, iconLeft, loading }: StyleProps & { children: ReactNode; loading?: boolean }) {
  const L = iconLeft ? ICONS[iconLeft] : null;
  const R = icon ? ICONS[icon] : null;
  return (
    <>
      {L && <L size={16} className={cn(NUDGE, iconLeft && NUDGE_FOR[iconLeft])} />}
      <span className={cn("transition-opacity", loading && "opacity-60")}>{children}</span>
      {R && (
        <R
          size={icon === "download" || icon === "edit" || icon === "trash" ? 14 : 16}
          className={cn(NUDGE, icon && NUDGE_FOR[icon])}
        />
      )}
    </>
  );
}

type ButtonProps = ComponentProps<"button"> & StyleProps & { loading?: boolean };

export function Button({
  variant,
  size,
  full,
  fullMobile,
  icon,
  iconLeft,
  loading,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClass({ variant, size, full, fullMobile }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <Inner icon={icon} iconLeft={iconLeft} loading={loading}>
        {children}
      </Inner>
    </button>
  );
}

type LinkButtonProps = ComponentProps<typeof Link> & StyleProps;

export function LinkButton({
  variant,
  size,
  full,
  fullMobile,
  icon,
  iconLeft,
  className,
  children,
  ...rest
}: LinkButtonProps) {
  return (
    <Link className={cn(buttonClass({ variant, size, full, fullMobile }), className)} {...rest}>
      <Inner icon={icon} iconLeft={iconLeft}>
        {children}
      </Inner>
    </Link>
  );
}

/** "Back" pill used at the top of detail and signed-in pages. */
export function BackButton({ href, className }: { href: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex h-10 items-center gap-2 rounded-full border border-ink px-4 text-btn-sm text-ink transition-[background-color,scale] duration-200 ease-out hover:bg-tint active:scale-[0.97]",
        className,
      )}
    >
      <ArrowLeft size={16} className="transition-transform duration-300 ease-out group-hover:-translate-x-0.5" />
      Back
    </Link>
  );
}
