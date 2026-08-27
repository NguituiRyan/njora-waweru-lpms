import Link from "next/link";
import { Gavel, MapPin } from "lucide-react";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/types";
import { fdate, ftime, relative, titleCase, daysUntil } from "@/lib/format";
import { addHearing, recordHearingOutcome } from "@/lib/actions";
import { Avatar, Badge, Empty, PageHeader, Panel, Stat } from "@/components/ui";
import { ModalForm, SelectField, TextArea, TextField } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

type Hearing = {
  id: string; hearing_at: string; court: string | null; courtroom: string | null;
  judge: string | null; type: string; purpose: string | null; status: string;
  outcome: string | null; next_date: string | null; matter_id: string;
  lf_matters: { file_ref: string; title: string; case_number: string | null; lf_clients: { name: string } | null } | null;
  lf_users: { full_name: string; colour: string | null } | null;
};

const HEARING_OPTIONS: [string, string][] = [
  ["mention", "Mention"], ["hearing", "Hearing"], ["directions", "Directions"],
  ["ruling", "Ruling"], ["judgment", "Judgment"], ["mediation", "Mediation"],
];

export default async function DiaryPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const user = await requirePermission("diary.view");
  const { view } = await searchParams;
  const past = view === "past";

  const now = new Date().toISOString();

  const [{ data: raw }, { data: matters }, { data: staff }] = await Promise.all([
    db.from("lf_hearings")
      .select("id,hearing_at,court,courtroom,judge,type,purpose,status,outcome,next_date,matter_id,lf_matters(file_ref,title,case_number,lf_clients(name)),lf_users(full_name,colour)")
      .order("hearing_at", { ascending: !past }),
    db.from("lf_matters").select("id,file_ref,title,court_name").neq("status", "archived").order("file_ref"),
    db.from("lf_users").select("id,full_name").neq("role", "client").eq("is_active", true).order("sort_order"),
  ]);

  const all = (raw ?? []) as unknown as Hearing[];
  const upcoming = all.filter((h) => h.hearing_at >= now && h.status === "scheduled");
  const history = all.filter((h) => h.hearing_at < now || h.status !== "scheduled");
  const rows = past ? history : upcoming;

  // group by calendar day
  const groups = new Map<string, Hearing[]>();
  for (const h of rows) {
    const key = h.hearing_at.slice(0, 10);
    groups.set(key, [...(groups.get(key) ?? []), h]);
  }

  const thisWeek = upcoming.filter((h) => daysUntil(h.hearing_at) <= 7).length;
  const adjourned = history.filter((h) => h.status === "adjourned").length;

  const matterOptions = (matters ?? []).map((m) => [m.id, `${m.file_ref} — ${m.title}`] as [string, string]);
  const staffOptions = (staff ?? []).map((s) => [s.id, s.full_name] as [string, string]);

  return (
    <>
      <PageHeader title="Court diary" subtitle="Attendances before the courts and tribunals">
        <Link href="/app/diary" className={!past ? "btn btn-brass" : "btn btn-ghost"}>Upcoming</Link>
        <Link href="/app/diary?view=past" className={past ? "btn btn-brass" : "btn btn-ghost"}>History</Link>
        {can(user.role, "matters.edit") && (
          <ModalForm trigger="Diarise" title="Add a court date" action={addHearing} submitLabel="Add to diary">
            <SelectField name="matter_id" label="Matter" options={matterOptions} required placeholder="Select a matter…" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField name="hearing_date" label="Date" type="date" required />
              <TextField name="hearing_time" label="Time" type="time" defaultValue="09:00" />
            </div>
            <SelectField name="type" label="Type" options={HEARING_OPTIONS} defaultValue="mention" />
            <TextField name="court" label="Court" placeholder="e.g. High Court at Nairobi (Milimani)" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField name="courtroom" label="Court room" placeholder="Court 12" />
              <TextField name="judge" label="Judge / Magistrate" />
            </div>
            <TextArea name="purpose" label="Purpose" rows={2} />
            <SelectField name="appearing_advocate" label="Appearing advocate" options={staffOptions} defaultValue={user.id} />
          </ModalForm>
        )}
      </PageHeader>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Upcoming attendances" value={String(upcoming.length)} tone="ink" />
        <Stat label="Within seven days" value={String(thisWeek)} tone={thisWeek > 0 ? "amber" : "green"} />
        <Stat label="Adjourned to date" value={String(adjourned)} tone="brass" />
      </div>

      {rows.length === 0 ? (
        <Panel>
          <Empty title={past ? "No past attendances recorded" : "No upcoming court dates"}
            hint={past ? undefined : "Diarise a date from a matter or with the button above."} />
        </Panel>
      ) : (
        <div className="space-y-5">
          {[...groups.entries()].map(([day, items]) => {
            const d = daysUntil(day + "T12:00:00");
            return (
              <section key={day}>
                <div className="mb-2.5 flex items-baseline gap-3">
                  <h2 className="font-display text-base font-semibold text-ink-900">{fdate(day)}</h2>
                  <span className={`text-xs ${d >= 0 && d <= 2 ? "font-semibold text-rose-600" : "text-ink-400"}`}>
                    {relative(day + "T12:00:00")}
                  </span>
                  <span className="text-xs text-ink-300">
                    {items.length} attendance{items.length === 1 ? "" : "s"}
                  </span>
                </div>

                <Panel>
                  <ul className="divide-y divide-ink-50">
                    {items.map((h) => (
                      <li key={h.id} className="px-5 py-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 rounded-md bg-ink-900 px-2 py-1 text-xs font-semibold text-white">
                                <Gavel className="h-3 w-3 text-brass-400" /> {ftime(h.hearing_at)}
                              </span>
                              <Badge value={h.type} tone="brass" />
                              <Badge value={h.status} />
                            </div>

                            <Link href={`/app/matters/${h.matter_id}`}
                              className="mt-2 block text-sm font-semibold text-ink-900 hover:text-brass-600">
                              {h.lf_matters?.title ?? "Matter"}
                            </Link>
                            <p className="mt-0.5 text-xs text-ink-400">
                              {h.lf_matters?.file_ref}
                              {h.lf_matters?.case_number ? ` · ${h.lf_matters.case_number}` : ""}
                              {h.lf_matters?.lf_clients ? ` · ${h.lf_matters.lf_clients.name}` : ""}
                            </p>
                            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin className="h-3 w-3 text-ink-300" />
                                {h.court ?? "—"}{h.courtroom ? ` · ${h.courtroom}` : ""}
                              </span>
                              {h.judge && <span>Before {h.judge}</span>}
                            </p>
                            {h.purpose && <p className="mt-1.5 text-sm text-ink-600">{h.purpose}</p>}
                            {h.outcome && (
                              <p className="mt-2 rounded-lg bg-ink-50 px-3 py-2 text-sm text-ink-700">
                                <span className="font-semibold">Outcome: </span>{h.outcome}
                                {h.next_date && <span className="text-ink-500"> · Next date {fdate(h.next_date)}</span>}
                              </p>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            {h.lf_users && (
                              <div className="flex items-center gap-2">
                                <Avatar name={h.lf_users.full_name} colour={h.lf_users.colour} size={30} />
                                <span className="hidden text-xs text-ink-500 lg:block">{h.lf_users.full_name}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {can(user.role, "matters.edit") && h.status === "scheduled" && (
                          <form action={recordHearingOutcome}
                            className="mt-3 flex flex-wrap items-end gap-2 border-t border-ink-50 pt-3">
                            <input type="hidden" name="hearing_id" value={h.id} />
                            <div className="min-w-[12rem] flex-1">
                              <label className="label">Outcome</label>
                              <input name="outcome" className="input !py-1.5 text-sm"
                                placeholder="e.g. Adjourned at the instance of the defence" />
                            </div>
                            <div>
                              <label className="label">Next date</label>
                              <input name="next_date" type="date" className="input !w-auto !py-1.5 text-sm" />
                            </div>
                            <button name="status" value="attended" className="btn btn-ghost !py-1.5 text-xs">Attended</button>
                            <button name="status" value="adjourned" className="btn btn-ghost !py-1.5 text-xs">Adjourned</button>
                            <button name="status" value="concluded" className="btn btn-primary !py-1.5 text-xs">Concluded</button>
                          </form>
                        )}
                      </li>
                    ))}
                  </ul>
                </Panel>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
