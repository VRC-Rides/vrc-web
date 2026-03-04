"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Muted } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { useAuth } from "@/providers/AuthProvider";
import type { UserRole } from "@/types/user";

function getRouteForRole(role: UserRole): string {
  if (role === "admin") {
    return ROUTES.ADMIN_DASHBOARD;
  }
  if (role === "host_staff") {
    return ROUTES.HOST_DASHBOARD;
  }
  return ROUTES.CUSTOMER_DASHBOARD;
}

export function LoginForm({
  onSwitchToSignup,
}: {
  onSwitchToSignup?: () => void;
} = {}): JSX.Element {
  const router = useRouter();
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
      router.replace(redirectPath);
    } catch {
      setError("Invalid email or password. Please try again.");
    }
  };

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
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
        <p className="text-danger text-sm">{error}</p>
      ) : (
        <Muted>Sign in with your account credentials.</Muted>
      )}
      <Muted>Remember: cookies are secure and handled by the backend.</Muted>
      <Button className="w-full" loading={loading} type="submit">
        Sign in
      </Button>
      <div className="flex flex-col gap-2 pt-2 text-center text-sm">
        {onSwitchToSignup ? (
          <button
            type="button"
            onClick={onSwitchToSignup}
            className="text-primary hover:text-primaryHover font-medium transition-colors"
          >
            Don&apos;t have an account? Sign up
          </button>
        ) : (
          <Link
            href={`${ROUTES.LOGIN}?mode=signup`}
            className="text-primary hover:text-primaryHover font-medium transition-colors"
          >
            Don&apos;t have an account? Sign up
          </Link>
        )}
        <Link href={ROUTES.CONTACT} className="text-textMuted hover:text-primary transition-colors">
          Forgot password?
        </Link>
      </div>
    </form>
  );
}
