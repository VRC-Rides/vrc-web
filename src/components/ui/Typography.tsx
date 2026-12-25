import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface TypographyProps {
  children: ReactNode;
  className?: string;
}

export function H1({ children, className }: TypographyProps): JSX.Element {
  return (
    <h1
      className={cn(
        "font-display text-text text-[2.5rem] leading-[1.05] font-normal tracking-[-0.02em] sm:text-5xl lg:text-[4.25rem]",
        className,
      )}
    >
      {children}
    </h1>
  );
}

export function Lead({ children, className }: TypographyProps): JSX.Element {
  return (
    <p className={cn("text-textMuted text-lg leading-relaxed sm:text-xl", className)}>{children}</p>
  );
}

export function H2({ children, className }: TypographyProps): JSX.Element {
  return (
    <h2
      className={cn(
        "font-display text-text text-[1.9rem] leading-tight font-normal tracking-[-0.015em] sm:text-[2.4rem]",
        className,
      )}
    >
      {children}
    </h2>
  );
}

export function H3({ children, className }: TypographyProps): JSX.Element {
  return (
    <h3
      className={cn(
        "font-display text-text text-xl leading-snug font-medium tracking-[-0.01em] sm:text-2xl",
        className,
      )}
    >
      {children}
    </h3>
  );
}

export function Text({ children, className }: TypographyProps): JSX.Element {
  return <p className={cn("text-text text-base", className)}>{children}</p>;
}

export function Muted({ children, className }: TypographyProps): JSX.Element {
  return <p className={cn("text-textMuted text-sm", className)}>{children}</p>;
}
