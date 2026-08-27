import Link from "next/link";
import { Landmark, TriangleAlert } from "lucide-react";
import { db } from "@/lib/supabase";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/types";
import { fdate, kes, titleCase } from "@/lib/format";
import { addTrustTransaction } from "@/lib/actions";
import { Badge, Empty, PageHeader, Panel, Stat } from "@/components/ui";
import { ModalForm, SelectField, TextArea, TextField, Toolbar } from "@/components/app/Forms";

export const dynamic = "force-dynamic";

export default async function TrustPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; direction?: string }>;
}) {
  const user = await requirePermission("trust.view");
  const sp = await searchParams;

  const [{ data: rawTxns }, { data: clients }, { data: matters }] = await Promise.all([
    db.from("lf_trust_transactions")
      .select("id,txn_date,direction,type,amount,purpose,method,reference,client_id,matter_id,lf_clients(id,name,client_no),lf_matters(file_ref,title),lf_users(full_name)")
      .order("txn_date", { ascending: false }),
    db.from("lf_clients").select("id,name,client_no").order("name"),
    db.from("lf_matters").select("id,file_ref,title").neq("status", "archived").order("file_ref"),
  ]);

  type Txn = {
    id: string; txn_date: string; direction: string; type: string; amount: number;
    purpose: string | null; method: string; reference: string | null; client_id: string; matter_id: string | null;
    lf_clients: { id: string; name: string; client_no: string } | null;
    lf_matters: { file_ref: string; title: string } | null;
    lf_users: { full_name: string } | null;
  };

  const all = (rawTxns ?? []) as unknown as Txn[];

  // per-client balances
  const balances = new Map<string, { name: string; client_no: string; balance: number; count: number }>();
  for (const t of all) {
    const key = t.client_id;
    const cur = balances.get(key) ?? {
      name: t.lf_clients?.name ?? "Unknown",
      client_no: t.lf_clients?.client_no ?? "—",
      balance: 0, count: 0,
    };
    cur.balance += t.direction === "in" ? Number(t.amount) : -Number(t.amount);
    cur.count += 1;
    balances.set(key, cur);
  }
  const held = [...balances.entries()].filter(([, v]) => Math.abs(v.balance) > 0.5)
    .sort((a, b) => b[1].balance - a[1].balance);

  const total = [...balances.values()].reduce((s, v) => s + v.balance, 0);
  const totalIn = all.filter((t) => t.direction === "in").reduce((s, t) => s + Number(t.amount), 0);
  const totalOut = all.filter((t) => t.direction === "out").reduce((s, t) => s + Number(t.amount), 0);
  const overdrawn = held.filter(([, v]) => v.balance < -0.5);

  let rows = all;
  if (sp.direction) rows = rows.filter((t) => t.direction === sp.direction);
  if (sp.q) {
    const n = sp.q.toLowerCase();
    rows = rows.filter((t) =>
      [t.purpose, t.reference, t.lf_clients?.name, t.lf_matters?.file_ref]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(n))
    );
  }

  const clientOptions = (clients ?? []).map((c) => [c.id, `${c.name} (${c.client_no})`] as [string, string]);
  const matterOptions = (matters ?? []).map((m) => [m.id, `${m.file_ref} — ${m.title}`] as [string, string]);

  return (
    <>
      <PageHeader
        title="Client account"
        subtitle="Money held on behalf of clients, kept separate from the office account"
      >
        {can(user.role, "trust.edit") && (
          <ModalForm trigger="Post entry" title="Client account entry"
            description="Deposits into, and payments out of, the client account."
            action={addTrustTransaction} submitLabel="Post entry">
            <SelectField name="client_id" label="Client" options={clientOptions} required placeholder="Select a client…" />
            <SelectField name="matter_id" label="Matter" options={matterOptions} placeholder="Not matter-specific" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField name="direction" label="Direction" defaultValue="in"
                options={[["in", "Money in (deposit)"], ["out", "Money out (payment)"]]} />
              <TextField name="amount" label="Amount (KES)" type="number" step="0.01" required />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField name="txn_date" label="Date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
              <SelectField name="method" label="Method" defaultValue="bank_transfer"
                options={[["bank_transfer", "Bank transfer"], ["mpesa", "M-Pesa"],
                  ["cheque", "Cheque"], ["cash", "Cash"], ["rtgs", "RTGS"]]} />
            </div>
            <TextField name="reference" label="Reference" placeholder="e.g. RTGS ref / M-Pesa code" />
            <TextArea name="purpose" label="Purpose" rows={2}
              placeholder="e.g. Deposit towards purchase price — L.R. 209/12345" />
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
              A client account may never be overdrawn. Withdrawals that would take a client into
              deficit are rejected.
            </p>
          </ModalForm>
        )}
      </PageHeader>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total held" value={kes(total, { compact: true })}
          hint={`${held.length} clients with a balance`} tone="green" />
        <Stat label="Received to date" value={kes(totalIn, { compact: true })} tone="ink" />
        <Stat label="Paid out to date" value={kes(totalOut, { compact: true })} tone="ink" />
        <Stat label="Accounts in deficit" value={String(overdrawn.length)}
          tone={overdrawn.length ? "red" : "green"} hint={overdrawn.length ? "Requires attention" : "All in credit"} />
      </div>

      {overdrawn.length > 0 && (
        <p className="mb-5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {overdrawn.length} client account{overdrawn.length === 1 ? " is" : "s are"} in deficit and must be
          reconciled — an advocate may not use one client&rsquo;s money for another&rsquo;s matter.
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel title="Balances by client" className="xl:col-span-1">
          {held.length === 0 ? <Empty title="No client money held" /> : (
            <ul className="max-h-[28rem] divide-y divide-ink-50 overflow-y-auto">
              {held.map(([id, v]) => (
                <li key={id}>
                  <Link href={`/app/clients/${id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-ink-50">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">{v.name}</p>
                      <p className="text-[.7rem] text-ink-400">{v.client_no} · {v.count} entries</p>
                    </div>
                    <span className={`shrink-0 text-sm tabular-nums font-semibold ${v.balance < 0 ? "text-rose-600" : "text-emerald-700"}`}>
                      {kes(v.balance, { compact: true })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="min-w-0 xl:col-span-2">
          <Toolbar
            searchPlaceholder="Search purpose, reference or client…"
            filters={[{ name: "direction", label: "Direction", options: [["in", "Money in"], ["out", "Money out"]] }]}
          />
          <Panel title="Ledger"
            action={<span className="flex items-center gap-1.5 text-xs text-ink-400"><Landmark className="h-3.5 w-3.5" /> {rows.length} entries</span>}>
            {rows.length === 0 ? <Empty title="No entries match those filters" /> : (
              <div className="scroll-x">
                <table className="data">
                  <thead>
                    <tr><th>Date</th><th>Client</th><th>Matter</th><th>Purpose</th><th>Method</th>
                      <th>Reference</th><th className="!text-right">In</th><th className="!text-right">Out</th></tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 120).map((t) => (
                      <tr key={t.id}>
                        <td className="whitespace-nowrap text-xs text-ink-500">{fdate(t.txn_date)}</td>
                        <td className="whitespace-nowrap">
                          {t.lf_clients && (
                            <Link href={`/app/clients/${t.lf_clients.id}`} className="text-ink-700 hover:text-brass-600">
                              {t.lf_clients.name}
                            </Link>
                          )}
                        </td>
                        <td className="whitespace-nowrap font-mono text-[.7rem] text-ink-400">
                          {t.lf_matters?.file_ref ?? "—"}
                        </td>
                        <td className="min-w-[13rem] text-ink-800">
                          {t.purpose ?? titleCase(t.type)}
                          <p className="text-[.7rem] text-ink-400">
                            <Badge value={t.type} tone={t.direction === "in" ? "green" : "amber"} />
                          </p>
                        </td>
                        <td className="whitespace-nowrap text-xs text-ink-500">{titleCase(t.method)}</td>
                        <td className="whitespace-nowrap font-mono text-[.7rem] text-ink-400">{t.reference ?? "—"}</td>
                        <td className="whitespace-nowrap text-right tabular-nums text-emerald-700">
                          {t.direction === "in" ? kes(t.amount) : "—"}
                        </td>
                        <td className="whitespace-nowrap text-right tabular-nums text-rose-600">
                          {t.direction === "out" ? kes(t.amount) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
