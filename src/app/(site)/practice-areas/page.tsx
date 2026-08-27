import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { AREAS } from "@/lib/practice-areas";
import Icon from "@/components/site/Icon";

export const metadata: Metadata = {
  title: "Areas of Practice",
  description:
    "Conveyancing, real estate, banking & finance, litigation, family law, procurement and tax — the practice areas of Njora Waweru & Associates, Nairobi.",
};

export default function PracticeAreasPage() {
  return (
    <>
      <section className="border-b border-ink-100 bg-ink-900">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="eyebrow !text-brass-400">Our practice</p>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
            Areas of practice
          </h1>
          <p className="mt-5 max-w-2xl text-ink-200">
            Seven areas of law, served by advocates who practise in them daily. Select an area to
            see the work we do and how we approach it.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {AREAS.map((a) => (
            <article key={a.slug} className="card flex flex-col p-7">
              <div className="flex items-start gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-brass-200 bg-brass-100">
                  <Icon name={a.icon} className="h-5 w-5 text-brass-600" strokeWidth={1.7} />
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink-900">{a.name}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{a.summary}</p>
                </div>
              </div>

              <ul className="mt-5 flex-1 space-y-2">
                {a.bullets.slice(0, 4).map((b) => (
                  <li key={b} className="flex gap-2.5 text-sm text-ink-600">
                    <span className="mt-[.55rem] h-1 w-1 shrink-0 rounded-full bg-brass-500" />
                    {b}
                  </li>
                ))}
              </ul>

              <Link
                href={`/practice-areas/${a.slug}`}
                className="group mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brass-600"
              >
                Read more about {a.name.toLowerCase()}
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
