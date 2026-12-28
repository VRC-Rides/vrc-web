"use client";

import { useId } from "react";

import { controlClass, labelClass } from "@/components/ui/control";
import { timeLabel } from "@/lib/times";
import { cn } from "@/lib/utils";

/**
 * A time of day in 15-minute steps. Only the times in `options` are offered, so hours that are taken
 * (or outside the owner's pickup hours) cannot be picked.
 */
export function TimeSelect({
  label,
  value,
  options,
  onChange,
  className,
  id,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (t: string) => void;
  className?: string;
  id?: string;
}): JSX.Element {
  const auto = useId();
  const sid = id ?? auto;
  return (
    <div className={cn("min-w-0 space-y-1", className)}>
      <label htmlFor={sid} className={labelClass}>
        {label}
      </label>
      <select
        id={sid}
        value={options.includes(value) ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        disabled={!options.length}
        className={controlClass}
        data-testid={`time-${sid}`}
      >
        {!options.includes(value) ? (
          <option value="" disabled>
            {options.length ? "Choose" : "No time free"}
          </option>
        ) : null}
        {options.map((t) => (
          <option key={t} value={t}>
            {timeLabel(t)}
          </option>
        ))}
      </select>
    </div>
  );
}
