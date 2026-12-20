"use client";

import { useId, useRef, useState } from "react";
import { requestShare } from "@/lib/report/client";
import type { ValidWorkloadLine } from "@/lib/workload/schema";

type State = { kind: "idle" } | { kind: "loading" } | { kind: "done"; url: string } | { kind: "error"; message: string };

export function ShareControl({ lines }: { lines: ValidWorkloadLine[] }) {
  const uid = useId();
  const [state, setState] = useState<State>({ kind: "idle" });
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function create() {
    setState({ kind: "loading" });
    const outcome = await requestShare(lines);
    setState(outcome.ok ? { kind: "done", url: outcome.url } : { kind: "error", message: outcome.message });
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      input.current?.select();
    }
  }

  if (state.kind === "done") {
    return (
      <div className="rounded-xl border border-line bg-white p-4">
        <label htmlFor={`${uid}-url`} className="text-sm font-medium">
          Your shareable link
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          <input
            id={`${uid}-url`}
            ref={input}
            readOnly
            value={state.url}
            onFocus={(e) => e.currentTarget.select()}
            className="h-11 min-w-0 flex-1 basis-60 rounded-lg border border-line bg-paper px-3 text-[15px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
          />
          <button
            type="button"
            onClick={() => copy(state.url)}
            className="h-11 rounded-lg bg-brand px-5 text-[15px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
        <p role="status" className="sr-only">
          {copied ? "Link copied to clipboard" : ""}
        </p>
        <p className="mt-2 text-[13px] leading-snug text-muted">
          Anyone with this link can see your models, volumes and savings. Workload names, emails and company names are never included.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={create}
          disabled={state.kind === "loading"}
          className="h-11 rounded-lg bg-white px-5 text-[15px] font-semibold text-ink ring-1 ring-line hover:ring-ink/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
        >
          {state.kind === "loading" ? "Creating link…" : "Create a shareable link"}
        </button>
        <p className="text-sm text-muted">Public page with your numbers and a preview image. No names or emails.</p>
      </div>
      {state.kind === "error" ? (
        <p role="alert" className="mt-3 rounded-lg border border-danger/30 bg-red-50 px-4 py-3 text-[15px] text-red-900">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
