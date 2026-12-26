"use client";

import { useEffect, type ReactNode } from "react";

import { EmailGate } from "@/components/features/EmailVerification";
import { initAnalytics } from "@/lib/analytics";
import { AuthProvider } from "@/providers/AuthProvider";
import { SavedProvider } from "@/providers/SavedProvider";

export function AppProviders({ children }: { children: ReactNode }): JSX.Element {
  useEffect(() => {
    void initAnalytics();
  }, []);

  return (
    <AuthProvider>
      <SavedProvider>
        {children}
        <EmailGate />
      </SavedProvider>
    </AuthProvider>
  );
}
