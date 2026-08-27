import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { createMatter } from "@/lib/actions";
import { PageHeader, Panel } from "@/components/ui";
import { ActionForm, SelectField, TextArea, TextField } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

export default async function NewMatterPage() {
  const user = await requirePermission("matters.edit");

  const [{ data: clients }, { data: areas }, { data: staff }] = await Promise.all([
    db.from("lf_clients").select("id,name,client_no").order("name"),
    db.from("lf_practice_areas").select("id,name").order("sort_order"),
    db.from("lf_users").select("id,full_name,role").neq("role", "client").eq("is_active", true).order("sort_order"),
  ]);

  const clientOptions = (clients ?? []).map((c) => [c.id, `${c.name} (${c.client_no})`] as [string, string]);
  const areaOptions = (areas ?? []).map((a) => [a.id, a.name] as [string, string]);
  const staffOptions = (staff ?? []).map((s) => [s.id, s.full_name] as [string, string]);
  const partnerOptions = (staff ?? [])
    .filter((s) => s.role === "managing_partner" || s.role === "partner")
    .map((s) => [s.id, s.full_name] as [string, string]);

  return (
    <>
      <Link href="/app/matters" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-brass-600">
        <ArrowLeft className="h-3.5 w-3.5" /> All matters
      </Link>

      <PageHeader
        title="Open a matter"
        subtitle="A file reference is generated automatically from the practice area and year."
      />

      <div className="max-w-3xl">
        <Panel>
          <div className="px-5 py-6 sm:px-7">
            <ActionForm action={createMatter} submitLabel="Open matter">
              <TextField name="title" label="Matter title" required
                placeholder="e.g. Purchase of L.R. No. 209/12345, Kilimani" />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectField name="client_id" label="Client" options={clientOptions} required placeholder="Select a client…" />
                <SelectField name="practice_area_id" label="Practice area" options={areaOptions} required placeholder="Select an area…" />
              </div>

              <TextArea name="description" label="Instructions" rows={3}
                placeholder="A short summary of what the client has instructed us to do." />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <TextField name="matter_type" label="Matter type" placeholder="e.g. Conveyance" />
                <SelectField name="stage" label="Stage" defaultValue="intake"
                  options={[["intake", "Intake"], ["investigation", "Investigation"], ["drafting", "Drafting"],
                    ["filed", "Filed"], ["hearing", "Hearing"], ["negotiation", "Negotiation"],
                    ["completion", "Completion"], ["closing", "Closing"]]} />
                <SelectField name="priority" label="Priority" defaultValue="medium"
                  options={[["low", "Low"], ["medium", "Medium"], ["high", "High"], ["urgent", "Urgent"]]} />
              </div>

              <div className="border-t border-ink-100 pt-4">
                <p className="label !mb-3">Litigation details (if applicable)</p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField name="court_name" label="Court" placeholder="e.g. High Court at Nairobi (Milimani)" />
                  <TextField name="case_number" label="Case number" placeholder="e.g. HCCC E250 of 2026" />
                  <TextField name="opposing_party" label="Opposing party" />
                  <TextField name="opposing_counsel" label="Opposing counsel" />
                </div>
              </div>

              <div className="border-t border-ink-100 pt-4">
                <p className="label !mb-3">Conduct &amp; billing</p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <SelectField name="responsible_advocate" label="Responsible advocate"
                    options={staffOptions} defaultValue={user.id} />
                  <SelectField name="supervising_partner" label="Supervising partner"
                    options={partnerOptions} placeholder="Select…" />
                  <SelectField name="billing_type" label="Billing basis" defaultValue="hourly"
                    options={[["hourly", "Hourly"], ["fixed", "Fixed fee"],
                      ["retainer", "Retainer"], ["contingency", "Contingency"]]} />
                  <TextField name="hourly_rate" label="Hourly rate (KES)" type="number" step="500" defaultValue={15000} />
                  <TextField name="fixed_fee" label="Fixed fee (KES)" type="number" step="1000" defaultValue={0} />
                  <TextField name="estimated_value" label="Matter value (KES)" type="number" step="10000" defaultValue={0} />
                </div>
              </div>
            </ActionForm>
          </div>
        </Panel>
      </div>
    </>
  );
}
