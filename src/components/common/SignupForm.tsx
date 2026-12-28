"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";

import { FitWizard } from "@/components/layout/FitWizard";
import { Input } from "@/components/ui/Input";
import { ROUTES } from "@/lib/constants";
import { errorMessage } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";
import { QA_NO_EMAIL_SIGNUP, TestSiteNote } from "@/components/common/TestSiteNote";

/** One account for everything: rent a car, list your cars, sell and buy. */
export function SignupForm({
  onSwitchToLogin,
  chrome,
}: {
  onSwitchToLogin: () => void;
  chrome?: ReactNode;
}): JSX.Element {
  const searchParams = useSearchParams();
  const { register: doRegister, loading } = useAuth();
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
  });
  const [accept, setAccept] = useState(false);
  const [error, setError] = useState("");

  const nextPath = useMemo(() => searchParams.get("next"), [searchParams]);
  const safeNext =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : null;

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onFinish(): Promise<void> {
    setError("");
    if (!accept) {
      setError("Please accept the Terms and Privacy Policy.");
      return;
    }
    try {
      const user = await doRegister({ ...form, accept_terms: true });
      // A full page load: the router may hold a login redirect it prefetched while logged out.
      window.location.assign(safeNext ?? (user.role === "admin" ? ROUTES.ADMIN : ROUTES.DASHBOARD));
    } catch (err) {
      setError(errorMessage(err, "Could not create your account."));
    }
  }

  return (
    <FitWizard
      testId="signup-form"
      chrome={chrome}
      sectionHeading={false}
      backOnFirst={false}
      finishLabel="Create account"
      onFinish={onFinish}
      busy={loading}
      error={error}
      sections={[
        {
          id: "account",
          title: "Create your account",
          parts: [
            {
              key: "first",
              cell: true,
              node: (
                <Input
                  label="First name"
                  autoComplete="given-name"
                  value={form.first_name}
                  onChange={set("first_name")}
                  required
                />
              ),
            },
            {
              key: "last",
              cell: true,
              node: (
                <Input
                  label="Last name"
                  autoComplete="family-name"
                  value={form.last_name}
                  onChange={set("last_name")}
                  required
                />
              ),
            },
            {
              key: "email",
              node: (
                <div className="space-y-2">
                  <Input
                    label="Email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={set("email")}
                    required
                  />
                  <TestSiteNote>{QA_NO_EMAIL_SIGNUP}</TestSiteNote>
                </div>
              ),
            },
            {
              key: "password",
              node: (
                <Input
                  label="Password"
                  type="password"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={set("password")}
                  placeholder="At least 8 characters"
                  required
                />
              ),
            },
            {
              key: "terms",
              node: (
                <div className="space-y-2">
                  <label className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={accept}
                      onChange={(e) => setAccept(e.target.checked)}
                    />
                    <span>
                      I agree to the{" "}
                      <Link className="link" href={ROUTES.TERMS}>
                        Terms
                      </Link>{" "}
                      and{" "}
                      <Link className="link" href={ROUTES.PRIVACY}>
                        Privacy Policy
                      </Link>
                      .
                    </span>
                  </label>
                  <p>
                    Already have an account?{" "}
                    <button type="button" className="link" onClick={onSwitchToLogin}>
                      Log in
                    </button>
                  </p>
                </div>
              ),
            },
          ],
        },
      ]}
    />
  );
}
