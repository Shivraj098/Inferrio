"use client";

import { useState } from "react";
import { LeadForm } from "./lead-form";
import type { EnsureReport } from "./use-shared-report";

function Reveal({ label, tone, children }: { label: string; tone: "brand" | "ink"; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  if (open) return <>{children}</>;
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={`h-11 rounded-lg px-5 text-[15px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${tone === "brand" ? "bg-brand" : "bg-ink"}`}
    >
      {label}
    </button>
  );
}

export function MeterlineAction({ ensureReport }: { ensureReport: EnsureReport }) {
  return (
    <Reveal label="Talk to Meterline" tone="brand">
      <LeadForm
        kind="talk_to_meterline"
        ensureReport={ensureReport}
        showDetails
        submitLabel="Request a conversation"
        purpose="We will pass your email, and any company, role and spend you add, to Meterline so they can follow up about these savings. We also email you the link to this report."
        successTitle="Request received"
      />
    </Reveal>
  );
}

export function PriceAlertAction({ ensureReport }: { ensureReport: EnsureReport }) {
  return (
    <Reveal label="Tell me when prices drop for my stack" tone="ink">
      <LeadForm
        kind="price_alerts"
        ensureReport={ensureReport}
        submitLabel="Add me to the list"
        purpose="We will use this address to tell you when prices change for the models in your report. We also email you the link to this report."
        successTitle="You're on the list"
      />
    </Reveal>
  );
}

export function SaveByEmailPanel({ ensureReport }: { ensureReport: EnsureReport }) {
  return (
    <section aria-labelledby="save-title" className="rounded-2xl border border-line bg-white p-5 sm:p-7">
      <h2 id="save-title" className="text-xl font-semibold tracking-tight">
        Save this report by email
      </h2>
      <p className="mt-1 max-w-xl text-[15px] text-muted">Get the link in your inbox so you can come back to it or forward it to your team. Company, role and spend are optional.</p>
      <div className="mt-4">
        <LeadForm
          kind="save_report"
          ensureReport={ensureReport}
          showDetails
          submitLabel="Email me the report"
          purpose="We will email you the link to this report. We won't add you to a mailing list."
          successTitle="Report saved"
        />
      </div>
    </section>
  );
}
