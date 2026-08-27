import { Mail, Phone, UserPlus } from "lucide-react";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/types";
import { relative, titleCase } from "@/lib/format";
import { convertLead, updateLead } from "@/lib/actions";
import { Badge, Empty, PageHeader, Panel, Stat } from "@/components/ui";
import { Toolbar } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

const PIPELINE = ["new", "contacted", "consultation_booked", "converted", "lost"];

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const user = await requirePermission("leads.view");
  const sp = await searchParams;

  const { data: raw } = await db
    .from("lf_leads")
    .select("id,name,email,phone,subject,message,source,status,created_at,notes,lf_practice_areas(name),lf_users(full_name,colour)")
    .order("created_at", { ascending: false });

  type Lead = {
    id: string; name: string; email: string | null; phone: string | null;
    subject: string | null; message: string | null; source: string; status: string;
    created_at: string; notes: string | null;
    lf_practice_areas: { name: string } | null;
    lf_users: { full_name: string; colour: string | null } | null;
  };

  const all = (raw ?? []) as unknown as Lead[];
  let rows = all;
  if (sp.status) rows = rows.filter((l) => l.status === sp.status);
  if (sp.q) {
    const n = sp.q.toLowerCase();
    rows = rows.filter((l) =>
      [l.name, l.email, l.phone, l.subject, l.message]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(n))
    );
  }

  const counts = Object.fromEntries(PIPELINE.map((s) => [s, all.filter((l) => l.status === s).length]));
  const conversion = all.length > 0 ? Math.round((counts.converted / all.length) * 100) : 0;

  return (
    <>
      <PageHeader
        title="Enquiries"
        subtitle="New business from the website, referrals and walk-ins"
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total enquiries" value={String(all.length)} tone="ink" />
        <Stat label="Awaiting first contact" value={String(counts.new)} tone={counts.new ? "amber" : "green"} />
        <Stat label="Consultations booked" value={String(counts.consultation_booked)} tone="brass" />
        <Stat label="Conversion rate" value={`${conversion}%`}
          hint={`${counts.converted} became clients`} tone="green" />
      </div>

      <Toolbar
        searchPlaceholder="Search enquiries…"
        filters={[{
          name: "status", label: "Status",
          options: PIPELINE.map((s) => [s, titleCase(s)] as [string, string]),
        }]}
      />

      {rows.length === 0 ? (
        <Panel><Empty title="No enquiries match those filters"
          hint="Enquiries submitted on the public website land here automatically." /></Panel>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((l) => (
            <article key={l.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-display text-base font-semibold text-ink-900">{l.name}</h2>
                  <p className="mt-0.5 text-xs text-ink-400">
                    {titleCase(l.source)} · {relative(l.created_at)}
                  </p>
                </div>
                <Badge value={l.status} />
              </div>

              {l.lf_practice_areas && (
                <span className="badge mt-3 w-fit border-brass-300 bg-brass-100 text-brass-700">
                  {l.lf_practice_areas.name}
                </span>
              )}

              {l.subject && <p className="mt-3 text-sm font-medium text-ink-800">{l.subject}</p>}
              {l.message && (
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-500">
                  {l.message.length > 190 ? l.message.slice(0, 190) + "…" : l.message}
                </p>
              )}

              <div className="mt-4 space-y-1.5 border-t border-ink-100 pt-3 text-xs">
                {l.phone && (
                  <a href={`tel:${l.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 text-ink-600 hover:text-brass-600">
                    <Phone className="h-3.5 w-3.5 text-brass-500" /> {l.phone}
                  </a>
                )}
                {l.email && (
                  <a href={`mailto:${l.email}`} className="flex items-center gap-2 break-all text-ink-600 hover:text-brass-600">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-brass-500" /> {l.email}
                  </a>
                )}
              </div>

              {l.status !== "converted" && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <form action={updateLead} className="flex flex-wrap gap-1.5">
                    <input type="hidden" name="lead_id" value={l.id} />
                    {l.status === "new" && (
                      <button name="status" value="contacted" className="btn btn-ghost !px-2.5 !py-1.5 text-[.7rem]">
                        Mark contacted
                      </button>
                    )}
                    {["new", "contacted"].includes(l.status) && (
                      <button name="status" value="consultation_booked" className="btn btn-ghost !px-2.5 !py-1.5 text-[.7rem]">
                        Book consultation
                      </button>
                    )}
                    {l.status !== "lost" && (
                      <button name="status" value="lost" className="btn btn-ghost !px-2.5 !py-1.5 text-[.7rem]">
                        Lost
                      </button>
                    )}
                  </form>

                  {can(user.role, "clients.edit") && (
                    <form action={convertLead}>
                      <input type="hidden" name="lead_id" value={l.id} />
                      <button className="btn btn-brass !px-2.5 !py-1.5 text-[.7rem]">
                        <UserPlus className="h-3.5 w-3.5" /> Convert to client
                      </button>
                    </form>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
