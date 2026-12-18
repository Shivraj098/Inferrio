import type { FieldNote } from "@/lib/workload/notes";
import { cn } from "@/lib/utils";

export const controlClass =
  "h-11 w-full rounded-lg border border-line bg-white px-3 text-[15px] text-ink shadow-none transition-colors placeholder:text-muted/70 hover:border-ink/40 focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand";

const NOTE_STYLES: Record<FieldNote["kind"], { label: string; className: string }> = {
  inferred: { label: "Estimated", className: "bg-amber-100 text-amber-950" },
  default: { label: "Default, please check", className: "bg-slate-200 text-ink" },
  missing: { label: "Needed", className: "bg-red-100 text-red-900" },
};

/** Explains why a value was not stated by the user. Text, not colour alone. */
export function NoteTag({ note }: { note?: FieldNote }) {
  if (!note) return null;
  const style = NOTE_STYLES[note.kind];
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-snug text-muted">
      <span className={cn("rounded px-1.5 py-0.5 text-xs font-semibold", style.className)}>{style.label}</span>
      <span>{note.reason}</span>
    </p>
  );
}

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  note?: FieldNote;
  className?: string;
  children: React.ReactNode;
}

export function Field({ id, label, hint, note, className, children }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      <NoteTag note={note} />
      {hint ? (
        <p id={`${id}-hint`} className="text-[13px] leading-snug text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
