import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Gavel, FileText } from "lucide-react";
import { db } from "@/lib/supabase";
import { requireClient } from "@/lib/auth";
import { fdate, fdatetime, kes, relative, titleCase } from "@/lib/format";
import { Avatar, Badge, Empty, Field, PageHeader, Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PortalMatterDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireClient();
  if (!user.client_id) redirect("/login");
  const { id } = await params;

  const { data: matter } = await db
    .from("lf_matters")
    .select("*,lf_practice_areas(name,slug),lf_users!lf_matters_responsible_advocate_fkey(full_name,colour,title,email,phone)")
    .eq("id", id)
    .eq("client_id", user.client_id)   // clients can only ever see their own files
    .maybeSingle();

  if (!matter) notFound();

  const [hearings, docs, invoices] = await Promise.all([
    db.from("lf_hearings").select("id,hearing_at,type,court,purpose,status,outcome,next_date").eq("matter_id", id).order("hearing_at", { ascending: false }),
    db.from("lf_documents").select("id,name,doc_type,created_at,version").eq("matter_id", id).eq("client_visible", true).order("created_at", { ascending: false }),
    db.from("lf_invoices").select("id,invoice_no,issue_date,due_date,status,total,amount_paid").eq("matter_id", id).order("issue_date", { ascending: false }),
  ]);

  const adv = matter.lf_users as unknown as
    { full_name: string; colour: string; title: string; email: string; phone: string } | null;
  const area = matter.lf_practice_areas as unknown as { name: string } | null;

  const upcoming = (hearings.data ?? []).filter(
    (h) => h.status === "scheduled" && new Date(h.hearing_at) >= new Date()
  );
  const pastHearings = (hearings.data ?? []).filter((h) => !upcoming.includes(h));

  return (
    <>
      <Link href="/portal/matters" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-brass-600">
        <ArrowLeft className="h-3.5 w-3.5" /> My matters
      </Link>

      <PageHeader title={matter.title} subtitle={`${matter.file_ref}${matter.case_number ? ` · ${matter.case_number}` : ""}`}>
        <Badge value={matter.status} />
        {area && <span className="badge border-brass-300 bg-brass-100 text-brass-700">{area.name}</span>}
      </PageHeader>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          {matter.description && (
            <Panel title="What we are doing for you">
              <p className="px-5 py-5 text-sm leading-relaxed text-ink-600">{matter.description}</p>
            </Panel>
          )}

          <Panel title="Court dates">
            {(hearings.data ?? []).length === 0 ? (
              <Empty title="No court dates yet" hint="We will update this as soon as a date is given." />
            ) : (
              <ul className="divide-y divide-ink-50">
                {[...upcoming, ...pastHearings].map((h) => (
                  <li key={h.id} className="flex items-start gap-4 px-5 py-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-brass-200 bg-brass-100">
                      <Gavel className="h-4 w-4 text-brass-600" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-900">
                        {titleCase(h.type)} <Badge value={h.status} />
                      </p>
                      <p className="mt-0.5 text-xs text-ink-500">{fdatetime(h.hearing_at)} · {h.court ?? "—"}</p>
                      {h.purpose && <p className="mt-1.5 text-sm text-ink-600">{h.purpose}</p>}
                      {h.outcome && (
                        <p className="mt-1.5 rounded-lg bg-ink-50 px-3 py-2 text-sm text-ink-700">
                          {h.outcome}
                          {h.next_date && <span className="text-ink-500"> · Next date {fdate(h.next_date)}</span>}
                        </p>
                      )}
                    </div>
                    {h.status === "scheduled" && (
                      <span className="shrink-0 text-xs font-medium text-brass-600">{relative(h.hearing_at)}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Fee notes on this matter">
            {(invoices.data ?? []).length === 0 ? <Empty title="Nothing billed on this matter" /> : (
              <div className="scroll-x">
                <table className="data">
                  <thead><tr><th>Fee note</th><th>Issued</th><th>Due</th>
                    <th className="!text-right">Total</th><th className="!text-right">Balance</th><th>Status</th></tr></thead>
                  <tbody>
                    {(invoices.data ?? []).map((i) => (
                      <tr key={i.id}>
                        <td className="whitespace-nowrap font-medium text-ink-900">{i.invoice_no}</td>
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
        </div>

        <div className="space-y-5">
          {adv && (
            <Panel title="Your advocate">
              <div className="px-5 py-5">
                <div className="flex items-center gap-3">
                  <Avatar name={adv.full_name} colour={adv.colour} size={44} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-900">{adv.full_name}</p>
                    <p className="text-xs text-ink-400">{adv.title}</p>
                  </div>
                </div>
                <div className="mt-4 space-y-1.5 text-sm">
                  {adv.phone && <a href={`tel:${adv.phone.replace(/\s/g, "")}`} className="block text-ink-600 hover:text-brass-600">{adv.phone}</a>}
                  <a href={`mailto:${adv.email}`} className="block break-all text-ink-600 hover:text-brass-600">{adv.email}</a>
                </div>
                <Link href="/portal/messages" className="btn btn-primary mt-4 w-full">Message the firm</Link>
              </div>
            </Panel>
          )}

          <Panel title="Matter details">
            <dl className="grid grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-2">
              <Field label="File reference">{matter.file_ref}</Field>
              <Field label="Stage">{titleCase(matter.stage)}</Field>
              <Field label="Opened">{fdate(matter.opened_on)}</Field>
              <Field label="Court">{matter.court_name}</Field>
              <Field label="Case number">{matter.case_number}</Field>
              <Field label="Opposing party">{matter.opposing_party}</Field>
            </dl>
          </Panel>

          <Panel title="Documents shared with you">
            {(docs.data ?? []).length === 0 ? <Empty title="No documents shared yet" /> : (
              <ul className="divide-y divide-ink-50">
                {(docs.data ?? []).map((d) => (
                  <li key={d.id} className="flex items-start gap-3 px-5 py-3">
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-brass-500" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-800">{d.name}</p>
                      <p className="text-[.68rem] text-ink-400">
                        {titleCase(d.doc_type)} · v{d.version} · {fdate(d.created_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
