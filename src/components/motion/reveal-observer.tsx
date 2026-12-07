"use client";

import { useEffect } from "react";

/** Most a stagger can add, so long lists don't keep the last rows waiting. */
const MAX_DELAY = 480;
const STEP = 80;

/**
 * Watches every [data-reveal] element on the page and marks it data-shown
 * once it scrolls into view. Elements that arrive together are staggered in
 * document order. Mounted once, in the root layout; new elements from later
 * renders and navigations are picked up by a MutationObserver.
 */
export function RevealObserver() {
  useEffect(() => {
    if (!document.documentElement.classList.contains("motion")) return;

    const io = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((e) => e.isIntersecting)
          .map((e) => e.target as HTMLElement)
          .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        entering.forEach((el, i) => {
          el.style.setProperty("--reveal-delay", `${Math.min(i * STEP, MAX_DELAY)}ms`);
          el.setAttribute("data-shown", "");
          io.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -6% 0px" },
    );

    const watched = new WeakSet<Element>();
    const scan = () => {
      document.querySelectorAll("[data-reveal]:not([data-shown])").forEach((el) => {
        if (watched.has(el)) return;
        watched.add(el);
        io.observe(el);
      });
    };
    scan();

    let frame = 0;
    const mo = new MutationObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        scan();
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}

/** Runs before first paint: turns entrances on unless the visitor asked for less motion. */
export const MOTION_BOOT = `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion')}catch(e){}`;
