import Link from "next/link";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/types";
import { fdate, kes, num, titleCase } from "@/lib/format";
import { addExpense, logTime } from "@/lib/actions";
import { Avatar, Badge, Empty, PageHeader, Panel, Stat } from "@/components/ui";
import { BarsChart } from "@/components/app/Charts";
import { CheckField, ModalForm, SelectField, TextArea, TextField, Toolbar } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

const ACTIVITY_OPTIONS: [string, string][] = [
  ["drafting", "Drafting"], ["research", "Legal research"], ["court_attendance", "Court attendance"],
  ["client_meeting", "Client meeting"], ["correspondence", "Correspondence"],
  ["negotiation", "Negotiation"], ["filing", "Filing & registry"], ["travel", "Travel"],
];

const EXPENSE_OPTIONS: [string, string][] = [
  ["court_filing", "Court filing fees"], ["search_fees", "Official search fees"],
  ["stamp_duty", "Stamp duty"], ["process_server", "Process server"],
  ["transport", "Transport"], ["printing", "Printing & photocopying"],
  ["courier", "Courier"], ["expert_fees", "Expert / valuer fees"], ["other", "Other"],
];

export default async function TimePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; billed?: string; mine?: string; tab?: string }>;
}) {
  const user = await requirePermission("time.view");
  const sp = await searchParams;
  const tab = sp.tab === "disbursements" ? "disbursements" : "time";

  const [{ data: rawTime }, { data: rawExp }, { data: matters }] = await Promise.all([
    db.from("lf_time_entries")
      .select("id,work_date,hours,activity,description,rate,amount,billable,billed,user_id,matter_id,lf_matters(file_ref,title,lf_clients(name)),lf_users(full_name,colour)")
      .order("work_date", { ascending: false })
      .limit(300),
    db.from("lf_expenses")
      .select("id,expense_date,category,description,amount,billable,billed,receipt_ref,matter_id,lf_matters(file_ref,title)")
      .order("expense_date", { ascending: false })
      .limit(200),
    db.from("lf_matters").select("id,file_ref,title").neq("status", "archived").order("file_ref"),
  ]);

  type TimeRow = {
    id: string; work_date: string; hours: number; activity: string; description: string | null;
    rate: number; amount: number; billable: boolean; billed: boolean; user_id: string; matter_id: string;
    lf_matters: { file_ref: string; title: string; lf_clients: { name: string } | null } | null;
    lf_users: { full_name: string; colour: string | null } | null;
  };

  const allTime = (rawTime ?? []) as unknown as TimeRow[];
  let rows = allTime;
  if (sp.mine === "1") rows = rows.filter((r) => r.user_id === user.id);
  if (sp.billed === "unbilled") rows = rows.filter((r) => r.billable && !r.billed);
  if (sp.billed === "billed") rows = rows.filter((r) => r.billed);
  if (sp.billed === "non_billable") rows = rows.filter((r) => !r.billable);
  if (sp.q) {
    const n = sp.q.toLowerCase();
    rows = rows.filter((r) =>
      [r.description, r.activity, r.lf_matters?.file_ref, r.lf_matters?.title, r.lf_users?.full_name]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(n))
    );
  }

  const hours = allTime.reduce((s, r) => s + Number(r.hours), 0);
  const billableHours = allTime.filter((r) => r.billable).reduce((s, r) => s + Number(r.hours), 0);
  const unbilled = allTime.filter((r) => r.billable && !r.billed).reduce((s, r) => s + Number(r.amount), 0);
  const utilisation = hours > 0 ? Math.round((billableHours / hours) * 100) : 0;

  // hours by fee earner
  const byEarner = new Map<string, number>();
  for (const r of allTime) {
    const name = r.lf_users?.full_name ?? "Unknown";
    byEarner.set(name, (byEarner.get(name) ?? 0) + Number(r.hours));
  }
  const earnerData = [...byEarner.entries()]
    .map(([name, value]) => ({ name: name.split(" ").slice(-1)[0], hours: Number(value.toFixed(1)) }))
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 8);

  const matterOptions = (matters ?? []).map((m) => [m.id, `${m.file_ref} — ${m.title}`] as [string, string]);
  const exps = rawExp ?? [];
  const disbTotal = exps.reduce((s, r) => s + Number(r.amount), 0);
  const disbUnbilled = exps.filter((r) => r.billable && !r.billed).reduce((s, r) => s + Number(r.amount), 0);

  return (
    <>
      <PageHeader title="Time & disbursements" subtitle="Recorded work and expenses across all matters">
        {can(user.role, "time.log") && (
          <>
            <ModalForm trigger="Log time" title="Record time" action={logTime} submitLabel="Save entry">
              <SelectField name="matter_id" label="Matter" options={matterOptions} required placeholder="Select a matter…" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField name="work_date" label="Date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
                <TextField name="hours" label="Hours" type="number" step="0.25" required placeholder="1.5" />
              </div>
              <SelectField name="activity" label="Activity" options={ACTIVITY_OPTIONS} defaultValue="drafting" />
              <TextArea name="description" label="Narrative" rows={3} />
              <CheckField name="billable" label="Billable to the client" />
            </ModalForm>
            <ModalForm trigger="Disbursement" title="Record a disbursement" action={addExpense} submitLabel="Save">
              <SelectField name="matter_id" label="Matter" options={matterOptions} required placeholder="Select a matter…" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField name="expense_date" label="Date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
                <TextField name="amount" label="Amount (KES)" type="number" step="0.01" required />
              </div>
              <SelectField name="category" label="Category" options={EXPENSE_OPTIONS} defaultValue="court_filing" />
              <TextField name="description" label="Description" />
              <TextField name="receipt_ref" label="Receipt reference" />
              <CheckField name="billable" label="Recoverable from the client" />
            </ModalForm>
          </>
        )}
      </PageHeader>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Hours recorded" value={num(hours, 1)} hint={`${num(billableHours, 1)} billable`} tone="ink" />
        <Stat label="Utilisation" value={`${utilisation}%`} hint="Billable share of recorded time" tone={utilisation >= 75 ? "green" : "amber"} />
        <Stat label="Unbilled fees" value={kes(unbilled, { compact: true })} tone="brass" />
        <Stat label="Unbilled disbursements" value={kes(disbUnbilled, { compact: true })} hint={`${kes(disbTotal, { compact: true })} total`} tone="brass" />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel title="Hours by fee earner" className="min-w-0 xl:col-span-2">
          {earnerData.length === 0 ? <Empty title="No time recorded" /> : (
            <div className="px-3 pb-3 pt-4"><BarsChart data={earnerData} xKey="name" yKey="hours" label="Hours" /></div>
          )}
        </Panel>
        <Panel title="Activity mix">
          <ul className="divide-y divide-ink-50">
            {[...new Set(allTime.map((r) => r.activity))].slice(0, 8).map((a) => {
              const h = allTime.filter((r) => r.activity === a).reduce((s, r) => s + Number(r.hours), 0);
              return (
                <li key={a} className="flex items-center justify-between px-5 py-2.5 text-sm">
                  <span className="text-ink-600">{titleCase(a)}</span>
                  <span className="tabular-nums font-medium text-ink-900">{num(h, 1)} h</span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/app/time" className={tab === "time" ? "btn btn-brass" : "btn btn-ghost"}>Time entries</Link>
        <Link href="/app/time?tab=disbursements" className={tab === "disbursements" ? "btn btn-brass" : "btn btn-ghost"}>Disbursements</Link>
        <Link href={sp.mine === "1" ? "/app/time" : "/app/time?mine=1"}
          className={sp.mine === "1" ? "btn btn-brass" : "btn btn-ghost"}>My entries</Link>
      </div>

      {tab === "time" ? (
        <>
          <Toolbar
            searchPlaceholder="Search narrative, matter or fee earner…"
            filters={[{ name: "billed", label: "Billing", options: [["unbilled", "Unbilled"], ["billed", "Billed"], ["non_billable", "Non-billable"]] }]}
          />
          <Panel>
            {rows.length === 0 ? <Empty title="No time entries match" /> : (
              <div className="scroll-x">
                <table className="data">
                  <thead>
                    <tr><th>Date</th><th>Fee earner</th><th>Matter</th><th>Narrative</th>
                      <th className="!text-right">Hours</th><th className="!text-right">Rate</th>
                      <th className="!text-right">Amount</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 100).map((r) => (
                      <tr key={r.id}>
                        <td className="whitespace-nowrap text-xs text-ink-500">{fdate(r.work_date)}</td>
                        <td>{r.lf_users && (
                          <span className="flex items-center gap-2 whitespace-nowrap">
                            <Avatar name={r.lf_users.full_name} colour={r.lf_users.colour} size={24} />
                            <span className="text-xs text-ink-600">{r.lf_users.full_name.split(" ")[0]}</span>
                          </span>
                        )}</td>
                        <td className="whitespace-nowrap">
                          <Link href={`/app/matters/${r.matter_id}`} className="font-mono text-xs text-ink-600 hover:text-brass-600">
                            {r.lf_matters?.file_ref}
                          </Link>
                          <p className="max-w-[12rem] truncate text-[.7rem] text-ink-400">{r.lf_matters?.lf_clients?.name}</p>
                        </td>
                        <td className="min-w-[14rem]">
                          <p className="text-ink-800">{r.description ?? titleCase(r.activity)}</p>
                          <p className="text-[.7rem] text-ink-400">{titleCase(r.activity)}</p>
                        </td>
                        <td className="text-right tabular-nums">{num(r.hours, 2)}</td>
                        <td className="whitespace-nowrap text-right tabular-nums text-xs text-ink-500">{kes(r.rate, { compact: true })}</td>
                        <td className="whitespace-nowrap text-right tabular-nums text-ink-800">{kes(r.amount)}</td>
                        <td><Badge value={!r.billable ? "non_billable" : r.billed ? "billed" : "unbilled"}
                          tone={!r.billable ? "slate" : r.billed ? "green" : "amber"} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      ) : (
        <Panel>
          {exps.length === 0 ? <Empty title="No disbursements recorded" /> : (
            <div className="scroll-x">
              <table className="data">
                <thead>
                  <tr><th>Date</th><th>Matter</th><th>Description</th><th>Category</th>
                    <th>Receipt</th><th className="!text-right">Amount</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {exps.map((r) => {
                    const m = r.lf_matters as unknown as { file_ref: string; title: string } | null;
                    return (
                      <tr key={r.id}>
                        <td className="whitespace-nowrap text-xs text-ink-500">{fdate(r.expense_date)}</td>
                        <td className="whitespace-nowrap">
                          <Link href={`/app/matters/${r.matter_id}`} className="font-mono text-xs text-ink-600 hover:text-brass-600">
                            {m?.file_ref}
                          </Link>
                        </td>
                        <td className="min-w-[14rem] text-ink-800">{r.description ?? "—"}</td>
                        <td className="whitespace-nowrap text-xs text-ink-500">{titleCase(r.category)}</td>
                        <td className="whitespace-nowrap font-mono text-[.7rem] text-ink-400">{r.receipt_ref ?? "—"}</td>
                        <td className="whitespace-nowrap text-right tabular-nums text-ink-800">{kes(r.amount)}</td>
                        <td><Badge value={!r.billable ? "non_billable" : r.billed ? "billed" : "unbilled"}
                          tone={!r.billable ? "slate" : r.billed ? "green" : "amber"} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </>
  );
}
