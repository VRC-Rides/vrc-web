"use client";

import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Input } from "@/components/ui/Input";
import { Section } from "@/components/ui/Section";
import { H1, H2, Muted, Text } from "@/components/ui/Typography";
import { listMyOrganizations, type Organization } from "@/lib/organizations";
import {
  getOrgPayoutSettings,
  setRazorpayAccount,
  startStripeConnect,
  type OrgPayoutSettings,
} from "@/lib/payouts";

type LoadingState = "loading" | "ready" | "error";

export default function HostPayoutsPage(): JSX.Element {
  const [state, setState] = useState<LoadingState>("loading");
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<number | null>(null);
  const [settings, setSettings] = useState<OrgPayoutSettings | null>(null);
  const [stripeBusy, setStripeBusy] = useState(false);
  const [razorpayBusy, setRazorpayBusy] = useState(false);
  const [razorpayAccountId, setRazorpayAccountId] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const list = await listMyOrganizations();
        setOrgs(list);
        if (list.length > 0 && list[0]) {
          setSelectedOrgId(list[0].id);
        } else {
          setState("ready");
        }
      } catch (err: unknown) {
        const msg = (err as { message?: string })?.message ?? "Failed to load organizations.";
        setError(msg);
        setState("error");
      }
    })();
  }, []);

  useEffect(() => {
    if (selectedOrgId == null) return;
    void (async () => {
      setState("loading");
      setError(null);
      try {
        const s = await getOrgPayoutSettings(selectedOrgId);
        setSettings(s);
        setRazorpayAccountId(s.razorpay_account_id || "");
        setState("ready");
      } catch (err: unknown) {
        const msg = (err as { message?: string })?.message ?? "Failed to load payout state.";
        setError(msg);
        setState("error");
      }
    })();
  }, [selectedOrgId]);

  const returnUrls = useMemo(() => {
    if (typeof window === "undefined") {
      return { returnUrl: "", refreshUrl: "" };
    }
    const base = `${window.location.origin}/host/payouts`;
    return {
      // Stripe sends the user here after they finish; the page will re-fetch
      // settings (driven by the `account.updated` webhook on our backend).
      returnUrl: `${base}?stripe_return=1`,
      // If the AccountLink expires before the user completes onboarding,
      // Stripe sends them here to mint a fresh link.
      refreshUrl: base,
    };
  }, []);

  async function handleStripeConnect(): Promise<void> {
    if (selectedOrgId == null) return;
    setStripeBusy(true);
    setError(null);
    try {
      const link = await startStripeConnect(selectedOrgId, returnUrls);
      window.location.assign(link.url);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? "Could not start Stripe onboarding.";
      setError(msg);
    } finally {
      setStripeBusy(false);
    }
  }

  async function handleRazorpaySave(): Promise<void> {
    if (selectedOrgId == null || !razorpayAccountId.trim()) {
      setError("Please enter your Razorpay fund_account_id (fa_…).");
      return;
    }
    setRazorpayBusy(true);
    setError(null);
    try {
      const updated = await setRazorpayAccount(selectedOrgId, razorpayAccountId.trim());
      setSettings(updated);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? "Failed to save Razorpay account.";
      setError(msg);
    } finally {
      setRazorpayBusy(false);
    }
  }

  if (state === "loading" && !settings) {
    return (
      <Section>
        <Container>
          <Text className="text-textMuted">Loading payout settings…</Text>
        </Container>
      </Section>
    );
  }

  if (orgs.length === 0) {
    return (
      <Section>
        <Container className="max-w-2xl">
          <Card className="space-y-2">
            <H1 className="text-2xl">No organization yet</H1>
            <Muted>You need to belong to an organization before setting up payouts.</Muted>
          </Card>
        </Container>
      </Section>
    );
  }

  return (
    <Section>
      <Container className="max-w-3xl space-y-4">
        <header className="space-y-1">
          <H1 className="text-3xl">Payouts</H1>
          <Muted>
            Customers can&rsquo;t pay for your bookings until your org has a working payout account.
            Connect Stripe for US flows, or register a Razorpay fund account for India.
          </Muted>
        </header>

        {orgs.length > 1 ? (
          <Card className="space-y-2">
            <label htmlFor="org-select" className="text-text text-sm font-medium">
              Organization
            </label>
            <select
              id="org-select"
              value={selectedOrgId ?? ""}
              onChange={(e) => setSelectedOrgId(Number(e.target.value))}
              className="border-border bg-surface text-text w-full rounded-md border px-3 py-2 text-sm"
            >
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </Card>
        ) : null}

        {error ? (
          <Card>
            <Text className="text-danger text-sm">{error}</Text>
          </Card>
        ) : null}

        {/* Stripe Connect */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <H2 className="text-xl">Stripe Connect (US)</H2>
            {settings?.stripe_charges_enabled ? (
              <Badge variant="success">CHARGES ENABLED</Badge>
            ) : settings?.stripe_details_submitted ? (
              <Badge variant="warning">UNDER REVIEW</Badge>
            ) : settings?.stripe_account_id ? (
              <Badge variant="warning">INCOMPLETE</Badge>
            ) : (
              <Badge variant="default">NOT STARTED</Badge>
            )}
          </div>
          <Muted className="text-sm">
            Connect a Stripe Express account to receive customer payments. We&rsquo;ll route you to
            Stripe&rsquo;s hosted onboarding; come back here when you&rsquo;re done.
          </Muted>
          {settings?.stripe_account_id ? (
            <Text className="text-textMuted text-xs">
              Account: {settings.stripe_account_id}
              {settings.stripe_payouts_enabled ? " · Payouts enabled" : " · Payouts pending"}
            </Text>
          ) : null}
          <Button onClick={handleStripeConnect} disabled={stripeBusy || selectedOrgId == null}>
            {stripeBusy
              ? "Opening Stripe…"
              : settings?.stripe_account_id
                ? "Continue Stripe onboarding"
                : "Start Stripe Connect"}
          </Button>
        </Card>

        {/* Razorpay */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <H2 className="text-xl">Razorpay (India)</H2>
            {settings?.razorpay_account_id ? (
              <Badge variant="success">REGISTERED</Badge>
            ) : (
              <Badge variant="default">NOT REGISTERED</Badge>
            )}
          </div>
          <Muted className="text-sm">
            Register your Razorpay fund account (the <code>fa_…</code> id from Razorpay&rsquo;s
            dashboard). Razorpay doesn&rsquo;t expose hosted onboarding the way Stripe does, so you
            complete bank registration in their portal and paste the id here.
          </Muted>
          <Input
            label="Razorpay fund_account_id"
            value={razorpayAccountId}
            onChange={(e) => setRazorpayAccountId(e.target.value)}
            placeholder="fa_XXXXXXXXXXXXXX"
          />
          <Button
            onClick={handleRazorpaySave}
            disabled={razorpayBusy || selectedOrgId == null}
            variant="secondary"
          >
            {razorpayBusy ? "Saving…" : "Save"}
          </Button>
        </Card>
      </Container>
    </Section>
  );
}
