import type { ReactNode } from "react";
import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Typography";
import { cn } from "@/lib/utils";

interface EmptyStateAction {
  label: string;
  href: string;
}

interface EmptyStateProps {
  message: string;
  action?: EmptyStateAction;
  className?: string;
  icon?: ReactNode;
}

/** Simple inbox/empty outline for empty states */
function DefaultIcon(): JSX.Element {
  return (
    <svg
      className="text-textMuted mx-auto h-10 w-10"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
      />
    </svg>
  );
}

export function EmptyState({ message, action, className, icon }: EmptyStateProps): JSX.Element {
  return (
    <Card
      className={cn(
        "bg-muted py-fl-xl flex flex-col items-center justify-center border-dashed text-center shadow-none",
        className,
      )}
    >
      <div className="mb-4">{icon ?? <DefaultIcon />}</div>
      <Text className="text-textMuted mb-4 max-w-sm">{message}</Text>
      {action ? (
        <Link href={action.href} className={buttonClass("primary")}>
          {action.label}
        </Link>
      ) : null}
    </Card>
  );
}
