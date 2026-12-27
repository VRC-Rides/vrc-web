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
      className={cn("inline-flex max-w-full flex-wrap gap-x-[1.6em] gap-y-1", className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "min-h-10 border-b-[3px] py-[0.35em] text-base transition-colors",
            value === o.value
              ? "border-primary text-text font-bold"
              : "text-textMuted hover:text-text border-transparent font-medium",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
