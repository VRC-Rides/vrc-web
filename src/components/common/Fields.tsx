import type { ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { useId } from "react";

import { cn } from "@/lib/utils";

const control =
  "border-border bg-surface text-text focus-visible:ring-primary/50 w-full rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2";

export function Select({
  label,
  children,
  className,
  hint,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  hint?: string;
  children: ReactNode;
}): JSX.Element {
  const id = useId();
  return (
    <div className="w-full space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select id={id} className={cn(control, className)} {...props}>
        {children}
      </select>
      {hint ? <p className="text-textMuted text-xs">{hint}</p> : null}
    </div>
  );
}

export function TextArea({
  label,
  className,
  hint,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }): JSX.Element {
  const id = useId();
  return (
    <div className="w-full space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <textarea id={id} className={cn(control, "min-h-24", className)} {...props} />
      {hint ? <p className="text-textMuted text-xs">{hint}</p> : null}
    </div>
  );
}

export function FileInput({
  label,
  name,
  accept = "image/jpeg,image/png,image/webp,image/heic,application/pdf",
  multiple,
  required,
  hint,
}: {
  label: string;
  name: string;
  accept?: string;
  multiple?: boolean;
  required?: boolean;
  hint?: string;
}): JSX.Element {
  const id = useId();
  return (
    <div className="w-full space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type="file"
        accept={accept}
        multiple={multiple}
        required={required}
        className="file:bg-muted text-sm file:mr-3 file:rounded-md file:border-0 file:px-3 file:py-2"
      />
      <p className="text-textMuted text-xs">
        {hint ?? "JPG, PNG, WebP, HEIC or PDF, up to 10 MB. Stored privately."}
      </p>
    </div>
  );
}

export function FormError({ message }: { message: string | null }): JSX.Element | null {
  if (!message) return null;
  return (
    <p role="alert" className="text-danger text-sm">
      {message}
    </p>
  );
}
