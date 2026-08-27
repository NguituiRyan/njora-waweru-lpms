import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Scale, Handshake, BookOpenText, Landmark } from "lucide-react";

export const metadata: Metadata = {
  title: "About the Firm",
  description:
    "Njora Waweru & Associates is a Nairobi law firm offering a full range of legal services to commercial and private clients.",
};

const VALUES = [
  {
    icon: Handshake,
    title: "Access",
    body: "One on one access to your lawyer at all times. The advocate you meet at instruction is the advocate who appears for you.",
  },
  {
    icon: BookOpenText,
    title: "Clarity",
    body: "Plain advice on your options, the likely cost and the likely timeline — before you commit, not after.",
  },
  {
    icon: Landmark,
    title: "Stewardship",
    body: "Client money is held in a separate client account and reconciled continuously, as the Advocates Act requires.",
  },
];

const MILESTONES: [string, string][] = [
  ["Instruction", "We meet, take your instructions in full, and open a file with a dedicated reference."],
  ["Strategy", "You receive a written view of the merits, the route we recommend and a fee estimate."],
  ["Conduct", "The matter is progressed, with every court date, filing and document logged to your portal."],
  ["Conclusion", "We close the file with a final account, and return any balance held on your behalf."],
];

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-ink-100 bg-ink-900">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="eyebrow !text-brass-400">About</p>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
            A Nairobi firm built around the client relationship.
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-5 text-[.95rem] leading-relaxed text-ink-600">
            <p className="font-display text-xl leading-relaxed text-ink-900">
              Njora Waweru &amp; Associates offers a full range of legal services to commercial and
              private clients, guiding them through their personal and business goals.
            </p>
            <p>
              The firm practises from chambers at 5th Avenue Office Suites on 5th Ngong Avenue in
              Nairobi. Our advocates are admitted to the High Court of Kenya and serve as
              Commissioners for Oaths and Notaries Public.
            </p>
            <p>
              We are deliberately structured so that a client is never handed from desk to desk. Each
              matter is assigned a responsible advocate and a supervising partner, and both remain
              with the file until it closes. That is what we mean by one on one access to your
              lawyer at all times — and it is why our clients tend to come back, and to send others.
            </p>
            <p>
              Our work spans conveyancing and real estate, banking and finance security work,
              litigation and dispute resolution before the Kenyan courts and tribunals, family and
              matrimonial matters, public procurement, and tax. Whether the instruction is the
              purchase of a first home in Kiambu or the perfection of a debenture over a
              manufacturing plant in Athi River, the standard of care is the same.
            </p>
            <p>
              Where a dispute can be resolved without a hearing, we will tell you so. Where it
              cannot, we prepare thoroughly and appear firmly.
            </p>
          </div>

          <aside className="space-y-4">
            {VALUES.map((v) => (
              <div key={v.title} className="card p-6">
                <span className="grid h-10 w-10 place-items-center rounded-lg border border-brass-200 bg-brass-100">
                  <v.icon className="h-4.5 w-4.5 text-brass-600" strokeWidth={1.7} />
                </span>
                <h2 className="mt-3.5 font-display text-base font-semibold text-ink-900">{v.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{v.body}</p>
              </div>
            ))}
          </aside>
        </div>
      </section>

      <section className="border-y border-ink-100 bg-parchment-2">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="eyebrow">How we work</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink-900">
            From instruction to conclusion
          </h2>

          <ol className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {MILESTONES.map(([title, body], i) => (
              <li key={title} className="card p-6">
                <span className="font-display text-3xl font-semibold text-brass-300">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-2 font-display text-base font-semibold text-ink-900">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="card flex flex-col items-start gap-6 p-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <Scale className="mt-1 h-7 w-7 shrink-0 text-brass-500" strokeWidth={1.5} />
            <div>
              <h2 className="font-display text-xl font-semibold text-ink-900">
                Meet the advocates who will handle your matter
              </h2>
              <p className="mt-1.5 text-sm text-ink-500">
                Our team, their practice areas and how to reach them directly.
              </p>
            </div>
          </div>
          <Link href="/team" className="btn btn-primary shrink-0">
            Our team <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
