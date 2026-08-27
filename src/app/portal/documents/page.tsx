import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText, ShieldCheck } from "lucide-react";
import { db } from "@/lib/supabase";
import { requireClient } from "@/lib/auth";
import { fdate, titleCase } from "@/lib/format";
import { Badge, Empty, PageHeader, Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

function fileSize(bytes: number) {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function PortalDocuments() {
  const user = await requireClient();
  if (!user.client_id) redirect("/login");

  const { data: matters } = await db
    .from("lf_matters").select("id").eq("client_id", user.client_id);
  const matterIds = (matters ?? []).map((m) => m.id);

  const { data: docs } = await db
    .from("lf_documents")
    .select("id,name,doc_type,file_name,file_size,version,created_at,matter_id,lf_matters(file_ref,title)")
    .eq("client_visible", true)
    .or(
      matterIds.length
        ? `client_id.eq.${user.client_id},matter_id.in.(${matterIds.join(",")})`
        : `client_id.eq.${user.client_id}`
    )
    .order("created_at", { ascending: false });

  const rows = docs ?? [];

  return (
    <>
      <PageHeader title="Documents" subtitle="Documents we have shared with you on your matters" />

      <Panel>
        {rows.length === 0 ? (
          <Empty title="No documents shared yet"
            hint="When we share a document on one of your matters it will appear here." />
        ) : (
          <div className="scroll-x">
            <table className="data">
              <thead>
                <tr><th>Document</th><th>Type</th><th>Matter</th>
                  <th className="!text-right">Size</th><th>Shared</th></tr>
              </thead>
              <tbody>
                {rows.map((d) => {
                  const m = d.lf_matters as unknown as { file_ref: string; title: string } | null;
                  return (
                    <tr key={d.id}>
                      <td className="min-w-[16rem]">
                        <span className="flex items-start gap-2.5">
                          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-brass-500" strokeWidth={1.8} />
                          <span className="min-w-0">
                            <span className="block font-medium text-ink-900">{d.name}</span>
                            <span className="block truncate text-[.7rem] text-ink-400">
                              {d.file_name} · version {d.version}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="whitespace-nowrap"><Badge value={d.doc_type} tone="brass" /></td>
                      <td className="max-w-[14rem] truncate text-xs">
                        {m ? (
                          <Link href={`/portal/matters/${d.matter_id}`} className="text-ink-600 hover:text-brass-600">
                            {m.title}
                          </Link>
                        ) : "—"}
                      </td>
                      <td className="whitespace-nowrap text-right text-xs text-ink-500">{fileSize(d.file_size)}</td>
                      <td className="whitespace-nowrap text-xs text-ink-400">{fdate(d.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="mt-5 flex items-center justify-center gap-2 text-xs text-ink-400">
        <ShieldCheck className="h-3.5 w-3.5 text-brass-500" />
        Only documents an advocate has expressly shared with you are visible here. Everything else on
        your file remains privileged and internal.
      </p>
    </>
  );
}
