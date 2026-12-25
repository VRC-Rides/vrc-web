"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Muted } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { useAuth } from "@/providers/AuthProvider";
import type { UserRole } from "@/types/user";

function getRouteForRole(role: UserRole): string {
  return role === "admin" ? ROUTES.ADMIN : ROUTES.DASHBOARD;
}

export function LoginForm({
  onSwitchToSignup,
}: {
  onSwitchToSignup?: () => void;
} = {}): JSX.Element {
  const searchParams = useSearchParams();
  const { login, loading } = useAuth();

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string>("");

  const nextPath = useMemo(() => searchParams.get("next"), [searchParams]);
  const safeNextPath =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : null;

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setError("");

    try {
      const user = await login(email, password);
      const redirectPath = safeNextPath ?? getRouteForRole(user.role);
      // A full page load: the router may hold a sign-in redirect it prefetched while signed out.
      window.location.replace(redirectPath);
    } catch {
      setError("Invalid email or password. Please try again.");
    }
  };

  return (
    <form className="space-y-fl-s" onSubmit={onSubmit}>
      <Input
        label="Email"
        type="email"
        placeholder="you@example.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
      />
      <Input
        label="Password"
        type="password"
        placeholder="********"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        required
      />
      {error ? (
        <p role="alert" className="text-danger text-sm font-medium">
          {error}
        </p>
      ) : (
        <Muted>Sign in with your account credentials.</Muted>
      )}
      <Button className="w-full" loading={loading} type="submit">
        Sign in
      </Button>
      <div className="flex flex-col gap-1 pt-2 text-center">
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
          className="text-textMuted hover:text-text min-h-10 text-sm underline"
        >
          Forgot password?
        </Link>
      </div>
    </form>
  );
}
