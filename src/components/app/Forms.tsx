"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Plus, Search, X } from "lucide-react";
import type { ActionState } from "@/lib/actions";

/* ------------------------------------------------------------ submit button */
export function SubmitBtn({
  label, pendingLabel, className = "btn btn-primary",
}: { label: string; pendingLabel?: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? (pendingLabel ?? "Saving…") : label}
    </button>
  );
}

/* -------------------------------------------------------------- modal form */
export function ModalForm({
  trigger, title, description, action, submitLabel, children, wide = false,
}: {
  trigger: string;
  title: string;
  description?: string;
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  submitLabel: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});
  const router = useRouter();
  const closedOn = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (state.ok && closedOn.current !== state.message) {
      closedOn.current = state.message;
      setOpen(false);
      router.refresh();
    }
  }, [state, router]);

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn btn-primary">
        <Plus className="h-4 w-4" /> {trigger}
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center">
          <div className="absolute inset-0 bg-ink-950/50" onClick={() => setOpen(false)} />
          <div
            className={`relative max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${
              wide ? "sm:max-w-3xl" : "sm:max-w-lg"
            }`}
          >
            <header className="sticky top-0 flex items-start justify-between gap-4 border-b border-ink-100 bg-white px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink-900">{title}</h2>
                {description && <p className="mt-0.5 text-xs text-ink-400">{description}</p>}
              </div>
              <button
                onClick={() => setOpen(false)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-400 hover:bg-ink-50"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <form action={formAction} className="px-5 py-5">
              {state.error && (
                <p className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {state.error}
                </p>
              )}
              <div className="space-y-4">{children}</div>
              <div className="mt-6 flex justify-end gap-2">
                <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost">
                  Cancel
                </button>
                <SubmitBtn label={submitLabel} />
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

/* --------------------------------------------------------------- flat form */
export function ActionForm({
  action, submitLabel, children, className = "",
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  submitLabel: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});
  const router = useRouter();
  const seen = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (state.ok && seen.current !== state.message) {
      seen.current = state.message;
      router.refresh();
    }
  }, [state, router]);

  return (
    <form action={formAction} className={className}>
      {state.error && (
        <p className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {state.error}
        </p>
      )}
      {state.ok && state.message && (
        <p className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {state.message}
        </p>
      )}
      <div className="space-y-4">{children}</div>
      <div className="mt-5">
        <SubmitBtn label={submitLabel} className="btn btn-primary w-full" />
      </div>
    </form>
  );
}

/* ---------------------------------------------------------------- filters */
export function Toolbar({
  searchPlaceholder = "Search…",
  filters = [],
}: {
  searchPlaceholder?: string;
  filters?: { name: string; label: string; options: [string, string][] }[];
}) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");

  function push(next: URLSearchParams) {
    const s = next.toString();
    router.push(s ? `${path}?${s}` : path);
  }

  function setParam(name: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    push(next);
  }

  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get("q") ?? "") !== q) setParam("q", q);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const active = filters.some((f) => params.get(f.name)) || params.get("q");

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <div className="relative min-w-0 flex-1 sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={searchPlaceholder}
          className="input !pl-9"
        />
      </div>

      {filters.map((f) => (
        <select
          key={f.name}
          value={params.get(f.name) ?? ""}
          onChange={(e) => setParam(f.name, e.target.value)}
          className="input !w-auto !py-2 text-sm"
          aria-label={f.label}
        >
          <option value="">{f.label}: all</option>
          {f.options.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      ))}

      {active && (
        <button onClick={() => router.push(path)} className="btn btn-ghost !py-2 text-xs">
          <X className="h-3.5 w-3.5" /> Clear
        </button>
      )}
    </div>
  );
}

/* --------------------------------------------------------- field wrappers */
export function TextField({
  name, label, type = "text", required, defaultValue, placeholder, step,
}: {
  name: string; label: string; type?: string; required?: boolean;
  defaultValue?: string | number; placeholder?: string; step?: string;
}) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input
        id={name} name={name} type={type} required={required} step={step}
        defaultValue={defaultValue} placeholder={placeholder} className="input"
      />
    </div>
  );
}

export function SelectField({
  name, label, options, defaultValue, required, placeholder,
}: {
  name: string; label: string; options: [string, string][];
  defaultValue?: string; required?: boolean; placeholder?: string;
}) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <select id={name} name={name} defaultValue={defaultValue ?? ""} required={required} className="input">
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </div>
  );
}

export function TextArea({
  name, label, rows = 3, placeholder, defaultValue, required,
}: {
  name: string; label: string; rows?: number;
  placeholder?: string; defaultValue?: string; required?: boolean;
}) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <textarea
        id={name} name={name} rows={rows} placeholder={placeholder}
        defaultValue={defaultValue} required={required} className="input resize-y"
      />
    </div>
  );
}

export function CheckField({
  name, label, defaultChecked = true,
}: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-700">
      <input
        type="checkbox" name={name} defaultChecked={defaultChecked}
        className="h-4 w-4 rounded border-ink-300 accent-[#b08d57]"
      />
      {label}
    </label>
  );
}
