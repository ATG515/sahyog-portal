"use client";

import { useEffect } from "react";

/**
 * Eased wheel scrolling for mouse users. The page glides to where the wheel
 * points instead of jumping in steps. Touch, keyboard, scrollbars and
 * anything that scrolls on its own (menus, lists, the timeline) stay native,
 * and it is off entirely for reduced motion.
 */
const SMOOTHING = 140; // ms; how long the glide takes to close most of the gap

export function SmoothScroll() {
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const fine = matchMedia("(pointer: fine)");
    if (reduce.matches || !fine.matches) return;

    const root = document.documentElement;
    let target = window.scrollY;
    let current = window.scrollY;
    let lastSet = window.scrollY;
    let frame = 0;
    let last = 0;

    const max = () => root.scrollHeight - window.innerHeight;

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const tick = (t: number) => {
      // Someone else moved the page (a link, Next's scroll-to-top): yield.
      if (Math.abs(window.scrollY - lastSet) > 2) {
        target = current = window.scrollY;
        stop();
        return;
      }
      const dt = last ? Math.min(t - last, 64) : 16;
      last = t;
      current += (target - current) * (1 - Math.exp(-dt / SMOOTHING));
      if (Math.abs(target - current) < 0.5) current = target;
      window.scrollTo({ top: current, behavior: "instant" });
      lastSet = window.scrollY;
      if (current === target) {
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    const scrollsItself = (el: Element | null, dy: number) => {
      for (let n = el; n && n !== document.body && n !== root; n = n.parentElement) {
        if (n instanceof HTMLDialogElement || n.hasAttribute("data-native-scroll")) return true;
        const oy = getComputedStyle(n).overflowY;
        if ((oy === "auto" || oy === "scroll") && n.scrollHeight > n.clientHeight) {
          if (dy > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0) return true;
        }
      }
      return false;
    };

    const onWheel = (e: WheelEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) return;
      // Locked page (open menu or dialog).
      if (document.body.style.overflow === "hidden" || document.querySelector("dialog[open]")) return;
      if (scrollsItself(e.target as Element, e.deltaY)) return;

      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      if (!frame) {
        target = current = lastSet = window.scrollY;
        last = 0;
      }
      target = Math.max(0, Math.min(max(), target + e.deltaY * unit));
      if (!frame) frame = requestAnimationFrame(tick);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("wheel", onWheel);
      stop();
    };
  }, []);

  return null;
}
