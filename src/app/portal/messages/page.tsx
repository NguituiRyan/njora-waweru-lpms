import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { db } from "@/lib/supabase";
import { requireClient } from "@/lib/auth";
import { fdatetime } from "@/lib/format";
import { sendMessage } from "@/lib/actions";
import { Avatar, Empty, PageHeader, Panel } from "@/components/ui";
import { ActionForm, SelectField, TextArea } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

export default async function PortalMessages() {
  const user = await requireClient();
  if (!user.client_id) redirect("/login");

  const [{ data: messages }, { data: matters }] = await Promise.all([
    db.from("lf_messages")
      .select("id,body,from_client,created_at,matter_id,lf_users(full_name,colour,title),lf_matters(file_ref,title)")
      .eq("client_id", user.client_id)
      .order("created_at", { ascending: true }),
    db.from("lf_matters").select("id,file_ref,title").eq("client_id", user.client_id).order("opened_on", { ascending: false }),
  ]);

  const rows = messages ?? [];
  const matterOptions = (matters ?? []).map((m) => [m.id, `${m.file_ref} — ${m.title}`] as [string, string]);

  return (
    <>
      <PageHeader title="Messages" subtitle="Secure correspondence with your advocate" />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Conversation">
          <div className="flex max-h-[30rem] flex-col gap-4 overflow-y-auto px-5 py-5">
            {rows.length === 0 ? (
              <Empty title="No messages yet" hint="Send us a message and an advocate will reply." />
            ) : (
              rows.map((m) => {
                const from = m.lf_users as unknown as { full_name: string; colour: string; title: string } | null;
                const matter = m.lf_matters as unknown as { file_ref: string } | null;
                return (
                  <div key={m.id} className={`flex gap-3 ${m.from_client ? "flex-row-reverse" : ""}`}>
                    <Avatar
                      name={m.from_client ? user.full_name : (from?.full_name ?? "The firm")}
                      colour={m.from_client ? "#7b98b1" : (from?.colour ?? "#b08d57")}
                      size={30}
                    />
                    <div className={`max-w-[80%] ${m.from_client ? "text-right" : ""}`}>
                      <div className={`inline-block rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        m.from_client ? "rounded-tr-sm bg-ink-900 text-white" : "rounded-tl-sm bg-ink-50 text-ink-800"
                      }`}>
                        {m.body}
                      </div>
                      <p className="mt-1 text-[.65rem] text-ink-400">
                        {m.from_client ? "You" : `${from?.full_name ?? "The firm"}${from?.title ? `, ${from.title}` : ""}`}
                        {" · "}{fdatetime(m.created_at)}
                        {matter ? ` · ${matter.file_ref}` : ""}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel title="Send a message">
            <div className="px-5 py-5">
              <ActionForm action={sendMessage} submitLabel="Send message">
                {matterOptions.length > 0 && (
                  <SelectField name="matter_id" label="About which matter?" options={matterOptions}
                    placeholder="General enquiry" />
                )}
                <TextArea name="body" label="Message" rows={5} required
                  placeholder="Write your message to the firm…" />
              </ActionForm>
            </div>
          </Panel>

          <div className="card flex gap-3.5 bg-parchment-2 p-5">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brass-600" strokeWidth={1.7} />
            <p className="text-xs leading-relaxed text-ink-600">
              Messages sent here are confidential and covered by advocate–client privilege. For
              anything urgent, please telephone the chambers on{" "}
              <a href="tel:+254722368855" className="font-semibold text-brass-600">+254 722 368 855</a>.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
