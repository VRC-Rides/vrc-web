"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { FormError, TextArea } from "@/components/common/Fields";
import { Async, ErrorBox, Loading, Notice } from "@/components/common/States";
import { InsuranceFields, LicenseFields } from "@/components/features/DocumentFields";
import { PriceLines } from "@/components/features/PriceLines";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { apiPatch } from "@/lib/api";
import { ROUTES } from "@/lib/constants";
import { money } from "@/lib/format";
import { rememberTrip } from "@/lib/trip";
import {
  bookings,
  checkout,
  errorMessage,
  guest,
  identity,
  type CheckoutInfo,
  type Quote,
} from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

function quoteLines(
  q: Quote,
): { label: string; amount: string | number; strong?: boolean; muted?: boolean }[] {
  return [
    ...(q.weekday_days
      ? [
          {
            label: `${money(q.daily_rate, q.currency)} × ${q.weekday_days} ${q.weekday_days === 1 ? "weekday" : "weekdays"}`,
            amount: Number(q.daily_rate) * q.weekday_days,
          },
        ]
      : []),
    ...(q.weekend_days
      ? [
          {
            label: `${money(q.weekend_rate ?? q.daily_rate, q.currency)} × ${q.weekend_days} weekend ${q.weekend_days === 1 ? "day" : "days"}`,
            amount: Number(q.weekend_rate ?? q.daily_rate) * q.weekend_days,
          },
        ]
      : []),
    ...(Number(q.addon_amount) ? [{ label: "Add-on", amount: q.addon_amount }] : []),
    ...(Number(q.service_fee) ? [{ label: "Service fee", amount: q.service_fee }] : []),
    ...(Number(q.tax) ? [{ label: `Tax (${q.tax_percent}%)`, amount: q.tax }] : []),
    { label: "Total", amount: q.total, strong: true },
    ...(Number(q.deposit)
      ? [{ label: "Deposit, held not charged", amount: q.deposit, muted: true }]
      : []),
  ];
}

/** The car, the dates and the total: what the visitor is about to book. */
function Summary({ info }: { info: CheckoutInfo }): JSX.Element {
  return (
    <Card className="space-y-fl-s h-fit rounded-md lg:sticky lg:top-[calc(var(--header-h)+calc(1.5*var(--u)))]">
      <h2 className="t-h3">{info.vehicle.name}</h2>
      <p className="text-textMuted" data-testid="checkout-when">
        {info.pickup_text} to {info.return_text}
      </p>
      <PriceLines currency={info.quote.currency} lines={quoteLines(info.quote)} />
      <p className="text-textMuted">{info.hold_text}</p>
    </Card>
  );
}

/** Logged out: continue as a guest, log in, or sign up. Everything stays filled in (it is in the link). */
function Choice({ info, here }: { info: CheckoutInfo; here: string }): JSX.Element {
  const router = useRouter();
  const next = encodeURIComponent(here);
  return (
    <div className="gap-fl-l grid lg:grid-cols-[minmax(0,1fr)_minmax(calc(20*var(--u)),calc(26*var(--u)))]">
      <div className="space-y-fl-s">
        <h1 className="t-h2">How do you want to continue?</h1>
        <p className="text-textMuted">
          You do not need an account to book. Your car, dates and price stay as they are.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button size="lg" onClick={() => router.replace(`${here}&guest=1`)}>
            Continue as guest
          </Button>
          <Link href={`${ROUTES.LOGIN}?next=${next}`} className={buttonClass("secondary", "lg")}>
            Log in
          </Link>
          <Link
            href={`${ROUTES.LOGIN}?mode=signup&next=${next}`}
            className={buttonClass("secondary", "lg")}
          >
            Sign up
          </Link>
        </div>
        <p className="text-textMuted">
          Booked before as a guest?{" "}
          <Link className="link" href="/trip">
            Find your trip link
          </Link>
        </p>
      </div>
      <Summary info={info} />
    </div>
  );
}

export function BookingCheckout(): JSX.Element {
  const params = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const vehicle = params.get("vehicle") ?? "";
  const startDate = params.get("start_date") ?? "";
  const endDate = params.get("end_date") ?? "";
  const pkg = params.get("package") ?? "";
  const asGuest = params.get("guest") === "1";
  const here = `/checkout?${new URLSearchParams({
    vehicle,
    start_date: startDate,
    end_date: endDate,
    ...(pkg ? { package: pkg } : {}),
  }).toString()}`;

  const [info, setInfo] = useState<CheckoutInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false); // set at once, so a double click cannot start two bookings
  const [error, setError] = useState<string | null>(null);
  const [sample, setSample] = useState(false);
  const [accept, setAccept] = useState(false);
  // Steps that already worked, so a retry after a failure does not repeat them.
  const [done, setDone] = useState<{ license?: boolean; booking?: number; insurance?: boolean }>(
    {},
  );

  useEffect(() => {
    if (authLoading) return;
    let stale = false;
    setLoading(true);
    checkout
      .get({ vehicle, start_date: startDate, end_date: endDate, package: pkg || undefined })
      .then((r) => !stale && (setInfo(r.data), setLoadError(null)))
      .catch((err) => !stale && setLoadError(errorMessage(err, "We couldn't load this booking.")))
      .finally(() => !stale && setLoading(false));
    return () => {
      stale = true;
    };
  }, [authLoading, user?.id, vehicle, startDate, endDate, pkg]);

  if (!vehicle || !startDate || !endDate)
    return (
      <Notice>
        Choose a car and dates first.{" "}
        <Link className="link" href={ROUTES.VEHICLES}>
          Find a car
        </Link>
      </Notice>
    );
  if (authLoading || (loading && !info)) return <Loading />;

  async function submitGuest(form: HTMLFormElement): Promise<void> {
    if (!info) return;
    const fd = new FormData(form);
    fd.set("vehicle", String(info.vehicle.id));
    fd.set("start_date", startDate);
    fd.set("end_date", endDate);
    if (pkg) fd.set("package", pkg);
    fd.set("accept_terms", "true");
    if (sample) fd.set("use_sample_documents", "true");
    const res = await guest.book(fd);
    rememberTrip(res.data.trip_token, res.data.trip_link);
    router.push(`/trip/${res.data.trip_token}`);
  }

  async function submitMember(form: HTMLFormElement): Promise<void> {
    if (!info || !user) return;
    const fd = new FormData(form);
    const text = (k: string): string => String(fd.get(k) ?? "").trim();
    const patch: Record<string, string> = {};
    if (info.needs.name) {
      patch.first_name = text("first_name");
      patch.last_name = text("last_name");
    }
    if (info.needs.phone) patch.phone_number = text("phone");
    if (Object.keys(patch).length) {
      // The API has no /api/users/me/ yet; the person is patched by id.
      await apiPatch(`/api/users/${user.id}/`, patch);
      await refreshUser(true);
    }
    if (info.needs.license && !done.license) {
      if (sample) await identity.sampleLicence();
      else {
        const lf = new FormData();
        lf.set(
          "legal_name",
          `${patch.first_name ?? user.first_name} ${patch.last_name ?? user.last_name}`.trim(),
        );
        for (const k of [
          "license_number",
          "issuing_country",
          "issuing_region",
          "expiry_date",
          "date_of_birth",
        ])
          lf.set(k, text(k));
        for (const k of ["front_image", "back_image"]) {
          const f = fd.get(k);
          if (f instanceof File && f.size) lf.set(k, f);
        }
        await identity.submitLicence(lf);
      }
      setDone((d) => ({ ...d, license: true }));
    }
    let bookingId = done.booking;
    if (!bookingId) {
      const created = await bookings.create({
        vehicle: info.vehicle.id,
        start_date: startDate,
        end_date: endDate,
        package: pkg ? Number(pkg) : undefined,
        message: text("message"),
      });
      bookingId = created.data.id;
      setDone((d) => ({ ...d, booking: bookingId }));
    }
    if (info.needs.insurance && !done.insurance) {
      if (sample) await bookings.sampleInsurance(bookingId);
      else {
        const inf = new FormData();
        inf.set("provider_name", text("insurance_provider"));
        inf.set("policy_number", text("insurance_policy_number"));
        const f = fd.get("insurance_document");
        if (f instanceof File && f.size) inf.set("proof_document", f);
        await bookings.uploadInsurance(bookingId, inf);
      }
      setDone((d) => ({ ...d, insurance: true }));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    router.push(`${ROUTES.BOOKING_PAYMENT}?bookingId=${bookingId}`, { scroll: false });
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (sending.current) return; // a double click does nothing
    sending.current = true;
    const form = e.currentTarget;
    setBusy(true);
    setError(null);
    try {
      if (user) await submitMember(form);
      else await submitGuest(form);
    } catch (err) {
      sending.current = false; // after a success the page moves on, so a late click does nothing
      setError(errorMessage(err, "Could not book these dates."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Async
      loading={false}
      error={!info ? loadError : null}
      data={info}
      onRetry={() => window.location.reload()}
    >
      {(c) => {
        if (!user && !asGuest) return <Choice info={c} here={here} />;
        const needLicense = c.needs.license;
        const needInsurance = c.needs.insurance;
        const guestMode = !user;
        const documents = needLicense || needInsurance;
        return (
          <div className="gap-fl-l grid lg:grid-cols-[minmax(0,1fr)_minmax(calc(20*var(--u)),calc(26*var(--u)))]">
            <form className="space-y-fl-m" onSubmit={onSubmit} data-testid="checkout-form">
              <div>
                <h1 className="t-h2">Book {c.vehicle.name}</h1>
                <p className="text-textMuted">{c.approval_text}</p>
              </div>
              {!c.available ? (
                <ErrorBox message={c.problems[0] ?? "This car is not available on these dates."} />
              ) : null}
              {guestMode || c.needs.name || c.needs.phone ? (
                <Card className="space-y-fl-s">
                  <h2 className="t-card">Your details</h2>
                  <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))]">
                    {guestMode || c.needs.name ? (
                      <>
                        <Input
                          label="First name"
                          name="first_name"
                          autoComplete="given-name"
                          required
                        />
                        <Input
                          label="Last name"
                          name="last_name"
                          autoComplete="family-name"
                          required
                        />
                      </>
                    ) : null}
                    {guestMode ? (
                      <Input
                        label="Email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                      />
                    ) : null}
                    {guestMode || c.needs.phone ? (
                      <Input
                        label="Mobile phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        required
                        helperText="Shared with the owner only once the booking is approved."
                      />
                    ) : null}
                  </div>
                </Card>
              ) : null}
              {documents ? (
                <Card className="space-y-fl-s">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="t-card">
                      {needLicense && needInsurance
                        ? "Driver's license and insurance"
                        : needLicense
                          ? "Driver's license"
                          : "Insurance"}
                    </h2>
                    {c.qa_tools ? (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        aria-pressed={sample}
                        onClick={() => setSample((v) => !v)}
                      >
                        {sample ? "Using sample documents (undo)" : "Use sample documents"}
                      </Button>
                    ) : null}
                  </div>
                  {needLicense ? (
                    <>
                      <p className="text-textMuted">
                        Needed to drive this car yourself. You must be {c.vehicle.min_renter_age} or
                        older on the pickup day and your license valid through the return date.
                      </p>
                      <LicenseFields disabled={sample} />
                    </>
                  ) : null}
                  {needInsurance ? (
                    <>
                      <p className="text-textMuted">
                        The owner&apos;s policy does not cover these dates, so add proof of your own
                        insurance. VRC Rides does not provide insurance.
                      </p>
                      <InsuranceFields disabled={sample} />
                    </>
                  ) : null}
                </Card>
              ) : null}
              <Card className="space-y-fl-s">
                <TextArea label="Message to the owner (optional)" name="message" maxLength={1000} />
              </Card>
              {guestMode ? (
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
              ) : null}
              <FormError message={error} />
              <Button
                type="submit"
                size="lg"
                loading={busy}
                disabled={!c.available || (guestMode && !accept)}
              >
                Continue to card
              </Button>
            </form>
            <Summary info={c} />
          </div>
        );
      }}
    </Async>
  );
}
