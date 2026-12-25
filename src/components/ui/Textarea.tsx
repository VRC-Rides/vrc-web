import { forwardRef } from "react";
import type { TextareaHTMLAttributes } from "react";

import { controlClass, errorClass, hintClass, labelClass } from "@/components/ui/control";
import { cn } from "@/lib/utils";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, label, helperText, error, id, ...props },
  ref,
) {
  const textareaId = id ?? label?.toLowerCase().replaceAll(" ", "-");

  return (
    <div className="w-full space-y-1.5">
      {label ? (
        <label htmlFor={textareaId} className={labelClass}>
          {label}
        </label>
      ) : null}
      <textarea
        ref={ref}
        id={textareaId}
        className={cn(
          "border-border bg-surface text-text focus-visible:ring-primary/50 min-h-24 w-full rounded-md border px-3 py-2 text-sm transition outline-none focus-visible:ring-2",
          error ? "border-danger" : "",
          className,
        )}
        {...props}
      />
      {error ? (
        <p className={errorClass} role="alert">
          {error}
        </p>
      ) : null}
      {!error && helperText ? <p className={hintClass}>{helperText}</p> : null}
    </div>
  );
});
