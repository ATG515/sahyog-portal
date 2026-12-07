"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { fmtDay, fmtDayTime, fmtMonthYear, fromIst, istParts } from "@/lib/format";
import { Button } from "./button";
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight } from "./icons";

/* ---------- Shell shared by every underline field ---------- */

interface ShellProps {
  label: string;
  error?: string;
  htmlFor: string;
  focused?: boolean;
  disabled?: boolean;
  trailing?: ReactNode;
  children: ReactNode;
  className?: string;
}

function FieldShell({ label, error, htmlFor, disabled, trailing, children, className }: ShellProps) {
  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      <div
        className={cn(
          "group/field relative flex flex-col gap-1 border-b pt-1 pb-2.5 transition-colors",
          error
            ? "border-error-line"
            : disabled
              ? "border-disabled"
              : "border-field focus-within:border-ink focus-within:shadow-[0_0.5px_0_0_var(--color-text-primary)]",
        )}
      >
        <label htmlFor={htmlFor} className={cn("text-caption", disabled ? "text-disabled" : "text-muted")}>
          {label}
        </label>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">{children}</div>
          {trailing}
        </div>
      </div>
      {error && (
        <p id={`${htmlFor}-error`} className="text-right text-caption text-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const inputClass =
  "w-full bg-transparent text-field text-ink outline-none placeholder:text-disabled disabled:text-disabled";

/* ---------- Text ---------- */

type TextFieldProps = Omit<ComponentProps<"input">, "onChange"> & {
  label: string;
  error?: string;
  onChange?: (value: string) => void;
  trailing?: ReactNode;
};

export function TextField({ label, error, onChange, id, className, trailing, disabled, ...rest }: TextFieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell label={label} error={error} htmlFor={fid} disabled={disabled} trailing={trailing} className={className}>
      <input
        id={fid}
        className={inputClass}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${fid}-error` : undefined}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value)}
        {...rest}
      />
    </FieldShell>
  );
}

type TextAreaProps = Omit<ComponentProps<"textarea">, "onChange"> & {
  label: string;
  error?: string;
  onChange?: (value: string) => void;
};

/** Underline field that grows with its text. */
export function TextArea({ label, error, onChange, id, className, rows = 2, ...rest }: TextAreaProps) {
  const auto = useId();
  const fid = id ?? auto;
  const ref = useRef<HTMLTextAreaElement>(null);
  const value = rest.value;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <FieldShell label={label} error={error} htmlFor={fid} className={className}>
      <textarea
        ref={ref}
        id={fid}
        rows={rows}
        className={cn(inputClass, "block resize-none leading-[1.5]")}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${fid}-error` : undefined}
        onChange={(e) => onChange?.(e.target.value)}
        {...rest}
      />
    </FieldShell>
  );
}

/* ---------- Select ---------- */

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  error,
  className,
  disabled,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  error?: string;
  className?: string;
  disabled?: boolean;
}) {
  const fid = useId();
  return (
    <FieldShell label={label} error={error} htmlFor={fid} className={className} disabled={disabled}>
      <div className="relative">
        <select
          id={fid}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value as T)}
          className={cn(inputClass, "cursor-pointer appearance-none pr-8")}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute top-1/2 right-0 -translate-y-1/2" />
      </div>
    </FieldShell>
  );
}

/* ---------- Popover helper ---------- */

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

/* ---------- Multi-select ---------- */

export function MultiSelectField({
  label,
  value,
  options,
  onChange,
  error,
}: {
  label: string;
  value: string[];
  options: { value: string; label: string }[];
  onChange: (v: string[]) => void;
  error?: string;
}) {
  const fid = useId();
  const { open, setOpen, ref } = usePopover();
  const summary =
    value.length === 0
      ? "None selected"
      : value.length === 1
        ? (options.find((o) => o.value === value[0])?.label ?? "1 selected")
        : `${value.length} selected`;
  return (
    <div ref={ref} className="relative">
      <FieldShell label={label} error={error} htmlFor={fid}>
        <button
          id={fid}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={cn(
            inputClass,
            "flex items-center justify-between text-left",
            value.length === 0 && "text-disabled",
          )}
        >
          <span className="truncate">{summary}</span>
          <ChevronDown
            size={16}
            className={cn("shrink-0 text-ink transition-transform duration-300 ease-out", open && "rotate-180")}
          />
        </button>
      </FieldShell>
      {open && (
        <ul
          role="listbox"
          aria-multiselectable
          className="pop-in absolute inset-x-0 top-full z-30 mt-2 max-h-72 overflow-auto rounded-md border border-ink bg-surface p-2 [transform-origin:top_center]"
        >
          {options.map((o) => {
            const on = value.includes(o.value);
            return (
              <li key={o.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={on}
                  onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
                  className="flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left text-small hover:bg-tint"
                >
                  <Checkbox checked={on} />
                  {o.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function Checkbox({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-[4px] border",
        checked ? "border-ink bg-ink text-white" : "border-field bg-surface",
      )}
    >
      {checked && <Check size={12} strokeWidth={2} />}
    </span>
  );
}

export function Radio({ checked, inverse }: { checked: boolean; inverse?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-full border",
        inverse ? "border-white" : "border-field",
      )}
    >
      {checked && <span className={cn("size-2 rounded-full", inverse ? "bg-white" : "bg-ink")} />}
    </span>
  );
}

/* ---------- Date and time ---------- */

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

/**
 * Underline date field with a calendar pop-up. Values are ISO timestamps;
 * the calendar and time pickers work in India time.
 */
export function DateField({
  label,
  value,
  onChange,
  error,
  withTime = true,
  defaultTime = { h: 23, min: 59 },
}: {
  label: string;
  value: string | null;
  onChange: (iso: string) => void;
  error?: string;
  withTime?: boolean;
  defaultTime?: { h: number; min: number };
}) {
  const fid = useId();
  const { open, setOpen, ref } = usePopover();
  return (
    <div ref={ref} className="relative">
      <FieldShell label={label} error={error} htmlFor={fid} trailing={<Calendar size={16} className="text-ink" />}>
        <button
          id={fid}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={cn(inputClass, "text-left", !value && "text-disabled")}
        >
          {value ? (withTime ? fmtDayTime(value) : fmtDay(value)) : "Pick a date"}
        </button>
      </FieldShell>
      {open && (
        <DatePicker
          value={value}
          withTime={withTime}
          defaultTime={defaultTime}
          onCancel={() => setOpen(false)}
          onDone={(iso) => {
            onChange(iso);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

function DatePicker({
  value,
  withTime,
  defaultTime,
  onCancel,
  onDone,
}: {
  value: string | null;
  withTime: boolean;
  defaultTime: { h: number; min: number };
  onCancel: () => void;
  onDone: (iso: string) => void;
}) {
  const start = value ? istParts(value) : { ...istParts(new Date()), ...defaultTime };
  const [view, setView] = useState({ y: start.y, m: start.m });
  const [day, setDay] = useState(value ? { y: start.y, m: start.m, d: start.d } : null);
  const [hour12, setHour12] = useState(((start.h + 11) % 12) + 1);
  const [minute, setMinute] = useState(start.min);
  const [pm, setPm] = useState(start.h >= 12);

  const first = new Date(Date.UTC(view.y, view.m - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const days = new Date(Date.UTC(view.y, view.m, 0)).getUTCDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const today = istParts(new Date());

  const move = (delta: number) => {
    const m = view.m + delta;
    setView({
      y: view.y + Math.floor((m - 1) / 12),
      m: ((m - 1 + 120) % 12) + 1,
    });
  };

  const done = () => {
    if (!day) return;
    const h = withTime ? (hour12 % 12) + (pm ? 12 : 0) : defaultTime.h;
    onDone(fromIst(day.y, day.m, day.d, h, withTime ? minute : defaultTime.min));
  };

  const minutes = Array.from(new Set([0, 15, 30, 45, 59, minute])).sort((a, b) => a - b);

  return (
    <div
      role="dialog"
      aria-label="Pick a date"
      className="absolute top-full left-0 z-30 mt-2 w-[300px] rounded-md border border-ink bg-surface p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <p className="text-small">{fmtMonthYear(new Date(Date.UTC(view.y, view.m - 1, 15)))}</p>
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => move(-1)}
            className="flex size-7 items-center justify-center rounded-full border border-ink hover:bg-tint"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => move(1)}
            className="flex size-7 items-center justify-center rounded-full border border-ink hover:bg-tint"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-caption">
        {WEEKDAYS.map((w, i) => (
          <span key={i} className="py-1 text-muted">
            {w}
          </span>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <span key={`e${i}`} />;
          const selected = day && day.y === view.y && day.m === view.m && day.d === d;
          const isToday = today.y === view.y && today.m === view.m && today.d === d;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setDay({ y: view.y, m: view.m, d })}
              aria-pressed={!!selected}
              className={cn(
                "mx-auto flex size-8 items-center justify-center rounded-full transition-colors",
                selected ? "bg-ink text-white" : "hover:bg-tint",
                !selected && isToday && "border border-ink",
              )}
            >
              {d}
            </button>
          );
        })}
      </div>
      {withTime && (
        <div className="mt-4 flex items-center gap-2 border-t border-focus pt-4 text-small">
          <span className="mr-auto">Time</span>
          <TimeSelect
            label="Hour"
            value={hour12}
            options={Array.from({ length: 12 }, (_, i) => i + 1)}
            onChange={setHour12}
          />
          <span>:</span>
          <TimeSelect label="Minute" value={minute} options={minutes} onChange={setMinute} pad />
          <TimeSelect
            label="AM or PM"
            value={pm ? 1 : 0}
            options={[0, 1]}
            onChange={(v) => setPm(v === 1)}
            format={(v) => (v ? "PM" : "AM")}
          />
        </div>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <Button size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" variant="filled" onClick={done} disabled={!day}>
          Done
        </Button>
      </div>
    </div>
  );
}

function TimeSelect({
  label,
  value,
  options,
  onChange,
  pad,
  format,
}: {
  label: string;
  value: number;
  options: number[];
  onChange: (v: number) => void;
  pad?: boolean;
  format?: (v: number) => string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="cursor-pointer rounded-full border border-field bg-surface px-3 py-1.5 text-small"
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {format ? format(o) : pad ? String(o).padStart(2, "0") : o}
        </option>
      ))}
    </select>
  );
}
