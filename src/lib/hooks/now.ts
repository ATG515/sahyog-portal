"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { demo } from "@/lib/api";

const subscribe = (fn: () => void) => (demo ? demo.subscribe(fn) : () => {});

/** A version number that changes whenever the demo clock or data resets. */
export function useDemoVersion() {
  return useSyncExternalStore(
    subscribe,
    () => (demo ? demo.getNow().slice(0, 16) : ""),
    () => "",
  );
}

/**
 * The portal's current time: the demo clock in the prototype, the real clock
 * otherwise. Re-reads every 30 seconds so countdowns stay fresh. Null until
 * mounted, since the server can't know the demo time.
 */
export function useNow(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const read = () => setNow(new Date(demo ? demo.getNow() : Date.now()));
    read();
    const t = setInterval(read, 30_000);
    const off = demo?.subscribe(read);
    return () => {
      clearInterval(t);
      off?.();
    };
  }, []);
  return now;
}
