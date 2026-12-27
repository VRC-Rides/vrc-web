import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

/** Page width: fluid gutters, and a maximum that keeps growing on large monitors. */
export function Container({ className, ...props }: HTMLAttributes<HTMLDivElement>): JSX.Element {
  return <div className={cn("page-wrap", className)} {...props} />;
}
