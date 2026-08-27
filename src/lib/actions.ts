"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "./supabase";
import { getSession, requireStaff, requirePermission, logActivity } from "./auth";
import { todayNairobi } from "./format";

export type ActionState = { ok?: boolean; error?: string; message?: string };

/* ------------------------------------------------------------------ utils */

/** NWA/LIT/2026/014 — next sequence for the practice-area code this year. */
async function nextFileRef(areaSlug: string | null) {
  const codes: Record<string, string> = {
    conveyancing: "CON",
    "real-estate-property-management": "REP",
    "banking-finance": "BNK",
    "litigation-dispute-resolution": "LIT",
    "family-matrimonial": "FAM",
    "procurement-law": "PRC",
    "tax-law": "TAX",
  };
  const code = codes[areaSlug ?? ""] ?? "GEN";
  const year = new Date().getFullYear();
  const { count } = await db
    .from("lf_matters")
    .select("id", { count: "exact", head: true })
    .like("file_ref", `NWA/${code}/${year}/%`);
  return `NWA/${code}/${year}/${String((count ?? 0) + 1).padStart(3, "0")}`;
}

async function nextNumber(table: string, column: string, prefix: string, pad = 4) {
  const { count } = await db
    .from(table)
    .select("id", { count: "exact", head: true })
    .like(column, `${prefix}%`);
  return `${prefix}${String((count ?? 0) + 1).padStart(pad, "0")}`;
}

/* ---------------------------------------------------------------- matters */

export async function createMatter(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("matters.edit");

  const title = String(fd.get("title") ?? "").trim();
  const client_id = String(fd.get("client_id") ?? "");
  const practice_area_id = String(fd.get("practice_area_id") ?? "");
  if (!title || !client_id) return { error: "A matter title and a client are required." };

  const { data: area } = await db
    .from("lf_practice_areas").select("slug").eq("id", practice_area_id).maybeSingle();

  const file_ref = await nextFileRef(area?.slug ?? null);

  const { data, error } = await db
    .from("lf_matters")
    .insert({
      file_ref,
      title,
      client_id,
      practice_area_id: practice_area_id || null,
      matter_type: String(fd.get("matter_type") ?? "") || null,
      description: String(fd.get("description") ?? "") || null,
      status: "active",
      stage: String(fd.get("stage") ?? "intake"),
      priority: String(fd.get("priority") ?? "medium"),
      court_name: String(fd.get("court_name") ?? "") || null,
      case_number: String(fd.get("case_number") ?? "") || null,
      opposing_party: String(fd.get("opposing_party") ?? "") || null,
      responsible_advocate: String(fd.get("responsible_advocate") ?? "") || user.id,
      supervising_partner: String(fd.get("supervising_partner") ?? "") || null,
      billing_type: String(fd.get("billing_type") ?? "hourly"),
      hourly_rate: Number(fd.get("hourly_rate") ?? 0),
      fixed_fee: Number(fd.get("fixed_fee") ?? 0),
      estimated_value: Number(fd.get("estimated_value") ?? 0),
    })
    .select("id,file_ref")
    .single();

  if (error) return { error: error.message };

  await logActivity(user, "opened matter", "matter", `${data.file_ref} — ${title}`, data.id);
  revalidatePath("/app/matters");
  redirect(`/app/matters/${data.id}`);
}

export async function updateMatterStatus(fd: FormData) {
  const user = await requirePermission("matters.edit");
  const id = String(fd.get("matter_id"));
  const status = String(fd.get("status"));
  const patch: Record<string, unknown> = { status };
  if (status === "closed") patch.closed_on = todayNairobi();

  await db.from("lf_matters").update(patch).eq("id", id);
  const { data } = await db.from("lf_matters").select("file_ref").eq("id", id).maybeSingle();
  await logActivity(user, `marked matter ${status.replace("_", " ")}`, "matter", data?.file_ref ?? "", id);
  revalidatePath(`/app/matters/${id}`);
  revalidatePath("/app/matters");
}

/* ------------------------------------------------------------------- time */

export async function logTime(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("time.log");
  const matter_id = String(fd.get("matter_id") ?? "");
  const hours = Number(fd.get("hours") ?? 0);
  if (!matter_id || hours <= 0) return { error: "Select a matter and enter the hours worked." };

  const { data: matter } = await db
    .from("lf_matters").select("file_ref,hourly_rate").eq("id", matter_id).maybeSingle();
  const { data: me } = await db
    .from("lf_users").select("hourly_rate").eq("id", user.id).maybeSingle();

  const rate = Number(matter?.hourly_rate) || Number(me?.hourly_rate) || 15000;
  const billable = fd.get("billable") !== null;

  const { error } = await db.from("lf_time_entries").insert({
    matter_id,
    user_id: user.id,
    work_date: String(fd.get("work_date") ?? todayNairobi()),
    hours,
    activity: String(fd.get("activity") ?? "drafting"),
    description: String(fd.get("description") ?? "") || null,
    rate,
    amount: rate * hours,
    billable,
  });
  if (error) return { error: error.message };

  await logActivity(user, `recorded ${hours}h`, "time", matter?.file_ref ?? "", matter_id);
  revalidatePath("/app/time");
  revalidatePath(`/app/matters/${matter_id}`);
  return { ok: true, message: `${hours}h logged to ${matter?.file_ref}.` };
}

export async function addExpense(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("time.log");
  const matter_id = String(fd.get("matter_id") ?? "");
  const amount = Number(fd.get("amount") ?? 0);
  if (!matter_id || amount <= 0) return { error: "Select a matter and enter the amount." };

  const { error } = await db.from("lf_expenses").insert({
    matter_id,
    user_id: user.id,
    expense_date: String(fd.get("expense_date") ?? todayNairobi()),
    category: String(fd.get("category") ?? "other"),
    description: String(fd.get("description") ?? "") || null,
    amount,
    receipt_ref: String(fd.get("receipt_ref") ?? "") || null,
    billable: fd.get("billable") !== null,
  });
  if (error) return { error: error.message };

  await logActivity(user, "recorded a disbursement", "expense", String(fd.get("description") ?? ""), matter_id);
  revalidatePath("/app/time");
  revalidatePath(`/app/matters/${matter_id}`);
  return { ok: true, message: "Disbursement recorded." };
}

/* ------------------------------------------------------------------ tasks */

export async function toggleTask(fd: FormData) {
  const user = await requireStaff();
  const id = String(fd.get("task_id"));
  const done = String(fd.get("done")) === "true";

  await db.from("lf_tasks")
    .update({ status: done ? "done" : "todo", completed_at: done ? new Date().toISOString() : null })
    .eq("id", id);

  const { data } = await db.from("lf_tasks").select("title,matter_id").eq("id", id).maybeSingle();
  await logActivity(user, done ? "completed task" : "reopened task", "task", data?.title ?? "", id);
  revalidatePath("/app/tasks");
  revalidatePath("/app");
  if (data?.matter_id) revalidatePath(`/app/matters/${data.matter_id}`);
}

export async function createTask(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireStaff();
  const title = String(fd.get("title") ?? "").trim();
  if (!title) return { error: "Give the task a title." };

  const { error } = await db.from("lf_tasks").insert({
    title,
    description: String(fd.get("description") ?? "") || null,
    matter_id: String(fd.get("matter_id") ?? "") || null,
    assignee_id: String(fd.get("assignee_id") ?? "") || user.id,
    created_by: user.id,
    due_date: String(fd.get("due_date") ?? "") || null,
    priority: String(fd.get("priority") ?? "medium"),
    category: String(fd.get("category") ?? "general"),
    status: "todo",
  });
  if (error) return { error: error.message };

  await logActivity(user, "created task", "task", title);
  revalidatePath("/app/tasks");
  return { ok: true, message: "Task created." };
}

/* --------------------------------------------------------------- hearings */

export async function addHearing(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("matters.edit");
  const matter_id = String(fd.get("matter_id") ?? "");
  const date = String(fd.get("hearing_date") ?? "");
  const time = String(fd.get("hearing_time") ?? "09:00");
  if (!matter_id || !date) return { error: "Select a matter and a date." };

  const { data: matter } = await db
    .from("lf_matters").select("file_ref,court_name,judge").eq("id", matter_id).maybeSingle();

  const { error } = await db.from("lf_hearings").insert({
    matter_id,
    hearing_at: new Date(`${date}T${time}:00`).toISOString(),
    court: String(fd.get("court") ?? "") || matter?.court_name || null,
    courtroom: String(fd.get("courtroom") ?? "") || null,
    judge: String(fd.get("judge") ?? "") || matter?.judge || null,
    type: String(fd.get("type") ?? "mention"),
    purpose: String(fd.get("purpose") ?? "") || null,
    appearing_advocate: String(fd.get("appearing_advocate") ?? "") || user.id,
    status: "scheduled",
  });
  if (error) return { error: error.message };

  await logActivity(user, "diarised a court date", "hearing", matter?.file_ref ?? "", matter_id);
  revalidatePath("/app/diary");
  revalidatePath(`/app/matters/${matter_id}`);
  return { ok: true, message: "Court date added to the diary." };
}

export async function recordHearingOutcome(fd: FormData) {
  const user = await requirePermission("matters.edit");
  const id = String(fd.get("hearing_id"));
  const status = String(fd.get("status"));
  const nextRaw = String(fd.get("next_date") ?? "");

  await db.from("lf_hearings").update({
    status,
    outcome: String(fd.get("outcome") ?? "") || null,
    next_date: nextRaw || null,
  }).eq("id", id);

  await logActivity(user, `recorded a ${status} outcome`, "hearing", String(fd.get("outcome") ?? ""), id);
  revalidatePath("/app/diary");
}

/* ---------------------------------------------------------------- billing */

/** Builds a fee note from every unbilled time entry + disbursement on a matter. */
export async function generateInvoice(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("billing.edit");
  const matter_id = String(fd.get("matter_id") ?? "");
  if (!matter_id) return { error: "Select a matter to bill." };

  const { data: matter } = await db
    .from("lf_matters").select("id,file_ref,title,client_id").eq("id", matter_id).maybeSingle();
  if (!matter) return { error: "That matter no longer exists." };

  const [{ data: times }, { data: exps }, { data: settings }] = await Promise.all([
    db.from("lf_time_entries").select("id,hours,rate,amount,description,activity,work_date")
      .eq("matter_id", matter_id).eq("billable", true).eq("billed", false),
    db.from("lf_expenses").select("id,amount,description,category,expense_date")
      .eq("matter_id", matter_id).eq("billable", true).eq("billed", false),
    db.from("lf_settings").select("vat_rate").eq("id", 1).maybeSingle(),
  ]);

  if ((times?.length ?? 0) === 0 && (exps?.length ?? 0) === 0) {
    return { error: "There is no unbilled work or disbursements on that matter." };
  }

  const fees = (times ?? []).reduce((s, t) => s + Number(t.amount), 0);
  const disb = (exps ?? []).reduce((s, e) => s + Number(e.amount), 0);
  const vatRate = Number(settings?.vat_rate ?? 16);
  const vat = fees * (vatRate / 100); // VAT is charged on fees, not on disbursements
  const total = fees + disb + vat;

  const invoice_no = await nextNumber("lf_invoices", "invoice_no", `INV-${new Date().getFullYear()}-`);
  // 30 days from today's Nairobi calendar date, as pure calendar arithmetic
  const dueDate = new Date(`${todayNairobi()}T12:00:00Z`);
  dueDate.setUTCDate(dueDate.getUTCDate() + 30);
  const due = dueDate.toISOString().slice(0, 10);

  const { data: invoice, error } = await db.from("lf_invoices").insert({
    invoice_no,
    client_id: matter.client_id,
    matter_id,
    issue_date: todayNairobi(),
    due_date: due,
    status: "draft",
    fees_total: fees,
    disbursements_total: disb,
    vat_rate: vatRate,
    vat_amount: vat,
    total,
    amount_paid: 0,
    notes: `Professional fees and disbursements — ${matter.title}`,
    created_by: user.id,
  }).select("id,invoice_no").single();

  if (error) return { error: error.message };

  const lines = [
    ...(times ?? []).map((t, i) => ({
      invoice_id: invoice.id,
      kind: "fee",
      description: `${t.description ?? t.activity} (${t.work_date})`,
      quantity: Number(t.hours),
      unit_price: Number(t.rate),
      amount: Number(t.amount),
      sort_order: i,
    })),
    ...(exps ?? []).map((e, i) => ({
      invoice_id: invoice.id,
      kind: "disbursement",
      description: `${e.description ?? e.category} (${e.expense_date})`,
      quantity: 1,
      unit_price: Number(e.amount),
      amount: Number(e.amount),
      sort_order: 1000 + i,
    })),
  ];
  await db.from("lf_invoice_lines").insert(lines);

  if (times?.length) {
    await db.from("lf_time_entries").update({ billed: true, invoice_id: invoice.id })
      .in("id", times.map((t) => t.id));
  }
  if (exps?.length) {
    await db.from("lf_expenses").update({ billed: true, invoice_id: invoice.id })
      .in("id", exps.map((e) => e.id));
  }

  await logActivity(user, "raised fee note", "invoice", `${invoice.invoice_no} — ${matter.file_ref}`, invoice.id);
  revalidatePath("/app/billing");
  redirect(`/app/billing/${invoice.id}`);
}

export async function setInvoiceStatus(fd: FormData) {
  const user = await requirePermission("billing.edit");
  const id = String(fd.get("invoice_id"));
  const status = String(fd.get("status"));
  await db.from("lf_invoices").update({ status }).eq("id", id);
  const { data } = await db.from("lf_invoices").select("invoice_no").eq("id", id).maybeSingle();
  await logActivity(user, `marked fee note ${status.replace("_", " ")}`, "invoice", data?.invoice_no ?? "", id);
  revalidatePath(`/app/billing/${id}`);
  revalidatePath("/app/billing");
}

export async function recordPayment(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("billing.edit");
  const invoice_id = String(fd.get("invoice_id") ?? "");
  const amount = Number(fd.get("amount") ?? 0);
  if (!invoice_id || amount <= 0) return { error: "Enter the amount received." };

  const { data: inv } = await db.from("lf_invoices")
    .select("id,invoice_no,client_id,total,amount_paid").eq("id", invoice_id).maybeSingle();
  if (!inv) return { error: "Fee note not found." };

  // A fee note may not be over-receipted. Money beyond the balance belongs in
  // the client account, not against the bill.
  const balance = Number(inv.total) - Number(inv.amount_paid);
  if (balance <= 0.5) {
    return { error: `${inv.invoice_no} is already settled in full.` };
  }
  if (amount > balance + 0.5) {
    return {
      error: `That exceeds the outstanding balance of KES ${balance.toLocaleString("en-KE", { minimumFractionDigits: 2 })}. Receipt the balance here and post any excess to the client account.`,
    };
  }

  const receipt_no = await nextNumber("lf_payments", "receipt_no", `RCT-${new Date().getFullYear()}-`);

  const { error } = await db.from("lf_payments").insert({
    receipt_no,
    invoice_id,
    client_id: inv.client_id,
    payment_date: String(fd.get("payment_date") ?? todayNairobi()),
    amount,
    method: String(fd.get("method") ?? "mpesa"),
    reference: String(fd.get("reference") ?? "") || null,
    notes: String(fd.get("notes") ?? "") || null,
    received_by: user.id,
  });
  if (error) return { error: error.message };

  const paid = Number(inv.amount_paid) + amount;
  const status = paid >= Number(inv.total) - 0.5 ? "paid" : "part_paid";
  await db.from("lf_invoices").update({ amount_paid: paid, status }).eq("id", invoice_id);

  await logActivity(user, "receipted a payment", "payment", `${receipt_no} — ${inv.invoice_no}`, invoice_id);
  revalidatePath(`/app/billing/${invoice_id}`);
  revalidatePath("/app/billing");
  return { ok: true, message: `Receipt ${receipt_no} issued.` };
}

/* --------------------------------------------------------- client account */

export async function addTrustTransaction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("trust.edit");
  const client_id = String(fd.get("client_id") ?? "");
  const amount = Number(fd.get("amount") ?? 0);
  const direction = String(fd.get("direction") ?? "in");
  if (!client_id || amount <= 0) return { error: "Select a client and enter the amount." };

  if (direction === "out") {
    const { data: txns } = await db
      .from("lf_trust_transactions").select("direction,amount").eq("client_id", client_id);
    const balance = (txns ?? []).reduce(
      (s, t) => s + (t.direction === "in" ? Number(t.amount) : -Number(t.amount)), 0
    );
    if (amount > balance) {
      return { error: `Withdrawal exceeds the client's balance of KES ${balance.toLocaleString()}. Client accounts may not be overdrawn.` };
    }
  }

  const { error } = await db.from("lf_trust_transactions").insert({
    client_id,
    matter_id: String(fd.get("matter_id") ?? "") || null,
    txn_date: String(fd.get("txn_date") ?? todayNairobi()),
    direction,
    type: String(fd.get("type") ?? (direction === "in" ? "deposit" : "withdrawal")),
    amount,
    purpose: String(fd.get("purpose") ?? "") || null,
    method: String(fd.get("method") ?? "bank_transfer"),
    reference: String(fd.get("reference") ?? "") || null,
    approved_by: user.id,
  });
  if (error) return { error: error.message };

  await logActivity(user, direction === "in" ? "received client funds" : "paid out client funds",
    "client_account", String(fd.get("purpose") ?? ""), client_id);
  revalidatePath("/app/trust");
  return { ok: true, message: "Client account entry posted." };
}

/* ----------------------------------------------------------------- leads */

/** Enquiries reach the firm by telephone, walk-in and referral — reception logs
 *  them here so nothing is lost between the front desk and a fee earner. */
export async function createLead(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("leads.view");

  const name = String(fd.get("name") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim();
  const phone = String(fd.get("phone") ?? "").trim();
  const message = String(fd.get("message") ?? "").trim();

  if (!name) return { error: "Enter the name of the person enquiring." };
  if (!email && !phone) return { error: "Record either a phone number or an email address." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "That email address does not look right." };
  }

  const { error } = await db.from("lf_leads").insert({
    name,
    email: email || null,
    phone: phone || null,
    practice_area_id: String(fd.get("practice_area_id") ?? "") || null,
    subject: String(fd.get("subject") ?? "") || "Enquiry",
    message: message || null,
    source: String(fd.get("source") ?? "phone"),
    status: "new",
    assigned_to: String(fd.get("assigned_to") ?? "") || null,
  });
  if (error) return { error: error.message };

  await logActivity(user, "logged an enquiry", "lead", name);
  revalidatePath("/app/leads");
  revalidatePath("/app");
  return { ok: true, message: "Enquiry logged." };
}

export async function updateLead(fd: FormData) {
  const user = await requirePermission("leads.view");
  const id = String(fd.get("lead_id"));
  const status = String(fd.get("status"));
  await db.from("lf_leads").update({ status, assigned_to: user.id }).eq("id", id);
  const { data } = await db.from("lf_leads").select("name").eq("id", id).maybeSingle();
  await logActivity(user, `marked enquiry ${status.replace("_", " ")}`, "lead", data?.name ?? "", id);
  revalidatePath("/app/leads");
}

/** Turns an enquiry into a real client record. */
export async function convertLead(fd: FormData) {
  const user = await requirePermission("clients.edit");
  const id = String(fd.get("lead_id"));
  const { data: lead } = await db.from("lf_leads").select("*").eq("id", id).maybeSingle();
  if (!lead) return;

  const client_no = await nextNumber("lf_clients", "client_no", "NWA/C/", 4);
  const { data: client } = await db.from("lf_clients").insert({
    client_no,
    type: "individual",
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    status: "active",
    source: lead.source,
    relationship_partner: user.id,
    notes: lead.message,
  }).select("id").single();

  await db.from("lf_leads")
    .update({ status: "converted", converted_client_id: client?.id ?? null, assigned_to: user.id })
    .eq("id", id);

  await logActivity(user, "converted an enquiry to a client", "client", `${client_no} — ${lead.name}`, client?.id);
  revalidatePath("/app/leads");
  revalidatePath("/app/clients");
  if (client?.id) redirect(`/app/clients/${client.id}`);
}

/* -------------------------------------------------------------- messages */

export async function sendMessage(_p: ActionState, fd: FormData): Promise<ActionState> {
  const session = await getSession();
  if (!session) return { error: "Your session has expired. Please sign in again." };

  const body = String(fd.get("body") ?? "").trim();
  if (!body) return { error: "Write a message first." };

  const fromClient = session.role === "client";
  const client_id = fromClient ? session.client_id : String(fd.get("client_id") ?? "");
  if (!client_id) return { error: "No client selected." };

  const { error } = await db.from("lf_messages").insert({
    client_id,
    matter_id: String(fd.get("matter_id") ?? "") || null,
    sender_user_id: session.id,
    from_client: fromClient,
    body,
  });
  if (error) return { error: error.message };

  await db.from("lf_activity").insert({
    user_id: session.id,
    actor_name: session.full_name,
    action: "sent a message",
    entity_type: "message",
    entity_label: body.slice(0, 60),
  });

  revalidatePath("/app/messages");
  revalidatePath("/portal/messages");
  return { ok: true, message: "Message sent." };
}

/* --------------------------------------------------------------- clients */

export async function createClient(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("clients.edit");
  const name = String(fd.get("name") ?? "").trim();
  if (!name) return { error: "Enter the client's name." };

  const client_no = await nextNumber("lf_clients", "client_no", "NWA/C/", 4);
  const { data, error } = await db.from("lf_clients").insert({
    client_no,
    type: String(fd.get("type") ?? "individual"),
    name,
    contact_person: String(fd.get("contact_person") ?? "") || null,
    email: String(fd.get("email") ?? "") || null,
    phone: String(fd.get("phone") ?? "") || null,
    kra_pin: String(fd.get("kra_pin") ?? "") || null,
    id_number: String(fd.get("id_number") ?? "") || null,
    address: String(fd.get("address") ?? "") || null,
    city: String(fd.get("city") ?? "Nairobi"),
    county: String(fd.get("county") ?? "Nairobi"),
    industry: String(fd.get("industry") ?? "") || null,
    status: "active",
    source: String(fd.get("source") ?? "referral"),
    relationship_partner: user.id,
  }).select("id").single();

  if (error) return { error: error.message };
  await logActivity(user, "added a client", "client", `${client_no} — ${name}`, data.id);
  revalidatePath("/app/clients");
  redirect(`/app/clients/${data.id}`);
}

/* -------------------------------------------------------------- settings */

export async function saveSettings(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("settings.manage");
  const { error } = await db.from("lf_settings").update({
    firm_name: String(fd.get("firm_name") ?? ""),
    tagline: String(fd.get("tagline") ?? ""),
    email: String(fd.get("email") ?? ""),
    phone: String(fd.get("phone") ?? ""),
    alt_phone: String(fd.get("alt_phone") ?? ""),
    address: String(fd.get("address") ?? ""),
    vat_rate: Number(fd.get("vat_rate") ?? 16),
    default_hourly_rate: Number(fd.get("default_hourly_rate") ?? 15000),
    bank_name: String(fd.get("bank_name") ?? ""),
    bank_account: String(fd.get("bank_account") ?? ""),
    mpesa_paybill: String(fd.get("mpesa_paybill") ?? ""),
  }).eq("id", 1);

  if (error) return { error: error.message };
  await logActivity(user, "updated firm settings", "settings", "Firm profile");
  revalidatePath("/app/settings");
  return { ok: true, message: "Settings saved." };
}
