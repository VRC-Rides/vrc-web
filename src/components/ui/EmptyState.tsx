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

export function EmptyState({ message, action, className, icon }: EmptyStateProps): JSX.Element {
  return (
    <Card
      className={cn(
        "bg-muted py-fl-xl flex flex-col items-center justify-center border-0 text-center",
        className,
      )}
    >
      {icon ? <div className="mb-4">{icon}</div> : null}
      <Text className="text-textMuted mb-4 max-w-sm">{message}</Text>
      {action ? (
        <Link href={action.href} className={buttonClass("primary")}>
          {action.label}
        </Link>
      ) : null}
    </Card>
  );
}
