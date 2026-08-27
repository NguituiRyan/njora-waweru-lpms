import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Gavel, Phone, Mail } from "lucide-react";
import { db } from "@/lib/supabase";
import { requireClient } from "@/lib/auth";
import { fdate, fdatetime, kes, relative, titleCase } from "@/lib/format";
import { Avatar, Badge, Empty, PageHeader, Panel, Stat } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PortalHome() {
  const user = await requireClient();
  if (!user.client_id) redirect("/login");

  const [client, matters, invoices, trust, messages, docs] = await Promise.all([
    db.from("lf_clients").select("*,lf_users!lf_clients_relationship_partner_fkey(full_name,title,colour,email,phone)").eq("id", user.client_id).maybeSingle(),
    db.from("lf_matters").select("id,file_ref,title,status,stage,case_number,court_name,opened_on,lf_practice_areas(name),lf_users!lf_matters_responsible_advocate_fkey(full_name,colour,title)").eq("client_id", user.client_id).order("opened_on", { ascending: false }),
    db.from("lf_invoices").select("id,invoice_no,issue_date,due_date,status,total,amount_paid").eq("client_id", user.client_id).order("issue_date", { ascending: false }),
    db.from("lf_trust_transactions").select("direction,amount").eq("client_id", user.client_id),
    db.from("lf_messages").select("id,body,from_client,created_at").eq("client_id", user.client_id).order("created_at", { ascending: false }).limit(3),
    db.from("lf_documents").select("id,name,doc_type,created_at").eq("client_id", user.client_id).eq("client_visible", true).order("created_at", { ascending: false }).limit(5),
  ]);

  const ms = matters.data ?? [];
  const activeMatters = ms.filter((m) => m.status === "active" || m.status === "open");
  const matterIds = ms.map((m) => m.id);

  const { data: hearings } = matterIds.length
    ? await db.from("lf_hearings")
        .select("id,hearing_at,type,court,purpose,status,matter_id,lf_matters(file_ref,title)")
        .in("matter_id", matterIds)
        .gte("hearing_at", new Date().toISOString())
        .neq("status", "cancelled")
        .order("hearing_at")
        .limit(5)
    : { data: [] };

  const inv = invoices.data ?? [];
  const outstanding = inv.reduce((s, i) => s + (Number(i.total) - Number(i.amount_paid)), 0);
  const balance = (trust.data ?? []).reduce(
    (s, t) => s + (t.direction === "in" ? Number(t.amount) : -Number(t.amount)), 0
  );
  const partner = client.data?.lf_users as unknown as
    { full_name: string; title: string; colour: string; email: string; phone: string } | null;

  return (
    <>
      <PageHeader
        title={`Welcome, ${user.full_name.split(" ")[0]}`}
        subtitle={`${client.data?.name ?? ""} · ${client.data?.client_no ?? ""}`}
      >
        <Link href="/portal/messages" className="btn btn-primary">Message the firm</Link>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Active matters" value={String(activeMatters.length)} href="/portal/matters" tone="ink" />
        <Stat label="Upcoming court dates" value={String((hearings ?? []).length)} tone="brass" />
        <Stat label="Outstanding fee notes" value={kes(outstanding, { compact: true })}
          href="/portal/invoices" tone={outstanding > 0 ? "amber" : "green"} />
        <Stat label="Held on your behalf" value={kes(balance, { compact: true })}
          hint="In our client account" tone="green" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Panel title="Your matters"
            action={<Link href="/portal/matters" className="text-xs font-semibold text-brass-600 hover:underline">See all</Link>}>
            {ms.length === 0 ? <Empty title="No matters on file yet" /> : (
              <ul className="divide-y divide-ink-50">
                {ms.slice(0, 5).map((m) => {
                  const adv = m.lf_users as unknown as { full_name: string; colour: string; title: string } | null;
                  return (
                    <li key={m.id}>
                      <Link href={`/portal/matters/${m.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-ink-50">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink-900">{m.title}</p>
                          <p className="mt-0.5 truncate text-xs text-ink-400">
                            {m.file_ref}
                            {m.case_number ? ` · ${m.case_number}` : ""}
                            {` · stage ${titleCase(m.stage)}`}
                          </p>
                        </div>
                        {adv && <Avatar name={adv.full_name} colour={adv.colour} size={30} />}
                        <Badge value={m.status} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Upcoming court dates">
            {(hearings ?? []).length === 0 ? (
              <Empty title="No court dates scheduled" hint="We will let you know as soon as a date is given." />
            ) : (
              <ul className="divide-y divide-ink-50">
                {(hearings ?? []).map((h) => {
                  const m = h.lf_matters as unknown as { file_ref: string; title: string } | null;
                  return (
                    <li key={h.id} className="flex items-start gap-4 px-5 py-4">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-brass-200 bg-brass-100">
                        <Gavel className="h-4 w-4 text-brass-600" strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink-900">
                          {titleCase(h.type)} — {m?.title}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-500">{fdatetime(h.hearing_at)} · {h.court ?? "—"}</p>
                        {h.purpose && <p className="mt-1 text-sm text-ink-600">{h.purpose}</p>}
                      </div>
                      <span className="shrink-0 text-xs font-medium text-brass-600">{relative(h.hearing_at)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Recent fee notes"
            action={<Link href="/portal/invoices" className="text-xs font-semibold text-brass-600 hover:underline">See all</Link>}>
            {inv.length === 0 ? <Empty title="Nothing has been billed yet" /> : (
              <ul className="divide-y divide-ink-50">
                {inv.slice(0, 4).map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink-900">{i.invoice_no}</p>
                      <p className="text-xs text-ink-400">Issued {fdate(i.issue_date)} · due {fdate(i.due_date)}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm tabular-nums text-ink-900">{kes(i.total)}</p>
                      <Badge value={i.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-5">
          {partner && (
            <Panel title="Your relationship partner">
              <div className="px-5 py-5">
                <div className="flex items-center gap-3">
                  <Avatar name={partner.full_name} colour={partner.colour} size={44} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-900">{partner.full_name}</p>
                    <p className="text-xs text-ink-400">{partner.title}</p>
                  </div>
                </div>
                <div className="mt-4 space-y-2 text-sm">
                  {partner.phone && (
                    <a href={`tel:${partner.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 text-ink-600 hover:text-brass-600">
                      <Phone className="h-3.5 w-3.5 text-brass-500" /> {partner.phone}
                    </a>
                  )}
                  <a href={`mailto:${partner.email}`} className="flex items-center gap-2 break-all text-ink-600 hover:text-brass-600">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-brass-500" /> {partner.email}
                  </a>
                </div>
                <Link href="/portal/messages" className="btn btn-ghost mt-4 w-full">
                  Send a message <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Panel>
          )}

          <Panel title="Recent messages"
            action={<Link href="/portal/messages" className="text-xs font-semibold text-brass-600 hover:underline">Open</Link>}>
            {(messages.data ?? []).length === 0 ? <Empty title="No messages yet" /> : (
              <ul className="divide-y divide-ink-50">
                {(messages.data ?? []).map((m) => (
                  <li key={m.id} className="px-5 py-3">
                    <p className="text-[.68rem] font-semibold uppercase tracking-wider text-ink-400">
                      {m.from_client ? "You" : "The firm"}
                    </p>
                    <p className="mt-1 line-clamp-3 text-sm text-ink-700">{m.body}</p>
                    <p className="mt-1 text-[.68rem] text-ink-300">{relative(m.created_at)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Shared documents"
            action={<Link href="/portal/documents" className="text-xs font-semibold text-brass-600 hover:underline">See all</Link>}>
            {(docs.data ?? []).length === 0 ? <Empty title="No documents shared yet" /> : (
              <ul className="divide-y divide-ink-50">
                {(docs.data ?? []).map((d) => (
                  <li key={d.id} className="px-5 py-3">
                    <p className="truncate text-sm font-medium text-ink-800">{d.name}</p>
                    <p className="text-[.68rem] text-ink-400">{titleCase(d.doc_type)} · {fdate(d.created_at)}</p>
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
