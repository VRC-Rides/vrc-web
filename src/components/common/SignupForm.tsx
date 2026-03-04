"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Muted } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import type { RegisterCountry, RegisterRole } from "@/lib/auth";
import { useAuth } from "@/providers/AuthProvider";
import type { UserRole } from "@/types/user";
import { cn } from "@/lib/utils";

export type SignupType = "customer" | "host" | "business";

const SIGNUP_TYPES: { value: SignupType; label: string; description: string }[] = [
  {
    value: "customer",
    label: "Rent cars",
    description: "Book vintage rides for events and trips.",
  },
  { value: "host", label: "Host a car", description: "List your classic car and earn." },
  { value: "business", label: "Business", description: "Fleet or agency with multiple vehicles." },
];

function getRoleForType(type: SignupType): RegisterRole {
  return type === "customer" ? "customer" : "host_staff";
}

function getRouteForRole(role: UserRole): string {
  if (role === "admin") return ROUTES.ADMIN_DASHBOARD;
  if (role === "host_staff") return ROUTES.HOST_DASHBOARD;
  return ROUTES.CUSTOMER_DASHBOARD;
}

export function SignupForm({
  defaultType,
  onSwitchToLogin,
}: {
  defaultType?: SignupType;
  onSwitchToLogin: () => void;
}): JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register: doRegister, loading } = useAuth();

  const [step, setStep] = useState<"type" | "form">(defaultType ? "form" : "type");
  const [signupType, setSignupType] = useState<SignupType>(defaultType ?? "customer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [country, setCountry] = useState<RegisterCountry>("US");
  const [organizationName, setOrganizationName] = useState("");
  const [error, setError] = useState("");

  const nextPath = useMemo(() => searchParams.get("next"), [searchParams]);
  const safeNextPath =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : null;

  const isBusiness = signupType === "business";

  const onSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError("");
    const role = getRoleForType(signupType);
    try {
      const user = await doRegister({
        email: email.trim(),
        password,
        role,
        country,
        first_name: firstName.trim() || undefined,
        last_name: lastName.trim() || undefined,
        organization_name: isBusiness ? organizationName.trim() : undefined,
      });
      const redirectPath = safeNextPath ?? getRouteForRole(user.role);
      router.replace(redirectPath);
    } catch (err: unknown) {
      const message =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message: string }).message === "string"
          ? (err as { message: string }).message
          : "Registration failed. Please try again.";
      setError(message);
    }
  };

  if (step === "type") {
    return (
      <div className="space-y-6">
        <p className="text-textMuted text-sm">Choose how you want to use VRC Rides.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {SIGNUP_TYPES.map(({ value, label, description }) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setSignupType(value);
                setStep("form");
              }}
              className={cn(
                "border-border bg-surface hover:border-primary/50 hover:shadow-card rounded-lg border p-4 text-left transition",
                signupType === value && "border-primary ring-primary/20 ring-2",
              )}
            >
              <span className="text-text font-medium">{label}</span>
              <p className="text-textMuted mt-1 text-xs">{description}</p>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 pt-2 text-center text-sm">
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-primary hover:text-primaryHover font-medium transition-colors"
          >
            Already have an account? Sign in
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <button
        type="button"
        onClick={() => setStep("type")}
        className="text-textMuted hover:text-primary text-sm transition-colors"
      >
        ← Change account type
      </button>
      <div className="border-border bg-muted/30 rounded-lg border p-3 text-sm">
        <span className="text-text font-medium">
          {SIGNUP_TYPES.find((t) => t.value === signupType)?.label}
        </span>
        <p className="text-textMuted mt-0.5 text-xs">
          {SIGNUP_TYPES.find((t) => t.value === signupType)?.description}
        </p>
      </div>

      <Input
        label="Email"
        type="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <Input
        label="Password"
        type="password"
        placeholder="At least 8 characters"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        minLength={8}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="First name"
          placeholder="Optional"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
        />
        <Input
          label="Last name"
          placeholder="Optional"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
        />
      </div>
      <div>
        <label className="text-text text-sm font-medium">Country</label>
        <select
          value={country}
          onChange={(e) => setCountry(e.target.value as RegisterCountry)}
          className="border-border bg-surface text-text focus-visible:ring-primary/50 mt-1.5 w-full rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2"
        >
          <option value="US">United States</option>
          <option value="IN">India</option>
        </select>
      </div>
      {isBusiness && (
        <Input
          label="Organization name"
          placeholder="Your business or fleet name"
          value={organizationName}
          onChange={(e) => setOrganizationName(e.target.value)}
          required
        />
      )}

      {error ? (
        <p className="text-danger text-sm">{error}</p>
      ) : (
        <Muted>We’ll set you up with the right dashboard after sign up.</Muted>
      )}
      <Button className="w-full" loading={loading} type="submit">
        Create account
      </Button>
      <div className="flex flex-col gap-2 pt-2 text-center text-sm">
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="text-primary hover:text-primaryHover font-medium transition-colors"
        >
          Already have an account? Sign in
        </button>
      </div>
    </form>
  );
}
