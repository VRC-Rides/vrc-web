"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { LoginForm } from "@/components/common/LoginForm";
import { SignupForm } from "@/components/common/SignupForm";
import { FitScreen } from "@/components/layout/FitScreen";
import { Tabs } from "@/components/ui/Tabs";
import { ROUTES } from "@/lib/constants";
import { safeNextPath } from "@/lib/safe-next";
import { useAuth } from "@/providers/AuthProvider";

export function AuthPageClient(): JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode");

  const [activeTab, setActiveTab] = useState<"login" | "signup">(
    mode === "signup" ? "signup" : "login",
  );

  // The tab title follows the tab: "Sign up" or "Log in".
  useEffect(() => {
    document.title = activeTab === "signup" ? "Sign up" : "Log in";
  }, [activeTab]);

  // Switching tabs keeps where the person was going (?next=) and starts the form at its first step.
  const nextParam = searchParams.get("next");

  // Someone already signed in (a bookmark, an old tab, a link from an email) goes straight to the
  // page they wanted, or their home page. Decided once, on the first answer about the session.
  const { user, loading } = useAuth();
  const decided = useRef(false);
  useEffect(() => {
    if (decided.current || loading) return;
    decided.current = true;
    if (!user) return;
    window.location.replace(
      safeNextPath(nextParam) ?? (user.role === "admin" ? ROUTES.ADMIN : ROUTES.DASHBOARD),
    );
  }, [loading, user, nextParam]);
  const tabUrl = useCallback(
    (signup: boolean) => {
      const p = new URLSearchParams();
      if (signup) p.set("mode", "signup");
      if (nextParam) p.set("next", nextParam);
      const q = p.toString();
      return q ? `/login?${q}` : "/login";
    },
    [nextParam],
  );
  const switchToLogin = useCallback(() => {
    setActiveTab("login");
    router.replace(tabUrl(false), { scroll: false });
  }, [router, tabUrl]);

  const switchToSignup = useCallback(() => {
    setActiveTab("signup");
    router.replace(tabUrl(true), { scroll: false });
  }, [router, tabUrl]);

  const chrome = (
    <>
      <Tabs
        className="flex w-full [&>button]:flex-1"
        label="Log in or create an account"
        value={activeTab}
        onChange={(v) => (v === "login" ? switchToLogin() : switchToSignup())}
        options={[
          { value: "login", label: "Log in" },
          { value: "signup", label: "Sign up" },
        ]}
      />
      <div className="mt-[var(--space-xs)]">
        {activeTab === "login" ? (
          <>
            <h1 className="t-h2">Welcome back</h1>
            <p className="text-textMuted">Your trips, cars and messages.</p>
          </>
        ) : (
          <>
            <h1 className="t-h2">Create your account</h1>
            <p className="text-textMuted">One account to rent, list, sell and buy.</p>
          </>
        )}
      </div>
    </>
  );

  return (
    <FitScreen>
      <div className="mx-auto flex min-h-0 w-full max-w-[calc(34*var(--u))] flex-1 flex-col">
        {activeTab === "login" ? (
          <LoginForm onSwitchToSignup={switchToSignup} chrome={chrome} />
        ) : (
          <SignupForm onSwitchToLogin={switchToLogin} chrome={chrome} />
        )}
      </div>
    </FitScreen>
  );
}
