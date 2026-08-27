"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import * as icons from "lucide-react";
import type { LucideProps } from "lucide-react";
import { Menu, X, Scale, LogOut, Globe, ChevronDown } from "lucide-react";
import { NAV, NAV_GROUPS } from "@/lib/nav";
import { can, ROLE_LABEL, type Role } from "@/lib/types";
import { Avatar } from "@/components/ui";

function NavIcon({ name, className }: { name: string; className?: string }) {
  const Cmp =
    (icons as unknown as Record<string, React.ComponentType<LucideProps>>)[name] ?? icons.Circle;
  return <Cmp className={className} strokeWidth={1.8} />;
}

export default function Shell({
  user,
  children,
}: {
  user: { full_name: string; role: Role; title: string | null; colour: string | null; email: string };
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);

  const visible = NAV.filter((n) => n.perm === null || can(user.role, n.perm));

  const nav = (
    <nav className="space-y-6">
      {NAV_GROUPS.map((group) => {
        const items = visible.filter((n) => n.group === group);
        if (items.length === 0) return null;
        return (
          <div key={group}>
            <p className="px-3 pb-2 text-[.62rem] font-bold uppercase tracking-[.14em] text-ink-400/80">
              {group}
            </p>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active =
                  item.href === "/app" ? path === "/app" : path.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                        active
                          ? "bg-brass-500/15 font-semibold text-brass-300"
                          : "text-ink-200 hover:bg-ink-800 hover:text-white"
                      }`}
                    >
                      <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-parchment lg:flex">
      {/* --------------------------------------------------- desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-ink-800 bg-ink-900 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="flex h-16 items-center gap-3 border-b border-ink-800 px-5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-brass-500/50 bg-brass-500/10">
            <Scale className="h-4 w-4 text-brass-400" strokeWidth={1.7} />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-sm font-semibold leading-tight text-white">
              Njora Waweru <span className="text-brass-400">&amp;</span> Associates
            </span>
            <span className="block text-[.6rem] uppercase tracking-[.14em] text-ink-400">
              Practice Management
            </span>
          </span>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5">{nav}</div>

        <div className="border-t border-ink-800 p-3">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-300 transition-colors hover:bg-ink-800 hover:text-white"
          >
            <Globe className="h-4 w-4" strokeWidth={1.8} /> Public website
          </Link>
          <a
            href="/app/logout"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-300 transition-colors hover:bg-ink-800 hover:text-white"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.8} /> Sign out
          </a>
        </div>
      </aside>

      {/* ------------------------------------------------------ mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink-950/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-ink-900 shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-ink-800 px-4">
              <span className="font-display text-sm font-semibold text-white">
                Njora Waweru <span className="text-brass-400">&amp;</span> Associates
              </span>
              <button
                onClick={() => setOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-md text-ink-200"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-5">{nav}</div>
            <div className="border-t border-ink-800 p-3">
              <Link href="/" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-300">
                <Globe className="h-4 w-4" /> Public website
              </Link>
              <a href="/app/logout" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-300">
                <LogOut className="h-4 w-4" /> Sign out
              </a>
            </div>
          </aside>
        </div>
      )}

      {/* ------------------------------------------------------------- main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-ink-100 bg-parchment/95 px-4 backdrop-blur sm:px-6">
          <button
            onClick={() => setOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-lg border border-ink-200 bg-white text-ink-700 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="hidden min-w-0 flex-1 lg:block">
            <p className="truncate text-sm text-ink-400">
              {new Date().toLocaleDateString("en-KE", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>

          <div className="relative ml-auto">
            <button
              onClick={() => setMenu((v) => !v)}
              className="flex items-center gap-2.5 rounded-lg border border-ink-200 bg-white py-1.5 pl-1.5 pr-2.5 transition-colors hover:border-ink-300"
            >
              <Avatar name={user.full_name} colour={user.colour} size={30} />
              <span className="hidden min-w-0 text-left sm:block">
                <span className="block max-w-[10rem] truncate text-xs font-semibold text-ink-900">
                  {user.full_name}
                </span>
                <span className="block text-[.68rem] text-ink-400">{ROLE_LABEL[user.role]}</span>
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-ink-400" />
            </button>

            {menu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                <div className="card absolute right-0 z-20 mt-2 w-60 overflow-hidden p-0">
                  <div className="border-b border-ink-100 px-4 py-3">
                    <p className="text-sm font-semibold text-ink-900">{user.full_name}</p>
                    <p className="truncate text-xs text-ink-400">{user.email}</p>
                    <p className="mt-1 text-xs text-brass-600">{user.title ?? ROLE_LABEL[user.role]}</p>
                  </div>
                  <Link
                    href="/"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink-700 hover:bg-ink-50"
                  >
                    <Globe className="h-4 w-4 text-ink-400" /> Public website
                  </Link>
                  <a
                    href="/app/logout"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </a>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
