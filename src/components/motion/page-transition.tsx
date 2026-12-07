import type { ReactNode } from "react";

/**
 * Page entrance: the content settles in from below with a soft fade and
 * blur on every navigation. It is plain CSS, so it also replays when Next
 * shows a cached page again (those are hidden with display: none, and an
 * element coming back from display: none restarts its animation).
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return <div className="page-enter flex flex-1 flex-col">{children}</div>;
}

/**
 * Crossfades content that changes in place, such as a tab panel or a step
 * of a form: a new `id` remounts the content, which eases in.
 */
export function Swap({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div key={id} className="swap-enter">
      {children}
    </div>
  );
}
