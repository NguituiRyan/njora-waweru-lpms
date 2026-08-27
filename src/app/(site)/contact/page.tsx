import type { Metadata } from "next";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import EnquiryForm from "./EnquiryForm";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact Njora Waweru & Associates — 5th Avenue Office Suites, 5th Ngong Avenue, Nairobi. +254 722 368 855.",
};

const DETAILS = [
  {
    icon: MapPin,
    label: "Chambers",
    lines: ["5th Avenue Office Suites, 2nd Floor, Suite No. 3", "5th Ngong Avenue, Nairobi, Kenya"],
  },
  {
    icon: Phone,
    label: "Telephone",
    lines: ["+254 722 368 855", "+254 20 2713 334", "020 2714 190"],
    hrefs: ["tel:+254722368855", "tel:+254202713334", "tel:0202714190"],
  },
  {
    icon: Mail,
    label: "Email",
    lines: ["admin@njorawaweruadvocates.com"],
    hrefs: ["mailto:admin@njorawaweruadvocates.com"],
  },
  {
    icon: Clock,
    label: "Office hours",
    lines: ["Monday – Friday, 8:30am – 5:30pm", "Saturday by appointment"],
  },
];

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string }>;
}) {
  const { area } = await searchParams;

  return (
    <>
      <section className="border-b border-ink-100 bg-ink-900">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="eyebrow !text-brass-400">Get in touch</p>
          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
            Contact us
          </h1>
          <p className="mt-5 max-w-2xl text-ink-200">
            Call the chambers, email us, or send an enquiry below. Enquiries submitted here go
            straight into our practice management system and are assigned to an advocate.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          <div className="space-y-5">
            {DETAILS.map((d) => (
              <div key={d.label} className="card flex gap-4 p-6">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-brass-200 bg-brass-100">
                  <d.icon className="h-4.5 w-4.5 text-brass-600" strokeWidth={1.7} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[.68rem] font-bold uppercase tracking-[.1em] text-ink-400">
                    {d.label}
                  </h2>
                  <div className="mt-1.5 space-y-0.5 text-sm text-ink-700">
                    {d.lines.map((line, i) =>
                      d.hrefs?.[i] ? (
                        <a key={line} href={d.hrefs[i]} className="block break-all hover:text-brass-600">
                          {line}
                        </a>
                      ) : (
                        <p key={line}>{line}</p>
                      )
                    )}
                  </div>
                </div>
              </div>
            ))}

            <div className="card overflow-hidden">
              <iframe
                title="Njora Waweru & Associates location — 5th Ngong Avenue, Nairobi"
                src="https://www.openstreetmap.org/export/embed.html?bbox=36.800%2C-1.302%2C36.820%2C-1.288&layer=mapnik&marker=-1.295%2C36.810"
                className="h-64 w-full border-0"
                loading="lazy"
              />
            </div>
          </div>

          <EnquiryForm defaultArea={area ?? ""} />
        </div>
      </section>
    </>
  );
}
