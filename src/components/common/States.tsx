import type { ReactNode } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { BOOKING_STATUS } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Loading({ label = "Loading…" }: { label?: string }): JSX.Element {
  return (
    <div role="status" aria-live="polite" className="text-textMuted flex items-center gap-3 py-10">
      <span
        className="border-primary h-5 w-5 animate-spin rounded-full border-2 border-t-transparent"
        aria-hidden
      />
      {label}
    </div>
  );
}

export function ErrorBox({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}): JSX.Element {
  return (
    <div
      role="alert"
      className="border-danger/40 bg-danger/10 text-danger rounded-lg border p-4 text-sm"
    >
      <p>{message}</p>
      {onRetry ? (
        <Button size="sm" variant="secondary" className="mt-3" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function Empty({
  message,
  action,
}: {
  message: string;
  action?: { label: string; href: string };
}): JSX.Element {
  return <EmptyState message={message} action={action} />;
}

/** Renders loading / error / content. */
export function Async<T>({
  loading,
  error,
  data,
  onRetry,
  children,
}: {
  loading: boolean;
  error: string | null;
  data: T | null;
  onRetry?: () => void;
  children: (data: T) => ReactNode;
}): JSX.Element {
  if (loading && data === null) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={onRetry} />;
  if (data === null) return <Loading />;
  return <>{children(data)}</>;
}

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}): JSX.Element {
  const s = BOOKING_STATUS[status] ?? {
    label: status.replaceAll("_", " "),
    tone: "default" as const,
  };
  return (
    <Badge variant={s.tone} className={className}>
      {s.label}
    </Badge>
  );
}

export function Notice({
  tone = "info",
  children,
}: {
  tone?: "info" | "success" | "warning";
  children: ReactNode;
}): JSX.Element {
  const cls = {
    info: "border-primary/30 bg-primary/5",
    success: "border-success/40 bg-success/10",
    warning: "border-warning/40 bg-warning/10",
  }[tone];
  return <div className={cn("rounded-lg border p-4 text-sm", cls)}>{children}</div>;
}

export function PageTitle({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}): JSX.Element {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {subtitle ? <p className="text-textMuted mt-1 text-sm">{subtitle}</p> : null}
      </div>
      {actions}
    </div>
  );
}
