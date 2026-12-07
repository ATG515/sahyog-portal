"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePresence } from "@/components/motion/presence";
import { cn } from "@/lib/cn";
import { Close } from "./icons";

/**
 * Pop-up on the native <dialog>, so focus, Escape and the backdrop come for
 * free. Title in H4 with a round close button; actions sit bottom right.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  actions,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Keep the content while the dialog animates out.
  const { mounted } = usePresence(open, 240);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="modal-title"
      className={cn(
        "dialog-motion m-auto w-[calc(100%-32px)] max-w-[520px] overflow-visible rounded-lg bg-surface p-0 text-ink",
        className,
      )}
    >
      {mounted && (
        <div className="flex flex-col gap-7 p-6 md:p-8">
          <div className="flex items-center justify-between gap-4">
            <h2 id="modal-title" className="text-h4">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-ink transition-[background-color,rotate] duration-300 ease-out hover:rotate-90 hover:bg-tint"
            >
              <Close size={16} />
            </button>
          </div>
          {children}
          {actions && <div className="flex flex-col-reverse gap-3 md:flex-row md:justify-end">{actions}</div>}
        </div>
      )}
    </dialog>
  );
}
