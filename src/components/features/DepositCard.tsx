"use client";

import { useEffect, useRef, useState } from "react";

import { FormError } from "@/components/common/Fields";
import { Notice } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { STRIPE_PUBLISHABLE_KEY } from "@/lib/constants";
import { IS_QA } from "@/lib/env";
import { getStripe, type Stripe, type StripeElement } from "@/lib/stripe";
import { bookings, type Booking } from "@/lib/vrc";
import { useAction } from "@/hooks/useLoad";

/** On the QA test site without Stripe keys a test box stands in for the card form. */
const TEST_GATEWAY = IS_QA && !STRIPE_PUBLISHABLE_KEY;

function CardForm({
  onMethod,
  busy,
}: {
  onMethod: (id: string) => void;
  busy: boolean;
}): JSX.Element {
  const box = useRef<HTMLDivElement | null>(null);
  const [stripe, setStripe] = useState<Stripe | null>(null);
  const [card, setCard] = useState<StripeElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let gone = false;
    let el: StripeElement | null = null;
    void getStripe().then((s) => {
      if (gone) return;
      if (!s) {
        setError("The card form could not load. Try again in a moment.");
        return;
      }
      el = s.elements().create("card");
      if (box.current) el.mount(box.current);
      setStripe(s);
      setCard(el);
    });
    return () => {
      gone = true;
      el?.unmount();
    };
  }, []);
  return (
    <div className="space-y-2">
      <div ref={box} className="border-border min-h-12 rounded-md border p-3" aria-label="Card" />
      <FormError message={error} />
      <Button
        loading={busy}
        disabled={!stripe || !card}
        onClick={() => {
          if (!stripe || !card) return;
          void stripe.createPaymentMethod({ type: "card", card }).then((res) => {
            if (res.paymentMethod) onMethod(res.paymentMethod.id);
            else setError(res.error?.message ?? "The card was not accepted.");
          });
        }}
      >
        Use this card
      </Button>
    </div>
  );
}

/**
 * The deposit text itself is shown by DepositNote. This adds what a person can do about it: the renter gives
 * another card after a failed hold, the owner is told not to hand over the car without a hold.
 */
export function DepositActions({
  booking,
  onDone,
}: {
  booking: Booking;
  onDone: () => void;
}): JSX.Element | null {
  const { busy, error, run } = useAction();
  const [adding, setAdding] = useState(false);
  const role = booking.viewer_role;
  if (role === "renter" && booking.deposit_state === "failed" && booking.status === "confirmed") {
    const send = (body: Parameters<typeof bookings.depositCard>[1]): void => {
      void run(async () => {
        await bookings.depositCard(booking.id, body);
        setAdding(false);
        onDone();
      });
    };
    return (
      <div className="space-y-2" data-testid="deposit-card-fix">
        {!adding ? (
          <Button onClick={() => setAdding(true)}>Add another card</Button>
        ) : TEST_GATEWAY ? (
          <div className="border-border space-y-2 rounded-md border border-dashed p-3">
            <p className="font-medium">Test card, no real money</p>
            <div className="flex flex-wrap gap-2">
              <Button loading={busy} onClick={() => send({ test_outcome: "approve" })}>
                Hold deposit (test)
              </Button>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => send({ test_outcome: "decline" })}
              >
                Decline (test)
              </Button>
            </div>
          </div>
        ) : (
          <CardForm busy={busy} onMethod={(id) => send({ payment_method_id: id })} />
        )}
        <FormError message={error} />
      </div>
    );
  }
  if ((role === "owner" || role === "admin") && booking.deposit_missing_at_pickup) {
    return (
      <Notice tone="warning">
        <p className="font-medium" data-testid="deposit-missing">
          Do not hand over the car yet.
        </p>
        <p className="text-sm">
          The deposit is not held on the renter&apos;s card. The trip cannot start without it. If it
          is not in place, you can cancel without penalty.
        </p>
      </Notice>
    );
  }
  return null;
}
