"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { LoginForm } from "@/components/common/LoginForm";
import { SignupForm } from "@/components/common/SignupForm";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Tabs } from "@/components/ui/Tabs";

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

  const switchToLogin = useCallback(() => {
    setActiveTab("login");
    router.replace("/login", { scroll: false });
  }, [router]);

  const switchToSignup = useCallback(() => {
    setActiveTab("signup");
    router.replace("/login?mode=signup", { scroll: false });
  }, [router]);

  return (
    <Container className="py-fl-s sm:py-fl-m">
      <Card className="p-fl-s sm:p-fl-m mx-auto max-w-lg rounded-md">
        <Tabs
          className="mb-3 flex w-full [&>button]:flex-1"
          label="Log in or create an account"
          value={activeTab}
          onChange={(v) => (v === "login" ? switchToLogin() : switchToSignup())}
          options={[
            { value: "login", label: "Log in" },
            { value: "signup", label: "Sign up" },
          ]}
        />
        <div className="mb-3 space-y-1">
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
        {activeTab === "login" ? (
          <LoginForm onSwitchToSignup={switchToSignup} />
        ) : (
          <SignupForm onSwitchToLogin={switchToLogin} />
        )}
      </Card>
    </Container>
  );
}
