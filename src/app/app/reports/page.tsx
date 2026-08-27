import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { kes, num, titleCase } from "@/lib/format";
import { Empty, Meter, PageHeader, Panel, Stat } from "@/components/ui";
import { BarsChart, DonutChart, TrendChart } from "@/components/app/Charts";

export const dynamic = "force-dynamic";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export default async function ReportsPage() {
  await requirePermission("reports.view");

  const [matters, times, invoices, payments, expenses, clients, hearings] = await Promise.all([
    db.from("lf_matters").select("id,status,opened_on,closed_on,estimated_value,practice_area_id,responsible_advocate,lf_practice_areas(name),lf_users!lf_matters_responsible_advocate_fkey(full_name)"),
    db.from("lf_time_entries").select("user_id,hours,amount,billable,billed,work_date,activity,lf_users(full_name)"),
    db.from("lf_invoices").select("issue_date,total,amount_paid,status,vat_amount,fees_total,disbursements_total"),
    db.from("lf_payments").select("payment_date,amount,method"),
    db.from("lf_expenses").select("amount,category,billed"),
    db.from("lf_clients").select("id,status,source,created_at"),
    db.from("lf_hearings").select("status,type"),
  ]);

  const m = matters.data ?? [];
  const t = times.data ?? [];
  const inv = invoices.data ?? [];
  const pay = payments.data ?? [];

  /* ------------------------------------------------ revenue by practice area */
  const areaValue = new Map<string, number>();
  for (const row of m) {
    const name = (row.lf_practice_areas as unknown as { name: string } | null)?.name ?? "Unassigned";
    areaValue.set(name, (areaValue.get(name) ?? 0) + Number(row.estimated_value ?? 0));
  }
  const areaData = [...areaValue.entries()]
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name: name.split(" ")[0], value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);

  /* ------------------------------------------------------- fee earner output */
  const earner = new Map<string, { hours: number; value: number }>();
  for (const row of t) {
    const name = (row.lf_users as unknown as { full_name: string } | null)?.full_name ?? "Unknown";
    const cur = earner.get(name) ?? { hours: 0, value: 0 };
    cur.hours += Number(row.hours);
    if (row.billable) cur.value += Number(row.amount);
    earner.set(name, cur);
  }
  const earnerRows = [...earner.entries()].sort((a, b) => b[1].value - a[1].value);
  const earnerChart = earnerRows.slice(0, 8).map(([name, v]) => ({
    name: name.split(" ").at(-1) ?? name,
    value: Math.round(v.value),
  }));

  /* ------------------------------------------------------- billing vs cash */
  const monthly = new Map<string, { billed: number; collected: number }>();
  for (const i of inv) {
    const k = String(i.issue_date).slice(0, 7);
    const cur = monthly.get(k) ?? { billed: 0, collected: 0 };
    cur.billed += Number(i.total);
    monthly.set(k, cur);
  }
  for (const p of pay) {
    const k = String(p.payment_date).slice(0, 7);
    const cur = monthly.get(k) ?? { billed: 0, collected: 0 };
    cur.collected += Number(p.amount);
    monthly.set(k, cur);
  }
  const monthlyRows = [...monthly.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-9);
  const collectionsTrend = monthlyRows.map(([k, v]) => ({
    month: MONTHS[Number(k.slice(5, 7)) - 1],
    value: Math.round(v.collected),
  }));

  /* ------------------------------------------------------------- headline */
  const billed = inv.reduce((s, i) => s + Number(i.total), 0);
  const collected = inv.reduce((s, i) => s + Number(i.amount_paid), 0);
  const vatCollected = inv.reduce((s, i) => s + Number(i.vat_amount), 0);
  const totalHours = t.reduce((s, r) => s + Number(r.hours), 0);
  const billableHours = t.filter((r) => r.billable).reduce((s, r) => s + Number(r.hours), 0);
  const realisation = billed > 0 ? Math.round((collected / billed) * 100) : 0;
  const openMatters = m.filter((r) => r.status === "active" || r.status === "open").length;
  const closedMatters = m.filter((r) => r.status === "closed").length;

  /* ------------------------------------------------------------- payment mix */
  const methodMix = new Map<string, number>();
  for (const p of pay) methodMix.set(p.method, (methodMix.get(p.method) ?? 0) + Number(p.amount));
  const methodData = [...methodMix.entries()]
    .map(([name, value]) => ({ name: titleCase(name), value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);

  /* ------------------------------------------------------------ client mix */
  const sourceMix = new Map<string, number>();
  for (const c of clients.data ?? []) sourceMix.set(c.source ?? "unknown", (sourceMix.get(c.source ?? "unknown") ?? 0) + 1);

  const disbByCat = new Map<string, number>();
  for (const e of expenses.data ?? []) disbByCat.set(e.category, (disbByCat.get(e.category) ?? 0) + Number(e.amount));

  const hearingStats = hearings.data ?? [];
  const adjournRate = hearingStats.length
    ? Math.round((hearingStats.filter((h) => h.status === "adjourned").length / hearingStats.length) * 100)
    : 0;

  return (
    <>
      <PageHeader title="Reports" subtitle="Firm performance across matters, people and money" />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Billed to date" value={kes(billed, { compact: true })} hint={`${inv.length} fee notes`} tone="ink" />
        <Stat label="Realisation" value={`${realisation}%`} hint="Collected as a share of billed"
          tone={realisation >= 80 ? "green" : realisation >= 60 ? "amber" : "red"} />
        <Stat label="Hours recorded" value={num(totalHours, 1)}
          hint={`${totalHours > 0 ? Math.round((billableHours / totalHours) * 100) : 0}% billable`} tone="brass" />
        <Stat label="VAT charged" value={kes(vatCollected, { compact: true })} hint="Output VAT on fees" tone="ink" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel title="Collections by month" className="min-w-0 xl:col-span-2">
          {collectionsTrend.length === 0 ? <Empty title="No billing history" /> : (
            <div className="px-3 pb-3 pt-4">
              <TrendChart data={collectionsTrend} xKey="month" yKey="value" label="Collected" height={280} />
            </div>
          )}
        </Panel>

        <Panel title="How clients pay">
          {methodData.length === 0 ? <Empty title="No payments recorded" /> : (
            <div className="px-2 pb-2 pt-4"><DonutChart data={methodData} height={280} /></div>
          )}
        </Panel>

        <Panel title="Fee earner output" className="min-w-0 xl:col-span-2">
          {earnerChart.length === 0 ? <Empty title="No time recorded" /> : (
            <div className="px-3 pb-3 pt-4">
              <BarsChart data={earnerChart} xKey="name" yKey="value" label="Billable value" money height={280} />
            </div>
          )}
        </Panel>

        <Panel title="Matter value by practice area">
          {areaData.length === 0 ? <Empty title="No matter values recorded" /> : (
            <div className="px-2 pb-2 pt-4"><DonutChart data={areaData} height={280} /></div>
          )}
        </Panel>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel title="Fee earner detail" className="min-w-0 xl:col-span-2">
          {earnerRows.length === 0 ? <Empty title="No data" /> : (
            <div className="scroll-x">
              <table className="data">
                <thead>
                  <tr><th>Fee earner</th><th className="!text-right">Hours</th>
                    <th className="!text-right">Billable value</th><th className="w-40">Share</th></tr>
                </thead>
                <tbody>
                  {earnerRows.map(([name, v]) => {
                    const top = earnerRows[0][1].value || 1;
                    return (
                      <tr key={name}>
                        <td className="whitespace-nowrap font-medium text-ink-900">{name}</td>
                        <td className="text-right tabular-nums text-ink-700">{num(v.hours, 1)}</td>
                        <td className="whitespace-nowrap text-right tabular-nums text-ink-900">{kes(v.value)}</td>
                        <td><Meter pct={(v.value / top) * 100} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <div className="space-y-5">
          <Panel title="Matter pipeline">
            <ul className="divide-y divide-ink-50">
              {[
                ["Open matters", openMatters],
                ["Closed matters", closedMatters],
                ["On hold", m.filter((r) => r.status === "on_hold").length],
                ["Opened this year", m.filter((r) => String(r.opened_on).slice(0, 4) === String(new Date().getFullYear())).length],
                ["Court adjournment rate", `${adjournRate}%`],
              ].map(([label, value]) => (
                <li key={label as string} className="flex items-center justify-between px-5 py-3 text-sm">
                  <span className="text-ink-500">{label as string}</span>
                  <span className="font-semibold tabular-nums text-ink-900">{value as string}</span>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Where clients come from">
            <ul className="divide-y divide-ink-50">
              {[...sourceMix.entries()].sort((a, b) => b[1] - a[1]).map(([source, n]) => (
                <li key={source} className="flex items-center justify-between px-5 py-2.5 text-sm">
                  <span className="text-ink-600">{titleCase(source)}</span>
                  <span className="tabular-nums font-medium text-ink-900">{n}</span>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Disbursements by category">
            <ul className="divide-y divide-ink-50">
              {[...disbByCat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([cat, v]) => (
                <li key={cat} className="flex items-center justify-between px-5 py-2.5 text-sm">
                  <span className="text-ink-600">{titleCase(cat)}</span>
                  <span className="tabular-nums font-medium text-ink-900">{kes(v, { compact: true })}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
