import Link from "next/link";
import { Check } from "lucide-react";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { fdate, relative, titleCase } from "@/lib/format";
import { createTask, toggleTask } from "@/lib/actions";
import { Avatar, Badge, Empty, PageHeader, Panel, Stat } from "@/components/ui";
import { ModalForm, SelectField, TextArea, TextField, Toolbar } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

type Task = {
  id: string; title: string; description: string | null; due_date: string | null;
  priority: string; status: string; category: string; matter_id: string | null;
  assignee_id: string | null;
  lf_matters: { file_ref: string; title: string } | null;
  lf_users: { full_name: string; colour: string | null } | null;
};

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; priority?: string; mine?: string }>;
}) {
  const user = await requirePermission("tasks.view");
  const sp = await searchParams;
  const today = new Date().toISOString().slice(0, 10);

  const [{ data: raw }, { data: matters }, { data: staff }] = await Promise.all([
    db.from("lf_tasks")
      .select("id,title,description,due_date,priority,status,category,matter_id,assignee_id,lf_matters(file_ref,title),lf_users!lf_tasks_assignee_id_fkey(full_name,colour)")
      .order("due_date", { nullsFirst: false }),
    db.from("lf_matters").select("id,file_ref,title").neq("status", "archived").order("file_ref"),
    db.from("lf_users").select("id,full_name").neq("role", "client").eq("is_active", true).order("sort_order"),
  ]);

  let rows = (raw ?? []) as unknown as Task[];
  const all = rows;

  if (sp.mine === "1") rows = rows.filter((t) => t.assignee_id === user.id);
  if (sp.status) rows = rows.filter((t) => t.status === sp.status);
  else rows = rows.filter((t) => t.status !== "done");
  if (sp.priority) rows = rows.filter((t) => t.priority === sp.priority);
  if (sp.q) {
    const n = sp.q.toLowerCase();
    rows = rows.filter((t) =>
      [t.title, t.description, t.lf_matters?.file_ref, t.lf_matters?.title]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(n))
    );
  }

  const open = all.filter((t) => t.status !== "done");
  const overdue = open.filter((t) => t.due_date && t.due_date < today);
  const mine = open.filter((t) => t.assignee_id === user.id);

  const matterOptions = (matters ?? []).map((m) => [m.id, `${m.file_ref} — ${m.title}`] as [string, string]);
  const staffOptions = (staff ?? []).map((s) => [s.id, s.full_name] as [string, string]);

  return (
    <>
      <PageHeader title="Tasks" subtitle="Work to be done across the firm">
        <Link href={sp.mine === "1" ? "/app/tasks" : "/app/tasks?mine=1"}
          className={sp.mine === "1" ? "btn btn-brass" : "btn btn-ghost"}>
          {sp.mine === "1" ? "Showing mine" : "My tasks"}
        </Link>
        <ModalForm trigger="New task" title="Create a task" action={createTask} submitLabel="Create task">
          <TextField name="title" label="Task" required placeholder="e.g. File the memorandum of appearance" />
          <TextArea name="description" label="Detail" rows={2} />
          <SelectField name="matter_id" label="Matter" options={matterOptions} placeholder="Not matter-specific" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField name="assignee_id" label="Assign to" options={staffOptions} defaultValue={user.id} />
            <TextField name="due_date" label="Due date" type="date" />
            <SelectField name="priority" label="Priority" defaultValue="medium"
              options={[["low", "Low"], ["medium", "Medium"], ["high", "High"], ["urgent", "Urgent"]]} />
            <SelectField name="category" label="Category" defaultValue="general"
              options={[["general", "General"], ["filing", "Filing"], ["drafting", "Drafting"],
                ["client", "Client contact"], ["registry", "Registry / searches"], ["compliance", "Compliance"]]} />
          </div>
        </ModalForm>
      </PageHeader>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Open tasks" value={String(open.length)} tone="ink" />
        <Stat label="Overdue" value={String(overdue.length)} tone={overdue.length ? "red" : "green"} />
        <Stat label="Assigned to me" value={String(mine.length)} tone="brass" />
      </div>

      <Toolbar
        searchPlaceholder="Search tasks…"
        filters={[
          { name: "status", label: "Status", options: [["todo", "To do"], ["in_progress", "In progress"], ["blocked", "Blocked"], ["done", "Done"]] },
          { name: "priority", label: "Priority", options: [["urgent", "Urgent"], ["high", "High"], ["medium", "Medium"], ["low", "Low"]] },
        ]}
      />

      <Panel>
        {rows.length === 0 ? (
          <Empty title="Nothing to do here" hint="No tasks match those filters." />
        ) : (
          <ul className="divide-y divide-ink-50">
            {rows.map((t) => {
              const late = t.due_date && t.due_date < today && t.status !== "done";
              return (
                <li key={t.id} className="flex items-start gap-3.5 px-5 py-4">
                  <form action={toggleTask} className="pt-0.5">
                    <input type="hidden" name="task_id" value={t.id} />
                    <input type="hidden" name="done" value={String(t.status !== "done")} />
                    <button
                      className={`grid h-5 w-5 place-items-center rounded border transition-colors ${
                        t.status === "done"
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-ink-300 hover:border-brass-500"
                      }`}
                      aria-label={t.status === "done" ? "Reopen task" : "Mark complete"}
                    >
                      {t.status === "done" && <Check className="h-3 w-3" strokeWidth={3} />}
                    </button>
                  </form>

                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-medium ${t.status === "done" ? "text-ink-400 line-through" : "text-ink-900"}`}>
                      {t.title}
                    </p>
                    {t.description && <p className="mt-0.5 text-xs text-ink-500">{t.description}</p>}
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[.7rem] text-ink-400">
                      {t.lf_matters && (
                        <Link href={`/app/matters/${t.matter_id}`} className="font-mono hover:text-brass-600">
                          {t.lf_matters.file_ref}
                        </Link>
                      )}
                      <span>{titleCase(t.category)}</span>
                      {t.due_date && (
                        <span className={late ? "font-semibold text-rose-600" : ""}>
                          Due {fdate(t.due_date)} · {relative(t.due_date)}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <Badge value={t.priority} />
                    {t.lf_users && <Avatar name={t.lf_users.full_name} colour={t.lf_users.colour} size={28} />}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
