import Link from "next/link";
import { ArrowRight, Check, Scale, ShieldCheck, Clock3, Users2 } from "lucide-react";
import { AREAS } from "@/lib/practice-areas";
import Icon from "@/components/site/Icon";

const PILLARS = [
  {
    icon: Users2,
    title: "One on one access",
    body: "You deal with the advocate handling your file — not a call centre. Direct lines, direct answers.",
  },
  {
    icon: ShieldCheck,
    title: "A personal interest",
    body: "We take a personal interest in the legal well-being of our clients, commercial and private alike.",
  },
  {
    icon: Clock3,
    title: "Kept informed",
    body: "Every client sees their matters, court dates, documents and invoices in our secure client portal.",
  },
];

const CREDENTIALS: [string, string][] = [
  ["7", "Areas of practice"],
  ["High Court", "of Kenya — admitted advocates"],
  ["Notaries", "Public & Commissioners for Oaths"],
  ["Nairobi", "5th Ngong Avenue chambers"],
];

const ASSURANCES = [
  "Advocates of the High Court of Kenya",
  "Commissioners for Oaths and Notaries Public",
  "Chambers on 5th Ngong Avenue, Nairobi",
  "Secure online portal for every client",
];

export default function HomePage() {
  return (
    <>
      {/* --------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden bg-ink-900">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #b08d57 0, transparent 45%), radial-gradient(circle at 80% 0%, #4a6d8c 0, transparent 40%)",
          }}
        />
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: "repeating-linear-gradient(90deg, #fff 0 1px, transparent 1px 64px)" }}
        />

        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:py-32">
          <div className="rise max-w-3xl">
            <p className="eyebrow !text-brass-400">Advocates · Nairobi, Kenya</p>
            <h1 className="mt-4 font-display text-[2.1rem] font-semibold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
              A full range of legal services to{" "}
              <span className="text-brass-400">commercial and private</span> clients.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-ink-200 sm:text-lg">
              Njora Waweru &amp; Associates guides clients through their personal and business goals
              — conveyancing and property, banking and finance, litigation, family law, procurement
              and tax. One on one access to your lawyer at all times.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/contact" className="btn btn-brass !px-6 !py-3">
                Request a consultation <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/practice-areas"
                className="btn !border-ink-600 !bg-transparent !px-6 !py-3 text-ink-100 hover:!bg-ink-800"
              >
                Areas of practice
              </Link>
            </div>
          </div>
        </div>

        <div className="relative border-t border-ink-800 bg-ink-950/60">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 px-4 sm:px-6 lg:grid-cols-4 lg:divide-x lg:divide-ink-800">
            {CREDENTIALS.map(([big, small]) => (
              <div key={small} className="px-2 py-6 lg:px-6">
                <dt className="font-display text-xl font-semibold text-brass-400 sm:text-2xl">{big}</dt>
                <dd className="mt-1 text-xs leading-snug text-ink-300 sm:text-sm">{small}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ----------------------------------------------------- practice areas */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="max-w-2xl">
          <p className="eyebrow">What we do</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink-900 sm:text-4xl">
            Areas of practice
          </h2>
          <p className="mt-4 text-ink-500">
            Seven practice areas, one firm. Each matter is led by an advocate who stays with it from
            instruction to conclusion.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {AREAS.map((a) => (
            <Link
              key={a.slug}
              href={`/practice-areas/${a.slug}`}
              className="group card flex flex-col p-6 transition-all hover:-translate-y-1 hover:border-brass-300"
            >
              <span className="grid h-11 w-11 place-items-center rounded-lg border border-brass-200 bg-brass-100">
                <Icon name={a.icon} className="h-5 w-5 text-brass-600" strokeWidth={1.7} />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-ink-900">{a.name}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-500">{a.summary}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brass-600">
                Learn more
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------- why us */}
      <section className="border-y border-ink-100 bg-parchment-2">
        <div className="mx-auto grid grid-cols-1 max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-2">
          <div>
            <p className="eyebrow">The firm</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink-900 sm:text-4xl">
              We take a personal interest in the legal well-being of our clients.
            </h2>
            <p className="mt-5 leading-relaxed text-ink-600">
              Njora Waweru &amp; Associates is a Nairobi law firm built around a simple idea: a
              client should always know who is handling their matter, what stage it has reached, and
              what happens next. We act for banks and developers, for families and estates, for
              businesses in dispute and for individuals buying their first home.
            </p>
            <ul className="mt-7 space-y-3">
              {ASSURANCES.map((t) => (
                <li key={t} className="flex items-start gap-3 text-sm text-ink-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-brass-600" strokeWidth={2.4} />
                  {t}
                </li>
              ))}
            </ul>
            <Link href="/about" className="btn btn-primary mt-8">
              More about the firm <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4">
            {PILLARS.map((p) => (
              <div key={p.title} className="card flex gap-4 p-6">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-ink-900">
                  <p.icon className="h-5 w-5 text-brass-400" strokeWidth={1.7} />
                </span>
                <div>
                  <h3 className="font-display text-base font-semibold text-ink-900">{p.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{p.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- cta */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="relative overflow-hidden rounded-2xl bg-ink-900 px-6 py-14 text-center sm:px-12">
          <div
            aria-hidden
            className="absolute inset-0 opacity-10"
            style={{ backgroundImage: "radial-gradient(circle at 50% 0%, #b08d57 0, transparent 60%)" }}
          />
          <div className="relative">
            <Scale className="mx-auto h-8 w-8 text-brass-400" strokeWidth={1.5} />
            <h2 className="mt-5 font-display text-2xl font-semibold text-white sm:text-3xl">
              Speak to an advocate about your matter
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-ink-200">
              Tell us what you are dealing with. We will come back to you with a clear view of your
              options, what it is likely to cost, and how long it should take.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/contact" className="btn btn-brass !px-6 !py-3">
                Make an enquiry <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="tel:+254722368855"
                className="btn !border-ink-600 !bg-transparent !px-6 !py-3 text-ink-100 hover:!bg-ink-800"
              >
                +254 722 368 855
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
