/**
 * Seeds the Njora Waweru & Associates practice management system with a
 * realistic Kenyan demo dataset: 6 staff accounts, 2 client-portal accounts,
 * 12 clients, 18 matters, court diary, time, disbursements, fee notes,
 * receipts, client-account ledger, documents, enquiries and messages.
 *
 *   node scripts/seed.mjs
 *
 * Safe to re-run: it wipes only the lf_* tables it owns.
 */
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import { readFileSync } from "node:fs";

/* ---------------------------------------------------------------- env */
for (const file of [".env.local", ".env"]) {
  try {
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
    }
  } catch { /* file may not exist */ }
}

const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  { auth: { persistSession: false } }
);

const DEMO_PASSWORD = "demo1234";
const HASH = bcrypt.hashSync(DEMO_PASSWORD, 10);

/* --------------------------------------------------------------- utils */
const DAY = 86_400_000;
const today = new Date();
const iso = (d) => new Date(d).toISOString();
const day = (d) => new Date(d).toISOString().slice(0, 10);
const daysAgo = (n) => day(today.getTime() - n * DAY);
const daysAhead = (n) => day(today.getTime() + n * DAY);
const at = (n, h = 9, m = 0) => {
  const d = new Date(today.getTime() + n * DAY);
  d.setHours(h, m, 0, 0);
  return iso(d);
};
const pick = (arr, i) => arr[i % arr.length];

async function insert(table, rows, label) {
  if (!rows.length) return [];
  const out = [];
  for (let i = 0; i < rows.length; i += 200) {
    const { data, error } = await db.from(table).insert(rows.slice(i, i + 200)).select();
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...data);
  }
  console.log(`  ${String(out.length).padStart(4)}  ${label ?? table}`);
  return out;
}

/* ---------------------------------------------------------------- wipe */
console.log("\nClearing existing demo data…");
const TABLES = [
  "lf_activity", "lf_notes", "lf_messages", "lf_leads", "lf_documents",
  "lf_trust_transactions", "lf_payments", "lf_invoice_lines", "lf_invoices",
  "lf_expenses", "lf_time_entries", "lf_tasks", "lf_hearings", "lf_matter_team",
  "lf_matters", "lf_users", "lf_clients", "lf_practice_areas",
];
for (const t of TABLES) {
  const { error } = await db.from(t).delete().neq("id", "00000000-0000-0000-0000-000000000000");
  if (error) throw new Error(`clear ${t}: ${error.message}`);
}

/* ------------------------------------------------------- practice areas */
console.log("\nSeeding…");
const AREA_DEFS = [
  ["Conveyancing", "conveyancing", "FileSignature", "Sale, purchase, transfer and charging of land."],
  ["Real Estate & Property Management", "real-estate-property-management", "Building2", "Leases, tenancy disputes and developments."],
  ["Banking & Finance", "banking-finance", "Landmark", "Security documentation, perfection and recovery."],
  ["Litigation & Dispute Resolution", "litigation-dispute-resolution", "Gavel", "Advocacy before the Kenyan courts and tribunals."],
  ["Family & Matrimonial", "family-matrimonial", "HeartHandshake", "Divorce, matrimonial property, children and succession."],
  ["Procurement Law", "procurement-law", "ClipboardCheck", "Tender advisory and review board representation."],
  ["Tax Law", "tax-law", "Percent", "KRA disputes, objections and tax appeals."],
];
const areas = await insert(
  "lf_practice_areas",
  AREA_DEFS.map(([name, slug, icon, summary], i) => ({
    name, slug, icon, summary, sort_order: i, is_active: true,
  })),
  "practice areas"
);
const A = Object.fromEntries(areas.map((a) => [a.slug, a.id]));

/* ---------------------------------------------------------------- staff */
const STAFF = [
  {
    email: "njora@njorawaweruadvocates.com", full_name: "Njora Waweru", role: "managing_partner",
    title: "Managing Partner", phone: "+254 722 368 855", colour: "#0b1622", hourly_rate: 25000,
    lsk_number: "LSK/2004/1187", initials: "NW", sort_order: 1,
    bio: "Founder of the firm and its managing partner. Practises principally in conveyancing, banking security work and commercial litigation, with over twenty years before the Kenyan courts.",
  },
  {
    email: "grace.mwangi@njorawaweruadvocates.com", full_name: "Grace Wanjiru Mwangi", role: "partner",
    title: "Partner — Conveyancing & Real Estate", phone: "+254 733 214 907", colour: "#96743d", hourly_rate: 20000,
    lsk_number: "LSK/2009/3421", initials: "GM", sort_order: 2,
    bio: "Leads the firm's conveyancing and real estate practice, acting for developers, lenders and individual purchasers on transactions across Nairobi, Kiambu and the coast.",
  },
  {
    email: "david.ochieng@njorawaweruadvocates.com", full_name: "David Ochieng Otieno", role: "advocate",
    title: "Advocate — Litigation & Dispute Resolution", phone: "+254 720 884 316", colour: "#2c4a66", hourly_rate: 15000,
    lsk_number: "LSK/2014/7788", initials: "DO", sort_order: 3,
    bio: "Appears regularly before the Magistrates' Courts, the High Court and the Employment and Labour Relations Court in commercial, employment and civil disputes.",
  },
  {
    email: "amina.hassan@njorawaweruadvocates.com", full_name: "Amina Hassan Noor", role: "associate",
    title: "Associate Advocate — Family & Employment", phone: "+254 711 559 402", colour: "#4a6d8c", hourly_rate: 12000,
    lsk_number: "LSK/2019/9042", initials: "AH", sort_order: 4,
    bio: "Advises on family and matrimonial matters, succession and employment disputes, with a focus on negotiated settlement wherever it serves the client.",
  },
  {
    email: "peter.kamau@njorawaweruadvocates.com", full_name: "Peter Kamau Njenga", role: "paralegal",
    title: "Senior Court Clerk & Paralegal", phone: "+254 726 130 774", colour: "#7b98b1", hourly_rate: 4000,
    initials: "PK", sort_order: 5,
    bio: "Handles filing, official searches, registry work and service of process across the Nairobi courts and land registries.",
  },
  {
    email: "esther.kariuki@njorawaweruadvocates.com", full_name: "Esther Nyambura Kariuki", role: "accountant",
    title: "Finance & Client Accounts Manager", phone: "+254 705 662 188", colour: "#b08d57", hourly_rate: 6000,
    initials: "EK", sort_order: 6,
    bio: "Maintains the firm's office and client accounts, billing and reconciliations.",
  },
];

const staff = await insert(
  "lf_users",
  STAFF.map((s) => ({ ...s, password_hash: HASH, is_active: true, is_demo: true })),
  "staff accounts"
);
const U = Object.fromEntries(staff.map((s) => [s.email.split("@")[0].split(".")[0], s.id]));
const njora = U.njora, grace = U.grace, david = U.david, amina = U.amina, peter = U.peter, esther = U.esther;

/* -------------------------------------------------------------- clients */
const CLIENTS = [
  { client_no: "NWA/C/0001", type: "corporate", name: "Sarova Heights Developers Ltd", contact_person: "Eng. Michael Kariuki", email: "legal@sarovaheights.co.ke", phone: "+254 733 402 118", kra_pin: "P051284772M", reg_number: "CPR/2016/224188", industry: "Property development", address: "Riverside Drive, Westlands", city: "Nairobi", county: "Nairobi", relationship_partner: grace, source: "referral", notes: "Long-standing developer client. Acts on all sales for the Kilimani and Ruaka projects." },
  { client_no: "NWA/C/0002", type: "individual", name: "Wanjiku Kamau", email: "wanjiku.kamau@gmail.com", phone: "+254 722 918 447", kra_pin: "A004128877K", id_number: "24118902", address: "P.O. Box 4471-00100", city: "Nairobi", county: "Nairobi", relationship_partner: grace, source: "website", notes: "First-time purchaser. Buying a maisonette in Ruiru." },
  { client_no: "NWA/C/0003", type: "corporate", name: "Bidii Microfinance Bank Ltd", contact_person: "Caroline Auma, Head of Credit", email: "credit@bidiimfb.co.ke", phone: "+254 20 2288 400", kra_pin: "P051009923T", reg_number: "CPR/2011/58120", industry: "Banking & finance", address: "Bidii House, Haile Selassie Avenue", city: "Nairobi", county: "Nairobi", relationship_partner: njora, source: "referral", notes: "Panel advocates for security perfection and recovery." },
  { client_no: "NWA/C/0004", type: "corporate", name: "Chania Millers Limited", contact_person: "Rajesh Shah", email: "accounts@chaniamillers.co.ke", phone: "+254 736 550 210", kra_pin: "P051772210J", reg_number: "CPR/2008/11902", industry: "Manufacturing", address: "Plot 44, Athi River EPZ", city: "Athi River", county: "Machakos", relationship_partner: njora, source: "referral", notes: "Commercial disputes and tax matters." },
  { client_no: "NWA/C/0005", type: "individual", name: "Joseph Kiprono Rotich", email: "jkrotich@yahoo.com", phone: "+254 721 336 590", kra_pin: "A008812334P", id_number: "13887210", address: "P.O. Box 118-20100", city: "Nakuru", county: "Nakuru", relationship_partner: david, source: "walk_in", notes: "Boundary dispute over ancestral land in Molo." },
  { client_no: "NWA/C/0006", type: "corporate", name: "Umoja Wetu Sacco Society Ltd", contact_person: "Peris Njeri, CEO", email: "ceo@umojawetusacco.co.ke", phone: "+254 20 3874 221", kra_pin: "P051441280R", reg_number: "CS/8842", industry: "Co-operative", address: "Umoja Plaza, Ngong Road", city: "Nairobi", county: "Nairobi", relationship_partner: njora, source: "referral", notes: "Charges over member properties and recovery instructions." },
  { client_no: "NWA/C/0007", type: "individual", name: "Faith Achieng Odhiambo", email: "faith.achieng@outlook.com", phone: "+254 710 224 806", kra_pin: "A009923118M", id_number: "28904471", address: "P.O. Box 2290-40100", city: "Kisumu", county: "Kisumu", relationship_partner: amina, source: "website", notes: "Divorce and division of matrimonial property." },
  { client_no: "NWA/C/0008", type: "corporate", name: "Mwangaza Hardware & Supplies Ltd", contact_person: "Stephen Mutua", email: "info@mwangazahardware.co.ke", phone: "+254 722 771 043", kra_pin: "P051662101L", reg_number: "CPR/2014/98230", industry: "Retail & distribution", address: "Kirinyaga Road", city: "Nairobi", county: "Nairobi", relationship_partner: david, source: "repeat", notes: "Debt recovery against defaulting distributors." },
  { client_no: "NWA/C/0009", type: "corporate", name: "Nairobi Grace Academy Ltd", contact_person: "Dr. Lydia Mumo", email: "director@nairobigrace.ac.ke", phone: "+254 733 118 990", kra_pin: "P051229044F", reg_number: "CPR/2010/44001", industry: "Education", address: "Kiambu Road", city: "Nairobi", county: "Nairobi", relationship_partner: amina, source: "referral", notes: "Employment disputes and lease of the new campus." },
  { client_no: "NWA/C/0010", type: "individual", name: "Samuel Njoroge Maina", email: "s.njoroge@gmail.com", phone: "+254 726 449 018", kra_pin: "A003340192B", id_number: "9922104", address: "P.O. Box 771-00900", city: "Kiambu", county: "Kiambu", relationship_partner: njora, source: "walk_in", notes: "Estate of the late Peter Maina Njoroge." },
  { client_no: "NWA/C/0011", type: "corporate", name: "Kilimo Fresh Exporters Ltd", contact_person: "Anne Wangui", email: "compliance@kilimofresh.co.ke", phone: "+254 705 993 220", kra_pin: "P051880341N", reg_number: "CPR/2018/301122", industry: "Agriculture & export", address: "Off Mombasa Road, Sameer Business Park", city: "Nairobi", county: "Nairobi", relationship_partner: njora, source: "referral", notes: "KRA VAT assessment and a county tender challenge." },
  { client_no: "NWA/C/0012", type: "individual", name: "Mercy Wangari Gitau", email: "mercy.gitau@gmail.com", phone: "+254 719 887 231", kra_pin: "A007712009D", id_number: "31220984", address: "P.O. Box 90-00200", city: "Nairobi", county: "Nairobi", relationship_partner: grace, source: "website", status: "prospect", notes: "Enquiry about transferring a plot in Syokimau." },
];
const clients = await insert("lf_clients", CLIENTS.map((c) => ({ status: "active", ...c })), "clients");
const C = Object.fromEntries(clients.map((c) => [c.client_no, c.id]));

/* -------------------------------------------------- client portal logins */
const portal = await insert("lf_users", [
  {
    email: "wanjiku.kamau@gmail.com", password_hash: HASH, full_name: "Wanjiku Kamau", role: "client",
    title: "Client", phone: "+254 722 918 447", colour: "#4a6d8c", initials: "WK",
    client_id: C["NWA/C/0002"], is_active: true, is_demo: true, sort_order: 10,
  },
  {
    email: "michael.kariuki@sarovaheights.co.ke", password_hash: HASH, full_name: "Michael Kariuki",
    role: "client", title: "Sarova Heights Developers Ltd", phone: "+254 733 402 118",
    colour: "#7d6031", initials: "MK", client_id: C["NWA/C/0001"], is_active: true, is_demo: true, sort_order: 11,
  },
], "client portal accounts");

/* -------------------------------------------------------------- matters */
const MATTERS = [
  { file_ref: "NWA/CON/2026/001", title: "Purchase of L.R. No. 209/14872, Kilimani", client: "NWA/C/0002", area: "conveyancing", matter_type: "Purchase", stage: "completion", status: "active", priority: "high", adv: grace, sup: njora, rate: 20000, value: 14500000, opened: 96, desc: "Acting for the purchaser on the acquisition of a three-bedroom maisonette from Sarova Heights Developers Ltd. Official search done, sale agreement executed, stamp duty assessed and paid; awaiting registration of the transfer." },
  { file_ref: "NWA/CON/2026/002", title: "Sale of Ruaka Phase II — 42 units", client: "NWA/C/0001", area: "conveyancing", matter_type: "Developer sales", stage: "drafting", status: "active", priority: "high", adv: grace, sup: njora, rate: 20000, value: 486000000, opened: 142, desc: "Standing instructions to prepare and settle sale agreements and transfers for all 42 units in Ruaka Phase II, including liaison with the lender for purchasers taking mortgage finance." },
  { file_ref: "NWA/BNK/2026/001", title: "Perfection of charge — Chania Millers facility", client: "NWA/C/0003", area: "banking-finance", matter_type: "Security perfection", stage: "filed", status: "active", priority: "medium", adv: njora, sup: njora, rate: 25000, value: 65000000, opened: 71, desc: "Acting for Bidii Microfinance Bank on the perfection of a legal charge and debenture securing a KES 65,000,000 facility advanced to Chania Millers Limited." },
  { file_ref: "NWA/BNK/2026/002", title: "Umoja Wetu Sacco — recovery against 6 defaulting members", client: "NWA/C/0006", area: "banking-finance", matter_type: "Recovery", stage: "negotiation", status: "active", priority: "medium", adv: njora, sup: njora, rate: 25000, value: 18400000, opened: 58, desc: "Statutory notices issued under the Land Act in respect of six charged properties. Three members have proposed repayment plans." },
  { file_ref: "NWA/LIT/2026/001", title: "Chania Millers Ltd v. Kenafric Logistics Ltd", client: "NWA/C/0004", area: "litigation-dispute-resolution", matter_type: "Commercial claim", stage: "hearing", status: "active", priority: "urgent", adv: david, sup: njora, rate: 15000, value: 42800000, opened: 208, court: "High Court at Nairobi (Milimani Commercial Courts)", case_number: "HCCC E412 of 2025", judge: "Hon. Justice W. Musyoka", opposing: "Kenafric Logistics Limited", counsel: "Ogutu & Mbaya Advocates", desc: "Claim for KES 42,800,000 arising from a breach of a haulage and warehousing agreement, together with interest and costs. Defence and counterclaim filed." },
  { file_ref: "NWA/LIT/2026/002", title: "Mwangaza Hardware Ltd v. Tumaini Distributors", client: "NWA/C/0008", area: "litigation-dispute-resolution", matter_type: "Debt recovery", stage: "filed", status: "active", priority: "medium", adv: david, sup: njora, rate: 15000, value: 6350000, opened: 84, court: "Milimani Commercial Chief Magistrates' Court", case_number: "CMCC E1188 of 2026", judge: "Hon. C. Mwaniki (SRM)", opposing: "Tumaini Distributors Limited", counsel: "Wafula & Co. Advocates", desc: "Recovery of KES 6,350,000 in respect of goods sold and delivered. Summons served and appearance entered." },
  { file_ref: "NWA/LIT/2026/003", title: "Rotich v. Cherop — boundary dispute, Molo", client: "NWA/C/0005", area: "litigation-dispute-resolution", matter_type: "Land dispute", stage: "hearing", status: "active", priority: "high", adv: david, sup: njora, rate: 15000, value: 8900000, opened: 168, court: "Environment and Land Court at Nakuru", case_number: "ELC E094 of 2025", judge: "Hon. Justice M. Kemei", opposing: "Wilson Cherop Kiplagat", counsel: "Chelagat & Associates", desc: "Dispute over the boundary between L.R. Molo/Turi Block 4/221 and the adjoining parcel. Court has directed a survey by the Land Registrar." },
  { file_ref: "NWA/LIT/2026/004", title: "Nairobi Grace Academy — unfair termination claim", client: "NWA/C/0009", area: "litigation-dispute-resolution", matter_type: "Employment", stage: "filed", status: "active", priority: "medium", adv: amina, sup: njora, rate: 12000, value: 3200000, opened: 52, court: "Employment and Labour Relations Court at Nairobi", case_number: "ELRC E288 of 2026", judge: "Hon. Justice A. Nzei", opposing: "Ruth Anyango Owiti", counsel: "Otieno Ragot & Co.", desc: "Defending a claim for unfair termination, unpaid leave and service pay brought by a former head of department." },
  { file_ref: "NWA/FAM/2026/001", title: "Odhiambo — divorce and division of matrimonial property", client: "NWA/C/0007", area: "family-matrimonial", matter_type: "Divorce", stage: "hearing", status: "active", priority: "high", adv: amina, sup: njora, rate: 12000, value: 11200000, opened: 131, court: "High Court at Kisumu (Family Division)", case_number: "HCDIV E037 of 2025", judge: "Hon. Justice R. Aburili", opposing: "Brian Otieno Odhiambo", counsel: "Ochieng, Onyango & Co.", desc: "Petition for divorce on the ground of cruelty, with an accompanying claim for division of the matrimonial home and a rental property in Milimani, Kisumu." },
  { file_ref: "NWA/FAM/2026/002", title: "Estate of the late Peter Maina Njoroge (deceased)", client: "NWA/C/0010", area: "family-matrimonial", matter_type: "Succession", stage: "filed", status: "active", priority: "medium", adv: amina, sup: njora, rate: 12000, value: 23600000, opened: 109, court: "High Court at Nairobi (Family Division)", case_number: "HCSUCC E502 of 2026", judge: "Hon. Justice M. Thande", desc: "Petition for letters of administration intestate. Gazette notice published; awaiting expiry of the objection period before confirmation of the grant." },
  { file_ref: "NWA/TAX/2026/001", title: "Kilimo Fresh Exporters — VAT assessment objection", client: "NWA/C/0011", area: "tax-law", matter_type: "Tax objection", stage: "negotiation", status: "active", priority: "urgent", adv: njora, sup: njora, rate: 25000, value: 31400000, opened: 44, court: "Tax Appeals Tribunal", case_number: "TAT E211 of 2026", opposing: "Kenya Revenue Authority", desc: "Objection to an additional VAT assessment of KES 31,400,000 arising from the treatment of zero-rated export supplies. Notice of objection lodged and an appeal filed at the Tribunal." },
  { file_ref: "NWA/TAX/2026/002", title: "Chania Millers — corporation tax health check", client: "NWA/C/0004", area: "tax-law", matter_type: "Advisory", stage: "investigation", status: "active", priority: "low", adv: njora, sup: njora, rate: 25000, value: 0, opened: 27, desc: "Review of three years of corporation tax filings ahead of an anticipated KRA compliance check, with a view to voluntary disclosure where appropriate." },
  { file_ref: "NWA/PRC/2026/001", title: "Kilimo Fresh — request for review, Kiambu County tender", client: "NWA/C/0011", area: "procurement-law", matter_type: "Bid challenge", stage: "hearing", status: "active", priority: "high", adv: david, sup: njora, rate: 15000, value: 88000000, opened: 22, court: "Public Procurement Administrative Review Board", case_number: "PPARB APP 71 of 2026", opposing: "Kiambu County Government", desc: "Request for review challenging the award of a produce supply framework agreement on grounds of an unlawful evaluation of the technical bid." },
  { file_ref: "NWA/REP/2026/001", title: "Nairobi Grace Academy — lease of Kiambu Road campus", client: "NWA/C/0009", area: "real-estate-property-management", matter_type: "Lease", stage: "drafting", status: "active", priority: "medium", adv: grace, sup: njora, rate: 20000, value: 54000000, opened: 39, desc: "Negotiation and drafting of a fifteen-year lease of the new campus premises, including a rent review mechanism and provisions for tenant improvements." },
  { file_ref: "NWA/REP/2026/002", title: "Sarova Heights — Westlands service charge dispute", client: "NWA/C/0001", area: "real-estate-property-management", matter_type: "Tenancy dispute", stage: "negotiation", status: "on_hold", priority: "low", adv: grace, sup: njora, rate: 20000, value: 4600000, opened: 178, desc: "Dispute with the management company over service charge arrears and the adequacy of the sinking fund. On hold pending the outcome of the reconciliation exercise." },
  { file_ref: "NWA/CON/2025/003", title: "Transfer of L.R. Kiambu/Ruiru East/8841", client: "NWA/C/0010", area: "conveyancing", matter_type: "Transfer", stage: "closing", status: "closed", priority: "low", adv: grace, sup: njora, rate: 20000, value: 7200000, opened: 268, closed: 61, desc: "Transfer of a residential plot completed and registered. Title collected by the client." },
  { file_ref: "NWA/LIT/2025/009", title: "Bidii MFB v. Wekesa — realisation of security", client: "NWA/C/0003", area: "banking-finance", matter_type: "Enforcement", stage: "closing", status: "closed", priority: "medium", adv: njora, sup: njora, rate: 25000, value: 12300000, opened: 312, closed: 34, court: "High Court at Nairobi (Milimani Commercial Courts)", case_number: "HCCC E188 of 2025", opposing: "Nicholas Wekesa Simiyu", desc: "Facility settled in full following the issue of statutory notices. Charge discharged and the file closed." },
  { file_ref: "NWA/CON/2026/004", title: "Purchase of plot, Syokimau — Gitau", client: "NWA/C/0012", area: "conveyancing", matter_type: "Purchase", stage: "intake", status: "active", priority: "medium", adv: grace, sup: njora, rate: 20000, value: 3800000, opened: 6, desc: "Instructions taken on the purchase of a quarter-acre plot in Syokimau. Official search requested at the Machakos land registry." },
];

const matters = await insert("lf_matters", MATTERS.map((m) => ({
  file_ref: m.file_ref, title: m.title, client_id: C[m.client], practice_area_id: A[m.area],
  matter_type: m.matter_type, status: m.status, stage: m.stage, priority: m.priority,
  description: m.desc, court_name: m.court ?? null, case_number: m.case_number ?? null,
  judge: m.judge ?? null, opposing_party: m.opposing ?? null, opposing_counsel: m.counsel ?? null,
  responsible_advocate: m.adv, supervising_partner: m.sup, billing_type: "hourly",
  hourly_rate: m.rate, estimated_value: m.value, opened_on: daysAgo(m.opened),
  closed_on: m.closed ? daysAgo(m.closed) : null,
})), "matters");
const M = Object.fromEntries(matters.map((m) => [m.file_ref, m.id]));
const mid = (ref) => M[ref];

/* ---------------------------------------------------------- matter team */
await insert("lf_matter_team", matters.flatMap((m) => {
  const def = MATTERS.find((x) => x.file_ref === m.file_ref);
  const team = [{ matter_id: m.id, user_id: def.adv, role_on_matter: "responsible_advocate" }];
  if (def.sup !== def.adv) team.push({ matter_id: m.id, user_id: def.sup, role_on_matter: "supervising_partner" });
  if (def.court) team.push({ matter_id: m.id, user_id: peter, role_on_matter: "court_clerk" });
  return team;
}), "matter team assignments");

/* ------------------------------------------------------------- hearings */
const HEARINGS = [
  { m: "NWA/LIT/2026/001", d: -46, h: 9, type: "mention", purpose: "Mention for compliance with directions on filing of witness statements.", status: "attended", outcome: "Parties confirmed compliance. Matter set down for hearing.", adv: david, court: "High Court at Nairobi (Milimani Commercial Courts)", room: "Court 34" },
  { m: "NWA/LIT/2026/001", d: -18, h: 10, type: "hearing", purpose: "Hearing of the plaintiff's case — PW1 and PW2.", status: "adjourned", outcome: "Adjourned at the instance of the defence, counsel being indisposed. Costs thrown away awarded to the plaintiff.", next: 9, adv: david, court: "High Court at Nairobi (Milimani Commercial Courts)", room: "Court 34" },
  { m: "NWA/LIT/2026/001", d: 9, h: 10, type: "hearing", purpose: "Continued hearing of the plaintiff's case.", status: "scheduled", adv: david, court: "High Court at Nairobi (Milimani Commercial Courts)", room: "Court 34" },
  { m: "NWA/LIT/2026/002", d: 4, h: 9, type: "mention", purpose: "Mention to confirm filing of the defence and for directions.", status: "scheduled", adv: david, court: "Milimani Commercial Chief Magistrates' Court", room: "Court 12" },
  { m: "NWA/LIT/2026/003", d: -31, h: 9, type: "directions", purpose: "Directions on the report of the Land Registrar.", status: "attended", outcome: "Land Registrar directed to conduct a survey and file a report within 45 days.", adv: david, court: "Environment and Land Court at Nakuru", room: "Court 2" },
  { m: "NWA/LIT/2026/003", d: 16, h: 11, type: "mention", purpose: "Mention to confirm filing of the Land Registrar's report.", status: "scheduled", adv: david, court: "Environment and Land Court at Nakuru", room: "Court 2" },
  { m: "NWA/LIT/2026/004", d: 2, h: 9, type: "mention", purpose: "Mention for pre-trial directions under Rule 22.", status: "scheduled", adv: amina, court: "Employment and Labour Relations Court at Nairobi", room: "Court 7" },
  { m: "NWA/FAM/2026/001", d: -24, h: 11, type: "hearing", purpose: "Hearing of the petition — petitioner's evidence.", status: "attended", outcome: "Petitioner examined in chief and cross-examined. Matter part-heard.", adv: amina, court: "High Court at Kisumu (Family Division)", room: "Court 3" },
  { m: "NWA/FAM/2026/001", d: 23, h: 11, type: "hearing", purpose: "Continued hearing — respondent's evidence.", status: "scheduled", adv: amina, court: "High Court at Kisumu (Family Division)", room: "Court 3" },
  { m: "NWA/FAM/2026/002", d: 12, h: 9, type: "mention", purpose: "Mention for confirmation of the grant of letters of administration.", status: "scheduled", adv: amina, court: "High Court at Nairobi (Family Division)", room: "Court 41" },
  { m: "NWA/TAX/2026/001", d: 6, h: 10, type: "directions", purpose: "Directions on filing of the statement of facts and the tribunal bundle.", status: "scheduled", adv: njora, court: "Tax Appeals Tribunal", room: "TAT Hearing Room 1" },
  { m: "NWA/PRC/2026/001", d: 1, h: 9, type: "hearing", purpose: "Hearing of the request for review.", status: "scheduled", adv: david, court: "Public Procurement Administrative Review Board", room: "PPARB Boardroom" },
  { m: "NWA/PRC/2026/001", d: -9, h: 9, type: "mention", purpose: "Mention for directions and filing of responses by the procuring entity.", status: "attended", outcome: "Procuring entity directed to file its response within 5 days.", adv: david, court: "Public Procurement Administrative Review Board", room: "PPARB Boardroom" },
  { m: "NWA/BNK/2026/002", d: 30, h: 10, type: "mention", purpose: "Mention to record the consent on repayment terms.", status: "scheduled", adv: njora, court: "Milimani Commercial Chief Magistrates' Court", room: "Court 9" },
  { m: "NWA/LIT/2025/009", d: -40, h: 9, type: "ruling", purpose: "Ruling on the notice of motion for an order of sale.", status: "concluded", outcome: "Facility settled in full before the ruling. Suit marked as settled by consent.", adv: njora, court: "High Court at Nairobi (Milimani Commercial Courts)", room: "Court 30" },
];
await insert("lf_hearings", HEARINGS.map((h) => ({
  matter_id: mid(h.m), hearing_at: at(h.d, h.h), court: h.court, courtroom: h.room,
  judge: MATTERS.find((m) => m.file_ref === h.m)?.judge ?? null,
  type: h.type, purpose: h.purpose, appearing_advocate: h.adv, status: h.status,
  outcome: h.outcome ?? null, next_date: h.next ? daysAhead(h.next) : null,
})), "court diary entries");

/* ---------------------------------------------------------------- tasks */
const TASKS = [
  { m: "NWA/CON/2026/001", t: "Lodge the transfer for registration at Ardhi House", a: peter, due: 3, p: "high", c: "registry", s: "in_progress" },
  { m: "NWA/CON/2026/001", t: "Obtain land rates clearance certificate from Nairobi City County", a: peter, due: -2, p: "urgent", c: "registry", s: "todo" },
  { m: "NWA/CON/2026/001", t: "Confirm receipt of the balance of the purchase price", a: esther, due: 5, p: "medium", c: "client", s: "todo" },
  { m: "NWA/CON/2026/002", t: "Settle the standard form sale agreement for Phase II", a: grace, due: 7, p: "high", c: "drafting", s: "in_progress" },
  { m: "NWA/CON/2026/002", t: "Circulate the mortgage lender's undertaking template", a: grace, due: 12, p: "medium", c: "drafting", s: "todo" },
  { m: "NWA/BNK/2026/001", t: "File the debenture at the Companies Registry", a: peter, due: 1, p: "urgent", c: "filing", s: "todo" },
  { m: "NWA/BNK/2026/001", t: "Issue the legal opinion to the bank's credit committee", a: njora, due: 4, p: "high", c: "drafting", s: "todo" },
  { m: "NWA/BNK/2026/002", t: "Prepare consent orders for the three members who have proposed terms", a: njora, due: 8, p: "medium", c: "drafting", s: "todo" },
  { m: "NWA/LIT/2026/001", t: "Prepare PW2 for cross-examination", a: david, due: 7, p: "urgent", c: "general", s: "in_progress" },
  { m: "NWA/LIT/2026/001", t: "File and serve the supplementary list of documents", a: david, due: -1, p: "urgent", c: "filing", s: "todo" },
  { m: "NWA/LIT/2026/001", t: "Draw the bill for costs thrown away", a: esther, due: 10, p: "low", c: "general", s: "todo" },
  { m: "NWA/LIT/2026/002", t: "Serve the defence on Wafula & Co. Advocates", a: peter, due: 2, p: "high", c: "filing", s: "todo" },
  { m: "NWA/LIT/2026/003", t: "Follow up the Land Registrar on the survey report", a: peter, due: 6, p: "medium", c: "registry", s: "todo" },
  { m: "NWA/LIT/2026/004", t: "Draft the response to the statement of claim", a: amina, due: -3, p: "urgent", c: "drafting", s: "in_progress" },
  { m: "NWA/FAM/2026/001", t: "Prepare the respondent's cross-examination brief", a: amina, due: 18, p: "high", c: "general", s: "todo" },
  { m: "NWA/FAM/2026/002", t: "Diarise expiry of the gazette objection period", a: peter, due: 9, p: "medium", c: "compliance", s: "todo" },
  { m: "NWA/TAX/2026/001", t: "Compile the export documentation bundle for the Tribunal", a: njora, due: 4, p: "urgent", c: "drafting", s: "in_progress" },
  { m: "NWA/TAX/2026/002", t: "Review the 2024 corporation tax computation", a: njora, due: 14, p: "low", c: "general", s: "todo" },
  { m: "NWA/PRC/2026/001", t: "Settle written submissions for the Review Board", a: david, due: 0, p: "urgent", c: "drafting", s: "in_progress" },
  { m: "NWA/REP/2026/001", t: "Circulate the third draft of the lease to the landlord", a: grace, due: 5, p: "medium", c: "drafting", s: "todo" },
  { m: "NWA/CON/2026/004", t: "Apply for an official search at the Machakos land registry", a: peter, due: 2, p: "medium", c: "registry", s: "todo" },
  { m: "NWA/CON/2026/001", t: "Pay stamp duty and obtain the franking", a: peter, due: -14, p: "high", c: "registry", s: "done", done: 13 },
  { m: "NWA/LIT/2026/001", t: "File the plaintiff's witness statements", a: david, due: -30, p: "high", c: "filing", s: "done", done: 29 },
  { m: "NWA/FAM/2026/001", t: "Draft and file the divorce petition", a: amina, due: -120, p: "high", c: "drafting", s: "done", done: 119 },
  { m: "NWA/BNK/2026/002", t: "Issue statutory notices to all six members", a: njora, due: -40, p: "high", c: "compliance", s: "done", done: 38 },
  { m: null, t: "Reconcile the client account for the month", a: esther, due: 4, p: "high", c: "compliance", s: "todo" },
  { m: null, t: "Renew the firm's professional indemnity cover", a: esther, due: 21, p: "medium", c: "compliance", s: "todo" },
  { m: null, t: "Prepare the LSK annual practising certificate returns", a: esther, due: -5, p: "high", c: "compliance", s: "in_progress" },
];
await insert("lf_tasks", TASKS.map((t) => ({
  matter_id: t.m ? mid(t.m) : null, title: t.t, assignee_id: t.a, created_by: njora,
  due_date: t.due >= 0 ? daysAhead(t.due) : daysAgo(-t.due), priority: t.p,
  status: t.s, category: t.c, completed_at: t.done ? iso(today.getTime() - t.done * DAY) : null,
})), "tasks");

/* --------------------------------------------------------- time entries */
const NARRATIVES = {
  drafting: ["Drafting and settling the plaint and verifying affidavit", "Drafting the sale agreement and engrossing the same", "Settling the third draft of the lease", "Drafting the notice of objection", "Preparing written submissions", "Drafting the legal charge and debenture"],
  research: ["Research on the Advocates Remuneration Order as to scale fees", "Research on the treatment of zero-rated export supplies", "Reviewing authorities on unfair termination", "Research on adverse possession and boundary rectification"],
  court_attendance: ["Attending court for mention", "Attending court for hearing", "Attendance before the Review Board", "Attending court for directions"],
  client_meeting: ["Conference with client to take instructions", "Meeting the client to review the draft agreement", "Telephone attendance on the client reporting on progress"],
  correspondence: ["Letter to the opposing advocates", "Email correspondence with the client on the completion timetable", "Letter to the Land Registrar"],
  negotiation: ["Negotiating repayment terms with the defaulting members", "Without prejudice negotiations with opposing counsel"],
  filing: ["Filing and service of documents at the registry", "Lodging the transfer for registration", "Conducting an official search"],
  travel: ["Travel to Nakuru for the ELC hearing", "Travel to Ardhi House"],
};
const ACT_KEYS = Object.keys(NARRATIVES);

const timeRows = [];
let seed = 7;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

for (const m of MATTERS) {
  const entries = m.status === "closed" ? 5 : Math.max(4, Math.round(rand() * 12) + 3);
  const earners = [m.adv, m.sup, peter].filter((v, i, a) => a.indexOf(v) === i);
  for (let i = 0; i < entries; i++) {
    const act = pick(ACT_KEYS, Math.floor(rand() * ACT_KEYS.length) + i);
    const user = pick(earners, Math.floor(rand() * earners.length));
    const rate = user === peter ? 4000 : user === njora ? 25000 : user === grace ? 20000 : user === david ? 15000 : 12000;
    const hours = Math.round((rand() * 3.5 + 0.5) * 4) / 4;
    const age = Math.min(m.opened, Math.round(rand() * m.opened));
    const billable = rand() > 0.12;
    // roughly the older two-thirds of the work has already been billed
    const billed = m.status === "closed" || age > 45;
    timeRows.push({
      matter_id: mid(m.file_ref), user_id: user, work_date: daysAgo(age), hours,
      activity: act, description: pick(NARRATIVES[act], Math.floor(rand() * NARRATIVES[act].length)),
      rate, amount: rate * hours, billable, billed: billable && billed,
    });
  }
}
const times = await insert("lf_time_entries", timeRows, "time entries");

/* ---------------------------------------------------------- expenses */
const EXPENSE_DEFS = [
  ["court_filing", "Court filing fees — plaint and summons", 5000, "JUD/RCT/"],
  ["court_filing", "Filing fees — notice of motion", 3000, "JUD/RCT/"],
  ["search_fees", "Official search at the land registry", 500, "MOL/SR/"],
  ["stamp_duty", "Stamp duty on the transfer", 580000, "KRA/SD/"],
  ["process_server", "Process server — service of summons", 4500, "PS/"],
  ["transport", "Transport to Ardhi House and the county offices", 2500, "TR/"],
  ["printing", "Printing and binding of the court bundle", 7800, "PR/"],
  ["courier", "Courier of executed documents to Kisumu", 1800, "CR/"],
  ["expert_fees", "Valuation report", 45000, "VAL/"],
  ["search_fees", "Company search at the Companies Registry", 1000, "BRS/"],
];
const expenseRows = [];
for (const m of MATTERS) {
  const n = m.court ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const [category, description, base, prefix] = pick(EXPENSE_DEFS, Math.floor(rand() * EXPENSE_DEFS.length) + i);
    const age = Math.min(m.opened, Math.round(rand() * m.opened));
    const amount = category === "stamp_duty"
      ? Math.round(m.value * 0.04)
      : Math.round(base * (0.8 + rand() * 0.6));
    if (category === "stamp_duty" && m.area !== "conveyancing") continue;
    expenseRows.push({
      matter_id: mid(m.file_ref), user_id: peter, expense_date: daysAgo(age),
      category, description, amount: Math.max(500, amount), billable: true,
      billed: m.status === "closed" || age > 45,
      receipt_ref: prefix + Math.floor(10000 + rand() * 89999),
    });
  }
}
const expenses = await insert("lf_expenses", expenseRows, "disbursements");

/* -------------------------------------------------------- fee notes */
// Bill every matter whose work is already marked billed.
const invoiceRows = [];
const lineRows = [];
const paymentRows = [];
let invNo = 0, rctNo = 0;

const byMatter = new Map();
for (const t of times) {
  if (!t.billed) continue;
  const g = byMatter.get(t.matter_id) ?? { times: [], exps: [] };
  g.times.push(t);
  byMatter.set(t.matter_id, g);
}
for (const e of expenses) {
  if (!e.billed) continue;
  const g = byMatter.get(e.matter_id) ?? { times: [], exps: [] };
  g.exps.push(e);
  byMatter.set(e.matter_id, g);
}

const invoiceIdByMatter = new Map();
for (const [matterId, g] of byMatter) {
  const def = MATTERS.find((m) => mid(m.file_ref) === matterId);
  if (!def) continue;
  const fees = g.times.reduce((s, t) => s + Number(t.amount), 0);
  const disb = g.exps.reduce((s, e) => s + Number(e.amount), 0);
  if (fees + disb <= 0) continue;
  const vat = Math.round(fees * 0.16 * 100) / 100;
  const total = Math.round((fees + disb + vat) * 100) / 100;
  const issueAge = Math.max(4, Math.round(def.opened * 0.35));

  invNo += 1;
  const invoice_no = `INV-2026-${String(invNo).padStart(4, "0")}`;
  invoiceRows.push({
    invoice_no, client_id: C[def.client], matter_id: matterId,
    issue_date: daysAgo(issueAge), due_date: daysAgo(issueAge - 30),
    status: "sent", fees_total: fees, disbursements_total: disb,
    vat_rate: 16, vat_amount: vat, total, amount_paid: 0,
    notes: `Professional fees and disbursements — ${def.title}`, created_by: esther,
  });
  invoiceIdByMatter.set(matterId, { invoice_no, g, total, def, issueAge });
}

const invoices = await insert("lf_invoices", invoiceRows, "fee notes");
const invByNo = Object.fromEntries(invoices.map((i) => [i.invoice_no, i]));

for (const [matterId, meta] of invoiceIdByMatter) {
  const inv = invByNo[meta.invoice_no];
  meta.g.times.forEach((t, i) => lineRows.push({
    invoice_id: inv.id, kind: "fee",
    description: `${t.description} (${t.work_date})`,
    quantity: Number(t.hours), unit_price: Number(t.rate), amount: Number(t.amount), sort_order: i,
  }));
  meta.g.exps.forEach((e, i) => lineRows.push({
    invoice_id: inv.id, kind: "disbursement",
    description: `${e.description} (${e.expense_date})`,
    quantity: 1, unit_price: Number(e.amount), amount: Number(e.amount), sort_order: 1000 + i,
  }));

  await db.from("lf_time_entries").update({ invoice_id: inv.id })
    .in("id", meta.g.times.map((t) => t.id));
  await db.from("lf_expenses").update({ invoice_id: inv.id })
    .in("id", meta.g.exps.map((e) => e.id));
}
await insert("lf_invoice_lines", lineRows, "fee note lines");

/* -------------------------------------------------------- receipts */
const METHODS = ["mpesa", "bank_transfer", "cheque", "mpesa", "bank_transfer"];
const mpesaCode = () => {
  const s = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
  return Array.from({ length: 10 }, () => s[Math.floor(rand() * s.length)]).join("");
};

const invoiceUpdates = [];
let idx = 0;
for (const inv of invoices) {
  idx += 1;
  const meta = [...invoiceIdByMatter.values()].find((v) => v.invoice_no === inv.invoice_no);
  const roll = rand();
  let paid = 0, status = "sent";

  if (roll < 0.55) { paid = Number(inv.total); status = "paid"; }
  else if (roll < 0.78) { paid = Math.round(Number(inv.total) * (0.3 + rand() * 0.4) * 100) / 100; status = "part_paid"; }
  else { paid = 0; status = "sent"; }

  if (paid > 0) {
    const method = pick(METHODS, idx);
    rctNo += 1;
    paymentRows.push({
      receipt_no: `RCT-2026-${String(rctNo).padStart(4, "0")}`,
      invoice_id: inv.id, client_id: inv.client_id,
      payment_date: daysAgo(Math.max(1, meta.issueAge - 12 - Math.round(rand() * 10))),
      amount: paid, method,
      reference: method === "mpesa" ? mpesaCode()
        : method === "cheque" ? `CHQ ${Math.floor(100000 + rand() * 899999)}`
        : `RTGS/${Math.floor(1000000 + rand() * 8999999)}`,
      received_by: esther,
      notes: status === "part_paid" ? "Part payment on account" : null,
    });
  }
  invoiceUpdates.push({ id: inv.id, amount_paid: paid, status });
}
await insert("lf_payments", paymentRows, "receipts");

for (const u of invoiceUpdates) {
  await db.from("lf_invoices").update({ amount_paid: u.amount_paid, status: u.status }).eq("id", u.id);
}
console.log(`  ${String(invoiceUpdates.length).padStart(4)}  fee notes reconciled`);

/* -------------------------------------------------- client account */
const TRUST = [
  { c: "NWA/C/0002", m: "NWA/CON/2026/001", d: -88, dir: "in", type: "deposit", amt: 1450000, purpose: "10% deposit towards the purchase price — L.R. 209/14872", method: "bank_transfer" },
  { c: "NWA/C/0002", m: "NWA/CON/2026/001", d: -22, dir: "in", type: "deposit", amt: 580000, purpose: "Stamp duty and registration costs", method: "mpesa" },
  { c: "NWA/C/0002", m: "NWA/CON/2026/001", d: -19, dir: "out", type: "withdrawal", amt: 580000, purpose: "Payment of stamp duty to the Kenya Revenue Authority", method: "rtgs" },
  { c: "NWA/C/0001", m: "NWA/CON/2026/002", d: -120, dir: "in", type: "deposit", amt: 12000000, purpose: "Purchasers' deposits held pending completion — Ruaka Phase II", method: "bank_transfer" },
  { c: "NWA/C/0001", m: "NWA/CON/2026/002", d: -64, dir: "out", type: "transfer_to_office", amt: 3500000, purpose: "Release of completed unit proceeds to the developer", method: "rtgs" },
  { c: "NWA/C/0001", m: "NWA/CON/2026/002", d: -30, dir: "in", type: "deposit", amt: 6800000, purpose: "Further purchasers' deposits — units 18 to 24", method: "bank_transfer" },
  { c: "NWA/C/0006", m: "NWA/BNK/2026/002", d: -41, dir: "in", type: "deposit", amt: 2400000, purpose: "Recovery proceeds received from two members", method: "mpesa" },
  { c: "NWA/C/0006", m: "NWA/BNK/2026/002", d: -26, dir: "out", type: "transfer_to_office", amt: 2100000, purpose: "Remittance of recovery proceeds to the Sacco", method: "rtgs" },
  { c: "NWA/C/0010", m: "NWA/FAM/2026/002", d: -70, dir: "in", type: "deposit", amt: 900000, purpose: "Estate funds held pending confirmation of the grant", method: "cheque" },
  { c: "NWA/C/0005", m: "NWA/LIT/2026/003", d: -55, dir: "in", type: "deposit", amt: 350000, purpose: "Deposit towards survey costs and court fees", method: "mpesa" },
  { c: "NWA/C/0005", m: "NWA/LIT/2026/003", d: -33, dir: "out", type: "withdrawal", amt: 120000, purpose: "Payment of the Land Registrar's survey fees", method: "bank_transfer" },
  { c: "NWA/C/0007", m: "NWA/FAM/2026/001", d: -95, dir: "in", type: "deposit", amt: 250000, purpose: "Deposit on account of costs and disbursements", method: "mpesa" },
  { c: "NWA/C/0011", m: "NWA/TAX/2026/001", d: -20, dir: "in", type: "deposit", amt: 1800000, purpose: "Deposit held pending the outcome of the tax appeal", method: "bank_transfer" },
  { c: "NWA/C/0009", m: "NWA/REP/2026/001", d: -14, dir: "in", type: "deposit", amt: 4500000, purpose: "Lease deposit and first quarter rent held in escrow", method: "rtgs" },
];
await insert("lf_trust_transactions", TRUST.map((t) => ({
  client_id: C[t.c], matter_id: t.m ? mid(t.m) : null, txn_date: daysAgo(-t.d),
  direction: t.dir, type: t.type, amount: t.amt, purpose: t.purpose, method: t.method,
  reference: t.method === "mpesa" ? mpesaCode() : `REF/${Math.floor(100000 + rand() * 899999)}`,
  approved_by: esther,
})), "client account entries");

/* ------------------------------------------------------------ documents */
const DOC_DEFS = [
  ["Sale Agreement (executed)", "contract", "pdf", 412000, true],
  ["Official Search Certificate", "other", "pdf", 88000, true],
  ["Copy of Title Deed", "title_deed", "pdf", 640000, true],
  ["Plaint and Verifying Affidavit", "pleading", "pdf", 220000, false],
  ["Statement of Defence", "pleading", "pdf", 186000, false],
  ["Witness Statement — PW1", "affidavit", "docx", 74000, false],
  ["Court Order dated hearing", "court_order", "pdf", 96000, true],
  ["Letter to opposing advocates", "correspondence", "pdf", 42000, false],
  ["Legal Charge (engrossed)", "contract", "pdf", 380000, false],
  ["Valuation Report", "other", "pdf", 1240000, true],
  ["Client identification documents", "id_document", "pdf", 156000, false],
  ["Notice of Objection to KRA", "correspondence", "pdf", 118000, true],
  ["Draft Lease — third draft", "contract", "docx", 268000, true],
  ["Grant of Letters of Administration", "court_order", "pdf", 92000, true],
  ["Statutory Notice under the Land Act", "correspondence", "pdf", 64000, false],
];
const docRows = [];
for (const m of MATTERS) {
  const n = 2 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const [name, doc_type, ext, size, visible] = pick(DOC_DEFS, Math.floor(rand() * DOC_DEFS.length) + i);
    const age = Math.min(m.opened, Math.round(rand() * m.opened));
    docRows.push({
      matter_id: mid(m.file_ref), client_id: C[m.client],
      name: `${name} — ${m.file_ref.split("/").slice(-2).join("/")}`,
      doc_type, file_name: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.${ext}`,
      file_size: Math.round(size * (0.7 + rand() * 0.8)),
      mime_type: ext === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      version: 1 + Math.floor(rand() * 3),
      is_confidential: !visible && rand() > 0.6,
      client_visible: visible,
      tags: [m.area.split("-")[0], m.matter_type.toLowerCase()],
      uploaded_by: m.adv, created_at: iso(today.getTime() - age * DAY),
    });
  }
}
await insert("lf_documents", docRows, "documents");

/* --------------------------------------------------------------- leads */
const LEADS = [
  { name: "Caroline Mwende Musyoka", email: "c.musyoka@gmail.com", phone: "+254 720 118 445", area: "conveyancing", subject: "Purchase of an apartment in Syokimau", message: "I have signed an offer letter for a two-bedroom apartment and the developer has sent a sale agreement. I would like an advocate to review it before I sign and to act for me on the purchase.", src: "phone", status: "new", d: 1 },
  { name: "Brian Otieno Owade", email: "brian.owade@outlook.com", phone: "+254 733 990 214", area: "family-matrimonial", subject: "Child maintenance application", message: "I need advice on an application for maintenance and access to my two children following a separation.", src: "walk_in", status: "new", d: 2 },
  { name: "Halima Abdi Sheikh", phone: "+254 711 442 876", area: "litigation-dispute-resolution", subject: "Unpaid invoices from a county government", message: "My company supplied goods to a county government in 2024 and has not been paid KES 4.2 million despite several follow-ups.", src: "referral", status: "new", d: 4 },
  { name: "Peter Gitonga Muriuki", email: "gitonga.muriuki@gmail.com", phone: "+254 722 665 019", area: "tax-law", subject: "KRA demand notice", message: "I have received a demand notice for income tax arrears going back to 2021 and I dispute the assessment.", src: "phone", status: "contacted", d: 7 },
  { name: "Njeri Wachira", email: "njeri.wachira@kilimo.co.ke", phone: "+254 705 331 208", area: "procurement-law", subject: "Debarment proceedings", message: "Our company has been notified of debarment proceedings by a procuring entity and we need urgent representation.", src: "referral", status: "consultation_booked", d: 9 },
  { name: "Ali Mohamed Farah", email: "amfarah@gmail.com", phone: "+254 726 118 003", area: "banking-finance", subject: "Auction notice on my property", message: "A bank has issued a 45-day notice over my property in Eastleigh. I want to know what my options are.", src: "phone", status: "contacted", d: 12 },
  { name: "Grace Atieno Ouma", email: "g.ouma@gmail.com", phone: "+254 719 220 774", area: "real-estate-property-management", subject: "Tenant refusing to vacate", message: "My commercial tenant is eight months in arrears and refuses to vacate the premises on Ngong Road.", src: "walk_in", status: "consultation_booked", d: 15 },
  { name: "Mercy Wangari Gitau", email: "mercy.gitau@gmail.com", phone: "+254 719 887 231", area: "conveyancing", subject: "Transfer of a plot in Syokimau", message: "I am buying a quarter-acre plot and need an advocate to conduct the search and handle the transfer.", src: "referral", status: "converted", d: 21 },
  { name: "Dennis Kiplagat Bett", email: "dbett@gmail.com", phone: "+254 733 550 991", area: "litigation-dispute-resolution", subject: "Motor vehicle accident claim", message: "I was injured in an accident in December and the insurer has offered a settlement I believe is too low.", src: "phone", status: "lost", d: 34 },
  { name: "Rehema Salim Juma", email: "rehema.juma@gmail.com", phone: "+254 710 887 442", area: "family-matrimonial", subject: "Will and estate planning", message: "I would like to prepare a will and set up a simple trust for my three children.", src: "walk_in", status: "contacted", d: 5 },
];
await insert("lf_leads", LEADS.map((l) => ({
  name: l.name, email: l.email ?? null, phone: l.phone ?? null,
  practice_area_id: A[l.area], subject: l.subject, message: l.message,
  source: l.src ?? "phone",
  status: l.status, assigned_to: l.status === "new" ? null : njora,
  converted_client_id: l.status === "converted" ? C["NWA/C/0012"] : null,
  created_at: iso(today.getTime() - l.d * DAY),
})), "website enquiries");

/* ------------------------------------------------------------ messages */
const MESSAGES = [
  { c: "NWA/C/0002", m: "NWA/CON/2026/001", from: true, d: 26, body: "Good morning. I have sent the balance of the stamp duty as requested. Could you confirm receipt?" },
  { c: "NWA/C/0002", m: "NWA/CON/2026/001", from: false, u: "grace", d: 26, body: "Good morning Wanjiku. Received with thanks — KES 580,000 has been credited to our client account and a receipt has been issued. We will pay the duty to KRA today and franking should take three to five working days." },
  { c: "NWA/C/0002", m: "NWA/CON/2026/001", from: true, d: 12, body: "Thank you. Any news on the registration?" },
  { c: "NWA/C/0002", m: "NWA/CON/2026/001", from: false, u: "grace", d: 11, body: "The transfer is due to be lodged at Ardhi House this week. We are only waiting on the land rates clearance certificate from the county, which Peter is following up. I will update you as soon as it is lodged." },
  { c: "NWA/C/0002", m: null, from: true, d: 3, body: "Noted, thank you. Please also let me know what the final costs will look like." },
  { c: "NWA/C/0001", m: "NWA/CON/2026/002", from: true, d: 18, body: "Grace, we have four more purchasers ready to sign for units 25 to 28. Can you have the agreements out by Friday?" },
  { c: "NWA/C/0001", m: "NWA/CON/2026/002", from: false, u: "grace", d: 18, body: "Yes. The standard form for Phase II is being settled now and the four agreements will be with you by Thursday afternoon. Please send through the purchasers' KRA PINs and ID copies so we can complete the schedules." },
  { c: "NWA/C/0001", m: "NWA/CON/2026/002", from: true, d: 9, body: "Sent. Also, the bank has asked for our undertaking on the two mortgage purchasers." },
  { c: "NWA/C/0001", m: "NWA/CON/2026/002", from: false, u: "njora", d: 8, body: "We will issue the professional undertaking in the usual form once the lender confirms the disbursement date. I would prefer we do not release it before then." },
  { c: "NWA/C/0001", m: "NWA/REP/2026/002", from: true, d: 2, body: "Any movement on the service charge reconciliation with the management company?" },
];
await insert("lf_messages", MESSAGES.map((m) => ({
  client_id: C[m.c], matter_id: m.m ? mid(m.m) : null,
  sender_user_id: m.from
    ? portal.find((p) => p.client_id === C[m.c])?.id ?? null
    : (m.u === "grace" ? grace : m.u === "njora" ? njora : david),
  from_client: m.from, body: m.body,
  read_at: m.d > 4 ? iso(today.getTime() - (m.d - 1) * DAY) : null,
  created_at: iso(today.getTime() - m.d * DAY),
})), "messages");

/* --------------------------------------------------------------- notes */
const NOTES = [
  { m: "NWA/LIT/2026/001", u: david, d: 18, body: "Attendance at court for hearing. Defence counsel sought an adjournment on the ground of indisposition. The court granted the adjournment but awarded costs thrown away to the plaintiff, to be assessed. Matter set down for continued hearing." },
  { m: "NWA/LIT/2026/001", u: david, d: 44, kind: "strategy", body: "Reviewed the defence and counterclaim. The counterclaim on demurrage is weak on the documents — the delivery notes contradict it. Recommend we press for early trial rather than settle." },
  { m: "NWA/CON/2026/001", u: grace, d: 22, body: "Telephone attendance on the client confirming payment of stamp duty. Client informed that franking is expected within a week and registration thereafter." },
  { m: "NWA/FAM/2026/001", u: amina, d: 24, body: "Attendance at the hearing. The petitioner gave evidence and was cross-examined at length on the acquisition of the Milimani property. She held up well. Matter part-heard." },
  { m: "NWA/TAX/2026/001", u: njora, d: 15, kind: "strategy", body: "The assessment turns on whether the supplies to the Ugandan buyer were exports for VAT purposes. The export documentation is in order and the goods left the country — we have a strong case, but the Tribunal will want the customs entries in full." },
  { m: "NWA/BNK/2026/002", u: njora, d: 30, body: "Meeting with the Sacco's credit committee. Three of the six members have proposed repayment over 18 months. Advised the Sacco that consent orders would be preferable to continued enforcement in those three cases." },
  { m: "NWA/PRC/2026/001", u: david, d: 8, body: "The procuring entity's evaluation report does not disclose how the technical scores were arrived at. That, on its own, is a breach of section 80 of the PPAD Act and should be sufficient for the Board." },
];
await insert("lf_notes", NOTES.map((n) => ({
  matter_id: mid(n.m), user_id: n.u, kind: n.kind ?? "attendance", body: n.body,
  created_at: iso(today.getTime() - n.d * DAY),
})), "file notes");

/* ------------------------------------------------------------ activity */
const NAMES = Object.fromEntries(staff.map((s) => [s.id, s.full_name]));
const ACTIVITY = [
  { u: grace, a: "opened matter", t: "matter", l: "NWA/CON/2026/004 — Purchase of plot, Syokimau — Gitau", d: 6 },
  { u: esther, a: "receipted a payment", t: "payment", l: "RCT-2026-0009 — INV-2026-0009", d: 5 },
  { u: david, a: "diarised a court date", t: "hearing", l: "NWA/PRC/2026/001", d: 5 },
  { u: peter, a: "recorded a disbursement", t: "expense", l: "Court filing fees — notice of motion", d: 4 },
  { u: njora, a: "raised fee note", t: "invoice", l: "INV-2026-0011 — NWA/TAX/2026/001", d: 4 },
  { u: amina, a: "completed task", t: "task", l: "Draft and file the divorce petition", d: 3 },
  { u: grace, a: "sent a message", t: "message", l: "The transfer is due to be lodged at Ardhi House this week", d: 3 },
  { u: esther, a: "posted a client account entry", t: "client_account", l: "Lease deposit and first quarter rent held in escrow", d: 2 },
  { u: david, a: "recorded a hearing outcome", t: "hearing", l: "Procuring entity directed to file its response within 5 days", d: 2 },
  { u: njora, a: "converted an enquiry to a client", t: "client", l: "NWA/C/0012 — Mercy Wangari Gitau", d: 2 },
  { u: peter, a: "recorded 2.5h", t: "time", l: "NWA/CON/2026/001", d: 1 },
  { u: grace, a: "recorded 3h", t: "time", l: "NWA/CON/2026/002", d: 1 },
];
await insert("lf_activity", ACTIVITY.map((a) => ({
  user_id: a.u, actor_name: NAMES[a.u], action: a.a, entity_type: a.t,
  entity_label: a.l, created_at: iso(today.getTime() - a.d * DAY),
})), "activity log entries");

/* -------------------------------------------------------------- report */
console.log("\nDemo accounts — password: " + DEMO_PASSWORD);
for (const s of [...staff, ...portal]) {
  console.log(`  ${s.role.padEnd(18)} ${s.email}`);
}
console.log("\nSeed complete.\n");
