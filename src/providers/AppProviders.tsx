"use client";

import { useEffect, type ReactNode } from "react";

import { initSentry } from "@/lib/sentry";
import { AuthProvider } from "@/providers/AuthProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";

export function AppProviders({ children }: { children: ReactNode }): JSX.Element {
  useEffect(() => {
    void initSentry({ runtime: "client" });
  }, []);

  return (
    <ThemeProvider>
      <AuthProvider>{children}</AuthProvider>
    </ThemeProvider>
  );
}
