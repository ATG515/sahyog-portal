"use client";

import { useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./button";
import { ArrowUp } from "./icons";

/** Dashed drop area with a Browse button. Hands back the chosen files. */
export function Dropzone({
  label = "Drop files",
  onFiles,
  accept,
  multiple = true,
  className,
  error,
}: {
  label?: string;
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  className?: string;
  error?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const id = useId();

  return (
    <div className="flex flex-col gap-1.5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const files = Array.from(e.dataTransfer.files);
          if (files.length) onFiles(multiple ? files : files.slice(0, 1));
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-4 rounded-lg border-[1.5px] border-dashed px-6 py-10 text-center transition-colors",
          error ? "border-error-line" : "border-ink",
          over ? "bg-inset" : "bg-page",
          className,
        )}
      >
        <span className="flex size-16 items-center justify-center rounded-full bg-panel">
          <ArrowUp size={28} />
        </span>
        <p className="text-h4" id={id}>
          {label}
        </p>
        <Button size="sm" onClick={() => input.current?.click()} aria-describedby={id}>
          Browse files
        </Button>
        <input
          ref={input}
          type="file"
          hidden
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            if (files.length) onFiles(files);
            e.target.value = "";
          }}
        />
      </div>
      {error && (
        <p className="text-right text-caption text-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
