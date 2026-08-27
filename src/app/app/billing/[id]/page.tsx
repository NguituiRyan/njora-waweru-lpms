import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer, Scale } from "lucide-react";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/types";
import { fdate, kes, num, titleCase } from "@/lib/format";
import { recordPayment, setInvoiceStatus } from "@/lib/actions";
import { Badge, Empty, Panel } from "@/components/ui";
import { ModalForm, SelectField, TextArea, TextField } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

export default async function InvoiceDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("billing.view");
  const { id } = await params;

  const { data: inv } = await db
    .from("lf_invoices")
    .select("*,lf_clients(id,client_no,name,email,phone,address,kra_pin),lf_matters(id,file_ref,title,case_number)")
    .eq("id", id)
    .maybeSingle();

  if (!inv) notFound();

  const [{ data: lines }, { data: payments }, { data: settings }] = await Promise.all([
    db.from("lf_invoice_lines").select("*").eq("invoice_id", id).order("sort_order"),
    db.from("lf_payments").select("*,lf_users(full_name)").eq("invoice_id", id).order("payment_date"),
    db.from("lf_settings").select("*").eq("id", 1).maybeSingle(),
  ]);

  const client = inv.lf_clients as unknown as
    { id: string; client_no: string; name: string; email: string; phone: string; address: string; kra_pin: string } | null;
  const matter = inv.lf_matters as unknown as
    { id: string; file_ref: string; title: string; case_number: string | null } | null;

  const fees = (lines ?? []).filter((l) => l.kind === "fee");
  const disb = (lines ?? []).filter((l) => l.kind === "disbursement");
  const balance = Number(inv.total) - Number(inv.amount_paid);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href="/app/billing" className="inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-brass-600">
          <ArrowLeft className="h-3.5 w-3.5" /> All fee notes
        </Link>

        {can(user.role, "billing.edit") && (
          <div className="flex flex-wrap items-center gap-2">
            <form action={setInvoiceStatus} className="flex flex-wrap gap-2">
              <input type="hidden" name="invoice_id" value={id} />
              {inv.status === "draft" && (
                <button name="status" value="sent" className="btn btn-ghost">Mark as sent</button>
              )}
              {balance > 0.5 && inv.status !== "written_off" && (
                <button name="status" value="written_off" className="btn btn-ghost">Write off</button>
              )}
            </form>

            {balance > 0.5 && (
              <ModalForm trigger="Record payment" title="Record a payment"
                description={`${inv.invoice_no} · balance ${kes(balance)}`}
                action={recordPayment} submitLabel="Issue receipt">
                <input type="hidden" name="invoice_id" value={id} />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField name="payment_date" label="Date received" type="date" required
                    defaultValue={new Date().toISOString().slice(0, 10)} />
                  <TextField name="amount" label="Amount (KES)" type="number" step="0.01" required
                    defaultValue={balance.toFixed(2)} />
                </div>
                <SelectField name="method" label="Method" defaultValue="mpesa"
                  options={[["mpesa", "M-Pesa"], ["bank_transfer", "Bank transfer"],
                    ["cheque", "Cheque"], ["cash", "Cash"], ["card", "Card"]]} />
                <TextField name="reference" label="Reference" placeholder="e.g. M-Pesa code SJ72K4LM9P" />
                <TextArea name="notes" label="Notes" rows={2} />
              </ModalForm>
            )}
          </div>
        )}
      </div>

      {/* ------------------------------------------------------- the fee note */}
      <div className="card mx-auto max-w-4xl overflow-hidden">
        <header className="flex flex-col gap-6 border-b border-ink-100 bg-ink-900 px-6 py-7 text-white sm:flex-row sm:items-start sm:justify-between sm:px-8">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md border border-brass-500/50 bg-brass-500/10">
              <Scale className="h-5 w-5 text-brass-400" strokeWidth={1.7} />
            </span>
            <div>
              <p className="font-display text-lg font-semibold leading-tight">
                {settings?.firm_name ?? "Njora Waweru & Associates"}
              </p>
              <p className="mt-0.5 text-xs text-ink-300">{settings?.tagline}</p>
              <p className="mt-2.5 max-w-xs text-xs leading-relaxed text-ink-300">{settings?.address}</p>
              <p className="mt-1 text-xs text-ink-300">{settings?.phone} · {settings?.email}</p>
            </div>
          </div>

          <div className="shrink-0 sm:text-right">
            <p className="eyebrow !text-brass-400">Fee Note</p>
            <p className="mt-1 font-display text-2xl font-semibold">{inv.invoice_no}</p>
            <p className="mt-2 text-xs text-ink-300">Issued {fdate(inv.issue_date)}</p>
            <p className="text-xs text-ink-300">Due {fdate(inv.due_date)}</p>
            <div className="mt-3"><Badge value={inv.status} /></div>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 border-b border-ink-100 px-6 py-6 sm:grid-cols-2 sm:px-8">
          <div>
            <p className="text-[.68rem] font-bold uppercase tracking-[.1em] text-ink-400">Billed to</p>
            {client && (
              <div className="mt-2 text-sm text-ink-800">
                <Link href={`/app/clients/${client.id}`} className="font-semibold hover:text-brass-600">
                  {client.name}
                </Link>
                <p className="text-xs text-ink-500">{client.client_no}</p>
                {client.address && <p className="mt-1.5 text-xs leading-relaxed text-ink-500">{client.address}</p>}
                {client.phone && <p className="text-xs text-ink-500">{client.phone}</p>}
                {client.email && <p className="break-all text-xs text-ink-500">{client.email}</p>}
                {client.kra_pin && <p className="mt-1 text-xs text-ink-500">KRA PIN: {client.kra_pin}</p>}
              </div>
            )}
          </div>
          <div>
            <p className="text-[.68rem] font-bold uppercase tracking-[.1em] text-ink-400">In the matter of</p>
            {matter ? (
              <div className="mt-2 text-sm text-ink-800">
                <Link href={`/app/matters/${matter.id}`} className="font-semibold hover:text-brass-600">
                  {matter.title}
                </Link>
                <p className="font-mono text-xs text-ink-500">{matter.file_ref}</p>
                {matter.case_number && <p className="mt-1 text-xs text-ink-500">{matter.case_number}</p>}
              </div>
            ) : <p className="mt-2 text-sm text-ink-400">General account</p>}
            {inv.notes && <p className="mt-3 text-xs leading-relaxed text-ink-500">{inv.notes}</p>}
          </div>
        </div>

        <div className="px-6 py-6 sm:px-8">
          <p className="text-[.68rem] font-bold uppercase tracking-[.1em] text-ink-400">Professional fees</p>
          {fees.length === 0 ? (
            <p className="mt-2 text-sm text-ink-400">No fees charged.</p>
          ) : (
            <div className="scroll-x mt-2">
              <table className="data">
                <thead>
                  <tr><th>Description</th><th className="!text-right">Hours</th>
                    <th className="!text-right">Rate</th><th className="!text-right">Amount</th></tr>
                </thead>
                <tbody>
                  {fees.map((l) => (
                    <tr key={l.id}>
                      <td className="min-w-[16rem] text-ink-800">{l.description}</td>
                      <td className="text-right tabular-nums">{num(l.quantity, 2)}</td>
                      <td className="whitespace-nowrap text-right tabular-nums text-ink-500">{kes(l.unit_price)}</td>
                      <td className="whitespace-nowrap text-right tabular-nums text-ink-900">{kes(l.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {disb.length > 0 && (
            <>
              <p className="mt-7 text-[.68rem] font-bold uppercase tracking-[.1em] text-ink-400">
                Disbursements (no VAT)
              </p>
              <div className="scroll-x mt-2">
                <table className="data">
                  <thead><tr><th>Description</th><th className="!text-right">Amount</th></tr></thead>
                  <tbody>
                    {disb.map((l) => (
                      <tr key={l.id}>
                        <td className="min-w-[16rem] text-ink-800">{l.description}</td>
                        <td className="whitespace-nowrap text-right tabular-nums text-ink-900">{kes(l.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <div className="mt-7 flex justify-end">
            <dl className="w-full max-w-xs space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink-500">Professional fees</dt>
                <dd className="tabular-nums text-ink-800">{kes(inv.fees_total)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-500">Disbursements</dt>
                <dd className="tabular-nums text-ink-800">{kes(inv.disbursements_total)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-500">VAT @ {num(inv.vat_rate, 0)}%</dt>
                <dd className="tabular-nums text-ink-800">{kes(inv.vat_amount)}</dd></div>
              <div className="flex justify-between border-t border-ink-200 pt-2">
                <dt className="font-semibold text-ink-900">Total due</dt>
                <dd className="font-display text-lg font-semibold tabular-nums text-ink-900">{kes(inv.total)}</dd>
              </div>
              {Number(inv.amount_paid) > 0 && (
                <>
                  <div className="flex justify-between"><dt className="text-ink-500">Received</dt>
                    <dd className="tabular-nums text-emerald-700">− {kes(inv.amount_paid)}</dd></div>
                  <div className="flex justify-between border-t border-ink-200 pt-2">
                    <dt className="font-semibold text-ink-900">Balance</dt>
                    <dd className={`font-semibold tabular-nums ${balance > 0.5 ? "text-amber-700" : "text-emerald-700"}`}>
                      {kes(balance)}
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </div>

          <div className="mt-8 rounded-lg border border-ink-100 bg-parchment-2 px-5 py-4 text-xs leading-relaxed text-ink-600">
            <p className="font-semibold text-ink-800">Payment details</p>
            <p className="mt-1.5">{settings?.bank_name} — {settings?.bank_account}</p>
            <p>M-Pesa Paybill {settings?.mpesa_paybill}, account: {inv.invoice_no}</p>
            <p className="mt-2 text-ink-400">
              Fees are due within 30 days of the date of this fee note. Interest may be charged on
              overdue amounts in accordance with the Advocates Remuneration Order.
            </p>
          </div>
        </div>
      </div>

      {/* ---------------------------------------------------------- receipts */}
      <div className="mx-auto mt-5 max-w-4xl">
        <Panel title="Receipts">
          {(payments ?? []).length === 0 ? (
            <Empty title="No payments received against this fee note" />
          ) : (
            <div className="scroll-x">
              <table className="data">
                <thead>
                  <tr><th>Receipt</th><th>Date</th><th>Method</th><th>Reference</th>
                    <th>Received by</th><th className="!text-right">Amount</th></tr>
                </thead>
                <tbody>
                  {(payments ?? []).map((p) => {
                    const by = p.lf_users as unknown as { full_name: string } | null;
                    return (
                      <tr key={p.id}>
                        <td className="whitespace-nowrap font-medium text-ink-900">{p.receipt_no}</td>
                        <td className="whitespace-nowrap text-xs text-ink-500">{fdate(p.payment_date)}</td>
                        <td className="whitespace-nowrap text-xs text-ink-600">{titleCase(p.method)}</td>
                        <td className="whitespace-nowrap font-mono text-xs text-ink-400">{p.reference ?? "—"}</td>
                        <td className="whitespace-nowrap text-xs text-ink-500">{by?.full_name ?? "—"}</td>
                        <td className="whitespace-nowrap text-right tabular-nums text-emerald-700">{kes(p.amount)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-300">
          <Printer className="h-3.5 w-3.5" /> Use your browser&rsquo;s print dialog to produce a PDF of this fee note.
        </p>
      </div>
    </>
  );
}
