import Link from "next/link";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/types";
import { fdate, kes, titleCase } from "@/lib/format";
import { Avatar, Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { Toolbar } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

type MatterRow = {
  id: string;
  file_ref: string;
  title: string;
  status: string;
  stage: string | null;
  priority: string;
  case_number: string | null;
  court_name: string | null;
  opened_on: string | null;
  estimated_value: number | null;
  lf_clients: { id: string; name: string } | null;
  lf_practice_areas: { name: string } | null;
  lf_users: { full_name: string; colour: string | null } | null;
};

export default async function MattersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; area?: string; mine?: string }>;
}) {
  const user = await requirePermission("matters.view");
  const sp = await searchParams;

  const [{ data: raw }, { data: areas }] = await Promise.all([
    db.from("lf_matters")
      .select(
        "id,file_ref,title,status,stage,priority,case_number,court_name,opened_on,estimated_value,practice_area_id,responsible_advocate,lf_clients(id,name),lf_practice_areas(name),lf_users!lf_matters_responsible_advocate_fkey(full_name,colour)"
      )
      .order("opened_on", { ascending: false }),
    db.from("lf_practice_areas").select("id,name,slug").order("sort_order"),
  ]);

  let rows = (raw ?? []) as unknown as (MatterRow & {
    practice_area_id: string | null;
    responsible_advocate: string | null;
  })[];

  if (sp.status) rows = rows.filter((m) => m.status === sp.status);
  if (sp.area) rows = rows.filter((m) => m.practice_area_id === sp.area);
  if (sp.mine === "1") rows = rows.filter((m) => m.responsible_advocate === user.id);
  if (sp.q) {
    const needle = sp.q.toLowerCase();
    rows = rows.filter((m) =>
      [m.file_ref, m.title, m.case_number, m.lf_clients?.name, m.court_name]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(needle))
    );
  }

  const totalValue = rows.reduce((s, m) => s + Number(m.estimated_value ?? 0), 0);

  return (
    <>
      <PageHeader
        title="Matters"
        subtitle={`${rows.length} matter${rows.length === 1 ? "" : "s"} · combined value ${kes(totalValue, { compact: true })}`}
      >
        <Link
          href={sp.mine === "1" ? "/app/matters" : "/app/matters?mine=1"}
          className={sp.mine === "1" ? "btn btn-brass" : "btn btn-ghost"}
        >
          {sp.mine === "1" ? "Showing my matters" : "My matters"}
        </Link>
        {can(user.role, "matters.edit") && (
          <Link href="/app/matters/new" className="btn btn-primary">Open a matter</Link>
        )}
      </PageHeader>

      <Toolbar
        searchPlaceholder="Search by file ref, title, client or case number…"
        filters={[
          {
            name: "status",
            label: "Status",
            options: [
              ["active", "Active"], ["on_hold", "On hold"],
              ["closed", "Closed"], ["archived", "Archived"],
            ],
          },
          {
            name: "area",
            label: "Practice area",
            options: (areas ?? []).map((a) => [a.id, a.name] as [string, string]),
          },
        ]}
      />

      <Panel>
        {rows.length === 0 ? (
          <Empty title="No matters match those filters" hint="Try clearing the search or filters." />
        ) : (
          <div className="scroll-x">
            <table className="data">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Matter</th>
                  <th>Client</th>
                  <th>Practice area</th>
                  <th>Advocate</th>
                  <th>Status</th>
                  <th className="!text-right">Value</th>
                  <th>Opened</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap font-mono text-xs text-ink-500">{m.file_ref}</td>
                    <td className="min-w-[16rem]">
                      <Link href={`/app/matters/${m.id}`} className="font-semibold text-ink-900 hover:text-brass-600">
                        {m.title}
                      </Link>
                      {m.case_number && (
                        <p className="mt-0.5 text-xs text-ink-400">{m.case_number}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      {m.lf_clients ? (
                        <Link href={`/app/clients/${m.lf_clients.id}`} className="text-ink-700 hover:text-brass-600">
                          {m.lf_clients.name}
                        </Link>
                      ) : "—"}
                    </td>
                    <td className="whitespace-nowrap text-ink-600">{m.lf_practice_areas?.name ?? "—"}</td>
                    <td>
                      {m.lf_users ? (
                        <span className="flex items-center gap-2 whitespace-nowrap">
                          <Avatar name={m.lf_users.full_name} colour={m.lf_users.colour} size={26} />
                          <span className="text-xs text-ink-600">{m.lf_users.full_name}</span>
                        </span>
                      ) : "—"}
                    </td>
                    <td>
                      <div className="flex flex-col items-start gap-1">
                        <Badge value={m.status} />
                        <span className="text-[.68rem] text-ink-400">{titleCase(m.stage)}</span>
                      </div>
                    </td>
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
    </>
  );
}
