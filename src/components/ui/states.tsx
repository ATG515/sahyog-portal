"use client";

import type { ReactNode } from "react";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Button, LinkButton } from "./button";

/** Grey placeholder block while data loads. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-ink/[0.06]", className)} />;
}

/** Whole-page loading shape: a heading and a card. */
export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-8" role="status" aria-label="Loading">
      <Skeleton className="h-14 w-2/3 max-w-[420px]" />
      <Skeleton className="h-[320px] w-full rounded-lg" />
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const notFound = error instanceof ApiError && (error.code === "not_found" || error.code === "forbidden");
  const message = error instanceof ApiError ? error.message : "Something went wrong.";
  return (
    <div className="flex flex-col items-start gap-6 rounded-lg bg-surface p-6 md:p-8">
      <h2 className="text-h3">{notFound ? "Not found" : "Couldn’t load this"}</h2>
      <p className="text-body">{message}</p>
      {notFound ? (
        <LinkButton href="/" iconLeft="back">
          Home
        </LinkButton>
      ) : (
        onRetry && <Button onClick={onRetry}>Try again</Button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
  className,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-start gap-4 rounded-lg bg-page p-6 md:p-8", className)}>
      <h3 className="text-h4">{title}</h3>
      {children && <div className="text-body">{children}</div>}
      {action}
    </div>
  );
}

/** Form-level error line under a set of actions. */
export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  const message = error instanceof ApiError ? error.message : "Something went wrong. Try again.";
  return (
    <p role="alert" className="text-small text-error">
      {message}
    </p>
  );
}
