import Link from "next/link";
import { redirect } from "next/navigation";
import { Landmark } from "lucide-react";
import { db } from "@/lib/supabase";
import { requireClient } from "@/lib/auth";
import { fdate, kes, titleCase } from "@/lib/format";
import { Badge, Empty, PageHeader, Panel, Stat } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PortalInvoices() {
  const user = await requireClient();
  if (!user.client_id) redirect("/login");

  const [invoices, payments, trust, settings] = await Promise.all([
    db.from("lf_invoices").select("id,invoice_no,issue_date,due_date,status,fees_total,disbursements_total,vat_amount,total,amount_paid,matter_id,lf_matters(file_ref,title)").eq("client_id", user.client_id).order("issue_date", { ascending: false }),
    db.from("lf_payments").select("id,receipt_no,payment_date,amount,method,reference,invoice_id").eq("client_id", user.client_id).order("payment_date", { ascending: false }),
    db.from("lf_trust_transactions").select("id,txn_date,direction,amount,purpose,method,reference").eq("client_id", user.client_id).order("txn_date", { ascending: false }),
    db.from("lf_settings").select("*").eq("id", 1).maybeSingle(),
  ]);

  const inv = invoices.data ?? [];
  const billed = inv.reduce((s, i) => s + Number(i.total), 0);
  const paid = inv.reduce((s, i) => s + Number(i.amount_paid), 0);
  const balance = (trust.data ?? []).reduce(
    (s, t) => s + (t.direction === "in" ? Number(t.amount) : -Number(t.amount)), 0
  );
  const s = settings.data;

  return (
    <>
      <PageHeader title="Fee notes" subtitle="What we have billed, what you have paid, and what we hold for you" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Billed to date" value={kes(billed, { compact: true })} hint={`${inv.length} fee notes`} tone="ink" />
        <Stat label="Outstanding" value={kes(billed - paid, { compact: true })}
          tone={billed - paid > 0 ? "amber" : "green"} />
        <Stat label="Held in client account" value={kes(balance, { compact: true })} tone="green" />
      </div>

      <div className="mt-6 space-y-5">
        <Panel title="Fee notes">
          {inv.length === 0 ? <Empty title="Nothing has been billed yet" /> : (
            <div className="scroll-x">
              <table className="data">
                <thead>
                  <tr><th>Fee note</th><th>Matter</th><th>Issued</th><th>Due</th>
                    <th className="!text-right">Fees</th><th className="!text-right">Disb.</th>
                    <th className="!text-right">VAT</th><th className="!text-right">Total</th>
                    <th className="!text-right">Balance</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {inv.map((i) => {
                    const m = i.lf_matters as unknown as { file_ref: string; title: string } | null;
                    const bal = Number(i.total) - Number(i.amount_paid);
                    return (
                      <tr key={i.id}>
                        <td className="whitespace-nowrap font-medium text-ink-900">{i.invoice_no}</td>
                        <td className="max-w-[12rem] truncate text-xs">
                          {m ? (
                            <Link href={`/portal/matters/${i.matter_id}`} className="text-ink-600 hover:text-brass-600">
                              {m.title}
                            </Link>
                          ) : "—"}
                        </td>
                        <td className="whitespace-nowrap text-xs text-ink-500">{fdate(i.issue_date)}</td>
                        <td className="whitespace-nowrap text-xs text-ink-500">{fdate(i.due_date)}</td>
                        <td className="whitespace-nowrap text-right tabular-nums text-ink-600">{kes(i.fees_total, { compact: true })}</td>
                        <td className="whitespace-nowrap text-right tabular-nums text-ink-600">{kes(i.disbursements_total, { compact: true })}</td>
                        <td className="whitespace-nowrap text-right tabular-nums text-ink-600">{kes(i.vat_amount, { compact: true })}</td>
                        <td className="whitespace-nowrap text-right tabular-nums font-medium text-ink-900">{kes(i.total)}</td>
                        <td className={`whitespace-nowrap text-right tabular-nums ${bal > 0.5 ? "text-amber-700" : "text-emerald-700"}`}>
                          {kes(bal)}
                        </td>
                        <td><Badge value={i.status} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Panel title="Your receipts">
            {(payments.data ?? []).length === 0 ? <Empty title="No payments recorded" /> : (
              <ul className="divide-y divide-ink-50">
                {(payments.data ?? []).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink-900">{p.receipt_no}</p>
                      <p className="text-[.7rem] text-ink-400">
                        {fdate(p.payment_date)} · {titleCase(p.method)}{p.reference ? ` · ${p.reference}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm tabular-nums text-emerald-700">{kes(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Client account statement"
            action={<span className="text-xs font-semibold text-ink-600">{kes(balance)}</span>}>
            {(trust.data ?? []).length === 0 ? (
              <Empty title="We hold no money on your behalf" />
            ) : (
              <ul className="divide-y divide-ink-50">
                {(trust.data ?? []).map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm text-ink-800">{t.purpose ?? "Client account entry"}</p>
                      <p className="text-[.7rem] text-ink-400">
                        {fdate(t.txn_date)} · {titleCase(t.method)}{t.reference ? ` · ${t.reference}` : ""}
                      </p>
                    </div>
                    <span className={`shrink-0 text-sm tabular-nums ${t.direction === "in" ? "text-emerald-700" : "text-rose-600"}`}>
                      {t.direction === "in" ? "+" : "−"} {kes(t.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="card flex flex-col gap-4 bg-parchment-2 p-6 sm:flex-row sm:items-center sm:gap-6">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-brass-200 bg-brass-100">
            <Landmark className="h-5 w-5 text-brass-600" strokeWidth={1.7} />
          </span>
          <div className="text-sm text-ink-600">
            <p className="font-semibold text-ink-900">How to pay</p>
            <p className="mt-1">{s?.bank_name} — {s?.bank_account}</p>
            <p>M-Pesa Paybill {s?.mpesa_paybill}, using your fee note number as the account.</p>
            <p className="mt-2 text-xs text-ink-400">
              Please quote the fee note number so we can allocate your payment correctly.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
