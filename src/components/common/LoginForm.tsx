"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";

import { FitWizard } from "@/components/layout/FitWizard";
import { Input } from "@/components/ui/Input";
import { OFFLINE_MESSAGE } from "@/lib/api";
import { ROUTES } from "@/lib/constants";
import { useAuth } from "@/providers/AuthProvider";
import type { UserRole } from "@/types/user";

function getRouteForRole(role: UserRole): string {
  return role === "admin" ? ROUTES.ADMIN : ROUTES.DASHBOARD;
}

export function LoginForm({
  onSwitchToSignup,
  chrome,
}: {
  onSwitchToSignup?: () => void;
  /** The tabs and heading, shown above every step. */
  chrome?: ReactNode;
} = {}): JSX.Element {
  const searchParams = useSearchParams();
  const { login, loading } = useAuth();

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string>("");

  const nextPath = useMemo(() => searchParams.get("next"), [searchParams]);
  const safeNextPath =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : null;

  async function onFinish(): Promise<void> {
    setError("");

    try {
      const user = await login(email, password);
      const redirectPath = safeNextPath ?? getRouteForRole(user.role);
      // A full page load: the router may hold a login redirect it prefetched while logged out.
      window.location.replace(redirectPath);
    } catch (err) {
      const status = (err as { status?: number } | null)?.status;
      setError(
        status === 0
          ? OFFLINE_MESSAGE
          : status === 429
            ? "Too many sign-in attempts. Wait a minute and try again."
            : "Invalid email or password. Please try again.",
      );
    }
  }

  return (
    <FitWizard
      testId="login-form"
      chrome={chrome}
      sectionHeading={false}
      finishLabel="Log in"
      onFinish={onFinish}
      busy={loading}
      error={error}
      sections={[
        {
          id: "login",
          title: "Log in",
          parts: [
            {
              key: "email",
              node: (
                <div className="space-y-3">
                  {searchParams.get("reason") === "expired" ? (
                    <p role="status" className="font-medium" data-testid="session-ended">
                      Your session ended. Sign in again to carry on where you were.
                    </p>
                  ) : null}
                  <Input
                    label="Email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </div>
              ),
            },
            {
              key: "password",
              node: (
                <Input
                  label="Password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="********"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              ),
            },
            {
              key: "links",
              node: (
                <div className="flex flex-wrap items-center justify-between gap-x-4">
                  {onSwitchToSignup ? (
                    <button type="button" onClick={onSwitchToSignup} className="link min-h-10">
                      Don&apos;t have an account? Sign up
                    </button>
                  ) : (
                    <Link href={ROUTES.SIGNUP} className="link">
                      Don&apos;t have an account? Sign up
                    </Link>
                  )}
                  <Link
                    href={ROUTES.FORGOT_PASSWORD}
                    className="text-textMuted hover:text-text min-h-10 underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              ),
            },
          ],
        },
      ]}
    />
  );
}
