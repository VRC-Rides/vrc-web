import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface TypographyProps {
  children: ReactNode;
  className?: string;
}

export function H1({ children, className }: TypographyProps): JSX.Element {
  return <h1 className={cn("font-display t-h1 text-text", className)}>{children}</h1>;
}

export function Lead({ children, className }: TypographyProps): JSX.Element {
  return <p className={cn("text-textMuted t-lead sm:text-lg", className)}>{children}</p>;
}

export function H2({ children, className }: TypographyProps): JSX.Element {
  return <h2 className={cn("font-display t-h2 text-text", className)}>{children}</h2>;
}

export function H3({ children, className }: TypographyProps): JSX.Element {
  return <h3 className={cn("font-display t-h3 text-text", className)}>{children}</h3>;
}

export function Text({ children, className }: TypographyProps): JSX.Element {
  return <p className={cn("text-text text-base", className)}>{children}</p>;
}

export function Muted({ children, className }: TypographyProps): JSX.Element {
  return <p className={cn("text-textMuted text-sm", className)}>{children}</p>;
}
