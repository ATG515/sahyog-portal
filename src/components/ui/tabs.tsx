"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Pill tabs. On a tinted page the track is white; on white it is stone.
 * Labels use Heading/H5. The black pill glides to the selected tab.
 */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  surface = "tint",
  label,
  size = "lg",
}: {
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  surface?: "tint" | "white";
  label: string;
  size?: "lg" | "md";
}) {
  const track = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  // The first placement snaps; later ones glide.
  const [placed, setPlaced] = useState(false);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const place = () => {
      const on = el.querySelector<HTMLElement>('[aria-selected="true"]');
      if (on) setPill({ left: on.offsetLeft, width: on.offsetWidth });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [value, tabs.length]);

  useLayoutEffect(() => {
    if (pill && !placed) requestAnimationFrame(() => setPlaced(true));
  }, [pill, placed]);

  return (
    <div
      ref={track}
      role="tablist"
      aria-label={label}
      className={cn(
        "relative inline-flex max-w-full gap-1 overflow-x-auto rounded-full p-1.5",
        surface === "tint" ? "bg-surface" : "bg-subtle",
      )}
    >
      {pill && (
        <span
          aria-hidden
          className={cn(
            "absolute top-1.5 bottom-1.5 left-0 rounded-full bg-ink",
            placed && "transition-[translate,width] duration-500 ease-out",
          )}
          style={{ width: pill.width, translate: `${pill.left}px 0` }}
        />
      )}
      {tabs.map((t) => {
        const on = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.value)}
            className={cn(
              "relative shrink-0 rounded-full text-h5 transition-colors duration-300",
              size === "lg" ? "px-5 py-2.5 md:px-8 md:py-3.5" : "px-6 py-2",
              on ? "text-white" : "text-ink hover:bg-tint",
              // Before the pill is measured, the selected tab paints itself.
              on && !pill && "bg-ink",
            )}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
