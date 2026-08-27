import Link from "next/link";
import { Scale, Mail, Phone, MapPin } from "lucide-react";

const AREAS = [
  ["Conveyancing", "conveyancing"],
  ["Real Estate & Property", "real-estate-property-management"],
  ["Banking & Finance", "banking-finance"],
  ["Litigation & Dispute Resolution", "litigation-dispute-resolution"],
  ["Family & Matrimonial", "family-matrimonial"],
  ["Procurement Law", "procurement-law"],
  ["Tax Law", "tax-law"],
];

export default function SiteFooter() {
  return (
    <footer className="bg-ink-950 text-ink-300">
      <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-md border border-brass-500/50 bg-brass-500/10">
              <Scale className="h-5 w-5 text-brass-400" strokeWidth={1.7} />
            </span>
            <span className="font-display text-lg font-semibold text-white">
              Njora Waweru <span className="text-brass-400">&amp;</span> Associates
            </span>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed">
            A Nairobi-based law firm offering a full range of legal services to commercial and
            private clients. We take a personal interest in the legal well-being of our clients —
            one on one access to your lawyer at all times.
          </p>
          <p className="mt-5 text-xs text-ink-400">
            Advocates of the High Court of Kenya · Commissioners for Oaths · Notaries Public
          </p>
        </div>

        <div>
          <h3 className="mb-4 text-xs font-bold uppercase tracking-[.14em] text-white">Practice</h3>
          <ul className="space-y-2.5 text-sm">
            {AREAS.map(([label, slug]) => (
              <li key={slug}>
                <Link href={`/practice-areas/${slug}`} className="transition-colors hover:text-brass-400">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-xs font-bold uppercase tracking-[.14em] text-white">Contact</h3>
          <ul className="space-y-3.5 text-sm">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brass-500" strokeWidth={1.7} />
              <span>5th Avenue Office Suites, 2nd Floor, Suite No. 3,<br />5th Ngong Avenue, Nairobi</span>
            </li>
            <li className="flex gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brass-500" strokeWidth={1.7} />
              <span>
                <a href="tel:+254722368855" className="block hover:text-brass-400">+254 722 368 855</a>
                <a href="tel:+254202713334" className="block hover:text-brass-400">+254 20 2713 334</a>
              </span>
            </li>
            <li className="flex gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brass-500" strokeWidth={1.7} />
              <a href="mailto:admin@njorawaweruadvocates.com" className="break-all hover:text-brass-400">
                admin@njorawaweruadvocates.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-ink-800/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Njora Waweru &amp; Associates. All rights reserved.</p>
          <p className="text-ink-400">
            Staff &amp; client portal ·{" "}
            <Link href="/login" className="text-brass-400 hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
