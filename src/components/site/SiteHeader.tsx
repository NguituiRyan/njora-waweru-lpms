"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, Scale, Phone } from "lucide-react";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/practice-areas", label: "Areas of Practice" },
  { href: "/team", label: "Our Team" },
  { href: "/contact", label: "Contact" },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const path = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-ink-800/60 bg-ink-900/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-3" onClick={() => setOpen(false)}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-brass-500/50 bg-brass-500/10 sm:h-10 sm:w-10">
            <Scale className="h-4.5 w-4.5 text-brass-400" strokeWidth={1.7} />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-[.95rem] font-semibold leading-tight text-white sm:text-lg">
              Njora Waweru <span className="text-brass-400">&amp;</span> Associates
            </span>
            <span className="hidden text-[.62rem] uppercase tracking-[.18em] text-ink-300 sm:block">
              Advocates · Nairobi
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {LINKS.map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`relative text-sm transition-colors ${
                  active ? "text-brass-400" : "text-ink-200 hover:text-white"
                }`}
              >
                {l.label}
                {active && <span className="absolute -bottom-1.5 left-0 h-px w-full bg-brass-400" />}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <a href="tel:+254722368855" className="hidden items-center gap-2 text-sm text-ink-200 hover:text-white xl:flex">
            <Phone className="h-4 w-4" strokeWidth={1.7} />
            +254 722 368 855
          </a>
          <Link href="/login" className="btn btn-brass hidden !px-4 !py-2 text-xs sm:inline-flex">
            Client Login
          </Link>
          <button
            onClick={() => setOpen((v) => !v)}
            className="grid h-10 w-10 place-items-center rounded-md text-ink-100 lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-ink-800 bg-ink-900 px-4 pb-5 pt-2 lg:hidden">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block border-b border-ink-800/70 py-3 text-sm text-ink-100"
            >
              {l.label}
            </Link>
          ))}
          <Link href="/login" onClick={() => setOpen(false)} className="btn btn-brass mt-4 w-full">
            Client Login
          </Link>
        </nav>
      )}
    </header>
  );
}
