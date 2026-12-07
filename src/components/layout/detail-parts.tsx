import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { GROUP, MEDIA_CARD, MEDIA_TEXT } from "@/components/ui/cards";
import { Check } from "@/components/ui/icons";
import { Lines } from "@/components/motion/lines";

/**
 * Pieces shared by the signed-in detail screens: the PS header with its
 * 3:2 thumbnail, the main and side card layout, and the "done" card.
 */

export function PSHeader({ image, tags, title }: { image: string | null; tags: ReactNode; title: ReactNode }) {
  return (
    <header className="flex flex-col gap-5 md:flex-row md:items-center md:gap-7">
      <span className="block aspect-[3/2] w-full shrink-0 overflow-hidden rounded-lg bg-inset md:w-[200px] md:rounded-md">
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="size-full object-cover" />
        )}
      </span>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">{tags}</div>
        <Lines as="h1" className="text-h2">
          {title}
        </Lines>
      </div>
    </header>
  );
}

/** Main card and the summary card beside it; stacked on mobile. */
export function SplitLayout({
  main,
  side,
  sideWidth = "lg:w-[377px]",
}: {
  main: ReactNode;
  side: ReactNode;
  sideWidth?: string;
}) {
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <div className="min-w-0 flex-1">{main}</div>
      <div className={cn("w-full sticky-side lg:shrink-0 lg:self-start", sideWidth)}>{side}</div>
    </div>
  );
}

/** Panel-coloured confirmation card: photo left, check, heading, facts, actions. */
export function DoneCard({
  image,
  heading,
  subtitle,
  rows,
  actions,
}: {
  image: string | null;
  heading: ReactNode;
  subtitle: ReactNode;
  rows: { label: string; value: ReactNode }[];
  actions: ReactNode;
}) {
  return (
    <section data-reveal="up" className={MEDIA_CARD}>
      <div className="aspect-[3/2] w-full overflow-hidden rounded-md bg-inset lg:w-auto lg:flex-1">
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="size-full object-cover" />
        )}
      </div>
      <div className={cn(MEDIA_TEXT, "lg:w-[326px] lg:flex-none")}>
        <div className={GROUP}>
          <span className="mb-1 grid size-[52px] place-items-center rounded-full bg-ink text-white md:mb-3" aria-hidden>
            <Check size={26} strokeWidth={1.8} />
          </span>
          <Lines as="h1" className="text-h2">
            {heading}
          </Lines>
          <p className="text-h4">{subtitle}</p>
        </div>
        <dl className="flex flex-col">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-4 border-t border-line py-3 text-small">
              <dt>{r.label}</dt>
              <dd className="text-right">{r.value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-2 md:flex-row md:gap-3">{actions}</div>
      </div>
    </section>
  );
}
