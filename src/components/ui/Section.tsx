import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Section({ className, ...props }: HTMLAttributes<HTMLElement>): JSX.Element {
  return <section className={cn("section-y", className)} {...props} />;
}
