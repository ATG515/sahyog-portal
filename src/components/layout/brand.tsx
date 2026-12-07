import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

/** SWB emblem and the Sahyog wordmark, linking home. The emblem is never redrawn. */
export function Brand({
  className,
  inverse,
  onClick,
}: {
  className?: string;
  inverse?: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href="/"
      aria-label="Sahyog home"
      onClick={onClick}
      className={cn("flex shrink-0 items-center gap-3", inverse ? "text-white" : "text-ink", className)}
    >
      <Image
        src="/images/swb-logo.png"
        alt=""
        width={50}
        height={40}
        priority
        className="h-10 w-[50px] object-contain"
      />
      <span className="flex flex-col">
        <span className="font-display text-[30px] leading-[1.15] tracking-[-0.005em]">Sahyog</span>
        <span className="text-caption leading-[1.1] tracking-[0.01em]">Students’ Welfare Board</span>
      </span>
    </Link>
  );
}
