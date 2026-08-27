import { Mail, Phone, ShieldCheck } from "lucide-react";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { PERMISSIONS, ROLE_LABEL, STAFF_ROLES, type Role } from "@/lib/types";
import { kes, num, relative, titleCase } from "@/lib/format";
import { Avatar, Badge, Empty, PageHeader, Panel, Stat } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  await requirePermission("team.manage");

  const [{ data: users }, { data: matters }, { data: times }] = await Promise.all([
    db.from("lf_users").select("*").order("sort_order"),
    db.from("lf_matters").select("responsible_advocate,status"),
    db.from("lf_time_entries").select("user_id,hours,amount,billable"),
  ]);

  const staff = (users ?? []).filter((u) => u.role !== "client");
  const clients = (users ?? []).filter((u) => u.role === "client");

  const load = new Map<string, number>();
  for (const m of matters ?? []) {
    if (m.status === "active" || m.status === "open") {
      load.set(m.responsible_advocate, (load.get(m.responsible_advocate) ?? 0) + 1);
    }
  }

  const hours = new Map<string, { h: number; value: number }>();
  for (const t of times ?? []) {
    const cur = hours.get(t.user_id) ?? { h: 0, value: 0 };
    cur.h += Number(t.hours);
    if (t.billable) cur.value += Number(t.amount);
    hours.set(t.user_id, cur);
  }

  return (
    <>
      <PageHeader title="Team" subtitle="Users, roles and what each role can reach" />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Staff accounts" value={String(staff.length)} tone="ink" />
        <Stat label="Client portal accounts" value={String(clients.length)} tone="brass" />
        <Stat label="Advocates on the website" value={String(staff.filter((u) => u.show_on_website).length)} tone="green" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-5 xl:col-span-2">
          <Panel title="Firm staff">
            <div className="scroll-x">
              <table className="data">
                <thead>
                  <tr><th>Name</th><th>Role</th><th>Contact</th><th className="!text-center">Active matters</th>
                    <th className="!text-right">Hours</th><th className="!text-right">Rate</th><th>Last seen</th></tr>
                </thead>
                <tbody>
                  {staff.map((u) => {
                    const h = hours.get(u.id);
                    return (
                      <tr key={u.id}>
                        <td className="min-w-[13rem]">
                          <span className="flex items-center gap-3">
                            <Avatar name={u.full_name} colour={u.colour} size={34} />
                            <span className="min-w-0">
                              <span className="block truncate font-semibold text-ink-900">{u.full_name}</span>
                              <span className="block truncate text-xs text-ink-400">{u.title}</span>
                              {u.lsk_number && (
                                <span className="block text-[.65rem] text-ink-300">LSK {u.lsk_number}</span>
                              )}
                            </span>
                          </span>
                        </td>
                        <td className="whitespace-nowrap"><Badge value={u.role} tone="brass" /></td>
                        <td className="whitespace-nowrap text-xs text-ink-500">
                          <a href={`mailto:${u.email}`} className="flex items-center gap-1.5 hover:text-brass-600">
                            <Mail className="h-3 w-3" /> {u.email}
                          </a>
                          {u.phone && (
                            <a href={`tel:${u.phone.replace(/\s/g, "")}`} className="mt-0.5 flex items-center gap-1.5 hover:text-brass-600">
                              <Phone className="h-3 w-3" /> {u.phone}
                            </a>
                          )}
                        </td>
                        <td className="text-center tabular-nums text-ink-700">{load.get(u.id) ?? 0}</td>
                        <td className="text-right tabular-nums text-ink-700">{num(h?.h ?? 0, 1)}</td>
                        <td className="whitespace-nowrap text-right tabular-nums text-xs text-ink-500">
                          {Number(u.hourly_rate) > 0 ? kes(u.hourly_rate, { compact: true }) : "—"}
                        </td>
                        <td className="whitespace-nowrap text-xs text-ink-400">
                          {u.last_login_at ? relative(u.last_login_at) : "Never"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Client portal accounts">
            {clients.length === 0 ? <Empty title="No portal accounts issued" /> : (
              <div className="scroll-x">
                <table className="data">
                  <thead><tr><th>Name</th><th>Email</th><th>Last seen</th><th>Status</th></tr></thead>
                  <tbody>
                    {clients.map((u) => (
                      <tr key={u.id}>
                        <td className="min-w-[12rem]">
                          <span className="flex items-center gap-3">
                            <Avatar name={u.full_name} colour={u.colour} size={30} />
                            <span className="font-medium text-ink-900">{u.full_name}</span>
                          </span>
                        </td>
                        <td className="break-all text-xs text-ink-500">{u.email}</td>
                        <td className="whitespace-nowrap text-xs text-ink-400">
                          {u.last_login_at ? relative(u.last_login_at) : "Never"}
                        </td>
                        <td><Badge value={u.is_active ? "active" : "closed"} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>

        <Panel title="Role permissions"
          action={<ShieldCheck className="h-4 w-4 text-brass-500" />}>
          <ul className="divide-y divide-ink-50">
            {STAFF_ROLES.map((r: Role) => (
              <li key={r} className="px-5 py-4">
                <p className="text-sm font-semibold text-ink-900">{ROLE_LABEL[r]}</p>
                <p className="mt-0.5 text-[.7rem] text-ink-400">
                  {staff.filter((u) => u.role === r).length} account(s) · {PERMISSIONS[r].length} permissions
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {PERMISSIONS[r].map((p) => (
                    <span key={p} className="badge border-ink-200 bg-ink-50 text-[.62rem] text-ink-500">
                      {titleCase(p.replace(".", " · "))}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
