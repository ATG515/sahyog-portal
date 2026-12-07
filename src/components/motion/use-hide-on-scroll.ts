"use client";

import { useEffect, useState } from "react";

/**
 * Sticky top bar that slides away while scrolling down and comes back on
 * the way up. Also mirrors the state on <html data-nav="hidden"> so sticky
 * side cards can sit below the bar only while it shows.
 */
export function useHideOnScroll({ pinned = false }: { pinned?: boolean } = {}) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const dy = y - last;
      if (y < 96) setHidden(false);
      else if (dy > 6) setHidden(true);
      else if (dy < -6) setHidden(false);
      // Small jitters don't count; keep the last reference until a real move.
      if (Math.abs(dy) > 6 || y < 96) last = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const shown = pinned || !hidden;
  useEffect(() => {
    document.documentElement.dataset.nav = shown ? "shown" : "hidden";
  }, [shown]);

  return !shown;
}
