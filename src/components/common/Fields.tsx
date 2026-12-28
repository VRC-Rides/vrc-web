import type { ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { useId } from "react";

import { QA_NO_REAL_DOCUMENTS, TestSiteNote } from "@/components/common/TestSiteNote";
import { controlClass, hintClass, labelClass } from "@/components/ui/control";
import { cn } from "@/lib/utils";

const control = controlClass;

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
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select id={id} className={cn(control, className)} {...props}>
        {children}
      </select>
      {hint ? <p className={hintClass}>{hint}</p> : null}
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
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <textarea id={id} className={cn(control, "min-h-24", className)} {...props} />
      {hint ? <p className={hintClass}>{hint}</p> : null}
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
  personalDocument,
}: {
  label: string;
  name: string;
  accept?: string;
  multiple?: boolean;
  required?: boolean;
  hint?: string;
  /** ID, license, ownership or insurance papers: the QA test site asks for no real ones. */
  personalDocument?: boolean;
}): JSX.Element {
  const id = useId();
  return (
    <div className="w-full space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type="file"
        accept={accept}
        multiple={multiple}
        required={required}
        className="file:bg-muted block w-full max-w-full min-w-0 text-sm file:mr-3 file:rounded-md file:border-0 file:px-3 file:py-2"
      />
      <p className={hintClass}>
        {hint ?? "JPG, PNG, WebP, HEIC or PDF, up to 10 MB. Stored privately."}
      </p>
      {personalDocument ? <TestSiteNote>{QA_NO_REAL_DOCUMENTS}</TestSiteNote> : null}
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
