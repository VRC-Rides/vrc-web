"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { GONE_TEXT } from "@/hooks/useLoad";
import { BOOKING_STATUS } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Loading({ label = "Loading…" }: { label?: string }): JSX.Element {
  return (
    <div
      role="status"
      aria-live="polite"
      className="text-textMuted py-fl-xl flex items-center justify-center gap-3"
    >
      <span
        className="border-primary h-5 w-5 animate-spin rounded-full border-2 border-t-transparent"
        aria-hidden
      />
      {label}
    </div>
  );
}

/** Placeholder blocks that match the shape of what is loading. */
export function Skeleton({ className }: { className?: string }): JSX.Element {
  return <div className={cn("skeleton rounded-md", className)} aria-hidden />;
}

/** Rows of placeholders while a list or detail page loads. */
export function ListSkeleton({ rows = 3 }: { rows?: number }): JSX.Element {
  return (
    <div role="status" aria-label="Loading" className="space-y-fl-s">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="border-border bg-surface p-fl-s flex items-center gap-4 rounded-md border"
        >
          <Skeleton className="hidden h-16 w-24 shrink-0 sm:block" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
          </div>
          <Skeleton className="h-6 w-20" />
        </div>
      ))}
    </div>
  );
}

/** A grid of card-shaped placeholders while a list of cars loads. */
export function CardGridSkeleton({ count = 6 }: { count?: number }): JSX.Element {
  return (
    <div role="status" aria-label="Loading cars" className="grid-cards">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-fl-s">
          <Skeleton className="aspect-[3/2] w-full" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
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
    <div role="alert" className="border-danger/30 bg-danger/5 text-text p-fl-m rounded-md border">
      <p className="text-danger t-card">Something went wrong</p>
      <p className="text-textMuted mt-1">{message}</p>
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

/** A calm message for something that was deleted or never existed, with a way back. */
export function GoneBox(): JSX.Element {
  const pathname = usePathname() ?? "";
  const section = /^\/admin\/[^/]+/.exec(pathname)?.[0];
  return (
    <div role="status" className="border-border bg-surface p-fl-m rounded-md border">
      <p className="t-card">{GONE_TEXT}</p>
      {section ? (
        <p className="mt-2">
          <Link className="link" href={section}>
            Back to the list
          </Link>
        </p>
      ) : null}
    </div>
  );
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
  if (loading && data === null) return <ListSkeleton />;
  if (error === GONE_TEXT) return <GoneBox />;
  if (error) return <ErrorBox message={error} onRetry={onRetry} />;
  if (data === null) return <ListSkeleton />;
  return <>{children(data)}</>;
}

export function StatusBadge({
  status,
  className,
  asOwner = false,
  needsAnswer = false,
}: {
  status: string;
  className?: string;
  /** The car's owner is reading: a new request is theirs to answer. */
  asOwner?: boolean;
  /** A held booking that waits for this owner's answer. */
  needsAnswer?: boolean;
}): JSX.Element {
  const s = BOOKING_STATUS[status] ?? {
    label: status.replaceAll("_", " "),
    tone: "default" as const,
  };
  const label = asOwner && (status === "requested" || needsAnswer) ? "Needs your answer" : s.label;
  return (
    <Badge variant={s.tone} className={className}>
      {label}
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
    info: "border-border bg-muted",
    success: "border-success/30 bg-success/5",
    warning: "border-border border-l-primary bg-white border-l-[calc(0.25*var(--u))]",
  }[tone];
  return <div className={cn("p-fl-s rounded-md border", cls)}>{children}</div>;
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
    <div className="mb-fl-l flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="t-h2">{title}</h1>
        {subtitle ? <p className="text-textMuted measure mt-1.5">{subtitle}</p> : null}
      </div>
      {actions}
    </div>
  );
}
