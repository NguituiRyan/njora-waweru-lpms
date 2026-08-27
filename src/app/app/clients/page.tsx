import Link from "next/link";
import { Building2, User } from "lucide-react";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/types";
import { fdate, kes } from "@/lib/format";
import { createClient } from "@/lib/actions";
import { Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { ModalForm, SelectField, TextArea, TextField, Toolbar } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; type?: string }>;
}) {
  const user = await requirePermission("clients.view");
  const sp = await searchParams;

  const [{ data: raw }, { data: matters }, { data: trust }] = await Promise.all([
    db.from("lf_clients").select("*").order("name"),
    db.from("lf_matters").select("client_id,status"),
    db.from("lf_trust_transactions").select("client_id,direction,amount"),
  ]);

  const matterCount = new Map<string, number>();
  for (const m of matters ?? []) {
    if (m.status === "active" || m.status === "open") {
      matterCount.set(m.client_id, (matterCount.get(m.client_id) ?? 0) + 1);
    }
  }

  const trustBalance = new Map<string, number>();
  for (const t of trust ?? []) {
    const delta = t.direction === "in" ? Number(t.amount) : -Number(t.amount);
    trustBalance.set(t.client_id, (trustBalance.get(t.client_id) ?? 0) + delta);
  }

  let rows = raw ?? [];
  if (sp.status) rows = rows.filter((c) => c.status === sp.status);
  if (sp.type) rows = rows.filter((c) => c.type === sp.type);
  if (sp.q) {
    const n = sp.q.toLowerCase();
    rows = rows.filter((c) =>
      [c.name, c.client_no, c.email, c.phone, c.kra_pin, c.contact_person]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(n))
    );
  }

  return (
    <>
      <PageHeader title="Clients" subtitle={`${rows.length} client record${rows.length === 1 ? "" : "s"}`}>
        {can(user.role, "clients.edit") && (
          <ModalForm trigger="Add client" title="New client" wide
            description="A client number is generated automatically."
            action={createClient} submitLabel="Create client">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField name="type" label="Client type" defaultValue="individual"
                options={[["individual", "Individual"], ["corporate", "Corporate"]]} />
              <TextField name="name" label="Name" required placeholder="e.g. Wanjiku Kamau / Acme Ltd" />
              <TextField name="contact_person" label="Contact person" placeholder="For corporate clients" />
              <TextField name="email" label="Email" type="email" />
              <TextField name="phone" label="Phone" placeholder="+254 7xx xxx xxx" />
              <TextField name="kra_pin" label="KRA PIN" placeholder="A00xxxxxxxZ" />
              <TextField name="id_number" label="ID / Reg. number" />
              <TextField name="industry" label="Industry" />
              <TextField name="city" label="Town / City" defaultValue="Nairobi" />
              <TextField name="county" label="County" defaultValue="Nairobi" />
              <SelectField name="source" label="How did they find us?" defaultValue="referral"
                options={[["referral", "Referral"], ["website", "Website"], ["walk_in", "Walk-in"],
                  ["phone", "Telephone"], ["repeat", "Repeat client"]]} />
            </div>
            <TextArea name="address" label="Postal / physical address" rows={2} />
          </ModalForm>
        )}
      </PageHeader>

      <Toolbar
        searchPlaceholder="Search by name, client number, phone or KRA PIN…"
        filters={[
          { name: "status", label: "Status", options: [["active", "Active"], ["prospect", "Prospect"], ["dormant", "Dormant"], ["closed", "Closed"]] },
          { name: "type", label: "Type", options: [["individual", "Individual"], ["corporate", "Corporate"]] },
        ]}
      />

      <Panel>
        {rows.length === 0 ? (
          <Empty title="No clients match those filters" />
        ) : (
          <div className="scroll-x">
            <table className="data">
              <thead>
                <tr>
                  <th>Client no.</th><th>Name</th><th>Contact</th><th>KRA PIN</th>
                  <th className="!text-center">Active matters</th>
                  <th className="!text-right">Client account</th>
                  <th>Status</th><th>Since</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const bal = trustBalance.get(c.id) ?? 0;
                  return (
                    <tr key={c.id}>
                      <td className="whitespace-nowrap font-mono text-xs text-ink-500">{c.client_no}</td>
                      <td className="min-w-[13rem]">
                        <Link href={`/app/clients/${c.id}`} className="flex items-center gap-2 font-semibold text-ink-900 hover:text-brass-600">
                          {c.type === "corporate"
                            ? <Building2 className="h-3.5 w-3.5 shrink-0 text-ink-300" />
                            : <User className="h-3.5 w-3.5 shrink-0 text-ink-300" />}
                          {c.name}
                        </Link>
                        {c.contact_person && <p className="ml-5.5 text-xs text-ink-400">{c.contact_person}</p>}
                      </td>
                      <td className="whitespace-nowrap text-xs text-ink-500">
                        {c.phone && <p>{c.phone}</p>}
                        {c.email && <p className="text-ink-400">{c.email}</p>}
                      </td>
                      <td className="whitespace-nowrap font-mono text-xs text-ink-500">{c.kra_pin ?? "—"}</td>
                      <td className="text-center tabular-nums text-ink-700">{matterCount.get(c.id) ?? 0}</td>
                      <td className={`whitespace-nowrap text-right tabular-nums ${bal > 0 ? "text-emerald-700" : "text-ink-400"}`}>
                        {bal > 0 ? kes(bal, { compact: true }) : "—"}
                      </td>
                      <td><Badge value={c.status} /></td>
                      <td className="whitespace-nowrap text-xs text-ink-400">{fdate(c.created_at)}</td>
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
