import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { db } from "@/lib/supabase";
import { requireClient } from "@/lib/auth";
import { fdate, titleCase } from "@/lib/format";
import { Avatar, Badge, Empty, PageHeader, Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PortalMatters() {
  const user = await requireClient();
  if (!user.client_id) redirect("/login");

  const { data: matters } = await db
    .from("lf_matters")
    .select("id,file_ref,title,description,status,stage,case_number,court_name,opened_on,lf_practice_areas(name),lf_users!lf_matters_responsible_advocate_fkey(full_name,colour,title)")
    .eq("client_id", user.client_id)
    .order("opened_on", { ascending: false });

  const ms = matters ?? [];

  return (
    <>
      <PageHeader title="My matters" subtitle="Everything we are handling for you" />

      {ms.length === 0 ? (
        <Panel><Empty title="No matters on file" hint="Once we open a file for you it will appear here." /></Panel>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {ms.map((m) => {
            const adv = m.lf_users as unknown as { full_name: string; colour: string; title: string } | null;
            const area = m.lf_practice_areas as unknown as { name: string } | null;
            return (
              <Link key={m.id} href={`/portal/matters/${m.id}`}
                className="group card flex flex-col p-6 transition-all hover:-translate-y-0.5 hover:border-brass-300">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-mono text-xs text-ink-400">{m.file_ref}</span>
                  <Badge value={m.status} />
                </div>
                <h2 className="mt-2 font-display text-lg font-semibold leading-snug text-ink-900">{m.title}</h2>
                {area && (
                  <span className="badge mt-2.5 w-fit border-brass-300 bg-brass-100 text-brass-700">{area.name}</span>
                )}
                {m.description && (
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-500">
                    {m.description.length > 140 ? m.description.slice(0, 140) + "…" : m.description}
                  </p>
                )}
                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-100 pt-4 text-xs">
                  <div><dt className="text-ink-400">Stage</dt><dd className="mt-0.5 font-medium text-ink-800">{titleCase(m.stage)}</dd></div>
                  <div><dt className="text-ink-400">Opened</dt><dd className="mt-0.5 font-medium text-ink-800">{fdate(m.opened_on)}</dd></div>
                  {m.case_number && (
                    <div className="col-span-2"><dt className="text-ink-400">Case number</dt>
                      <dd className="mt-0.5 font-medium text-ink-800">{m.case_number}</dd></div>
                  )}
                </dl>
                {adv && (
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-ink-100 pt-4">
                    <span className="flex items-center gap-2.5">
                      <Avatar name={adv.full_name} colour={adv.colour} size={30} />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-ink-800">{adv.full_name}</span>
                        <span className="block truncate text-[.68rem] text-ink-400">{adv.title}</span>
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-ink-300 transition-transform group-hover:translate-x-1" />
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
