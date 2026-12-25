"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { LoginForm } from "@/components/common/LoginForm";
import { SignupForm } from "@/components/common/SignupForm";
import { BrandBadge } from "@/components/layout/Brand";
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

  const switchToLogin = useCallback(() => {
    setActiveTab("login");
    router.replace("/login", { scroll: false });
  }, [router]);

  const switchToSignup = useCallback(() => {
    setActiveTab("signup");
    router.replace("/login?mode=signup", { scroll: false });
  }, [router]);

  return (
    <Container className="py-fl-xl">
      <Card className="shadow-panel p-fl-m sm:p-fl-l mx-auto max-w-lg rounded-2xl">
        <div className="mb-fl-m flex justify-center">
          <BrandBadge className="h-32 w-auto" />
        </div>
        <Tabs
          className="mb-fl-m flex w-full [&>button]:flex-1"
          label="Sign in or create an account"
          value={activeTab}
          onChange={(v) => (v === "login" ? switchToLogin() : switchToSignup())}
          options={[
            { value: "login", label: "Sign in" },
            { value: "signup", label: "Sign up" },
          ]}
        />
        <div className="mb-fl-s space-y-1">
          {activeTab === "login" ? (
            <>
              <h1 className="t-h2">Welcome back</h1>
              <p className="text-textMuted">
                Sign in to manage your trips, your cars and your messages.
              </p>
            </>
          ) : (
            <>
              <h1 className="t-h2">Create your account</h1>
              <p className="text-textMuted">One account to rent, list your car, sell and buy.</p>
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
