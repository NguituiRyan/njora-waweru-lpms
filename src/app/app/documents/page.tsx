import Link from "next/link";
import { FileText, Lock, Share2 } from "lucide-react";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { fdate, titleCase } from "@/lib/format";
import { Badge, Empty, PageHeader, Panel, Stat } from "@/components/ui";
import { Toolbar } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

function fileSize(bytes: number) {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string; visibility?: string }>;
}) {
  await requirePermission("documents.view");
  const sp = await searchParams;

  const { data: raw } = await db
    .from("lf_documents")
    .select("id,name,doc_type,file_name,file_size,mime_type,version,is_confidential,client_visible,tags,created_at,matter_id,client_id,lf_matters(file_ref,title),lf_clients(id,name),lf_users(full_name,colour)")
    .order("created_at", { ascending: false });

  type Doc = {
    id: string; name: string; doc_type: string; file_name: string | null; file_size: number;
    version: number; is_confidential: boolean; client_visible: boolean; tags: string[] | null;
    created_at: string; matter_id: string | null;
    lf_matters: { file_ref: string; title: string } | null;
    lf_clients: { id: string; name: string } | null;
    lf_users: { full_name: string } | null;
  };

  const all = (raw ?? []) as unknown as Doc[];
  let rows = all;
  if (sp.type) rows = rows.filter((d) => d.doc_type === sp.type);
  if (sp.visibility === "shared") rows = rows.filter((d) => d.client_visible);
  if (sp.visibility === "confidential") rows = rows.filter((d) => d.is_confidential);
  if (sp.q) {
    const n = sp.q.toLowerCase();
    rows = rows.filter((d) =>
      [d.name, d.file_name, d.lf_matters?.file_ref, d.lf_clients?.name, ...(d.tags ?? [])]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(n))
    );
  }

  const types = [...new Set(all.map((d) => d.doc_type))];

  return (
    <>
      <PageHeader title="Documents" subtitle="The firm's document register, indexed by matter" />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Documents on file" value={String(all.length)} tone="ink" />
        <Stat label="Shared with clients" value={String(all.filter((d) => d.client_visible).length)} tone="green" />
        <Stat label="Marked confidential" value={String(all.filter((d) => d.is_confidential).length)} tone="brass" />
      </div>

      <Toolbar
        searchPlaceholder="Search documents, matters or tags…"
        filters={[
          { name: "type", label: "Type", options: types.map((t) => [t, titleCase(t)] as [string, string]) },
          { name: "visibility", label: "Visibility", options: [["shared", "Shared with client"], ["confidential", "Confidential"]] },
        ]}
      />

      <Panel>
        {rows.length === 0 ? (
          <Empty title="No documents match those filters"
            hint="Documents filed against a matter appear here with their version history." />
        ) : (
          <div className="scroll-x">
            <table className="data">
              <thead>
                <tr><th>Document</th><th>Type</th><th>Matter</th><th>Client</th>
                  <th>Filed by</th><th className="!text-right">Size</th><th>Visibility</th><th>Filed</th></tr>
              </thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.id}>
                    <td className="min-w-[16rem]">
                      <span className="flex items-start gap-2.5">
                        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-brass-500" strokeWidth={1.8} />
                        <span className="min-w-0">
                          <span className="block font-medium text-ink-900">{d.name}</span>
                          <span className="block truncate text-[.7rem] text-ink-400">
                            {d.file_name} · v{d.version}
                          </span>
                          {d.tags && d.tags.length > 0 && (
                            <span className="mt-1 flex flex-wrap gap-1">
                              {d.tags.slice(0, 3).map((t) => (
                                <span key={t} className="badge border-ink-200 bg-ink-50 text-ink-500">{t}</span>
                              ))}
                            </span>
                          )}
                        </span>
                      </span>
                    </td>
                    <td className="whitespace-nowrap"><Badge value={d.doc_type} tone="brass" /></td>
                    <td className="whitespace-nowrap">
                      {d.lf_matters ? (
                        <Link href={`/app/matters/${d.matter_id}`} className="font-mono text-xs text-ink-600 hover:text-brass-600">
                          {d.lf_matters.file_ref}
                        </Link>
                      ) : "—"}
                    </td>
                    <td className="whitespace-nowrap text-xs text-ink-600">
                      {d.lf_clients ? (
                        <Link href={`/app/clients/${d.lf_clients.id}`} className="hover:text-brass-600">
                          {d.lf_clients.name}
                        </Link>
                      ) : "—"}
                    </td>
                    <td className="whitespace-nowrap text-xs text-ink-500">{d.lf_users?.full_name ?? "—"}</td>
                    <td className="whitespace-nowrap text-right text-xs text-ink-500">{fileSize(d.file_size)}</td>
                    <td>
                      <span className="flex items-center gap-1.5">
                        {d.client_visible && (
                          <span className="badge border-emerald-200 bg-emerald-50 text-emerald-700">
                            <Share2 className="h-3 w-3" /> Shared
                          </span>
                        )}
                        {d.is_confidential && (
                          <span className="badge border-rose-200 bg-rose-50 text-rose-700">
                            <Lock className="h-3 w-3" /> Confidential
                          </span>
                        )}
                        {!d.client_visible && !d.is_confidential && (
                          <span className="text-xs text-ink-300">Internal</span>
                        )}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-xs text-ink-400">{fdate(d.created_at)}</td>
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
