/**
 * Date and number formatting. Every date shows in India time (IST), the
 * portal's only time zone, in the style the designs use: "14 Feb, 11:59 PM".
 */

const TZ = "Asia/Kolkata";

function parts(iso: string | Date) {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const p: Record<string, string> = {};
  for (const { type, value } of fmt.formatToParts(d)) p[type] = value;
  return {
    day: p.day,
    month: p.month,
    year: p.year,
    hour: p.hour,
    minute: p.minute,
    period: (p.dayPeriod ?? "").toUpperCase(),
  };
}

/** "14 Feb" */
export function fmtDay(iso: string | Date): string {
  const p = parts(iso);
  return `${p.day} ${p.month}`;
}

/** "9:41 PM" */
export function fmtTime(iso: string | Date): string {
  const p = parts(iso);
  return `${p.hour}:${p.minute} ${p.period}`;
}

/** "14 Feb, 11:59 PM" */
export function fmtDayTime(iso: string | Date): string {
  return `${fmtDay(iso)}, ${fmtTime(iso)}`;
}

/** "February 2027" */
export function fmtMonthYear(d: Date): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, month: "long", year: "numeric" }).format(d);
}

/** "21–22 Feb" or "28 Feb – 2 Mar" */
export function fmtDayRange(start: string, end: string): string {
  const a = parts(start);
  const b = parts(end);
  if (a.month === b.month) return `${a.day}–${b.day} ${a.month}`;
  return `${a.day} ${a.month} – ${b.day} ${b.month}`;
}

/** "4.2 MB", "860 KB" */
export function fmtBytes(n: number): string {
  if (n >= 1024 * 1024) {
    const mb = n / (1024 * 1024);
    return `${mb >= 10 ? Math.round(mb) : mb.toFixed(1).replace(/\.0$/, "")} MB`;
  }
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

/** "1,820" */
export function fmtNumber(n: number): string {
  return new Intl.NumberFormat("en-IN").format(n);
}

/** "1st", "2nd" */
export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

/** "KH" from "Kameng Hostel", "MS" from "Dr. Meera Saikia" */
export function initials(name: string): string {
  const words = name
    .replace(/^(Dr\.|Prof\.|Ms\.|Mr\.|Mrs\.)\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase();
}

/** Calendar day number in India time, for counting days between dates. */
function istDay(d: Date): number {
  return Math.floor((d.getTime() + 5.5 * 3_600_000) / 86_400_000);
}

/** Calendar days from now until the date in India time, at least 0. */
export function daysUntil(iso: string, now: Date): number {
  return Math.max(0, istDay(new Date(iso)) - istDay(now));
}

/** "2 days", "1 day" */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** File extension in upper case: "deck.pdf" -> "PDF" */
export function fileFormat(name: string): string {
  const ext = name.split(".").pop();
  return ext && ext !== name ? ext.toUpperCase() : "FILE";
}

/** Strip protocol for display: "https://figma.com/x" -> "figma.com/x" */
export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

/** Calendar parts of a date in India time. Month is 1-based. */
export function istParts(iso: string | Date) {
  const d = new Date(typeof iso === "string" ? iso : iso.getTime());
  const shifted = new Date(d.getTime() + 5.5 * 3_600_000);
  return {
    y: shifted.getUTCFullYear(),
    m: shifted.getUTCMonth() + 1,
    d: shifted.getUTCDate(),
    h: shifted.getUTCHours(),
    min: shifted.getUTCMinutes(),
  };
}

/** ISO timestamp for a wall-clock time in India. Month is 1-based. */
export function fromIst(y: number, m: number, d: number, h = 0, min = 0): string {
  return new Date(Date.UTC(y, m - 1, d, h, min) - 5.5 * 3_600_000).toISOString();
}
