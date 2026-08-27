"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, AlertCircle, Send } from "lucide-react";
import { AREAS } from "@/lib/practice-areas";
import { submitEnquiry, type EnquiryState } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-brass w-full !py-3">
      {pending ? "Sending…" : (<>Send enquiry <Send className="h-4 w-4" /></>)}
    </button>
  );
}

export default function EnquiryForm({ defaultArea = "" }: { defaultArea?: string }) {
  const [state, action] = useActionState<EnquiryState, FormData>(submitEnquiry, {});

  if (state.ok) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" strokeWidth={1.6} />
        <h2 className="mt-4 font-display text-xl font-semibold text-ink-900">Enquiry received</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-500">
          Thank you. Your enquiry has been logged with our practice team and an advocate will be in
          touch. If the matter is urgent, please call us on{" "}
          <a href="tel:+254722368855" className="font-semibold text-brass-600">
            +254 722 368 855
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="card p-6 sm:p-8">
      <h2 className="font-display text-xl font-semibold text-ink-900">Make an enquiry</h2>
      <p className="mt-1.5 text-sm text-ink-500">
        Tell us briefly what you are dealing with. Nothing you send here creates an
        advocate–client relationship until we confirm instructions in writing.
      </p>

      {state.error && (
        <p className="mt-5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {state.error}
        </p>
      )}

      <div className="mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" name="name" required className="input" placeholder="e.g. Wanjiku Kamau" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" className="input" placeholder="you@example.com" />
          </div>
          <div>
            <label className="label" htmlFor="phone">Phone</label>
            <input id="phone" name="phone" className="input" placeholder="+254 7xx xxx xxx" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="area">Area of practice</label>
          <select id="area" name="area" defaultValue={defaultArea} className="input">
            <option value="">Not sure / other</option>
            {AREAS.map((a) => (
              <option key={a.slug} value={a.slug}>{a.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="subject">Subject</label>
          <input id="subject" name="subject" className="input" placeholder="e.g. Purchase of land in Ruiru" />
        </div>

        <div>
          <label className="label" htmlFor="message">How can we help?</label>
          <textarea
            id="message"
            name="message"
            required
            rows={5}
            className="input resize-y"
            placeholder="A short description of your matter…"
          />
        </div>
      </div>

      <div className="mt-6">
        <SubmitButton />
        <p className="mt-3 text-center text-xs text-ink-400">
          Your details are held in confidence and used only to respond to this enquiry.
        </p>
      </div>
    </form>
  );
}
