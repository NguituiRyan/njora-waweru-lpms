import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { fdatetime, relative } from "@/lib/format";
import { sendMessage } from "@/lib/actions";
import { Avatar, Empty, PageHeader, Panel } from "@/components/ui";
import { ActionForm, TextArea } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

type Msg = {
  id: string; body: string; from_client: boolean; created_at: string;
  client_id: string; matter_id: string | null;
  lf_clients: { id: string; name: string } | null;
  lf_users: { full_name: string; colour: string | null } | null;
  lf_matters: { file_ref: string } | null;
};

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string }>;
}) {
  await requirePermission("clients.view");
  const sp = await searchParams;

  const { data: raw } = await db
    .from("lf_messages")
    .select("id,body,from_client,created_at,client_id,matter_id,lf_clients(id,name),lf_users(full_name,colour),lf_matters(file_ref)")
    .order("created_at", { ascending: true });

  const all = (raw ?? []) as unknown as Msg[];

  // one thread per client
  const threads = new Map<string, { name: string; messages: Msg[] }>();
  for (const m of all) {
    const cur = threads.get(m.client_id) ?? { name: m.lf_clients?.name ?? "Client", messages: [] };
    cur.messages.push(m);
    threads.set(m.client_id, cur);
  }

  const list = [...threads.entries()].sort(
    (a, b) =>
      +new Date(b[1].messages.at(-1)!.created_at) - +new Date(a[1].messages.at(-1)!.created_at)
  );

  const activeId = sp.client ?? list[0]?.[0];
  const active = activeId ? threads.get(activeId) : undefined;

  return (
    <>
      <PageHeader title="Messages" subtitle="Secure correspondence with clients through the portal" />

      {list.length === 0 ? (
        <Panel>
          <Empty title="No client messages yet"
            hint="Messages sent by clients in the portal will appear here." />
        </Panel>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[20rem_1fr]">
          <Panel title="Conversations">
            <ul className="max-h-[32rem] divide-y divide-ink-50 overflow-y-auto">
              {list.map(([id, t]) => {
                const last = t.messages.at(-1)!;
                return (
                  <li key={id}>
                    <Link
                      href={`/app/messages?client=${id}`}
                      className={`block px-5 py-3.5 transition-colors hover:bg-ink-50 ${
                        id === activeId ? "border-l-2 border-brass-500 bg-brass-100/40" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-ink-900">{t.name}</p>
                        <span className="shrink-0 text-[.65rem] text-ink-400">{relative(last.created_at)}</span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-ink-500">
                        {last.from_client ? "" : "You: "}{last.body}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel
            title={active?.name ?? "Conversation"}
            action={
              activeId ? (
                <Link href={`/app/clients/${activeId}`} className="text-xs font-semibold text-brass-600 hover:underline">
                  View client
                </Link>
              ) : null
            }
          >
            <div className="flex max-h-[26rem] flex-col gap-4 overflow-y-auto px-5 py-5">
              {(active?.messages ?? []).map((m) => (
                <div key={m.id} className={`flex gap-3 ${m.from_client ? "" : "flex-row-reverse"}`}>
                  <Avatar
                    name={m.from_client ? (m.lf_clients?.name ?? "Client") : (m.lf_users?.full_name ?? "Firm")}
                    colour={m.from_client ? "#7b98b1" : (m.lf_users?.colour ?? "#b08d57")}
                    size={30}
                  />
                  <div className={`max-w-[80%] ${m.from_client ? "" : "text-right"}`}>
                    <div
                      className={`inline-block rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        m.from_client
                          ? "rounded-tl-sm bg-ink-50 text-ink-800"
                          : "rounded-tr-sm bg-ink-900 text-white"
                      }`}
                    >
                      {m.body}
                    </div>
                    <p className="mt-1 text-[.65rem] text-ink-400">
                      {m.from_client ? m.lf_clients?.name : m.lf_users?.full_name} · {fdatetime(m.created_at)}
                      {m.lf_matters ? ` · ${m.lf_matters.file_ref}` : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {activeId && (
              <div className="border-t border-ink-100 px-5 py-4">
                <ActionForm action={sendMessage} submitLabel="Send reply">
                  <input type="hidden" name="client_id" value={activeId} />
                  <TextArea name="body" label="Reply" rows={3} required
                    placeholder="Write a reply to the client…" />
                </ActionForm>
              </div>
            )}
          </Panel>
        </div>
      )}

      <p className="mt-6 flex items-center justify-center gap-2 text-xs text-ink-300">
        <MessageSquare className="h-3.5 w-3.5" />
        Messages are visible to the client in their portal.
      </p>
    </>
  );
}
