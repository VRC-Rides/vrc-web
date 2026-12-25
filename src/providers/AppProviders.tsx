"use client";

import { useEffect, type ReactNode } from "react";

import { EmailGate } from "@/components/features/EmailVerification";
import { initAnalytics } from "@/lib/analytics";
import { AuthProvider } from "@/providers/AuthProvider";

export function AppProviders({ children }: { children: ReactNode }): JSX.Element {
  useEffect(() => {
    void initAnalytics();
  }, []);

  return (
    <AuthProvider>
      {children}
      <EmailGate />
    </AuthProvider>
  );
}
