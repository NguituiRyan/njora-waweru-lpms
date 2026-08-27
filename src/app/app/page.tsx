import Link from "next/link";
import { ArrowRight, Gavel, TriangleAlert } from "lucide-react";
import { db } from "@/lib/supabase";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/types";
import { kes, fdate, ftime, relative, titleCase, daysUntil } from "@/lib/format";
import { Avatar, Badge, Empty, PageHeader, Panel, Stat } from "@/components/ui";
import { DonutChart } from "@/components/app/Charts";

export const dynamic = "force-dynamic";


export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const user = await requireStaff();
  const { denied } = await searchParams;

  const in21Days = new Date(Date.now() + 21 * 86_400_000).toISOString();
  const today = new Date().toISOString().slice(0, 10);

  const [
    matters,
    hearings,
    tasks,
    invoices,
    unbilledTime,
    trust,
    leads,
    activity,
  ] = await Promise.all([
    db.from("lf_matters")
      .select("id,file_ref,title,status,priority,opened_on,practice_area_id,responsible_advocate,lf_practice_areas(name),lf_clients(name)")
      .neq("status", "archived"),
    db.from("lf_hearings")
      .select("id,hearing_at,type,purpose,court,status,matter_id,lf_matters(file_ref,title,lf_clients(name)),lf_users(full_name,colour)")
      .gte("hearing_at", new Date().toISOString())
      .lte("hearing_at", in21Days)
      .neq("status", "cancelled")
      .order("hearing_at")
      .limit(8),
    db.from("lf_tasks")
      .select("id,title,due_date,priority,status,matter_id,lf_matters(file_ref)")
      .eq("assignee_id", user.id)
      .neq("status", "done")
      .order("due_date")
      .limit(7),
    db.from("lf_invoices").select("id,status,total,amount_paid,due_date"),
    db.from("lf_time_entries").select("amount").eq("billable", true).eq("billed", false),
    db.from("lf_trust_transactions").select("direction,amount"),
    db.from("lf_leads").select("id,name,subject,status,created_at").eq("status", "new").order("created_at", { ascending: false }).limit(5),
    db.from("lf_activity").select("id,actor_name,action,entity_type,entity_label,created_at").order("created_at", { ascending: false }).limit(8),
  ]);

  const allMatters = matters.data ?? [];
  const activeMatters = allMatters.filter((m) => m.status === "active" || m.status === "open");
  const myMatters = allMatters.filter((m) => m.responsible_advocate === user.id);

  const inv = invoices.data ?? [];
  const outstanding = inv
    .filter((i) => ["sent", "part_paid", "overdue"].includes(i.status))
    .reduce((s, i) => s + (Number(i.total) - Number(i.amount_paid)), 0);
  const overdue = inv.filter(
    (i) => ["sent", "part_paid", "overdue"].includes(i.status) && i.due_date && i.due_date < today
  );
  const collectedThisYear = inv.reduce((s, i) => s + Number(i.amount_paid), 0);

  const wip = (unbilledTime.data ?? []).reduce((s, t) => s + Number(t.amount), 0);

  const trustBalance = (trust.data ?? []).reduce(
    (s, t) => s + (t.direction === "in" ? Number(t.amount) : -Number(t.amount)),
    0
  );

  // matters grouped by practice area for the donut
  const byArea = new Map<string, number>();
  for (const m of activeMatters) {
    const area =
      (m.lf_practice_areas as unknown as { name: string } | null)?.name ?? "Unassigned";
    byArea.set(area, (byArea.get(area) ?? 0) + 1);
  }
  const areaData = [...byArea.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const upcoming = hearings.data ?? [];
  const myTasks = tasks.data ?? [];

  return (
    <>
      <PageHeader
        title={`Good ${greeting()}, ${user.full_name.split(" ")[0]}`}
        subtitle={`${user.title ?? ""} · ${activeMatters.length} active matters across the firm`}
      >
        {can(user.role, "matters.edit") && (
          <Link href="/app/matters/new" className="btn btn-primary">
            Open a matter
          </Link>
        )}
      </PageHeader>

      {denied && (
        <p className="mb-6 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          Your role ({titleCase(user.role)}) does not have access to that section.
        </p>
      )}

      {/* --------------------------------------------------------------- KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Active matters" value={String(activeMatters.length)}
          hint={`${myMatters.length} assigned to you`} href="/app/matters" tone="ink" />
        <Stat label="Unbilled work in progress" value={kes(wip, { compact: true })}
          hint="Billable time not yet invoiced" href="/app/time" tone="brass" />
        <Stat label="Outstanding fee notes" value={kes(outstanding, { compact: true })}
          hint={`${overdue.length} overdue`} href="/app/billing"
          tone={overdue.length > 0 ? "red" : "green"} />
        <Stat label="Client account balance" value={kes(trustBalance, { compact: true })}
          hint="Held on behalf of clients" href="/app/trust" tone="green" />
      </div>

      {/* ------------------------------------------------------------ content */}
      <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* court diary */}
        <Panel
          className="min-w-0 xl:col-span-2"
          title="Court diary — next 21 days"
          action={<Link href="/app/diary" className="text-xs font-semibold text-brass-600 hover:underline">Full diary</Link>}
        >
          {upcoming.length === 0 ? (
            <Empty title="No hearings in the next three weeks" hint="Scheduled attendances will appear here." />
          ) : (
            <ul className="divide-y divide-ink-50">
              {upcoming.map((h) => {
                const m = h.lf_matters as unknown as
                  { file_ref: string; title: string; lf_clients: { name: string } | null } | null;
                const adv = h.lf_users as unknown as { full_name: string; colour: string } | null;
                const d = daysUntil(h.hearing_at);
                return (
                  <li key={h.id} className="flex items-center gap-4 px-5 py-3.5">
                    <div
                      className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg border text-center ${
                        d <= 2 ? "border-rose-200 bg-rose-50" : "border-ink-100 bg-ink-50"
                      }`}
                    >
                      <span className={`text-[.6rem] font-bold uppercase ${d <= 2 ? "text-rose-500" : "text-ink-400"}`}>
                        {new Date(h.hearing_at).toLocaleDateString("en-KE", { month: "short" })}
                      </span>
                      <span className={`-mt-0.5 text-base font-bold ${d <= 2 ? "text-rose-700" : "text-ink-800"}`}>
                        {new Date(h.hearing_at).getDate()}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <Link href={`/app/matters/${h.matter_id}`} className="block truncate text-sm font-semibold text-ink-900 hover:text-brass-600">
                        {m?.title ?? "Matter"}
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-ink-400">
                        {m?.file_ref} · {titleCase(h.type)} · {h.court ?? "—"} · {ftime(h.hearing_at)}
                      </p>
                    </div>

                    <div className="hidden shrink-0 items-center gap-3 sm:flex">
                      {adv && <Avatar name={adv.full_name} colour={adv.colour} size={28} />}
                      <span className={`text-xs font-medium ${d <= 2 ? "text-rose-600" : "text-ink-400"}`}>
                        {relative(h.hearing_at)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        {/* my tasks */}
        <Panel
          title="My tasks"
          action={<Link href="/app/tasks" className="text-xs font-semibold text-brass-600 hover:underline">All tasks</Link>}
        >
          {myTasks.length === 0 ? (
            <Empty title="Nothing outstanding" hint="Tasks assigned to you appear here." />
          ) : (
            <ul className="divide-y divide-ink-50">
              {myTasks.map((t) => {
                const overdueTask = t.due_date && t.due_date < today;
                const m = t.lf_matters as unknown as { file_ref: string } | null;
                return (
                  <li key={t.id} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium leading-snug text-ink-800">{t.title}</p>
                      <Badge value={t.priority} />
                    </div>
                    <p className="mt-1 text-xs text-ink-400">
                      {m?.file_ref ? `${m.file_ref} · ` : ""}
                      <span className={overdueTask ? "font-semibold text-rose-600" : ""}>
                        {t.due_date ? `Due ${fdate(t.due_date)}` : "No due date"}
                      </span>
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* practice mix */}
        <Panel title="Active matters by practice area">
          {areaData.length === 0 ? (
            <Empty title="No active matters" />
          ) : (
            <div className="px-2 pb-2 pt-4">
              <DonutChart data={areaData} />
            </div>
          )}
        </Panel>

        {/* new enquiries */}
        <Panel
          title="New enquiries"
          action={<Link href="/app/leads" className="text-xs font-semibold text-brass-600 hover:underline">All enquiries</Link>}
        >
          {(leads.data ?? []).length === 0 ? (
            <Empty title="No new enquiries" hint="Website enquiries land here first." />
          ) : (
            <ul className="divide-y divide-ink-50">
              {(leads.data ?? []).map((l) => (
                <li key={l.id} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-ink-900">{l.name}</p>
                    <Badge value={l.status} />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-ink-400">{l.subject}</p>
                  <p className="mt-1 text-[.7rem] text-ink-300">{relative(l.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* activity */}
        <Panel title="Firm activity">
          {(activity.data ?? []).length === 0 ? (
            <Empty title="No recent activity" />
          ) : (
            <ul className="divide-y divide-ink-50">
              {(activity.data ?? []).map((a) => (
                <li key={a.id} className="px-5 py-3">
                  <p className="text-sm leading-snug text-ink-700">
                    <span className="font-semibold text-ink-900">{a.actor_name ?? "System"}</span>{" "}
                    {a.action}
                    {a.entity_label ? <span className="text-ink-500"> — {a.entity_label}</span> : null}
                  </p>
                  <p className="mt-0.5 text-[.7rem] text-ink-300">{relative(a.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* ---------------------------------------------------------- finance */}
      {can(user.role, "billing.view") && (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Stat label="Collected to date" value={kes(collectedThisYear, { compact: true })} tone="green" />
          <Stat label="Overdue fee notes" value={String(overdue.length)}
            hint={kes(overdue.reduce((s, i) => s + (Number(i.total) - Number(i.amount_paid)), 0), { compact: true })}
            tone="red" href="/app/billing?status=overdue" />
          <Stat label="Matters opened this month" value={String(
            allMatters.filter((m) => {
              const d = (m as unknown as { opened_on?: string }).opened_on;
              return d ? d.slice(0, 7) === today.slice(0, 7) : false;
            }).length
          )} tone="brass" />
        </div>
      )}

      <p className="mt-8 flex items-center justify-center gap-2 text-xs text-ink-300">
        <Gavel className="h-3.5 w-3.5" />
        Njora Waweru &amp; Associates · Practice Management System
        <ArrowRight className="h-3 w-3" />
        <Link href="/app/reports" className="hover:text-brass-600">Reports</Link>
      </p>
    </>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}
