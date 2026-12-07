import Link from "next/link";
import { Tag } from "@/components/ui/badges";
import { ArrowUpRight } from "@/components/ui/icons";
import type { PSCard as PSCardData } from "@/lib/api";
import { cn } from "@/lib/cn";
import { PREP_LABEL } from "@/lib/domain";
import { PublicStatusBadge } from "./ps-status";

/**
 * Problem statement card: photo (3:2), tags, title and club, with a round
 * open button. On hover it tilts a little and the button turns black.
 */
export function PSCard({
  ps,
  className,
  tilt = "hover:-rotate-2",
  priority,
}: {
  ps: PSCardData;
  className?: string;
  /** Rotation classes; landing cards start tilted. */
  tilt?: string;
  priority?: boolean;
}) {
  return (
    <Link
      href={`/problem-statements/${ps.id}`}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-md bg-panel transition-transform duration-[800ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] focus-visible:outline-offset-4",
        tilt,
        className,
      )}
    >
      <div className="aspect-[3/2] w-full overflow-hidden bg-inset">
        {ps.coverImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ps.coverImage}
            alt=""
            loading={priority ? "eager" : "lazy"}
            className="size-full object-cover transition-transform duration-[800ms] group-hover:scale-[1.03]"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-6 p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Tag>{PREP_LABEL[ps.prep]}</Tag>
          <PublicStatusBadge status={ps.status} />
        </div>
        <h3 className="text-h3">{ps.title}</h3>
        <p className="mt-auto text-caption">{ps.club.shortName}</p>
      </div>
      <span
        aria-hidden
        className="absolute top-4 right-4 flex size-[52px] items-center justify-center rounded-full bg-surface text-ink transition-colors duration-300 group-hover:bg-ink group-hover:text-white"
      >
        <ArrowUpRight size={20} />
      </span>
    </Link>
  );
}
