import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Scale } from "lucide-react";
import { db } from "@/lib/supabase";
import { getSession } from "@/lib/auth";
import { ROLE_LABEL, type Role } from "@/lib/types";
import LoginForm, { type DemoAccount } from "./LoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Staff and client sign-in for Njora Waweru & Associates.",
};

export const DEMO_PASSWORD = "demo1234";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(session.role === "client" ? "/portal" : "/app");

  const { data } = await db
    .from("lf_users")
    .select("email,full_name,title,role,colour,sort_order")
    .eq("is_demo", true)
    .eq("is_active", true)
    .order("sort_order");

  const demos: DemoAccount[] = (data ?? []).map((d) => ({
    email: d.email,
    full_name: d.full_name,
    title: d.title,
    role: d.role,
    colour: d.colour,
    blurb: `${ROLE_LABEL[d.role as Role] ?? d.role} · ${d.email}`,
  }));

  return (
    <div className="flex min-h-screen flex-col bg-parchment">
      <header className="border-b border-ink-800 bg-ink-900">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-md border border-brass-500/50 bg-brass-500/10">
              <Scale className="h-4 w-4 text-brass-400" strokeWidth={1.7} />
            </span>
            <span className="font-display text-base font-semibold text-white sm:text-lg">
              Njora Waweru <span className="text-brass-400">&amp;</span> Associates
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-ink-300 hover:text-brass-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back to website</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
        <div className="w-full max-w-5xl">
          <div className="mb-8 text-center">
            <p className="eyebrow">Practice Management System</p>
            <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink-900 sm:text-3xl">
              Staff &amp; Client Portal
            </h1>
          </div>
          <LoginForm demos={demos} demoPassword={DEMO_PASSWORD} />
        </div>
      </main>

      <footer className="border-t border-ink-100 py-5 text-center text-xs text-ink-400">
        © {new Date().getFullYear()} Njora Waweru &amp; Associates · Nairobi, Kenya
      </footer>
    </div>
  );
}
