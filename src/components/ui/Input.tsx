import { forwardRef } from "react";
import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, label, helperText, error, id, ...props },
  ref,
) {
  const inputId = id ?? label?.toLowerCase().replaceAll(" ", "-");

  return (
    <div className="w-full space-y-1.5">
      {label ? (
        <label htmlFor={inputId} className="text-text text-sm font-medium">
          {label}
        </label>
      ) : null}
      <input
        ref={ref}
        id={inputId}
        className={cn(
          "border-border bg-surface text-text focus-visible:ring-primary/50 w-full rounded-md border px-3 py-2 text-sm transition outline-none focus-visible:ring-2",
          error ? "border-danger" : "",
          className,
        )}
        {...props}
      />
      {error ? <p className="text-danger text-xs">{error}</p> : null}
      {!error && helperText ? <p className="text-textMuted text-xs">{helperText}</p> : null}
    </div>
  );
});
