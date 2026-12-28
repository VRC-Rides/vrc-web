"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { FormError } from "@/components/common/Fields";
import { Loading, Notice } from "@/components/common/States";
import { ResendEmailButton } from "@/components/features/EmailVerification";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { H2, Muted } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { account, errorMessage } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";
import { QA_NO_EMAIL_RESET, TestSiteNote } from "@/components/common/TestSiteNote";

function Shell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}): JSX.Element {
  return (
    <Card className="mx-auto max-w-md">
      <CardHeader className="space-y-1">
        <H2>{title}</H2>
        {subtitle ? <Muted>{subtitle}</Muted> : null}
      </CardHeader>
      <CardBody>{children}</CardBody>
    </Card>
  );
}

/** Same message whether or not the email has an account. */
export function ForgotPasswordForm(): JSX.Element {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await account.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      const status = (err as { status?: number }).status;
      setError(
        status === 429
          ? "Too many requests. Please wait a few minutes and try again."
          : "We could not process that request. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <Shell title="Check your email">
        <div className="space-y-fl-s">
          <Notice tone="success">
            <p data-testid="forgot-sent">
              If an account exists for that email, we have sent a link to reset your password. The
              link works once and expires in 1 hour.
            </p>
          </Notice>
          <Link href={ROUTES.LOGIN} className="link text-sm">
            Back to log in
          </Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      title="Forgot your password?"
      subtitle="Enter your email and we will send you a reset link."
    >
      <form className="space-y-fl-s" onSubmit={(e) => void onSubmit(e)}>
        <TestSiteNote>{QA_NO_EMAIL_RESET}</TestSiteNote>
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <FormError message={error} />
        <Button type="submit" className="w-full" loading={busy}>
          Send reset link
        </Button>
        <p className="text-center text-sm">
          <Link href={ROUTES.LOGIN} className="link">
            Back to log in
          </Link>
        </p>
      </form>
    </Shell>
  );
}

export function ResetPasswordForm(): JSX.Element {
  const params = useSearchParams();
  const uid = params.get("uid") ?? "";
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(!uid || !token);

  async function onSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await account.resetPassword(uid, token, password);
      setDone(true);
    } catch (err) {
      const e2 = err as { status?: number; code?: string };
      if (e2.code === "invalid_link") setInvalid(true);
      else setError(errorMessage(err, "Could not change the password. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <Shell title="Password changed">
        <div className="space-y-fl-s">
          <Notice tone="success">
            <p data-testid="reset-done">
              Your password was changed and you were logged out everywhere. Log in with the new
              password.
            </p>
          </Notice>
          <Link href={ROUTES.LOGIN} className={buttonClass("primary", "md", "w-full")}>
            Log in
          </Link>
        </div>
      </Shell>
    );
  }
  if (invalid) {
    return (
      <Shell title="This link no longer works">
        <div className="space-y-fl-s">
          <div
            role="alert"
            data-testid="reset-invalid"
            className="border-danger/40 bg-danger/10 text-danger rounded-lg border p-4 text-sm"
          >
            This reset link is invalid, has expired or was already used. Reset links work once and
            last 1 hour.
          </div>
          <Link href={ROUTES.FORGOT_PASSWORD} className={buttonClass("primary", "md", "w-full")}>
            Get a new link
          </Link>
        </div>
      </Shell>
    );
  }
  return (
    <Shell title="Choose a new password">
      <form className="space-y-fl-s" onSubmit={(e) => void onSubmit(e)}>
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          helperText="At least 8 characters; avoid common passwords."
          required
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
        />
        <FormError message={error} />
        <Button type="submit" className="w-full" loading={busy}>
          Change password
        </Button>
      </form>
    </Shell>
  );
}

/** /verify-email?token=...: uses the link once on load. */
export function VerifyEmailResult(): JSX.Element {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const { user, refreshUser } = useAuth();
  const [state, setState] = useState<"working" | "ok" | "bad">(token ? "working" : "bad");
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    account
      .verifyEmail(token)
      .then(() => {
        setState("ok");
        void refreshUser();
      })
      .catch(() => setState("bad"));
  }, [token, refreshUser]);

  if (state === "working") {
    return (
      <Shell title="Verifying your email">
        <Loading label="Checking your link…" />
      </Shell>
    );
  }
  if (state === "ok") {
    return (
      <Shell title="Email verified">
        <div className="space-y-fl-s">
          <Notice tone="success">
            <p data-testid="verify-ok">Thank you. Your email address is verified.</p>
          </Notice>
          <Link
            href={user ? ROUTES.DASHBOARD : ROUTES.LOGIN}
            className={buttonClass("primary", "md", "w-full")}
          >
            {user ? "Go to my dashboard" : "Log in"}
          </Link>
        </div>
      </Shell>
    );
  }
  return (
    <Shell title="This link no longer works">
      <div className="space-y-fl-s">
        <div
          role="alert"
          data-testid="verify-invalid"
          className="border-danger/40 bg-danger/10 text-danger rounded-lg border p-4 text-sm"
        >
          This verification link is invalid or has expired.
        </div>
        {user ? (
          <ResendEmailButton size="md" variant="primary" />
        ) : (
          <p className="text-sm">
            <Link href={ROUTES.LOGIN} className="link">
              Log in
            </Link>{" "}
            to get a new verification email.
          </p>
        )}
      </div>
    </Shell>
  );
}
