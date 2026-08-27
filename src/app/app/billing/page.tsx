import Link from "next/link";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/types";
import { fdate, kes, daysUntil } from "@/lib/format";
import { generateInvoice } from "@/lib/actions";
import { Badge, Empty, PageHeader, Panel, Stat } from "@/components/ui";
import { TrendChart } from "@/components/app/Charts";
import { ModalForm, SelectField, Toolbar } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const user = await requirePermission("billing.view");
  const sp = await searchParams;
  const today = new Date().toISOString().slice(0, 10);

  const [{ data: rawInv }, { data: payments }, { data: billable }] = await Promise.all([
    db.from("lf_invoices")
      .select("id,invoice_no,issue_date,due_date,status,fees_total,disbursements_total,vat_amount,total,amount_paid,client_id,matter_id,lf_clients(id,name),lf_matters(file_ref,title)")
      .order("issue_date", { ascending: false }),
    db.from("lf_payments").select("payment_date,amount").order("payment_date"),
    db.from("lf_time_entries").select("matter_id,amount,lf_matters(file_ref,title,status)").eq("billable", true).eq("billed", false),
  ]);

  type Inv = {
    id: string; invoice_no: string; issue_date: string; due_date: string | null; status: string;
    fees_total: number; disbursements_total: number; vat_amount: number; total: number; amount_paid: number;
    lf_clients: { id: string; name: string } | null;
    lf_matters: { file_ref: string; title: string } | null;
  };

  const all = (rawInv ?? []) as unknown as Inv[];
  let rows = all;
  if (sp.status === "overdue") {
    rows = rows.filter((i) => ["sent", "part_paid"].includes(i.status) && i.due_date && i.due_date < today);
  } else if (sp.status) {
    rows = rows.filter((i) => i.status === sp.status);
  }
  if (sp.q) {
    const n = sp.q.toLowerCase();
    rows = rows.filter((i) =>
      [i.invoice_no, i.lf_clients?.name, i.lf_matters?.file_ref, i.lf_matters?.title]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(n))
    );
  }

  const billedTotal = all.reduce((s, i) => s + Number(i.total), 0);
  const collected = all.reduce((s, i) => s + Number(i.amount_paid), 0);
  const outstanding = billedTotal - collected;
  const overdueRows = all.filter((i) => ["sent", "part_paid"].includes(i.status) && i.due_date && i.due_date < today);
  const overdueValue = overdueRows.reduce((s, i) => s + (Number(i.total) - Number(i.amount_paid)), 0);

  // collections trend by month
  const byMonth = new Map<string, number>();
  for (const p of payments ?? []) {
    const key = String(p.payment_date).slice(0, 7);
    byMonth.set(key, (byMonth.get(key) ?? 0) + Number(p.amount));
  }
  const trend = [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-9)
    .map(([month, value]) => ({
      month: new Date(month + "-01").toLocaleDateString("en-KE", { month: "short" }),
      value: Math.round(value),
    }));

  // matters with unbilled work, for the "raise fee note" picker
  const wipByMatter = new Map<string, { label: string; amount: number }>();
  for (const t of billable ?? []) {
    const m = t.lf_matters as unknown as { file_ref: string; title: string; status: string } | null;
    if (!m || m.status === "archived") continue;
    const cur = wipByMatter.get(t.matter_id) ?? { label: `${m.file_ref} — ${m.title}`, amount: 0 };
    cur.amount += Number(t.amount);
    wipByMatter.set(t.matter_id, cur);
  }
  const wipOptions = [...wipByMatter.entries()]
    .sort((a, b) => b[1].amount - a[1].amount)
    .map(([id, v]) => [id, `${v.label} · ${kes(v.amount, { compact: true })}`] as [string, string]);
  const wipTotal = [...wipByMatter.values()].reduce((s, v) => s + v.amount, 0);

  return (
    <>
      <PageHeader title="Billing" subtitle="Fee notes, collections and receivables">
        {can(user.role, "billing.edit") && wipOptions.length > 0 && (
          <ModalForm trigger="Raise fee note" title="Raise a fee note"
            description="Draws all unbilled time and disbursements onto a draft fee note."
            action={generateInvoice} submitLabel="Generate">
            <SelectField name="matter_id" label="Matter to bill" options={wipOptions} required placeholder="Select a matter…" />
            <p className="rounded-lg border border-ink-100 bg-ink-50 px-4 py-3 text-xs leading-relaxed text-ink-600">
              VAT is applied to professional fees at the firm rate. Disbursements are billed at cost
              and carry no VAT. The fee note is created as a draft so it can be reviewed before it
              is sent to the client.
            </p>
          </ModalForm>
        )}
      </PageHeader>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Billed to date" value={kes(billedTotal, { compact: true })} hint={`${all.length} fee notes`} tone="ink" />
        <Stat label="Collected" value={kes(collected, { compact: true })}
          hint={billedTotal > 0 ? `${Math.round((collected / billedTotal) * 100)}% of billings` : undefined} tone="green" />
        <Stat label="Outstanding" value={kes(outstanding, { compact: true })} tone={outstanding > 0 ? "amber" : "green"} />
        <Stat label="Overdue" value={kes(overdueValue, { compact: true })}
          hint={`${overdueRows.length} fee notes past due`} tone={overdueRows.length ? "red" : "green"} />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel title="Collections by month" className="min-w-0 xl:col-span-2">
          {trend.length === 0 ? <Empty title="No payments recorded" /> : (
            <div className="px-3 pb-3 pt-4"><TrendChart data={trend} xKey="month" yKey="value" label="Collected" /></div>
          )}
        </Panel>
        <Panel title="Work in progress">
          <div className="px-5 py-5">
            <p className="font-display text-2xl font-semibold text-brass-600">{kes(wipTotal, { compact: true })}</p>
            <p className="mt-1 text-xs text-ink-400">
              Unbilled billable time across {wipByMatter.size} matter{wipByMatter.size === 1 ? "" : "s"}
            </p>
          </div>
          <ul className="max-h-56 divide-y divide-ink-50 overflow-y-auto border-t border-ink-100">
            {[...wipByMatter.entries()].sort((a, b) => b[1].amount - a[1].amount).slice(0, 8).map(([id, v]) => (
              <li key={id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                <Link href={`/app/matters/${id}`} className="min-w-0 flex-1 truncate text-xs text-ink-600 hover:text-brass-600">
                  {v.label}
                </Link>
                <span className="shrink-0 text-xs tabular-nums font-medium text-ink-900">{kes(v.amount, { compact: true })}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Toolbar
        searchPlaceholder="Search by fee note number, client or matter…"
        filters={[{
          name: "status", label: "Status",
          options: [["draft", "Draft"], ["sent", "Sent"], ["part_paid", "Part paid"],
            ["paid", "Paid"], ["overdue", "Overdue"], ["written_off", "Written off"]],
        }]}
      />

      <Panel>
        {rows.length === 0 ? <Empty title="No fee notes match those filters" /> : (
          <div className="scroll-x">
            <table className="data">
              <thead>
                <tr><th>Fee note</th><th>Client</th><th>Matter</th><th>Issued</th><th>Due</th>
                  <th className="!text-right">Fees</th><th className="!text-right">Disb.</th>
                  <th className="!text-right">Total</th><th className="!text-right">Balance</th><th>Status</th></tr>
              </thead>
              <tbody>
                {rows.map((i) => {
                  const bal = Number(i.total) - Number(i.amount_paid);
                  const late = i.due_date && i.due_date < today && bal > 0.5;
                  return (
                    <tr key={i.id}>
                      <td className="whitespace-nowrap">
                        <Link href={`/app/billing/${i.id}`} className="font-semibold text-ink-900 hover:text-brass-600">
                          {i.invoice_no}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap">
                        {i.lf_clients ? (
                          <Link href={`/app/clients/${i.lf_clients.id}`} className="text-ink-700 hover:text-brass-600">
                            {i.lf_clients.name}
                          </Link>
                        ) : "—"}
                      </td>
                      <td className="max-w-[13rem] truncate text-xs text-ink-500">
                        {i.lf_matters ? `${i.lf_matters.file_ref}` : "—"}
                      </td>
                      <td className="whitespace-nowrap text-xs text-ink-500">{fdate(i.issue_date)}</td>
                      <td className="whitespace-nowrap text-xs">
                        <span className={late ? "font-semibold text-rose-600" : "text-ink-500"}>
                          {fdate(i.due_date)}
                        </span>
                        {late && (
                          <p className="text-[.65rem] text-rose-500">{Math.abs(daysUntil(i.due_date))} days late</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-right tabular-nums text-ink-600">{kes(i.fees_total, { compact: true })}</td>
                      <td className="whitespace-nowrap text-right tabular-nums text-ink-600">{kes(i.disbursements_total, { compact: true })}</td>
                      <td className="whitespace-nowrap text-right tabular-nums font-medium text-ink-900">{kes(i.total)}</td>
                      <td className={`whitespace-nowrap text-right tabular-nums ${bal > 0.5 ? "text-amber-700" : "text-emerald-700"}`}>
                        {kes(bal)}
                      </td>
                      <td><Badge value={late ? "overdue" : i.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
