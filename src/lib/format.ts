/** The firm practises in Nairobi. Vercel's servers run in UTC, so every date and
 *  time must be formatted in Africa/Nairobi explicitly — otherwise a 9:00am
 *  mention renders as 6:00am on the deployed site. */
const TZ = "Africa/Nairobi";

export function kes(n: number | null | undefined, opts?: { compact?: boolean }) {
  const v = Number(n ?? 0);
  if (opts?.compact) {
    if (Math.abs(v) >= 1_000_000) return `KES ${(v / 1_000_000).toFixed(1)}M`;
    if (Math.abs(v) >= 1_000) return `KES ${(v / 1_000).toFixed(0)}K`;
  }
  return `KES ${v.toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function num(n: number | null | undefined, dp = 0) {
  return Number(n ?? 0).toLocaleString("en-KE", {
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  });
}

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

/** A bare "2026-08-27" is a calendar date, not an instant — parse it as local
 *  noon so a timezone shift can never roll it onto the previous day. */
function toDate(d: string | Date | null | undefined): Date | null {
  if (!d) return null;
  const x = typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)
    ? new Date(`${d}T12:00:00+03:00`)
    : new Date(d);
  return isNaN(x.getTime()) ? null : x;
}

/** The date/time parts of an instant as they read in Nairobi. */
function nairobiParts(x: Date) {
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", hour12: false,
  }).formatToParts(x);
  const get = (t: string) => Number(p.find((v) => v.type === t)?.value ?? 0);
  return { y: get("year"), m: get("month"), d: get("day"), h: get("hour") % 24, min: get("minute") };
}

export function fdate(d: string | Date | null | undefined) {
  const x = toDate(d);
  if (!x) return "—";
  const { y, m, d: day } = nairobiParts(x);
  return `${day} ${MONTHS[m - 1]} ${y}`;
}

export function ftime(d: string | Date | null | undefined) {
  const x = toDate(d);
  if (!x) return "—";
  const { h, min } = nairobiParts(x);
  const ampm = h >= 12 ? "pm" : "am";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(min).padStart(2, "0")}${ampm}`;
}

export function fdatetime(d: string | Date | null | undefined) {
  const x = toDate(d);
  if (!x) return "—";
  return `${fdate(x)} · ${ftime(x)}`;
}

/** Today's calendar date in Nairobi, as YYYY-MM-DD. */
export function todayNairobi() {
  const { y, m, d } = nairobiParts(new Date());
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Whole days between today in Nairobi and the given date, ignoring clock time. */
export function daysUntil(d: string | Date | null | undefined) {
  const x = toDate(d);
  if (!x) return Infinity;
  const { y, m, d: day } = nairobiParts(x);
  const target = Date.UTC(y, m - 1, day);
  const t = nairobiParts(new Date());
  const today = Date.UTC(t.y, t.m - 1, t.d);
  return Math.round((target - today) / 86_400_000);
}

/** "in 3 days" / "2 days ago" — used all over the diary + task lists. */
export function relative(d: string | Date | null | undefined) {
  if (!d) return "—";
  const days = daysUntil(d);
  if (!isFinite(days)) return "—";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  if (days > 0) return days < 30 ? `in ${days} days` : `in ${Math.round(days / 30)} mo`;
  const a = Math.abs(days);
  return a < 30 ? `${a} days ago` : `${Math.round(a / 30)} mo ago`;
}

/** Hour of day in Nairobi — for the dashboard greeting. */
export function nairobiHour() {
  return nairobiParts(new Date()).h;
}

export function titleCase(s: string | null | undefined) {
  if (!s) return "—";
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}
