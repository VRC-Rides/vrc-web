"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { TextArea } from "@/components/common/Fields";
import { ErrorBox, Loading, Notice } from "@/components/common/States";
import { CheckoutSummary, Unavailable } from "@/components/features/CheckoutParts";
import { insuranceParts, licenseParts } from "@/components/features/DocumentFields";
import { FitScreen } from "@/components/layout/FitScreen";
import { FitWizard, type WizardSection } from "@/components/layout/FitWizard";
import { Button, buttonClass } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { apiPatch, currentTripToken, setTripToken } from "@/lib/api";
import {
  createdBooking,
  DETAIL_FIELDS,
  forgetCreated,
  rememberCreated,
  forgetMessage,
  saveDetails,
  savedDetails,
  saveMessage,
  savedMessage,
  TIME_RAN_OUT,
  tokenOf,
  type CreatedBooking,
} from "@/lib/checkoutFlow";
import { ROUTES } from "@/lib/constants";
import { isTime } from "@/lib/times";
import { rememberTrip } from "@/lib/trip";
import {
  bookings,
  checkout,
  errorMessage,
  guest,
  identity,
  type Alternative,
  type CheckoutInfo,
  type Booking,
  type NearestWindow,
} from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

/** A page that is one screen: its own content scrolls only when it has to (lists of other cars). */
function Screen({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <FitScreen>
      <div className="px-gutter min-h-0 flex-1 overflow-y-auto py-[var(--space-s)]">{children}</div>
    </FitScreen>
  );
}

/** Logged out: continue as a guest, log in, or sign up. Everything stays filled in (it is in the link). */
function Choice({
  info,
  here,
  onGuest,
}: {
  info: CheckoutInfo;
  here: string;
  onGuest: () => void;
}): JSX.Element {
  const next = encodeURIComponent(here);
  return (
    <FitScreen>
      <div className="px-gutter pt-[var(--space-xs)]">
        <CheckoutSummary info={info} />
      </div>
      <div className="px-gutter min-h-0 flex-1 overflow-y-auto py-[var(--space-s)]">
        <div className="max-w-[calc(40*var(--u))] space-y-[var(--space-s)]">
          <h1 className="t-h2">How do you want to continue?</h1>
          <p className="text-textMuted">
            You do not need an account to book. Your car, dates and price stay as they are.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" onClick={onGuest}>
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
      </div>
    </FitScreen>
  );
}

/** The booking made earlier in this tab, read with the guest's trip token when it is a guest's. */
async function withOwnToken<T>(c: CreatedBooking, call: () => Promise<T>): Promise<T> {
  const token = tokenOf(c);
  const before = currentTripToken();
  if (token) setTripToken(token);
  try {
    return await call();
  } finally {
    if (token) setTripToken(before);
  }
}

const isOpen = (b: Booking | null): boolean =>
  !!b &&
  b.status === "awaiting_payment" &&
  (!b.expires_at || new Date(b.expires_at).getTime() > Date.now());

/**
 * Before the checkout is shown again (Back from the card, a refresh, Forward): the same choices keep the same unpaid
 * booking; other choices release it first; a booking whose time ran out is said plainly.
 */
async function reconcile(flowKey: string): Promise<{ mine: boolean; notice: string | null }> {
  const earlier = createdBooking();
  if (!earlier?.bookingId) return { mine: false, notice: null };
  const booking = await withOwnToken(earlier, () => bookings.get(earlier.bookingId))
    .then((r) => r.data)
    .catch(() => null);
  if (earlier.key === flowKey) {
    if (isOpen(booking)) return { mine: true, notice: null };
    forgetCreated();
    const ranOut = booking?.status === "awaiting_payment" || booking?.status === "expired";
    return { mine: false, notice: ranOut ? TIME_RAN_OUT : null };
  }
  if (booking && isOpen(booking))
    await withOwnToken(earlier, () => bookings.cancel(booking.id, "Dates changed")).catch(
      () => null,
    );
  forgetCreated();
  return { mine: false, notice: null };
}

/** The only problem is that the dates are taken (so, when the booking is the person's own, nothing is wrong). */
const onlyTaken = (c: CheckoutInfo): boolean =>
  c.problems.length > 0 && c.problems.every((p) => p.startsWith("This car is already booked"));

export function BookingCheckout(): JSX.Element {
  const params = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const vehicle = params.get("vehicle") ?? "";
  const startDate = params.get("start_date") ?? "";
  const endDate = params.get("end_date") ?? "";
  const startTime = isTime(params.get("start_time")) ? params.get("start_time")! : "";
  const endTime = isTime(params.get("end_time")) ? params.get("end_time")! : "";
  const pkg = params.get("package") ?? "";
  const asGuest = params.get("guest") === "1";

  /** The checkout address for these choices: car, dates, times and add-on, nothing else. */
  const link = (over: Record<string, string> = {}, extra: Record<string, string> = {}): string => {
    const base: Record<string, string> = {
      vehicle,
      start_date: startDate,
      end_date: endDate,
      ...(startTime ? { start_time: startTime } : {}),
      ...(endTime ? { end_time: endTime } : {}),
      ...(pkg ? { package: pkg } : {}),
      ...over,
    };
    return `/checkout?${new URLSearchParams({ ...base, ...extra }).toString()}`;
  };
  const here = link();

  const [info, setInfo] = useState<CheckoutInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false); // set at once, so a double click cannot start two bookings
  const guestBookingId = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [sample, setSample] = useState(false);
  const [accept, setAccept] = useState(() =>
    typeof window === "undefined" ? false : savedDetails().accept === "1",
  );
  // The person's own unpaid booking for exactly these choices (Back from the card): not "taken" for them.
  const [mine, setMine] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Steps that already worked, so a retry after a failure does not repeat them.
  const [done, setDone] = useState<{ license?: boolean; booking?: number; insurance?: boolean }>(
    {},
  );

  useEffect(() => {
    if (authLoading) return;
    let stale = false;
    setLoading(true);
    const key = [user?.id ?? "guest", vehicle, startDate, startTime, endDate, endTime, pkg].join(
      "|",
    );
    reconcile(key)
      .then(async (own) => {
        const r = await checkout.get({
          vehicle,
          start_date: startDate,
          end_date: endDate,
          package: pkg || undefined,
          start_time: startTime || undefined,
          end_time: endTime || undefined,
        });
        if (stale) return;
        setInfo(r.data);
        setMine(own.mine || !!r.data.own_booking);
        setNotice(own.notice);
        setLoadError(null);
      })
      .catch((err) => !stale && setLoadError(errorMessage(err, "We couldn't load this booking.")))
      .finally(() => !stale && setLoading(false));
    return () => {
      stale = true;
    };
  }, [authLoading, user?.id, vehicle, startDate, endDate, startTime, endTime, pkg]);

  if (!vehicle || !startDate || !endDate)
    return (
      <Screen>
        <Notice>
          Choose a car and dates first.{" "}
          <Link className="link" href={ROUTES.VEHICLES}>
            Find a car
          </Link>
        </Notice>
      </Screen>
    );
  if (authLoading || (loading && !info))
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  if (!info)
    return (
      <Screen>
        <ErrorBox
          message={loadError ?? "We couldn't load this booking."}
          onRetry={() => window.location.reload()}
        />
      </Screen>
    );
  const c = info;

  // Taken dates are said first, with the free dates and other cars, before any choice is asked.
  if (!c.available && !(mine && onlyTaken(c)))
    return (
      <Screen>
        <Unavailable
          info={c}
          message={c.problems[0] ?? "This car is not available on these dates."}
          carHref={`/vehicles/${vehicle}?${new URLSearchParams({
            start_date: startDate,
            end_date: endDate,
            ...(startTime ? { start_time: startTime } : {}),
            ...(endTime ? { end_time: endTime } : {}),
          }).toString()}`}
          pick={(w: NearestWindow) =>
            router.replace(
              link(
                {
                  start_date: w.start_date,
                  end_date: w.end_date,
                  start_time: w.start_time,
                  end_time: w.end_time,
                },
                asGuest ? { guest: "1" } : {},
              ),
              { scroll: false },
            )
          }
          alternativeHref={(car: Alternative) =>
            `/vehicles/${car.id}?${new URLSearchParams({
              start_date: startDate,
              end_date: endDate,
              ...(startTime ? { start_time: startTime } : {}),
              ...(endTime ? { end_time: endTime } : {}),
            }).toString()}`
          }
        />
      </Screen>
    );

  if (!user && !asGuest)
    return (
      <Choice
        info={c}
        here={here}
        onGuest={() => router.push(link({}, { guest: "1", step: "details" }), { scroll: false })}
      />
    );

  const guestMode = !user;
  // Read when the steps are shown, so a name typed before Back is there again going forward.
  const saved = savedDetails();
  const needName = guestMode || c.needs.name;
  const needPhone = guestMode || c.needs.phone;
  const needLicense = c.needs.license;
  const needInsurance = c.needs.insurance;

  async function submitGuest(form: HTMLFormElement): Promise<string> {
    const fd = new FormData(form);
    fd.set("vehicle", String(c.vehicle.id));
    fd.set("start_date", startDate);
    fd.set("end_date", endDate);
    if (startTime) fd.set("start_time", startTime);
    if (endTime) fd.set("end_time", endTime);
    if (pkg) fd.set("package", pkg);
    fd.set("accept_terms", "true");
    if (sample) fd.set("use_sample_documents", "true");
    const res = await guest.book(fd);
    rememberTrip(res.data.trip_token, res.data.trip_link);
    guestBookingId.current = res.data.booking.id;
    return `/trip/${res.data.trip_token}`;
  }

  async function submitMember(form: HTMLFormElement): Promise<{ id: number; path: string }> {
    if (!user) throw new Error("Please log in.");
    const fd = new FormData(form);
    const text = (k: string): string => String(fd.get(k) ?? "").trim();
    const patch: Record<string, string> = {};
    if (c.needs.name) {
      patch.first_name = text("first_name");
      patch.last_name = text("last_name");
    }
    if (c.needs.phone) patch.phone_number = text("phone");
    if (Object.keys(patch).length) {
      // The API has no /api/users/me/ yet; the person is patched by id.
      await apiPatch(`/api/users/${user.id}/`, patch);
      await refreshUser(true);
    }
    if (c.needs.license && !done.license) {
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
        vehicle: c.vehicle.id,
        start_date: startDate,
        end_date: endDate,
        ...(startTime ? { start_time: startTime } : {}),
        ...(endTime ? { end_time: endTime } : {}),
        package: pkg ? Number(pkg) : undefined,
        message: text("message"),
      });
      bookingId = created.data.id;
      forgetMessage(); // the note now belongs to this booking's conversation
      setDone((d) => ({ ...d, booking: bookingId }));
    }
    if (c.needs.insurance && !done.insurance) {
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
    return { id: bookingId, path: `${ROUTES.BOOKING_PAYMENT}?bookingId=${bookingId}` };
  }

  /** The key says which choices a booking made earlier belongs to, so Back from the card cannot book twice. */
  const flowKey = [user?.id ?? "guest", vehicle, startDate, startTime, endDate, endTime, pkg].join(
    "|",
  );

  async function onFinish(form: HTMLFormElement): Promise<void> {
    if (sending.current) return; // a double click does nothing
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      const earlier = createdBooking();
      const total = sections.length + 1;
      const checkoutPath = `${window.location.pathname}${window.location.search}`;
      let path: string;
      if (earlier && earlier.key === flowKey) {
        path = earlier.tripPath ?? `${ROUTES.BOOKING_PAYMENT}?bookingId=${earlier.bookingId}`;
      } else if (user && c.own_booking) {
        // Their unpaid booking from another tab or an earlier visit: the same booking and timer.
        path = `${ROUTES.BOOKING_PAYMENT}?bookingId=${c.own_booking.id}`;
        rememberCreated({ key: flowKey, bookingId: c.own_booking.id, total, checkoutPath });
      } else if (user) {
        const r = await submitMember(form);
        path = r.path;
        rememberCreated({ key: flowKey, bookingId: r.id, total, checkoutPath });
      } else {
        path = await submitGuest(form);
        rememberCreated({
          key: flowKey,
          bookingId: guestBookingId.current,
          tripPath: path,
          total,
          checkoutPath,
        });
      }
      router.push(path, { scroll: false });
    } catch (err) {
      sending.current = false; // after a success the page moves on, so a late click does nothing
      setError(errorMessage(err, "Could not book these dates."));
    } finally {
      setBusy(false);
    }
  }

  const sampleButton = c.qa_tools ? (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      aria-pressed={sample}
      onClick={() => setSample((v) => !v)}
    >
      {sample ? "Using sample documents (undo)" : "Use sample documents"}
    </Button>
  ) : null;

  const sections: WizardSection[] = [
    ...(needName || needPhone
      ? [
          {
            id: "details",
            title: "Your details",
            parts: [
              ...(needName
                ? [
                    {
                      key: "first_name",
                      cell: true,
                      node: (
                        <Input
                          label="First name"
                          name="first_name"
                          autoComplete="given-name"
                          defaultValue={saved.first_name}
                          required
                        />
                      ),
                    },
                    {
                      key: "last_name",
                      cell: true,
                      node: (
                        <Input
                          label="Last name"
                          name="last_name"
                          autoComplete="family-name"
                          defaultValue={saved.last_name}
                          required
                        />
                      ),
                    },
                  ]
                : []),
              ...(guestMode
                ? [
                    {
                      key: "email",
                      cell: true,
                      node: (
                        <Input
                          label="Email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          defaultValue={saved.email}
                          required
                        />
                      ),
                    },
                  ]
                : []),
              ...(needPhone
                ? [
                    {
                      key: "phone",
                      cell: true,
                      node: (
                        <Input
                          label="Mobile phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          defaultValue={saved.phone}
                          required
                          helperText="Shared with the owner only once the booking is approved."
                        />
                      ),
                    },
                  ]
                : []),
            ],
          },
        ]
      : []),
    ...(needLicense
      ? [
          {
            id: "license",
            title: "Driver's license",
            parts: [
              {
                key: "lic-note",
                glue: true,
                node: (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-textMuted min-w-0 flex-1">
                      Needed to drive this car yourself. You must be {c.vehicle.min_renter_age} or
                      older on the pickup day and your driver&apos;s license valid through the
                      return date.
                    </p>
                    {sampleButton}
                  </div>
                ),
              },
              ...licenseParts(sample),
            ],
          },
        ]
      : []),
    ...(needInsurance
      ? [
          {
            id: "insurance",
            title: "Insurance",
            parts: [
              {
                key: "ins-note",
                glue: true,
                node: (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-textMuted min-w-0 flex-1">
                      The owner&apos;s policy does not cover these dates, so add proof of your own
                      insurance. VRC Rides does not provide insurance.
                    </p>
                    {needLicense ? null : sampleButton}
                  </div>
                ),
              },
              ...insuranceParts(sample),
            ],
          },
        ]
      : []),
    {
      id: "message",
      title: guestMode ? "Message and terms" : "Message to the owner",
      parts: [
        {
          key: "message",
          node: (
            <TextArea
              label="Message to the owner (optional)"
              name="message"
              maxLength={1000}
              defaultValue={savedMessage(c.vehicle.id)}
            />
          ),
        },
        ...(guestMode
          ? [
              {
                key: "terms",
                node: (
                  <label className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={accept}
                      onChange={(e) => {
                        setAccept(e.target.checked);
                        saveDetails({ accept: e.target.checked ? "1" : "" });
                      }}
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
                ),
              },
            ]
          : []),
      ],
    },
  ];

  /** Name, email, phone and message stay for this tab (never the license or insurance papers). */
  function remember(e: FormEvent<HTMLDivElement>): void {
    const t = e.target as HTMLInputElement;
    if (t.name === "message") saveMessage(c.vehicle.id, t.value);
    else if ((DETAIL_FIELDS as readonly string[]).includes(t.name))
      saveDetails({ [t.name]: t.value });
  }

  return (
    <FitScreen>
      <div
        className="mx-auto flex min-h-0 w-full max-w-[calc(60*var(--u))] flex-1 flex-col"
        onInput={remember}
      >
        <FitWizard
          testId="checkout-form"
          sections={sections}
          extraSteps={["Card"]}
          chrome={
            <>
              {notice ? (
                <p
                  role="status"
                  className="text-warning pb-1 font-medium"
                  data-testid="time-ran-out"
                >
                  {notice}
                </p>
              ) : null}
              <CheckoutSummary info={c} />
            </>
          }
          finishLabel="Continue to card"
          onFinish={onFinish}
          busy={busy}
          error={error}
          finishDisabled={guestMode && !accept}
          skipChecks={mine || createdBooking()?.key === flowKey}
        />
      </div>
    </FitScreen>
  );
}
