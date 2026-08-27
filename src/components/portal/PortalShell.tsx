"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Scale, LogOut, Menu, X, LayoutDashboard, Briefcase, ReceiptText, FileText, MessageSquare, Globe } from "lucide-react";
import { Avatar } from "@/components/ui";

const LINKS = [
  { href: "/portal", label: "Overview", Icon: LayoutDashboard },
  { href: "/portal/matters", label: "My matters", Icon: Briefcase },
  { href: "/portal/invoices", label: "Fee notes", Icon: ReceiptText },
  { href: "/portal/documents", label: "Documents", Icon: FileText },
  { href: "/portal/messages", label: "Messages", Icon: MessageSquare },
];

export default function PortalShell({
  user, children,
}: {
  user: { full_name: string; colour: string | null; email: string };
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-parchment">
      <header className="sticky top-0 z-40 border-b border-ink-800 bg-ink-900">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/portal" className="flex min-w-0 items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-brass-500/50 bg-brass-500/10">
              <Scale className="h-4 w-4 text-brass-400" strokeWidth={1.7} />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-sm font-semibold text-white sm:text-base">
                Njora Waweru <span className="text-brass-400">&amp;</span> Associates
              </span>
              <span className="hidden text-[.6rem] uppercase tracking-[.16em] text-ink-400 sm:block">
                Client Portal
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {LINKS.map(({ href, label, Icon }) => {
              const active = href === "/portal" ? path === "/portal" : path.startsWith(href);
              return (
                <Link key={href} href={href}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                    active ? "bg-brass-500/15 font-semibold text-brass-300" : "text-ink-200 hover:bg-ink-800 hover:text-white"
                  }`}>
                  <Icon className="h-4 w-4" strokeWidth={1.8} /> {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2.5 sm:flex">
              <Avatar name={user.full_name} colour={user.colour} size={30} />
              <span className="hidden text-xs text-ink-200 xl:block">{user.full_name}</span>
            </span>
            <a href="/app/logout" className="hidden items-center gap-1.5 rounded-lg border border-ink-700 px-3 py-2 text-xs text-ink-200 hover:bg-ink-800 sm:flex">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </a>
            <button onClick={() => setOpen((v) => !v)}
              className="grid h-10 w-10 place-items-center rounded-md text-ink-100 lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}>
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <nav className="border-t border-ink-800 px-4 pb-4 pt-2 lg:hidden">
            {LINKS.map(({ href, label, Icon }) => (
              <Link key={href} href={href} onClick={() => setOpen(false)}
                className="flex items-center gap-3 border-b border-ink-800/70 py-3 text-sm text-ink-100">
                <Icon className="h-4 w-4 text-brass-400" strokeWidth={1.8} /> {label}
              </Link>
            ))}
            <a href="/app/logout" className="flex items-center gap-3 py-3 text-sm text-ink-100">
              <LogOut className="h-4 w-4 text-brass-400" /> Sign out
            </a>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      <footer className="border-t border-ink-100 bg-white py-5">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 text-xs text-ink-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Njora Waweru &amp; Associates · Nairobi</p>
          <Link href="/" className="flex items-center gap-1.5 hover:text-brass-600">
            <Globe className="h-3.5 w-3.5" /> Public website
          </Link>
        </div>
      </footer>
    </div>
  );
}
