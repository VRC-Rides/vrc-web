"use client";

import type { ReactNode } from "react";

import { CarPhoto, photoUrl } from "@/components/features/Cards";
import { CardStep } from "@/components/features/CardStep";
import { FitScreen } from "@/components/layout/FitScreen";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { bookingZoneLabel, money, pickupText, returnText } from "@/lib/format";
import type { Booking } from "@/lib/vrc";

/** A normal scrolling page (the full trip or booking page, errors). */
export function FullPage({ children }: { children: ReactNode }): JSX.Element {
  return (
    <PublicLayout>
      <Section>
        <Container>{children}</Container>
      </Section>
    </PublicLayout>
  );
}

/**
 * The payment step, as short as the steps before it: the car, the dates, the total, the deposit, the time
 * left, the card and the Pay button on one screen. The full trip page comes only after the card is accepted.
 * A declined card stays here (the dates are kept while time remains); a refresh or the private link comes back
 * to this same unpaid booking.
 */
export function PaymentStep({
  booking: b,
  returnUrl,
  onHeld,
  note,
}: {
  booking: Booking;
  returnUrl: string;
  onHeld: (booking: Booking) => void;
  /** One short line under the summary (the private trip link on QA). */
  note?: ReactNode;
}): JSX.Element {
  const photo = photoUrl(b.vehicle_image ? [{ url: b.vehicle_image }] : []);
  const days = `${b.days} day${b.days === 1 ? "" : "s"}`;
  // Say the time zone once: "Mar 8, 2026, 10:00 AM to Mar 11, 2026, 10:00 AM, Mountain time".
  const zone = `, ${bookingZoneLabel(b)}`;
  const pickup = pickupText(b);
  const from =
    returnText(b).endsWith(zone) && pickup.endsWith(zone) ? pickup.slice(0, -zone.length) : pickup;
  return (
    <FitScreen>
      <div className="px-gutter min-h-0 flex-1 overflow-y-auto py-[var(--space-s)]">
        <div
          className="space-y-fl-s mx-auto w-full max-w-[calc(36*var(--u))]"
          data-testid="payment-step"
        >
          <div
            className="border-border flex items-center gap-3 border-b pb-[var(--space-xs)]"
            data-testid="payment-summary"
          >
            {photo ? (
              <CarPhoto
                src={photo}
                alt=""
                sizes="aspect-[3/2] w-[calc(5*var(--u))] shrink-0"
                className="rounded-md"
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-serif font-medium">{b.vehicle_name}</span>
                <span className="price font-semibold" data-testid="payment-total">
                  {money(b.total_amount, b.currency)} total
                </span>
              </p>
              <p className="text-textMuted" data-testid="payment-when">
                {from} to {returnText(b)}, {days}
              </p>
              {Number(b.deposit_amount) ? (
                <p className="text-textMuted" data-testid="payment-deposit">
                  Deposit {money(b.deposit_amount, b.currency)}: held on your card 24 hours before
                  pickup, released after the trip.
                </p>
              ) : null}
            </div>
          </div>
          {note}
          <CardStep booking={b} returnUrl={returnUrl} onHeld={onHeld} compact />
        </div>
      </div>
    </FitScreen>
  );
}
