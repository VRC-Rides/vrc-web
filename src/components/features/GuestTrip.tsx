"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { FormError } from "@/components/common/Fields";
import { Async, ErrorBox, Loading, Notice, StatusBadge } from "@/components/common/States";
import { FitScreen } from "@/components/layout/FitScreen";
import { FullPage, PaymentStep } from "@/components/features/PaymentStep";
import { LicenseFields } from "@/components/features/DocumentFields";
import { HeldNotice } from "@/components/features/HeldNotice";
import { InsuranceProofForm } from "@/components/features/InsuranceProofForm";
import { PriceLines } from "@/components/features/PriceLines";
import { TripMessages } from "@/components/features/TripMessages";
import { CancelPanel, ChecksPanel } from "@/components/features/TripPanels";
import { TripStages } from "@/components/features/TripStages";
import {
  confirmedText,
  DepositNote,
  noDepositHeld,
  PickupDetails,
} from "@/components/features/TripFacts";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { setTripToken } from "@/lib/api";
import { bookingHref } from "@/lib/constants";
import { bookingZoneLabel, money, pickupText, POLICY_TEXT, returnText } from "@/lib/format";
import { adoptTrip, forgetTrip, QA_TRIP_LINK_NOTE, rememberTrip, savedTripLink } from "@/lib/trip";
import {
  bookings,
  errorMessage,
  guest,
  identity,
  payments,
  rows,
  type Booking,
  type GuestTrip,
  type Requirements,
} from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

function PrivateLink({
  token,
  compact = false,
}: {
  token: string;
  /** One line, for the short payment step. */
  compact?: boolean;
}): JSX.Element | null {
  const link = savedTripLink();
  if (!link) return null;
  const full = `${window.location.origin}${link.startsWith("/") ? link : `/trip/${token}`}`;
  if (compact)
    return (
      <p className="text-textMuted" data-testid="qa-trip-link">
        {QA_TRIP_LINK_NOTE}{" "}
        <Link className="link break-all" href={link.startsWith("/") ? link : `/trip/${token}`}>
          {full}
        </Link>
      </p>
    );
  return (
    <Notice>
      <div className="space-y-1" data-testid="qa-trip-link">
        <p className="font-semibold">Your private trip link</p>
        <p className="break-all">
          <Link className="link" href={link.startsWith("/") ? link : `/trip/${token}`}>
            {full}
          </Link>
        </p>
        <p className="text-textMuted">{QA_TRIP_LINK_NOTE}</p>
      </div>
    </Notice>
  );
}

/** The license, and the renter's own insurance when the owner's policy does not cover the dates. */
function Documents({
  trip,
  req,
  onDone,
}: {
  trip: GuestTrip;
  req: Requirements;
  onDone: () => void;
}): JSX.Element | null {
  const b = trip.booking;
  const needsLicense = req.licence_required && req.licence_status !== "approved";
  const needsInsurance = req.insurance_required && !req.insurance_ok;
  const qa = !!trip.qa_tools;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const waiting = needsLicense || needsInsurance;

  if (!req.licence_required && !req.insurance_required) return null;

  async function run(fn: () => Promise<unknown>): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await fn();
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function submitLicense(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("legal_name", b.renter_name);
    await run(() =>
      req.licence_status === "rejected" ? identity.resubmitLicence(fd) : identity.submitLicence(fd),
    );
  }

  const licenseText: Record<string, string> = {
    approved: "Approved",
    pending: "Waiting for review",
    rejected: "Not approved. Please send it again.",
  };

  return (
    <Card className="space-y-fl-s" data-testid="trip-documents">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="t-card">Documents</h2>
        {qa && waiting ? (
          <Button
            variant="secondary"
            size="sm"
            loading={busy}
            onClick={() =>
              run(async () => {
                if (needsLicense) await identity.sampleLicence();
                if (needsInsurance) await bookings.sampleInsurance(b.id);
              })
            }
          >
            Use sample documents
          </Button>
        ) : null}
      </div>
      {req.licence_required ? (
        <div className="space-y-2">
          <p>
            <span className="font-semibold">Driver&apos;s license:</span>{" "}
            {req.licence_status
              ? (licenseText[req.licence_status] ?? req.licence_status)
              : "Needed"}
          </p>
          {needsLicense && req.licence_status !== "pending" ? (
            <form onSubmit={submitLicense} className="space-y-fl-s">
              <LicenseFields />
              <Button type="submit" loading={busy}>
                Send license
              </Button>
            </form>
          ) : null}
        </div>
      ) : null}
      {req.insurance_required ? (
        <div className="space-y-2">
          <p>
            <span className="font-semibold">Insurance:</span>{" "}
            {req.insurance_ok
              ? "Approved"
              : req.insurance_status === "submitted"
                ? "Waiting for review"
                : "Needed"}
          </p>
          {needsInsurance && req.insurance_status !== "submitted" ? (
            <InsuranceProofForm bookingId={b.id} onDone={onDone} />
          ) : null}
        </div>
      ) : null}
      <FormError message={error} />
    </Card>
  );
}

/** "Add a password to keep your trips". Unproven link: a button that emails a link. Proven: a password field. */
function KeepTrips({ proven, booking }: { proven: boolean; booking: Booking }): JSX.Element {
  const { refreshUser } = useAuth();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = (await guest.keep(proven ? password : "")).data;
      if (res.status === "account_created") {
        // The server signed the new account in (cookies); the trip now lives in the account.
        forgetTrip();
        await refreshUser();
        window.location.assign(bookingHref(booking.id));
        return;
      }
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-fl-s" data-testid="keep-trips">
      <h2 className="t-card">Add a password to keep your trips</h2>
      {sent ? (
        <p role="status">We sent an email to finish.</p>
      ) : (
        <form onSubmit={submit} className="space-y-fl-s">
          {proven ? (
            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              required
            />
          ) : null}
          <FormError message={error} />
          <Button type="submit" variant="secondary" loading={busy}>
            {proven ? "Keep my trips" : "Email me a link to finish"}
          </Button>
        </form>
      )}
    </Card>
  );
}

function ReplaceLink({ onNew }: { onNew: (token: string, link?: string) => void }): JSX.Element {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Card className="space-y-2">
      <h2 className="t-card">Private link</h2>
      <p className="text-textMuted">
        Anyone with this page&apos;s link can see this trip. If it got out, get a new link. The old
        one stops working.
      </p>
      <Button
        variant="secondary"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const res = (await guest.replace()).data;
            onNew(res.trip_token, res.trip_link);
          } catch (err) {
            setError(errorMessage(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        Get a new link
      </Button>
      <FormError message={error} />
    </Card>
  );
}

export function GuestTripView(): JSX.Element {
  const { token } = useParams<{ token: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [ready, setReady] = useState(false);
  const [trip, setTrip] = useState<GuestTrip | null>(null);
  const [req, setReq] = useState<Requirements | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const returned = !!params.get("payment_intent") || params.get("paid") === "1";

  // Every call from this page carries the trip link; never anywhere else.
  useEffect(() => {
    adoptTrip(token);
    setReady(true);
    return () => setTripToken(null);
  }, [token]);

  const load = useCallback(async () => {
    try {
      let t = (await guest.trip()).data;
      if (returned && t.booking.status === "awaiting_payment") {
        // Back from the bank's 3-D Secure page: ask the server what Stripe says.
        const list = await payments.list(t.booking.id).catch(() => null);
        const p = list ? rows(list.data)[0] : undefined;
        if (p) await payments.status(p.id).catch(() => null);
        t = (await guest.trip()).data;
      }
      setTrip(t);
      setReq((await bookings.requirements(t.booking.id).catch(() => null))?.data ?? null);
      setError(null);
    } catch (err) {
      const status = (err as { status?: number }).status;
      setError(
        status === 401 || status === 404
          ? "This trip link is not valid any more. It may have been replaced or it has expired."
          : errorMessage(err, "We couldn't load this trip."),
      );
    } finally {
      setLoading(false);
    }
  }, [returned]);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  // Logged in again after "log in to add": move the trip into the account.
  const claim = params.get("claim") === "1";
  useEffect(() => {
    if (!ready || !claim || authLoading || !user) return;
    guest
      .claim(token)
      .then((r) => {
        if (r.data.booking_id) {
          forgetTrip();
          window.location.assign(bookingHref(r.data.booking_id));
        }
      })
      .catch((err) => setError(errorMessage(err)));
  }, [ready, claim, authLoading, user, token]);

  if (!ready || (loading && !trip))
    return (
      <FitScreen>
        <Loading />
      </FitScreen>
    );
  // Before the card is accepted the trip is one short payment screen; the full trip page comes after.
  if (trip?.booking.status === "awaiting_payment" && req && !req.blockers.length)
    return (
      <PaymentStep
        booking={trip.booking}
        returnUrl={`${window.location.origin}/trip/${token}?paid=1`}
        onHeld={() => void load()}
        note={<PrivateLink token={token} compact />}
      />
    );
  if (error && !trip)
    return (
      <FullPage>
        <div className="space-y-fl-s">
          <ErrorBox message={error} onRetry={() => void load()} />
          <p>
            <Link className="link" href="/trip">
              Lost your trip link?
            </Link>
          </p>
        </div>
      </FullPage>
    );

  return (
    <FullPage>
      <Async loading={loading} error={error} data={trip} onRetry={() => void load()}>
        {(t) => {
          const b = t.booking;
          const days = `${b.days} day${b.days === 1 ? "" : "s"}`;
          const blocked = !!req && req.blockers.length > 0;
          const tripStarted = ["confirmed", "in_progress", "completed"].includes(b.status);
          return (
            <div className="space-y-fl-m" data-testid="guest-trip">
              <div>
                <p className="text-textMuted">Your trip</p>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="t-h2">{b.vehicle_name}</h1>
                  <StatusBadge status={b.status} />
                </div>
                <p className="text-textMuted" data-testid="trip-when">
                  {pickupText(b)} to {returnText(b)}, {days}
                </p>
              </div>
              <PrivateLink token={token} />
              <TripStages booking={b} />

              {b.status === "awaiting_payment" && blocked ? (
                <Notice tone="warning">
                  <p>Before your card: {req?.blockers.join(" ")}</p>
                </Notice>
              ) : null}
              {b.status === "held" ? <HeldNotice booking={b} /> : null}
              {b.status === "confirmed" ? (
                <Notice tone="success">{confirmedText(b, pickupText(b))}</Notice>
              ) : null}
              {b.status === "declined" ? (
                <Notice>
                  This booking was refused. The hold on your card is released and you were not
                  charged. Pick other dates or another car.
                </Notice>
              ) : null}
              {b.status === "expired" ? (
                <Notice>
                  This booking ran out of time before it was approved. The hold on your card is
                  released and you were not charged.
                </Notice>
              ) : null}
              {b.status === "cancelled" ? (
                <Notice tone="warning">
                  Canceled by {b.cancelled_by || "unknown"}.{" "}
                  {Number(b.refund_amount) ? `Refund: ${money(b.refund_amount, b.currency)}.` : ""}{" "}
                  {b.cancellation_reason}
                </Notice>
              ) : null}

              <div className="gap-fl-m grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(22*var(--u))),1fr))]">
                <Card className="space-y-fl-s">
                  <h2 className="t-card">Price</h2>
                  <PriceLines
                    currency={b.currency}
                    lines={[
                      { label: `Rental, ${days}`, amount: b.subtotal },
                      ...(Number(b.addon_amount)
                        ? [{ label: "Add-on", amount: b.addon_amount }]
                        : []),
                      ...(Number(b.service_fee)
                        ? [{ label: "Service fee", amount: b.service_fee }]
                        : []),
                      ...(Number(b.tax_amount)
                        ? [{ label: `Tax (${b.tax_percent}%)`, amount: b.tax_amount }]
                        : []),
                      { label: "Total", amount: b.total_amount, strong: true },
                      ...(Number(b.deposit_amount) && !noDepositHeld(b)
                        ? [
                            {
                              label: "Deposit, held not charged",
                              amount: b.deposit_amount,
                              muted: true,
                            },
                          ]
                        : []),
                    ]}
                  />
                  <DepositNote booking={b} />
                  <p className="text-textMuted">{POLICY_TEXT[b.cancellation_policy]}</p>
                  <p className="text-textMuted">Times are in {bookingZoneLabel(b)}.</p>
                </Card>
                {b.pickup ? (
                  <Card className="space-y-fl-s" data-testid="trip-pickup">
                    <h2 className="t-card">Pickup</h2>
                    <PickupDetails pickup={b.pickup} />
                  </Card>
                ) : null}
                {req ? <Documents trip={t} req={req} onDone={() => void load()} /> : null}
              </div>

              <TripMessages
                booking={b}
                conversationId={t.conversation_id}
                onStarted={() => void load()}
              />
              {tripStarted ? <ChecksPanel booking={b} onDone={() => void load()} /> : null}
              {t.can_cancel ? <CancelPanel booking={b} onDone={() => void load()} /> : null}
              {t.can_add_password ? <KeepTrips proven={!!t.link_proven} booking={b} /> : null}
              <ReplaceLink
                onNew={(nt, link) => {
                  rememberTrip(nt, link);
                  router.replace(`/trip/${nt}`);
                }}
              />
            </div>
          );
        }}
      </Async>
    </FullPage>
  );
}
