"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { LoginForm } from "@/components/common/LoginForm";
import { SignupForm, type SignupType } from "@/components/common/SignupForm";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { H2, Muted } from "@/components/ui/Typography";
import { cn } from "@/lib/utils";

export function AuthPageClient(): JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode");
  const typeParam = searchParams.get("type");

  const initialSignupType = useMemo((): SignupType | undefined => {
    if (typeParam === "host" || typeParam === "business") return typeParam;
    return undefined;
  }, [typeParam]);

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
    <Container className="py-14">
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <div className="mb-5 flex justify-center">
            <Image
              src="/images/brand/logo.png"
              alt="VRC Rides logo"
              width={220}
              height={220}
              className="h-auto w-44"
              priority
            />
          </div>
          <div className="border-border mb-4 flex rounded-lg border p-1">
            <button
              type="button"
              onClick={switchToLogin}
              className={cn(
                "flex-1 rounded-md py-2 text-sm font-medium transition",
                activeTab === "login" ? "bg-primary text-white" : "text-textMuted hover:text-text",
              )}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={switchToSignup}
              className={cn(
                "flex-1 rounded-md py-2 text-sm font-medium transition",
                activeTab === "signup" ? "bg-primary text-white" : "text-textMuted hover:text-text",
              )}
            >
              Sign up
            </button>
          </div>
          {activeTab === "login" ? (
            <>
              <H2>Sign in</H2>
              <Muted>
                Sign in to manage your bookings, list your ride, or access the dashboard.
              </Muted>
            </>
          ) : (
            <>
              <H2>Create account</H2>
              <Muted>Join as a renter, host a car, or register your business.</Muted>
            </>
          )}
        </CardHeader>
        <CardBody>
          {activeTab === "login" ? (
            <LoginForm onSwitchToSignup={switchToSignup} />
          ) : (
            <SignupForm defaultType={initialSignupType} onSwitchToLogin={switchToLogin} />
          )}
        </CardBody>
      </Card>
    </Container>
  );
}
