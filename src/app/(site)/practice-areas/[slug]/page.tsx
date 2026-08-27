import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { AREAS, areaBySlug } from "@/lib/practice-areas";
import Icon from "@/components/site/Icon";

export function generateStaticParams() {
  return AREAS.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const area = areaBySlug(slug);
  if (!area) return { title: "Practice Area" };
  return { title: area.name, description: area.summary };
}

export default async function AreaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const area = areaBySlug(slug);
  if (!area) notFound();

  const others = AREAS.filter((a) => a.slug !== area.slug).slice(0, 3);

  return (
    <>
      <section className="border-b border-ink-100 bg-ink-900">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18">
          <Link
            href="/practice-areas"
            className="inline-flex items-center gap-1.5 text-sm text-ink-300 transition-colors hover:text-brass-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All areas of practice
          </Link>
          <div className="mt-6 flex items-start gap-5">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-brass-500/40 bg-brass-500/10">
              <Icon name={area.icon} className="h-6 w-6 text-brass-400" strokeWidth={1.6} />
            </span>
            <div>
              <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
                {area.name}
              </h1>
              <p className="mt-2 max-w-2xl text-ink-200">{area.summary}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="text-[.95rem] leading-relaxed text-ink-600">{area.description}</p>

            <h2 className="mt-10 font-display text-xl font-semibold text-ink-900">
              Work we handle in this area
            </h2>
            <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {area.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm text-ink-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-brass-600" strokeWidth={2.4} />
                  {b}
                </li>
              ))}
            </ul>
          </div>

          <aside className="space-y-5">
            <div className="card bg-ink-900 p-7 text-white">
              <h2 className="font-display text-lg font-semibold">Discuss a {area.name.toLowerCase()} matter</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-200">
                Send us the details and an advocate practising in this area will come back to you
                with a view on your options.
              </p>
              <Link href={`/contact?area=${area.slug}`} className="btn btn-brass mt-5 w-full">
                Make an enquiry <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="tel:+254722368855"
                className="mt-3 block text-center text-sm text-ink-300 hover:text-brass-400"
              >
                or call +254 722 368 855
              </a>
            </div>

            <div className="card p-6">
              <h3 className="text-xs font-bold uppercase tracking-[.1em] text-ink-400">
                Other areas
              </h3>
              <ul className="mt-4 space-y-3">
                {others.map((o) => (
                  <li key={o.slug}>
                    <Link
                      href={`/practice-areas/${o.slug}`}
                      className="group flex items-center gap-3 text-sm text-ink-700 hover:text-brass-600"
                    >
                      <Icon name={o.icon} className="h-4 w-4 shrink-0 text-brass-500" strokeWidth={1.7} />
                      <span className="flex-1">{o.name}</span>
                      <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
