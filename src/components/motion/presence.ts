"use client";

import { useEffect, useState } from "react";

/**
 * Keeps something mounted for `ms` after `open` turns false, so it can play
 * an exit animation. `leaving` is true during that time.
 */
export function usePresence(open: boolean, ms = 220) {
  const [mounted, setMounted] = useState(open);
  const [prev, setPrev] = useState(open);
  if (open !== prev) {
    setPrev(open);
    if (open) setMounted(true);
  }
  useEffect(() => {
    if (open) return;
    const t = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(t);
  }, [open, ms]);
  return { mounted: mounted || open, leaving: !open && mounted };
}
