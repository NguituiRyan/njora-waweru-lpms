import Link from "next/link";
import type { Metadata } from "next";
import { Mail, Phone, ArrowRight } from "lucide-react";
import { db } from "@/lib/supabase";
import { Avatar } from "@/components/ui";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Our Team",
  description:
    "The advocates and staff of Njora Waweru & Associates — admitted to the High Court of Kenya.",
};

type Member = {
  id: string;
  full_name: string;
  title: string | null;
  bio: string | null;
  email: string;
  phone: string | null;
  colour: string | null;
  lsk_number: string | null;
};

export default async function TeamPage() {
  const { data } = await db
    .from("lf_users")
    .select("id,full_name,title,bio,email,phone,colour,lsk_number")
    .eq("show_on_website", true)
    .eq("is_active", true)
    .order("sort_order");

  const team = (data ?? []) as Member[];

  return (
    <>
      <section className="border-b border-ink-100 bg-ink-900">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="eyebrow !text-brass-400">The people</p>
          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
            Our team
          </h1>
          <p className="mt-5 max-w-2xl text-ink-200">
            Advocates of the High Court of Kenya, supported by a clerking and accounts team. The
            advocate assigned to your matter stays with it from instruction to conclusion.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        {team.length === 0 ? (
          <p className="text-sm text-ink-400">Team profiles are being updated.</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((m) => (
              <article key={m.id} className="card flex flex-col p-6">
                <div className="flex items-center gap-4">
                  <Avatar name={m.full_name} colour={m.colour} size={56} />
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-semibold leading-tight text-ink-900">
                      {m.full_name}
                    </h2>
                    <p className="mt-0.5 text-sm text-brass-600">{m.title}</p>
                  </div>
                </div>

                {m.bio && (
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-ink-500">{m.bio}</p>
                )}

                <dl className="mt-5 space-y-2 border-t border-ink-100 pt-4 text-sm">
                  {m.lsk_number && (
                    <div className="flex items-center gap-2 text-xs text-ink-400">
                      <span className="font-semibold uppercase tracking-wider">LSK</span>
                      {m.lsk_number}
                    </div>
                  )}
                  <a
                    href={`mailto:${m.email}`}
                    className="flex items-center gap-2 break-all text-ink-600 hover:text-brass-600"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0 text-brass-500" strokeWidth={1.8} />
                    {m.email}
                  </a>
                  {m.phone && (
                    <a
                      href={`tel:${m.phone.replace(/\s/g, "")}`}
                      className="flex items-center gap-2 text-ink-600 hover:text-brass-600"
                    >
                      <Phone className="h-3.5 w-3.5 shrink-0 text-brass-500" strokeWidth={1.8} />
                      {m.phone}
                    </a>
                  )}
                </dl>
              </article>
            ))}
          </div>
        )}

        <div className="card mt-10 flex flex-col items-start gap-5 bg-parchment-2 p-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink-900">
              Not sure who you need to speak to?
            </h2>
            <p className="mt-1.5 text-sm text-ink-500">
              Send us your enquiry and we will route it to the right advocate.
            </p>
          </div>
          <Link href="/contact" className="btn btn-primary shrink-0">
            Make an enquiry <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
