"use server";

import { db } from "@/lib/supabase";

export type EnquiryState = { ok?: boolean; error?: string };

export async function submitEnquiry(
  _prev: EnquiryState,
  formData: FormData
): Promise<EnquiryState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const area = String(formData.get("area") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!name || !message) return { error: "Please give us your name and a short description." };
  if (!email && !phone) return { error: "Please leave either an email address or a phone number." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "That email address does not look right." };
  }

  // Resolve the selected practice area to its row so the enquiry lands in the
  // right queue inside the practice management system.
  let practice_area_id: string | null = null;
  if (area) {
    const { data } = await db
      .from("lf_practice_areas")
      .select("id")
      .eq("slug", area)
      .maybeSingle();
    practice_area_id = data?.id ?? null;
  }

  const { error } = await db.from("lf_leads").insert({
    name,
    email: email || null,
    phone: phone || null,
    practice_area_id,
    subject: subject || "Website enquiry",
    message,
    source: "website",
    status: "new",
  });

  if (error) return { error: "We could not send that just now. Please call us on +254 722 368 855." };

  await db.from("lf_activity").insert({
    actor_name: name,
    action: "submitted a website enquiry",
    entity_type: "lead",
    entity_label: subject || "Website enquiry",
  });

  return { ok: true };
}
