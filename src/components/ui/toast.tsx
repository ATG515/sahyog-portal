"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Close } from "./icons";

/**
 * Feedback toast, bottom centre. Success and info leave after 4 s; errors
 * stay until closed. A newer toast replaces the one on screen.
 */
export type ToastTone = "success" | "error" | "info";

export interface ToastInput {
  message: string;
  tone?: ToastTone;
  action?: { label: string; onClick: () => void };
}

interface ToastItem extends ToastInput {
  id: number;
  leaving: boolean;
}

const ToastContext = createContext<((t: ToastInput | string) => void) | null>(null);

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast needs ToastProvider");
  return show;
}

const TILE: Record<ToastTone, string> = {
  success: "bg-success-bg text-success",
  error: "bg-error-bg text-error",
  info: "bg-info-bg text-info",
};

function ToneIcon({ tone }: { tone: ToastTone }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.33}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {tone === "success" && <path d="M2.5 7.3 5.6 10.2 11.5 3.8" />}
      {tone === "error" && (
        <>
          <path d="M7 1.8v6.6" />
          <circle cx="7" cy="11.6" r="0.4" fill="currentColor" />
        </>
      )}
      {tone === "info" && (
        <>
          <circle cx="7" cy="2.4" r="0.4" fill="currentColor" />
          <path d="M7 5.6v6.6" />
        </>
      )}
    </svg>
  );
}

const DURATION = 4000;
const EXIT = 200;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null);
  const seq = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback((id: number) => {
    setToast((t) => (t && t.id === id ? { ...t, leaving: true } : t));
    setTimeout(() => setToast((t) => (t && t.id === id ? null : t)), EXIT);
  }, []);

  const show = useCallback(
    (input: ToastInput | string) => {
      const t = typeof input === "string" ? { message: input } : input;
      const id = ++seq.current;
      if (timer.current) clearTimeout(timer.current);
      setToast({ tone: "success", ...t, id, leaving: false });
      if ((t.tone ?? "success") !== "error") timer.current = setTimeout(() => dismiss(id), DURATION);
    },
    [dismiss],
  );

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const value = useMemo(() => show, [show]);
  const tone = toast?.tone ?? "success";

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live={tone === "error" ? "assertive" : "polite"}
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex justify-center md:inset-x-0 md:bottom-8"
      >
        {toast && (
          <div
            key={toast.id}
            role={tone === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto flex min-h-[52px] w-full items-center gap-3 rounded-[20px] bg-ink py-3 pr-4 pl-3 text-white shadow-[0_8px_24px_rgb(0_0_0/0.18)] md:w-[400px]",
              toast.leaving
                ? "animate-[toast-out_200ms_var(--ease-in)_forwards]"
                : "animate-[toast-in_420ms_var(--ease-out)]",
            )}
          >
            <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", TILE[tone])}>
              <ToneIcon tone={tone} />
            </span>
            <p className="min-w-0 flex-1 text-body">{toast.message}</p>
            {toast.action && (
              <button
                type="button"
                className="shrink-0 rounded-full border border-white px-3 py-1 text-small transition-colors hover:bg-white/10"
                onClick={() => {
                  toast.action?.onClick();
                  dismiss(toast.id);
                }}
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              aria-label="Close"
              className="-mr-1 grid size-6 shrink-0 place-items-center rounded-full hover:bg-white/10"
              onClick={() => dismiss(toast.id)}
            >
              <Close size={14} />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
