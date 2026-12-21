"use client";

import { useId, useState, type FormEvent } from "react";
import { submitLead } from "@/lib/leads/client";
import { SPEND_BANDS, type LeadKind } from "@/lib/leads/schema";
import { controlClass } from "@/components/ui/field";
import type { EnsureReport } from "./use-shared-report";

interface Props {
  kind: LeadKind;
  ensureReport: EnsureReport;
  submitLabel: string;
  /** Show company, role and spend band. */
  showDetails?: boolean;
  /** What the address will be used for, said plainly above the button. */
  purpose: string;
  successTitle: string;
}

type State = { kind: "idle" } | { kind: "sending" } | { kind: "done"; emailed: boolean; url: string } | { kind: "error"; message: string };

export function LeadForm({ kind, ensureReport, submitLabel, showDetails = false, purpose, successTitle }: Props) {
  const uid = useId();
  const [state, setState] = useState<State>({ kind: "idle" });
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [website, setWebsite] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setState({ kind: "sending" });
    const ensured = await ensureReport();
    if (!ensured.ok) {
      setState({ kind: "error", message: ensured.message });
      return;
    }
    const outcome = await submitLead({ kind, reportId: ensured.report.id, email, company, role, spendBand: spendBand || undefined, website });
    setState(outcome.ok ? { kind: "done", emailed: outcome.emailed, url: outcome.reportUrl } : { kind: "error", message: outcome.message });
  }

  if (state.kind === "done") {
    return (
      <div role="status" className="rounded-xl border border-ok/30 bg-white p-4">
        <p className="font-semibold text-ok">{successTitle}</p>
        <p className="mt-1 text-[15px] text-ink/85">
          {state.emailed ? "We have emailed you the link to your report." : "We could not send an email right now, so keep this link:"}
        </p>
        {!state.emailed ? (
          <p className="mt-1 break-all text-[15px]">
            <a className="text-brand underline" href={state.url}>
              {state.url}
            </a>
          </p>
        ) : null}
      </div>
    );
  }

  const sending = state.kind === "sending";
  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-line bg-white p-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor={`${uid}-email`} className="text-sm font-medium">
            Email
          </label>
          <input id={`${uid}-email`} type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className={controlClass} placeholder="you@company.com" />
        </div>
        {showDetails ? (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${uid}-company`} className="text-sm font-medium">
                Company <span className="font-normal text-muted">(optional)</span>
              </label>
              <input id={`${uid}-company`} autoComplete="organization" maxLength={120} value={company} onChange={(e) => setCompany(e.target.value)} className={controlClass} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${uid}-role`} className="text-sm font-medium">
                Role <span className="font-normal text-muted">(optional)</span>
              </label>
              <input id={`${uid}-role`} autoComplete="organization-title" maxLength={120} value={role} onChange={(e) => setRole(e.target.value)} className={controlClass} />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor={`${uid}-band`} className="text-sm font-medium">
                Monthly LLM spend <span className="font-normal text-muted">(optional)</span>
              </label>
              <select id={`${uid}-band`} value={spendBand} onChange={(e) => setSpendBand(e.target.value)} className={controlClass}>
                <option value="">Prefer not to say</option>
                {SPEND_BANDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : null}
        {/* Honeypot: invisible to people, tempting to bots. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label htmlFor={`${uid}-website`}>Website</label>
          <input id={`${uid}-website`} tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>
      </div>
      <p className="mt-3 text-[13px] leading-snug text-muted">{purpose}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={sending || email.trim() === ""} className="h-11 rounded-lg bg-brand px-5 text-[15px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60">
          {sending ? "Saving…" : submitLabel}
        </button>
      </div>
      {state.kind === "error" ? (
        <p role="alert" className="mt-3 rounded-lg border border-danger/30 bg-red-50 px-4 py-3 text-[15px] text-red-900">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
