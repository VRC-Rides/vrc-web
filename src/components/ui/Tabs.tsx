import { cn } from "@/lib/utils";

/** A calm row of tabs: one is selected, the rest are quiet. Use for switching a list's view. */
export function Tabs<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  label?: string;
  className?: string;
}): JSX.Element {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("bg-muted inline-flex max-w-full flex-wrap gap-1 rounded-lg p-1", className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "focus-visible:ring-primary/40 min-h-10 rounded-md px-4 text-sm font-semibold transition-colors focus-visible:ring-4 focus-visible:outline-none",
            value === o.value
              ? "bg-surface text-text shadow-card"
              : "text-textMuted hover:text-text",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
