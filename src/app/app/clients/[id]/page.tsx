import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, User } from "lucide-react";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/types";
import { fdate, kes, titleCase } from "@/lib/format";
import { Badge, Empty, Field, PageHeader, Panel, Stat } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ClientDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("clients.view");
  const { id } = await params;

  const { data: client } = await db
    .from("lf_clients")
    .select("*,lf_users!lf_clients_relationship_partner_fkey(full_name,title,colour)")
    .eq("id", id)
    .maybeSingle();

  if (!client) notFound();

  const [matters, invoices, trust, payments, portal] = await Promise.all([
    db.from("lf_matters").select("id,file_ref,title,status,stage,case_number,opened_on,estimated_value,lf_practice_areas(name)").eq("client_id", id).order("opened_on", { ascending: false }),
    db.from("lf_invoices").select("id,invoice_no,issue_date,due_date,status,total,amount_paid").eq("client_id", id).order("issue_date", { ascending: false }),
    db.from("lf_trust_transactions").select("*").eq("client_id", id).order("txn_date", { ascending: false }),
    db.from("lf_payments").select("id,receipt_no,payment_date,amount,method,reference").eq("client_id", id).order("payment_date", { ascending: false }).limit(8),
    db.from("lf_users").select("id,email,last_login_at").eq("client_id", id).maybeSingle(),
  ]);

  const inv = invoices.data ?? [];
  const billed = inv.reduce((s, i) => s + Number(i.total), 0);
  const paid = inv.reduce((s, i) => s + Number(i.amount_paid), 0);
  const balance = (trust.data ?? []).reduce(
    (s, t) => s + (t.direction === "in" ? Number(t.amount) : -Number(t.amount)), 0
  );
  const activeMatters = (matters.data ?? []).filter((m) => m.status === "active" || m.status === "open");
  const partner = client.lf_users as unknown as { full_name: string; title: string } | null;

  return (
    <>
      <Link href="/app/clients" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-brass-600">
        <ArrowLeft className="h-3.5 w-3.5" /> All clients
      </Link>

      <PageHeader
        title={client.name}
        subtitle={`${client.client_no} · ${titleCase(client.type)} client · ${client.city ?? "Nairobi"}, ${client.county ?? ""}`}
      >
        <Badge value={client.status} />
        {portal.data && (
          <span className="badge border-emerald-200 bg-emerald-50 text-emerald-700">
            Portal access enabled
          </span>
        )}
      </PageHeader>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Active matters" value={String(activeMatters.length)}
          hint={`${(matters.data ?? []).length} total`} tone="ink" />
        <Stat label="Billed to date" value={kes(billed, { compact: true })} tone="ink" />
        <Stat label="Outstanding" value={kes(billed - paid, { compact: true })}
          tone={billed - paid > 0 ? "amber" : "green"} />
        <Stat label="Client account" value={kes(balance, { compact: true })}
          hint="Held on their behalf" tone="green" href="/app/trust" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-5 xl:col-span-2">
          <Panel title="Matters">
            {(matters.data ?? []).length === 0 ? (
              <Empty title="No matters opened for this client" />
            ) : (
              <div className="scroll-x">
                <table className="data">
                  <thead>
                    <tr><th>File</th><th>Matter</th><th>Area</th><th>Status</th><th className="!text-right">Value</th><th>Opened</th></tr>
                  </thead>
                  <tbody>
                    {(matters.data ?? []).map((m) => (
                      <tr key={m.id}>
                        <td className="whitespace-nowrap font-mono text-xs text-ink-500">{m.file_ref}</td>
                        <td className="min-w-[14rem]">
                          <Link href={`/app/matters/${m.id}`} className="font-semibold text-ink-900 hover:text-brass-600">
                            {m.title}
                          </Link>
                          {m.case_number && <p className="text-xs text-ink-400">{m.case_number}</p>}
                        </td>
                        <td className="whitespace-nowrap text-xs text-ink-500">
                          {(m.lf_practice_areas as unknown as { name: string } | null)?.name ?? "—"}
                        </td>
                        <td><Badge value={m.status} /></td>
                        <td className="whitespace-nowrap text-right tabular-nums text-ink-700">
                          {Number(m.estimated_value) > 0 ? kes(m.estimated_value, { compact: true }) : "—"}
                        </td>
                        <td className="whitespace-nowrap text-xs text-ink-400">{fdate(m.opened_on)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {can(user.role, "billing.view") && (
            <Panel title="Fee notes">
              {inv.length === 0 ? (
                <Empty title="Nothing billed to this client yet" />
              ) : (
                <div className="scroll-x">
                  <table className="data">
                    <thead>
                      <tr><th>Fee note</th><th>Issued</th><th>Due</th><th className="!text-right">Total</th><th className="!text-right">Balance</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {inv.map((i) => (
                        <tr key={i.id}>
                          <td className="whitespace-nowrap">
                            <Link href={`/app/billing/${i.id}`} className="font-semibold text-ink-900 hover:text-brass-600">
                              {i.invoice_no}
                            </Link>
                          </td>
                          <td className="whitespace-nowrap text-xs text-ink-500">{fdate(i.issue_date)}</td>
                          <td className="whitespace-nowrap text-xs text-ink-500">{fdate(i.due_date)}</td>
                          <td className="whitespace-nowrap text-right tabular-nums">{kes(i.total)}</td>
                          <td className="whitespace-nowrap text-right tabular-nums text-ink-700">
                            {kes(Number(i.total) - Number(i.amount_paid))}
                          </td>
                          <td><Badge value={i.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          )}

          {can(user.role, "trust.view") && (
            <Panel title="Client account ledger"
              action={<span className="text-xs font-semibold text-ink-600">Balance {kes(balance)}</span>}>
              {(trust.data ?? []).length === 0 ? (
                <Empty title="No client money held" hint="Deposits and payments out will appear here." />
              ) : (
                <div className="scroll-x">
                  <table className="data">
                    <thead>
                      <tr><th>Date</th><th>Purpose</th><th>Method</th><th>Reference</th><th className="!text-right">In</th><th className="!text-right">Out</th></tr>
                    </thead>
                    <tbody>
                      {(trust.data ?? []).map((t) => (
                        <tr key={t.id}>
                          <td className="whitespace-nowrap text-xs text-ink-500">{fdate(t.txn_date)}</td>
                          <td className="min-w-[12rem] text-ink-800">{t.purpose ?? titleCase(t.type)}</td>
                          <td className="whitespace-nowrap text-xs text-ink-500">{titleCase(t.method)}</td>
                          <td className="whitespace-nowrap font-mono text-xs text-ink-400">{t.reference ?? "—"}</td>
                          <td className="whitespace-nowrap text-right tabular-nums text-emerald-700">
                            {t.direction === "in" ? kes(t.amount) : "—"}
                          </td>
                          <td className="whitespace-nowrap text-right tabular-nums text-rose-600">
                            {t.direction === "out" ? kes(t.amount) : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          )}
        </div>

        <div className="space-y-5">
          <Panel title="Client details">
            <dl className="grid grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-2">
              <Field label="Type">
                <span className="flex items-center gap-1.5">
                  {client.type === "corporate" ? <Building2 className="h-3.5 w-3.5 text-ink-300" /> : <User className="h-3.5 w-3.5 text-ink-300" />}
                  {titleCase(client.type)}
                </span>
              </Field>
              <Field label="Client no.">{client.client_no}</Field>
              <Field label="Contact person">{client.contact_person}</Field>
              <Field label="Phone">{client.phone}</Field>
              <Field label="Email">{client.email}</Field>
              <Field label="Alt. phone">{client.alt_phone}</Field>
              <Field label="KRA PIN">{client.kra_pin}</Field>
              <Field label={client.type === "corporate" ? "Reg. number" : "ID number"}>
                {client.type === "corporate" ? client.reg_number : client.id_number}
              </Field>
              <Field label="Industry">{client.industry}</Field>
              <Field label="Source">{titleCase(client.source)}</Field>
            </dl>
            {client.address && (
              <div className="border-t border-ink-100 px-5 py-4">
                <p className="text-[.68rem] font-bold uppercase tracking-[.08em] text-ink-400">Address</p>
                <p className="mt-1.5 text-sm text-ink-600">{client.address}</p>
              </div>
            )}
          </Panel>

          {partner && (
            <Panel title="Relationship partner">
              <div className="px-5 py-5">
                <p className="text-sm font-semibold text-ink-900">{partner.full_name}</p>
                <p className="text-xs text-ink-400">{partner.title}</p>
              </div>
            </Panel>
          )}

          {can(user.role, "billing.view") && (
            <Panel title="Recent receipts">
              {(payments.data ?? []).length === 0 ? (
                <Empty title="No payments received" />
              ) : (
                <ul className="divide-y divide-ink-50">
                  {(payments.data ?? []).map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink-800">{p.receipt_no}</p>
                        <p className="text-[.7rem] text-ink-400">
                          {fdate(p.payment_date)} · {titleCase(p.method)}
                          {p.reference ? ` · ${p.reference}` : ""}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm tabular-nums text-emerald-700">{kes(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}

          {client.notes && (
            <Panel title="Notes">
              <p className="px-5 py-5 text-sm leading-relaxed text-ink-600">{client.notes}</p>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
