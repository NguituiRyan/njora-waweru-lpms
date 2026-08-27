import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Gavel, Clock, Receipt, FileText, StickyNote, CircleCheck } from "lucide-react";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/types";
import { fdate, fdatetime, kes, num, titleCase, relative } from "@/lib/format";
import { addHearing, generateInvoice, logTime, addExpense, updateMatterStatus, toggleTask } from "@/lib/actions";
import { Avatar, Badge, Empty, Field, Panel, Stat } from "@/components/ui";
import { ModalForm, SelectField, TextArea, TextField, CheckField } from "@/components/app/Forms";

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

const HEARING_OPTIONS: [string, string][] = [
  ["mention", "Mention"], ["hearing", "Hearing"], ["directions", "Directions"],
  ["ruling", "Ruling"], ["judgment", "Judgment"], ["mediation", "Mediation"],
];

export default async function MatterDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("matters.view");
  const { id } = await params;

  const { data: matter } = await db
    .from("lf_matters")
    .select(
      "*,lf_clients(id,client_no,name,email,phone,type),lf_practice_areas(name,slug),responsible:lf_users!lf_matters_responsible_advocate_fkey(id,full_name,colour,title),supervisor:lf_users!lf_matters_supervising_partner_fkey(id,full_name,colour,title)"
    )
    .eq("id", id)
    .maybeSingle();

  if (!matter) notFound();

  const [hearings, times, expenses, tasks, docs, notes, invoices, staff] = await Promise.all([
    db.from("lf_hearings").select("*,lf_users(full_name,colour)").eq("matter_id", id).order("hearing_at", { ascending: false }),
    db.from("lf_time_entries").select("*,lf_users(full_name,colour)").eq("matter_id", id).order("work_date", { ascending: false }),
    db.from("lf_expenses").select("*").eq("matter_id", id).order("expense_date", { ascending: false }),
    db.from("lf_tasks").select("*,lf_users!lf_tasks_assignee_id_fkey(full_name,colour)").eq("matter_id", id).order("due_date"),
    db.from("lf_documents").select("*,lf_users(full_name)").eq("matter_id", id).order("created_at", { ascending: false }),
    db.from("lf_notes").select("*,lf_users(full_name,colour)").eq("matter_id", id).order("created_at", { ascending: false }),
    db.from("lf_invoices").select("id,invoice_no,issue_date,status,total,amount_paid").eq("matter_id", id).order("issue_date", { ascending: false }),
    db.from("lf_users").select("id,full_name").neq("role", "client").eq("is_active", true).order("sort_order"),
  ]);

  const t = times.data ?? [];
  const e = expenses.data ?? [];
  const hoursTotal = t.reduce((s, r) => s + Number(r.hours), 0);
  const feesTotal = t.reduce((s, r) => s + Number(r.amount), 0);
  const unbilledFees = t.filter((r) => r.billable && !r.billed).reduce((s, r) => s + Number(r.amount), 0);
  const unbilledDisb = e.filter((r) => r.billable && !r.billed).reduce((s, r) => s + Number(r.amount), 0);
  const invoiced = (invoices.data ?? []).reduce((s, i) => s + Number(i.total), 0);
  const paid = (invoices.data ?? []).reduce((s, i) => s + Number(i.amount_paid), 0);

  const client = matter.lf_clients as unknown as
    { id: string; client_no: string; name: string; email: string; phone: string; type: string } | null;
  const responsible = matter.responsible as unknown as { full_name: string; colour: string; title: string } | null;
  const supervisor = matter.supervisor as unknown as { full_name: string; colour: string; title: string } | null;
  const staffOptions = (staff.data ?? []).map((s) => [s.id, s.full_name] as [string, string]);

  const nextHearing = (hearings.data ?? [])
    .filter((h) => h.status === "scheduled" && new Date(h.hearing_at) >= new Date())
    .sort((a, b) => +new Date(a.hearing_at) - +new Date(b.hearing_at))[0];

  return (
    <>
      <Link href="/app/matters" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-brass-600">
        <ArrowLeft className="h-3.5 w-3.5" /> All matters
      </Link>

      {/* --------------------------------------------------------- header */}
      <div className="card mb-6 p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-ink-400">{matter.file_ref}</span>
              <Badge value={matter.status} />
              <Badge value={matter.priority} />
              {matter.lf_practice_areas && (
                <span className="badge border-brass-300 bg-brass-100 text-brass-700">
                  {(matter.lf_practice_areas as unknown as { name: string }).name}
                </span>
              )}
            </div>
            <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink-900">
              {matter.title}
            </h1>
            {client && (
              <p className="mt-1 text-sm text-ink-500">
                for{" "}
                <Link href={`/app/clients/${client.id}`} className="font-medium text-ink-700 hover:text-brass-600">
                  {client.name}
                </Link>{" "}
                · opened {fdate(matter.opened_on)} · stage {titleCase(matter.stage)}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {can(user.role, "time.log") && (
              <ModalForm
                trigger="Log time"
                title="Record time"
                description={`${matter.file_ref} — ${matter.title}`}
                action={logTime}
                submitLabel="Save entry"
              >
                <input type="hidden" name="matter_id" value={id} />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField name="work_date" label="Date" type="date" required
                    defaultValue={new Date().toISOString().slice(0, 10)} />
                  <TextField name="hours" label="Hours" type="number" step="0.25" required placeholder="1.5" />
                </div>
                <SelectField name="activity" label="Activity" options={ACTIVITY_OPTIONS} defaultValue="drafting" />
                <TextArea name="description" label="Narrative" rows={3}
                  placeholder="e.g. Drafting and settling the plaint and verifying affidavit" />
                <CheckField name="billable" label="Billable to the client" />
              </ModalForm>
            )}

            {can(user.role, "matters.edit") && (
              <ModalForm
                trigger="Diarise court date"
                title="Add a court date"
                description={matter.case_number ?? matter.file_ref}
                action={addHearing}
                submitLabel="Add to diary"
              >
                <input type="hidden" name="matter_id" value={id} />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField name="hearing_date" label="Date" type="date" required />
                  <TextField name="hearing_time" label="Time" type="time" defaultValue="09:00" />
                </div>
                <SelectField name="type" label="Type" options={HEARING_OPTIONS} defaultValue="mention" />
                <TextField name="court" label="Court" defaultValue={matter.court_name ?? ""} placeholder="Milimani Law Courts" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField name="courtroom" label="Court room" placeholder="Court 12" />
                  <TextField name="judge" label="Judge / Magistrate" defaultValue={matter.judge ?? ""} />
                </div>
                <TextArea name="purpose" label="Purpose" rows={2} placeholder="e.g. Mention for compliance and directions" />
                <SelectField name="appearing_advocate" label="Appearing advocate" options={staffOptions} defaultValue={matter.responsible_advocate ?? ""} />
              </ModalForm>
            )}

            {can(user.role, "billing.edit") && (unbilledFees + unbilledDisb > 0) && (
              <ModalForm
                trigger="Raise fee note"
                title="Raise a fee note"
                description={`Bills ${kes(unbilledFees)} in fees and ${kes(unbilledDisb)} in disbursements.`}
                action={generateInvoice}
                submitLabel="Generate fee note"
              >
                <input type="hidden" name="matter_id" value={id} />
                <p className="rounded-lg border border-ink-100 bg-ink-50 px-4 py-3 text-sm text-ink-600">
                  All unbilled billable time and disbursements on this matter will be drawn onto a
                  new draft fee note, with VAT applied to professional fees.
                </p>
              </ModalForm>
            )}
          </div>
        </div>

        {can(user.role, "matters.edit") && (
          <form action={updateMatterStatus} className="mt-5 flex flex-wrap items-center gap-2 border-t border-ink-100 pt-4">
            <input type="hidden" name="matter_id" value={id} />
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-400">Set status</span>
            {["active", "on_hold", "closed", "archived"].map((s) => (
              <button
                key={s}
                name="status"
                value={s}
                className={`badge cursor-pointer transition-colors ${
                  matter.status === s
                    ? "border-ink-900 bg-ink-900 text-white"
                    : "border-ink-200 bg-white text-ink-600 hover:border-ink-400"
                }`}
              >
                {titleCase(s)}
              </button>
            ))}
          </form>
        )}
      </div>

      {/* ------------------------------------------------------- financials */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Time recorded" value={`${num(hoursTotal, 2)} h`} hint={kes(feesTotal, { compact: true })} tone="ink" />
        <Stat label="Unbilled WIP" value={kes(unbilledFees + unbilledDisb, { compact: true })}
          hint={`${kes(unbilledDisb, { compact: true })} disbursements`} tone="brass" />
        <Stat label="Invoiced" value={kes(invoiced, { compact: true })}
          hint={`${(invoices.data ?? []).length} fee notes`} tone="ink" />
        <Stat label="Received" value={kes(paid, { compact: true })}
          hint={kes(invoiced - paid, { compact: true }) + " outstanding"} tone={invoiced - paid > 0 ? "amber" : "green"} />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* ------------------------------------------------------ left column */}
        <div className="min-w-0 space-y-5 xl:col-span-2">
          {/* court diary */}
          <Panel title="Court diary" action={<span className="text-xs text-ink-400">{(hearings.data ?? []).length} entries</span>}>
            {(hearings.data ?? []).length === 0 ? (
              <Empty title="No court dates recorded" hint="This matter has no diarised attendances." />
            ) : (
              <ul className="divide-y divide-ink-50">
                {(hearings.data ?? []).map((h) => {
                  const adv = h.lf_users as unknown as { full_name: string; colour: string } | null;
                  return (
                    <li key={h.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-900">
                            <Gavel className="h-3.5 w-3.5 text-brass-500" />
                            {titleCase(h.type)}
                            <Badge value={h.status} />
                          </p>
                          <p className="mt-1 text-xs text-ink-500">
                            {fdatetime(h.hearing_at)} · {h.court ?? "—"}
                            {h.courtroom ? ` · ${h.courtroom}` : ""}
                            {h.judge ? ` · ${h.judge}` : ""}
                          </p>
                          {h.purpose && <p className="mt-1.5 text-sm text-ink-600">{h.purpose}</p>}
                          {h.outcome && (
                            <p className="mt-1.5 rounded-lg bg-ink-50 px-3 py-2 text-sm text-ink-700">
                              <span className="font-semibold">Outcome: </span>{h.outcome}
                              {h.next_date && <span className="text-ink-500"> · Next: {fdate(h.next_date)}</span>}
                            </p>
                          )}
                        </div>
                        {adv && <Avatar name={adv.full_name} colour={adv.colour} size={30} />}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          {/* time entries */}
          <Panel title="Time recorded" action={<span className="text-xs text-ink-400">{num(hoursTotal, 2)} h · {kes(feesTotal, { compact: true })}</span>}>
            {t.length === 0 ? (
              <Empty title="No time recorded yet" />
            ) : (
              <div className="scroll-x">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Date</th><th>Fee earner</th><th>Narrative</th>
                      <th className="!text-right">Hours</th><th className="!text-right">Amount</th><th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {t.slice(0, 12).map((r) => {
                      const u = r.lf_users as unknown as { full_name: string; colour: string } | null;
                      return (
                        <tr key={r.id}>
                          <td className="whitespace-nowrap text-xs text-ink-500">{fdate(r.work_date)}</td>
                          <td>{u && <Avatar name={u.full_name} colour={u.colour} size={24} />}</td>
                          <td className="min-w-[14rem]">
                            <p className="text-ink-800">{r.description ?? titleCase(r.activity)}</p>
                            <p className="text-[.7rem] text-ink-400">{titleCase(r.activity)}</p>
                          </td>
                          <td className="text-right tabular-nums">{num(r.hours, 2)}</td>
                          <td className="text-right tabular-nums text-ink-700">{kes(r.amount)}</td>
                          <td>
                            <Badge value={!r.billable ? "non_billable" : r.billed ? "billed" : "unbilled"}
                              tone={!r.billable ? "slate" : r.billed ? "green" : "amber"} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {/* disbursements */}
          <Panel
            title="Disbursements"
            action={
              can(user.role, "time.log") ? (
                <ModalForm trigger="Add" title="Record a disbursement"
                  description={matter.file_ref} action={addExpense} submitLabel="Save">
                  <input type="hidden" name="matter_id" value={id} />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <TextField name="expense_date" label="Date" type="date" required
                      defaultValue={new Date().toISOString().slice(0, 10)} />
                    <TextField name="amount" label="Amount (KES)" type="number" step="0.01" required />
                  </div>
                  <SelectField name="category" label="Category" options={EXPENSE_OPTIONS} defaultValue="court_filing" />
                  <TextField name="description" label="Description" placeholder="e.g. Filing fees — plaint" />
                  <TextField name="receipt_ref" label="Receipt reference" placeholder="e.g. JUD/RCT/44821" />
                  <CheckField name="billable" label="Recoverable from the client" />
                </ModalForm>
              ) : null
            }
          >
            {e.length === 0 ? (
              <Empty title="No disbursements recorded" />
            ) : (
              <div className="scroll-x">
                <table className="data">
                  <thead>
                    <tr><th>Date</th><th>Description</th><th>Category</th><th className="!text-right">Amount</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {e.map((r) => (
                      <tr key={r.id}>
                        <td className="whitespace-nowrap text-xs text-ink-500">{fdate(r.expense_date)}</td>
                        <td className="min-w-[12rem] text-ink-800">{r.description ?? "—"}
                          {r.receipt_ref && <p className="text-[.7rem] text-ink-400">{r.receipt_ref}</p>}
                        </td>
                        <td className="whitespace-nowrap text-xs text-ink-500">{titleCase(r.category)}</td>
                        <td className="text-right tabular-nums text-ink-700">{kes(r.amount)}</td>
                        <td><Badge value={r.billed ? "billed" : "unbilled"} tone={r.billed ? "green" : "amber"} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {/* attendance notes */}
          <Panel title="File notes">
            {(notes.data ?? []).length === 0 ? (
              <Empty title="No file notes" hint="Attendance notes and internal memoranda appear here." />
            ) : (
              <ul className="divide-y divide-ink-50">
                {(notes.data ?? []).map((n) => {
                  const u = n.lf_users as unknown as { full_name: string; colour: string } | null;
                  return (
                    <li key={n.id} className="flex gap-3.5 px-5 py-4">
                      <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-brass-500" />
                      <div className="min-w-0">
                        <p className="text-sm leading-relaxed text-ink-700">{n.body}</p>
                        <p className="mt-1.5 text-[.7rem] text-ink-400">
                          {u?.full_name ?? "—"} · {titleCase(n.kind)} · {relative(n.created_at)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>

        {/* ----------------------------------------------------- right column */}
        <div className="space-y-5">
          <Panel title="Matter details">
            <dl className="grid grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-2">
              <Field label="Client">{client?.name}</Field>
              <Field label="Client no.">{client?.client_no}</Field>
              <Field label="Matter type">{titleCase(matter.matter_type)}</Field>
              <Field label="Billing">{titleCase(matter.billing_type)}</Field>
              <Field label="Hourly rate">{Number(matter.hourly_rate) > 0 ? kes(matter.hourly_rate) : "—"}</Field>
              <Field label="Fixed fee">{Number(matter.fixed_fee) > 0 ? kes(matter.fixed_fee) : "—"}</Field>
              <Field label="Court">{matter.court_name}</Field>
              <Field label="Case number">{matter.case_number}</Field>
              <Field label="Judge">{matter.judge}</Field>
              <Field label="Opposing party">{matter.opposing_party}</Field>
              <Field label="Opposing counsel">{matter.opposing_counsel}</Field>
              <Field label="Estimated value">
                {Number(matter.estimated_value) > 0 ? kes(matter.estimated_value) : "—"}
              </Field>
            </dl>
            {matter.description && (
              <div className="border-t border-ink-100 px-5 py-4">
                <p className="text-[.68rem] font-bold uppercase tracking-[.08em] text-ink-400">Instructions</p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{matter.description}</p>
              </div>
            )}
          </Panel>

          <Panel title="Conduct of the matter">
            <div className="space-y-4 px-5 py-5">
              {[["Responsible advocate", responsible], ["Supervising partner", supervisor]].map(
                ([label, person]) => {
                  const p = person as { full_name: string; colour: string; title: string } | null;
                  return (
                    <div key={label as string}>
                      <p className="text-[.68rem] font-bold uppercase tracking-[.08em] text-ink-400">{label as string}</p>
                      {p ? (
                        <div className="mt-2 flex items-center gap-3">
                          <Avatar name={p.full_name} colour={p.colour} size={34} />
                          <div>
                            <p className="text-sm font-semibold text-ink-900">{p.full_name}</p>
                            <p className="text-xs text-ink-400">{p.title}</p>
                          </div>
                        </div>
                      ) : <p className="mt-1 text-sm text-ink-400">Not assigned</p>}
                    </div>
                  );
                }
              )}
              {nextHearing && (
                <div className="rounded-lg border border-brass-200 bg-brass-100 px-4 py-3">
                  <p className="text-[.68rem] font-bold uppercase tracking-[.08em] text-brass-700">Next attendance</p>
                  <p className="mt-1 text-sm font-semibold text-ink-900">{titleCase(nextHearing.type)}</p>
                  <p className="text-xs text-ink-600">{fdatetime(nextHearing.hearing_at)}</p>
                  <p className="mt-0.5 text-xs text-brass-700">{relative(nextHearing.hearing_at)}</p>
                </div>
              )}
            </div>
          </Panel>

          <Panel title="Tasks">
            {(tasks.data ?? []).length === 0 ? (
              <Empty title="No tasks on this matter" />
            ) : (
              <ul className="divide-y divide-ink-50">
                {(tasks.data ?? []).map((tk) => {
                  const a = tk.lf_users as unknown as { full_name: string; colour: string } | null;
                  return (
                    <li key={tk.id} className="flex items-start gap-3 px-5 py-3">
                      <form action={toggleTask} className="pt-0.5">
                        <input type="hidden" name="task_id" value={tk.id} />
                        <input type="hidden" name="done" value={String(tk.status !== "done")} />
                        <button
                          className={`grid h-5 w-5 place-items-center rounded border transition-colors ${
                            tk.status === "done"
                              ? "border-emerald-500 bg-emerald-500 text-white"
                              : "border-ink-300 hover:border-brass-500"
                          }`}
                          aria-label={tk.status === "done" ? "Reopen task" : "Complete task"}
                        >
                          {tk.status === "done" && <CircleCheck className="h-3.5 w-3.5" />}
                        </button>
                      </form>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm ${tk.status === "done" ? "text-ink-400 line-through" : "text-ink-800"}`}>
                          {tk.title}
                        </p>
                        <p className="mt-0.5 text-[.7rem] text-ink-400">
                          {a?.full_name ?? "Unassigned"}{tk.due_date ? ` · due ${fdate(tk.due_date)}` : ""}
                        </p>
                      </div>
                      <Badge value={tk.priority} />
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Documents">
            {(docs.data ?? []).length === 0 ? (
              <Empty title="No documents filed" />
            ) : (
              <ul className="divide-y divide-ink-50">
                {(docs.data ?? []).map((d) => (
                  <li key={d.id} className="flex items-start gap-3 px-5 py-3">
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-brass-500" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink-800">{d.name}</p>
                      <p className="text-[.7rem] text-ink-400">
                        {titleCase(d.doc_type)} · v{d.version} · {fdate(d.created_at)}
                      </p>
                    </div>
                    {d.client_visible && <Badge value="shared" tone="green" />}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {can(user.role, "billing.view") && (
            <Panel title="Fee notes">
              {(invoices.data ?? []).length === 0 ? (
                <Empty title="Nothing billed yet" />
              ) : (
                <ul className="divide-y divide-ink-50">
                  {(invoices.data ?? []).map((i) => (
                    <li key={i.id}>
                      <Link href={`/app/billing/${i.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-ink-50">
                        <Receipt className="h-4 w-4 shrink-0 text-brass-500" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-ink-800">{i.invoice_no}</p>
                          <p className="text-[.7rem] text-ink-400">{fdate(i.issue_date)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm tabular-nums text-ink-800">{kes(i.total, { compact: true })}</p>
                          <Badge value={i.status} />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}

          <Panel title="Time summary">
            <div className="space-y-3 px-5 py-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-ink-500"><Clock className="h-3.5 w-3.5" /> Total hours</span>
                <span className="font-semibold tabular-nums text-ink-900">{num(hoursTotal, 2)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-500">Fees generated</span>
                <span className="font-semibold tabular-nums text-ink-900">{kes(feesTotal)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-ink-100 pt-3">
                <span className="text-ink-500">Unbilled</span>
                <span className="font-semibold tabular-nums text-brass-600">{kes(unbilledFees + unbilledDisb)}</span>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
