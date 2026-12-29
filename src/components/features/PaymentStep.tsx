"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { CarPhoto, photoUrl } from "@/components/features/Cards";
import { CardStep } from "@/components/features/CardStep";
import { FitScreen } from "@/components/layout/FitScreen";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { createdBooking } from "@/lib/checkoutFlow";
import { bookingRangeText, money } from "@/lib/format";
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

/** Where Back from the card goes, and the step count, when this booking was just made in the checkout steps. */
function useFlow(b: Booking): { back: string; total: number | null } {
  // Shown only after the booking has loaded in the browser, so the saved steps can be read at once.
  const [flow] = useState<{ back: string; total: number | null }>(() => {
    const c = typeof window === "undefined" ? null : createdBooking();
    const ours =
      c && (c.bookingId === b.id || (c.tripPath && window.location.pathname === c.tripPath));
    return ours && c.checkoutPath
      ? { back: c.checkoutPath, total: c.total > 1 ? c.total : null }
      : { back: `/vehicles/${b.vehicle}`, total: null };
  });
  return flow;
}

/**
 * The payment step, laid out like the checkout steps before it (same width, the car and total on top, the progress
 * bar, Back at the bottom) and as short: the dates, the deposit, the time left, the card and Pay on one screen. The
 * full trip page comes only after the card is accepted. A declined card stays here (the dates are kept while time
 * remains); Back returns to the message and terms step with everything kept, and continuing comes back to this same
 * unpaid booking and its timer.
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
  const router = useRouter();
  const flow = useFlow(b);
  const photo = photoUrl(b.vehicle_image ? [{ url: b.vehicle_image }] : []);
  const days = `${b.days} day${b.days === 1 ? "" : "s"}`;
  return (
    <FitScreen>
      <div
        className="mx-auto flex min-h-0 w-full max-w-[calc(60*var(--u))] flex-1 flex-col"
        data-testid="payment-step"
      >
        <div className="px-gutter shrink-0 pt-[var(--space-xs)]">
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
                {bookingRangeText(b)}, {days}
              </p>
            </div>
          </div>
          {flow.total ? (
            <div className="mt-[var(--space-xs)]" data-testid="wizard-progress">
              <p className="text-textMuted" aria-live="polite">
                Step {flow.total} of {flow.total}: Card
              </p>
              <div className="mt-1 flex gap-1" aria-hidden>
                {Array.from({ length: flow.total }, (_, i) => (
                  <span key={i} className="bg-primary h-[3px] flex-1" />
                ))}
              </div>
            </div>
          ) : null}
        </div>
        <div className="px-gutter min-h-0 flex-1 overflow-y-auto py-[var(--space-xs)]">
          <div className="space-y-fl-s">
            {Number(b.deposit_amount) ? (
              <p className="text-textMuted" data-testid="payment-deposit">
                Deposit {money(b.deposit_amount, b.currency)}: held on your card 24 hours before
                pickup, released after the trip.
              </p>
            ) : null}
            {note}
            <CardStep booking={b} returnUrl={returnUrl} onHeld={onHeld} compact />
          </div>
        </div>
        <div className="border-border bg-bg px-gutter sticky bottom-0 z-10 shrink-0 border-t py-[var(--space-xs)]">
          <Button type="button" variant="secondary" onClick={() => router.push(flow.back)}>
            Back
          </Button>
        </div>
      </div>
    </FitScreen>
  );
}
