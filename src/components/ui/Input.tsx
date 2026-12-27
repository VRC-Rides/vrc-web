import { forwardRef } from "react";
import type { InputHTMLAttributes } from "react";

import { controlClass, errorClass, hintClass, labelClass } from "@/components/ui/control";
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
        <label htmlFor={inputId} className={labelClass}>
          {label}
        </label>
      ) : null}
      <input
        ref={ref}
        id={inputId}
        className={cn(controlClass, error ? "border-danger" : "", className)}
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
