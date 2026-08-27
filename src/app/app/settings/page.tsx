import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { saveSettings } from "@/lib/actions";
import { relative, titleCase } from "@/lib/format";
import { Empty, PageHeader, Panel } from "@/components/ui";
import { ActionForm, TextArea, TextField } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requirePermission("settings.manage");

  const [{ data: s }, { data: areas }, { data: activity }] = await Promise.all([
    db.from("lf_settings").select("*").eq("id", 1).maybeSingle(),
    db.from("lf_practice_areas").select("id,name,slug,is_active").order("sort_order"),
    db.from("lf_activity").select("id,actor_name,action,entity_type,entity_label,created_at").order("created_at", { ascending: false }).limit(30),
  ]);

  return (
    <>
      <PageHeader title="Settings" subtitle="Firm profile, billing defaults and the audit trail" />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <Panel title="Firm profile">
            <div className="px-5 py-6 sm:px-7">
              <ActionForm action={saveSettings} submitLabel="Save settings">
                <TextField name="firm_name" label="Firm name" defaultValue={s?.firm_name ?? ""} required />
                <TextField name="tagline" label="Tagline" defaultValue={s?.tagline ?? ""} />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField name="email" label="Email" type="email" defaultValue={s?.email ?? ""} />
                  <TextField name="phone" label="Telephone" defaultValue={s?.phone ?? ""} />
                  <TextField name="alt_phone" label="Alternative telephone" defaultValue={s?.alt_phone ?? ""} />
                  <TextField name="vat_rate" label="VAT rate (%)" type="number" step="0.5" defaultValue={s?.vat_rate ?? 16} />
                </div>
                <TextArea name="address" label="Chambers address" rows={2} defaultValue={s?.address ?? ""} />

                <div className="border-t border-ink-100 pt-4">
                  <p className="label !mb-3">Billing defaults</p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <TextField name="default_hourly_rate" label="Default hourly rate (KES)" type="number" step="500"
                      defaultValue={s?.default_hourly_rate ?? 15000} />
                    <TextField name="mpesa_paybill" label="M-Pesa paybill" defaultValue={s?.mpesa_paybill ?? ""} />
                    <TextField name="bank_name" label="Bank" defaultValue={s?.bank_name ?? ""} />
                    <TextField name="bank_account" label="Client account" defaultValue={s?.bank_account ?? ""} />
                  </div>
                </div>
              </ActionForm>
            </div>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Practice areas"
            action={<span className="text-xs text-ink-400">{(areas ?? []).length} areas</span>}>
            <ul className="divide-y divide-ink-50">
              {(areas ?? []).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink-900">{a.name}</p>
                    <p className="font-mono text-[.65rem] text-ink-400">/{a.slug}</p>
                  </div>
                  <span className={`badge ${a.is_active ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-ink-200 bg-ink-50 text-ink-400"}`}>
                    {a.is_active ? "Active" : "Inactive"}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Audit trail">
            {(activity ?? []).length === 0 ? <Empty title="No activity recorded" /> : (
              <ul className="max-h-[28rem] divide-y divide-ink-50 overflow-y-auto">
                {(activity ?? []).map((a) => (
                  <li key={a.id} className="px-5 py-3">
                    <p className="text-sm leading-snug text-ink-700">
                      <span className="font-semibold text-ink-900">{a.actor_name ?? "System"}</span> {a.action}
                      {a.entity_label ? <span className="text-ink-500"> — {a.entity_label}</span> : null}
                    </p>
                    <p className="mt-0.5 text-[.68rem] text-ink-300">
                      {titleCase(a.entity_type)} · {relative(a.created_at)}
                    </p>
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
