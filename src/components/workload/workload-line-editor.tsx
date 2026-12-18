"use client";

import { useId } from "react";
import { PROVIDERS, modelsForProvider, type ProviderId } from "@/lib/catalog/models";
import {
  QUALITY_LABELS,
  QUALITY_REQUIREMENTS,
  TASK_LABELS,
  TASK_TYPES,
  missingFields,
  type QualityRequirement,
  type TaskType,
  type WorkloadDraft,
} from "@/lib/workload/schema";
import { useWorkloadStore } from "@/lib/workload/store";
import { Field, NoteTag, controlClass } from "@/components/ui/field";
import type { FieldNote } from "@/lib/workload/notes";
import { cn } from "@/lib/utils";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

function parseCount(raw: string): number | null {
  if (raw.trim() === "") return null;
  const value = Number(raw.replace(/,/g, ""));
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
}

interface Props {
  line: WorkloadDraft;
  index: number;
  canRemove: boolean;
  reviewing?: boolean;
}

export function WorkloadLineEditor({ line, index, canRemove, reviewing = false }: Props) {
  const uid = useId();
  const notes = useWorkloadStore((s) => s.notes[line.id]) ?? {};
  const { updateLine, setProvider, duplicateLine, removeLine } = useWorkloadStore.getState();
  const id = (field: string) => `${uid}-${field}`;
  const missing = missingFields(line);
  const models = modelsForProvider(line.provider);

  const monthlyInput =
    line.requestsPerMonth !== null && line.avgInputTokens !== null
      ? line.requestsPerMonth * line.avgInputTokens
      : null;
  const monthlyOutput =
    line.requestsPerMonth !== null && line.avgOutputTokens !== null
      ? line.requestsPerMonth * line.avgOutputTokens
      : null;

  return (
    <section
      aria-label={line.name.trim() || `Workload ${index + 1}`}
      className={cn(
        "rounded-2xl border bg-white p-5 shadow-[0_1px_0_rgba(15,27,45,0.04)] sm:p-7",
        reviewing ? "border-brand ring-2 ring-brand/20" : "border-line",
      )}
    >
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <label htmlFor={id("name")} className="text-sm font-medium text-ink">
            Workload name <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id={id("name")}
            type="text"
            maxLength={80}
            value={line.name}
            placeholder={`e.g. Support bot ${index + 1 > 1 ? index + 1 : ""}`.trim()}
            onChange={(e) => updateLine(line.id, { name: e.target.value })}
            className={cn(controlClass, "mt-1.5 text-base font-medium")}
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => duplicateLine(line.id)}
            className="h-11 rounded-lg border border-line px-4 text-sm font-medium text-ink hover:border-ink/40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
          >
            Duplicate
          </button>
          <button
            type="button"
            disabled={!canRemove}
            onClick={() => removeLine(line.id)}
            className="h-11 rounded-lg border border-line px-4 text-sm font-medium text-ink hover:border-danger hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink"
          >
            Remove
          </button>
        </div>
      </header>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={id("provider")} label="Current provider" note={notes.provider}>
          <select
            id={id("provider")}
            value={line.provider}
            onChange={(e) => setProvider(line.id, e.target.value as ProviderId)}
            className={controlClass}
          >
            {PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id={id("model")} label="Current model" note={notes.modelId}>
          <select
            id={id("model")}
            value={line.modelId}
            onChange={(e) => updateLine(line.id, { modelId: e.target.value })}
            className={controlClass}
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </Field>

        <Field id={id("requests")} label="Requests per month" note={notes.requestsPerMonth}>
          <input
            id={id("requests")}
            inputMode="numeric"
            autoComplete="off"
            placeholder="40000"
            value={line.requestsPerMonth ?? ""}
            onChange={(e) => updateLine(line.id, { requestsPerMonth: parseCount(e.target.value) })}
            className={cn(controlClass, "tabular-nums")}
          />
        </Field>
        <Field id={id("task")} label="Task type" note={notes.taskType}>
          <select
            id={id("task")}
            value={line.taskType}
            onChange={(e) => updateLine(line.id, { taskType: e.target.value as TaskType })}
            className={controlClass}
          >
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_LABELS[t]}
              </option>
            ))}
          </select>
        </Field>

        <Field
          id={id("input")}
          label="Average input tokens per request"
          note={notes.avgInputTokens}
          hint="Rule of thumb: 1,000 tokens is about 750 English words."
        >
          <input
            id={id("input")}
            inputMode="numeric"
            autoComplete="off"
            aria-describedby={`${id("input")}-hint`}
            placeholder="3000"
            value={line.avgInputTokens ?? ""}
            onChange={(e) => updateLine(line.id, { avgInputTokens: parseCount(e.target.value) })}
            className={cn(controlClass, "tabular-nums")}
          />
        </Field>
        <Field id={id("output")} label="Average output tokens per request" note={notes.avgOutputTokens}>
          <input
            id={id("output")}
            inputMode="numeric"
            autoComplete="off"
            placeholder="400"
            value={line.avgOutputTokens ?? ""}
            onChange={(e) => updateLine(line.id, { avgOutputTokens: parseCount(e.target.value) })}
            className={cn(controlClass, "tabular-nums")}
          />
        </Field>
      </div>

      <fieldset className="mt-6">
        <legend className="mb-2 text-sm font-medium text-ink">Quality requirement</legend>
        <div className="mb-2 empty:hidden">
          <NoteTag note={notes.quality} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {QUALITY_REQUIREMENTS.map((q: QualityRequirement) => {
            const selected = line.quality === q;
            return (
              <label
                key={q}
                className={cn(
                  "flex cursor-pointer flex-col gap-0.5 rounded-lg border p-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-brand",
                  selected ? "border-brand bg-brand-wash" : "border-line hover:border-ink/40",
                )}
              >
                <span className="flex items-center gap-2 text-sm font-medium text-ink">
                  <input
                    type="radio"
                    name={id("quality")}
                    value={q}
                    checked={selected}
                    onChange={() => updateLine(line.id, { quality: q })}
                    className="size-4 accent-brand"
                  />
                  {QUALITY_LABELS[q].title}
                </span>
                <span className="pl-6 text-[13px] leading-snug text-muted">{QUALITY_LABELS[q].hint}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <PercentField
          id={id("prefix")}
          label="Repeated prefix"
          hint="Share of each prompt that is identical across requests (system prompt, shared context). Needed for caching."
          value={line.repeatedPrefixPct}
          note={notes.repeatedPrefixPct}
          onChange={(v) => updateLine(line.id, { repeatedPrefixPct: v })}
        />
        <PercentField
          id={id("batch")}
          label="Can wait up to 24 hours"
          hint="Share of requests that don’t need an instant answer. Needed for batch pricing."
          value={line.batchEligiblePct}
          note={notes.batchEligiblePct}
          onChange={(v) => updateLine(line.id, { batchEligiblePct: v })}
        />
      </div>

      <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-sm">
        {missing.length === 0 ? (
          <p className="font-medium text-ok">Ready to calculate</p>
        ) : (
          <p className="text-muted">Still needed: {missing.join(", ")}</p>
        )}
        {monthlyInput !== null || monthlyOutput !== null ? (
          <p className="tabular-nums text-muted">
            {monthlyInput !== null ? `${compact.format(monthlyInput)} input` : ""}
            {monthlyInput !== null && monthlyOutput !== null ? " · " : ""}
            {monthlyOutput !== null ? `${compact.format(monthlyOutput)} output` : ""} tokens / month
          </p>
        ) : null}
      </footer>
    </section>
  );
}

interface PercentProps {
  id: string;
  label: string;
  hint: string;
  note?: FieldNote;
  value: number;
  onChange: (value: number) => void;
}

function PercentField({ id, label, hint, note, value, onChange }: PercentProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        <output htmlFor={id} className="text-sm font-semibold tabular-nums text-ink">
          {value}%
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        aria-describedby={`${id}-hint`}
        aria-valuetext={`${value} percent`}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-11 w-full cursor-pointer accent-brand"
      />
      <NoteTag note={note} />
      <p id={`${id}-hint`} className="text-[13px] leading-snug text-muted">
        {hint}
      </p>
    </div>
  );
}
