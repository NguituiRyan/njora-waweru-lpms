"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, ArrowRight, Eye, EyeOff, Zap } from "lucide-react";
import { Avatar } from "@/components/ui";
import { loginAction, type LoginState } from "./actions";

export type DemoAccount = {
  email: string;
  full_name: string;
  title: string | null;
  role: string;
  colour: string | null;
  blurb: string;
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-brass w-full !py-3">
      {pending ? "Signing in…" : (<>Sign in <ArrowRight className="h-4 w-4" /></>)}
    </button>
  );
}

export default function LoginForm({
  demos,
  demoPassword,
}: {
  demos: DemoAccount[];
  demoPassword: string;
}) {
  const [state, action] = useActionState<LoginState, FormData>(loginAction, {});
  const [show, setShow] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passRef = useRef<HTMLInputElement>(null);

  /** One-click demo: fill the real credentials and submit the real form. */
  function useDemo(email: string) {
    if (emailRef.current) emailRef.current.value = email;
    if (passRef.current) passRef.current.value = demoPassword;
    formRef.current?.requestSubmit();
  }

  const staff = demos.filter((d) => d.role !== "client");
  const clients = demos.filter((d) => d.role === "client");

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
      {/* ------------------------------------------------------ credentials */}
      <div className="card p-6 sm:p-8">
        <h1 className="font-display text-2xl font-semibold text-ink-900">Sign in</h1>
        <p className="mt-1.5 text-sm text-ink-500">
          Staff and clients of Njora Waweru &amp; Associates.
        </p>

        {state.error && (
          <p className="mt-5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {state.error}
          </p>
        )}

        <form ref={formRef} action={action} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="email">Email address</label>
            <input
              ref={emailRef}
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              className="input"
              placeholder="you@njorawaweruadvocates.com"
            />
          </div>

          <div>
            <label className="label" htmlFor="password">Password</label>
            <div className="relative">
              <input
                ref={passRef}
                id="password"
                name="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                required
                className="input pr-11"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center text-ink-400 hover:text-ink-700"
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <SubmitButton />
        </form>
      </div>

      {/* ------------------------------------------------------------ demos */}
      <div className="card overflow-hidden">
        <header className="flex items-center gap-2.5 border-b border-ink-100 bg-parchment-2 px-5 py-4">
          <Zap className="h-4 w-4 text-brass-600" strokeWidth={2} />
          <div>
            <h2 className="text-sm font-semibold text-ink-900">Demo accounts</h2>
            <p className="text-xs text-ink-400">
              Click any account to sign in instantly — password{" "}
              <code className="rounded bg-ink-100 px-1 py-0.5 font-mono text-[.7rem]">{demoPassword}</code>
            </p>
          </div>
        </header>

        <div className="max-h-[30rem] overflow-y-auto">
          <p className="bg-white px-5 pt-4 text-[.68rem] font-bold uppercase tracking-[.1em] text-ink-400">
            Firm staff
          </p>
          <ul className="divide-y divide-ink-50">
            {staff.map((d) => (
              <li key={d.email}>
                <button
                  onClick={() => useDemo(d.email)}
                  className="flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-ink-50"
                >
                  <Avatar name={d.full_name} colour={d.colour} size={38} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink-900">
                      {d.full_name}
                    </span>
                    <span className="block truncate text-xs text-ink-400">{d.blurb}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-300" />
                </button>
              </li>
            ))}
          </ul>

          {clients.length > 0 && (
            <>
              <p className="border-t border-ink-100 bg-white px-5 pt-4 text-[.68rem] font-bold uppercase tracking-[.1em] text-ink-400">
                Client portal
              </p>
              <ul className="divide-y divide-ink-50">
                {clients.map((d) => (
                  <li key={d.email}>
                    <button
                      onClick={() => useDemo(d.email)}
                      className="flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-ink-50"
                    >
                      <Avatar name={d.full_name} colour={d.colour} size={38} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink-900">
                          {d.full_name}
                        </span>
                        <span className="block truncate text-xs text-ink-400">{d.blurb}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-ink-300" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
