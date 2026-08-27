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

export function fdate(d: string | Date | null | undefined) {
  if (!d) return "—";
  const x = new Date(d);
  if (isNaN(x.getTime())) return "—";
  return `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
}

export function fdatetime(d: string | Date | null | undefined) {
  if (!d) return "—";
  const x = new Date(d);
  if (isNaN(x.getTime())) return "—";
  const h = x.getHours();
  const m = x.getMinutes().toString().padStart(2, "0");
  const ampm = h >= 12 ? "pm" : "am";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${fdate(x)} · ${hh}:${m}${ampm}`;
}

export function ftime(d: string | Date | null | undefined) {
  if (!d) return "—";
  const x = new Date(d);
  const h = x.getHours();
  const m = x.getMinutes().toString().padStart(2, "0");
  const ampm = h >= 12 ? "pm" : "am";
  return `${h % 12 === 0 ? 12 : h % 12}:${m}${ampm}`;
}

/** "in 3 days" / "2 days ago" — used all over the diary + task lists. */
export function relative(d: string | Date | null | undefined) {
  if (!d) return "—";
  const x = new Date(d).getTime();
  const diff = x - Date.now();
  const days = Math.round(diff / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  if (days > 0) return days < 30 ? `in ${days} days` : `in ${Math.round(days / 30)} mo`;
  const a = Math.abs(days);
  return a < 30 ? `${a} days ago` : `${Math.round(a / 30)} mo ago`;
}

export function daysUntil(d: string | Date | null | undefined) {
  if (!d) return Infinity;
  return Math.round((new Date(d).getTime() - Date.now()) / 86_400_000);
}

export function titleCase(s: string | null | undefined) {
  if (!s) return "—";
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}
