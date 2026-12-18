"use client";

import { useId, useState } from "react";
import { MAX_INPUT_CHARS } from "@/lib/intake/config";
import { requestIntake } from "@/lib/intake/client";
import { useWorkloadStore } from "@/lib/workload/store";
import type { ReviewLine } from "@/lib/workload/notes";
import { cn } from "@/lib/utils";

const EXAMPLE =
  "We run a support bot on a flagship model, about 40k chats a month with a long system prompt, plus a nightly job that tags 200k tickets.";

interface Props {
  onApplied: (lines: ReviewLine[], warnings: string[]) => void;
}

export function IntakePanel({ onApplied }: Props) {
  const uid = useId();
  const applyIntake = useWorkloadStore((s) => s.applyIntake);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "loading">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setStatus("loading");
    const outcome = await requestIntake(text);
    setStatus("idle");
    if (!outcome.ok) {
      // Failure never blocks the user: the manual form below is untouched.
      setError(outcome.message);
      return;
    }
    applyIntake(outcome.lines);
    onApplied(outcome.lines, outcome.warnings);
    setText("");
  }

  const tooLong = text.length > MAX_INPUT_CHARS;
  const empty = text.trim().length === 0;

  return (
    <section aria-labelledby={`${uid}-title`} className="rounded-2xl border border-line bg-white p-5 sm:p-7">
      <h2 id={`${uid}-title`} className="text-lg font-semibold tracking-tight">
        Describe your workloads in plain English
      </h2>
      <p className="mt-1 text-[15px] text-muted">
        Optional. We turn your description into form fields you can check and edit. You can always fill in the form below
        instead.
      </p>

      <label htmlFor={`${uid}-text`} className="sr-only">
        Workload description
      </label>
      <textarea
        id={`${uid}-text`}
        rows={4}
        value={text}
        disabled={status === "loading"}
        onChange={(e) => setText(e.target.value)}
        aria-describedby={`${uid}-privacy ${uid}-count`}
        placeholder="e.g. a support bot on GPT, 40k chats a month, long system prompt, plus a nightly job that tags 200k tickets"
        className="mt-4 w-full resize-y rounded-lg border border-line bg-white p-3 text-[15px] leading-relaxed text-ink placeholder:text-muted/70 hover:border-ink/40 focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand disabled:opacity-60"
      />
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <button
          type="button"
          onClick={() => setText(EXAMPLE)}
          disabled={status === "loading"}
          className="rounded font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Use an example
        </button>
        <span id={`${uid}-count`} className={cn("tabular-nums", tooLong ? "font-semibold text-danger" : "text-muted")}>
          {text.length} / {MAX_INPUT_CHARS}
        </span>
      </div>

      <p id={`${uid}-privacy`} className="mt-3 text-[13px] leading-snug text-muted">
        Your description is sent through our server to Google&rsquo;s Gemini API (free tier). Google may use free-tier
        content to improve its products, so don&rsquo;t include secrets, customer data or anything confidential.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={submit}
          disabled={empty || tooLong || status === "loading"}
          className="h-11 rounded-lg bg-brand px-5 text-[15px] font-semibold text-white transition-colors hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
        >
          {status === "loading" ? "Reading your description…" : "Fill the form for me"}
        </button>
        {status === "loading" ? (
          <p role="status" className="text-sm text-muted">
            This usually takes a few seconds.
          </p>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="mt-4 rounded-lg border border-danger/30 bg-red-50 px-4 py-3 text-[15px] text-red-900">
          {error}
        </p>
      ) : null}
    </section>
  );
}
