import Link from "next/link";
import { titleCase } from "@/lib/format";

/* ---------------------------------------------------------------- badges */
const TONES: Record<string, string> = {
  green:  "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber:  "bg-amber-50 text-amber-700 border-amber-200",
  red:    "bg-rose-50 text-rose-700 border-rose-200",
  blue:   "bg-sky-50 text-sky-700 border-sky-200",
  violet: "bg-violet-50 text-violet-700 border-violet-200",
  slate:  "bg-ink-50 text-ink-500 border-ink-200",
  brass:  "bg-brass-100 text-brass-700 border-brass-300",
};

/** Maps every status string used across the system to a colour tone. */
const STATUS_TONE: Record<string, string> = {
  // matters
  active: "green", open: "green", on_hold: "amber", closed: "slate", archived: "slate",
  // hearings
  scheduled: "blue", attended: "green", adjourned: "amber", concluded: "slate", cancelled: "red",
  // tasks
  todo: "slate", in_progress: "blue", blocked: "red", done: "green",
  // invoices
  draft: "slate", sent: "blue", part_paid: "amber", paid: "green", overdue: "red", written_off: "slate",
  // leads
  new: "violet", contacted: "blue", consultation_booked: "amber", converted: "green", lost: "slate",
  // clients
  prospect: "violet", dormant: "amber",
  // priority
  low: "slate", medium: "blue", high: "amber", urgent: "red",
};

export function Badge({ value, tone }: { value: string | null | undefined; tone?: string }) {
  const v = value ?? "—";
  const t = tone ?? STATUS_TONE[v] ?? "slate";
  return <span className={`badge ${TONES[t] ?? TONES.slate}`}>{titleCase(v)}</span>;
}

/* ---------------------------------------------------------------- avatar */
export function Avatar({
  name, colour, size = 34,
}: { name: string; colour?: string | null; size?: number }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: colour || "#2c4a66", fontSize: size * 0.38 }}
      title={name}
    >
      {initials}
    </span>
  );
}

/* ------------------------------------------------------------ page shell */
export function PageHeader({
  title, subtitle, children,
}: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink-900 sm:text-3xl">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-ink-400">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({
  title, action, children, className = "",
}: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-ink-100 px-5 py-3.5">
          {title && <h2 className="text-sm font-semibold text-ink-800">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

/* --------------------------------------------------------------- metrics */
export function Stat({
  label, value, hint, tone = "ink", href,
}: {
  label: string; value: string; hint?: string;
  tone?: "ink" | "green" | "amber" | "red" | "brass"; href?: string;
}) {
  const bar: Record<string, string> = {
    ink: "bg-ink-700", green: "bg-emerald-500", amber: "bg-amber-500",
    red: "bg-rose-500", brass: "bg-brass-500",
  };
  const body = (
    <div className="card relative h-full overflow-hidden p-5">
      <span className={`absolute inset-x-0 top-0 h-[3px] ${bar[tone]}`} />
      <p className="text-[.68rem] font-bold uppercase tracking-[.08em] text-ink-400">{label}</p>
      <p className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
    </div>
  );
  return href ? <Link href={href} className="block transition-transform hover:-translate-y-0.5">{body}</Link> : body;
}

/* ----------------------------------------------------------------- empty */
export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="px-5 py-12 text-center">
      <p className="text-sm font-medium text-ink-500">{title}</p>
      {hint && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
    </div>
  );
}

/* ------------------------------------------------------ definition lists */
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[.68rem] font-bold uppercase tracking-[.08em] text-ink-400">{label}</dt>
      <dd className="mt-1 break-words text-sm text-ink-800">{children ?? "—"}</dd>
    </div>
  );
}

/** Horizontal proportion bar used in reports + matter budgets. */
export function Meter({ pct, tone = "brass" }: { pct: number; tone?: "brass" | "green" | "red" | "ink" }) {
  const colours: Record<string, string> = {
    brass: "bg-brass-500", green: "bg-emerald-500", red: "bg-rose-500", ink: "bg-ink-600",
  };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-100">
      <div className={`h-full rounded-full ${colours[tone]}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
}
