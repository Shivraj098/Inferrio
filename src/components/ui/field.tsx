import { cn } from "@/lib/utils";

export const controlClass =
  "h-11 w-full rounded-lg border border-line bg-white px-3 text-[15px] text-ink shadow-none transition-colors placeholder:text-muted/70 hover:border-ink/40 focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand";

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}

export function Field({ id, label, hint, className, children }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-[13px] leading-snug text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
