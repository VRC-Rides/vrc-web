"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import type { Stripe, StripeElements } from "@/lib/stripe";
import { getStripe } from "@/lib/stripe";

interface StripePaymentFormProps {
  clientSecret: string;
  publishableKey?: string;
  returnUrl: string;
  /** The hold in plain words, shown right above the pay button. */
  holdText?: string;
  /** The card was accepted without leaving the page (no 3-D Secure step). */
  onConfirmed?: () => void;
  /** Stripe refused the card. */
  onDeclined?: () => void;
}

/**
 * Mounts a Stripe Payment Element bound to the given PaymentIntent client_secret.
 * On submit, calls stripe.confirmPayment which redirects to returnUrl on success.
 * Card data never touches our backend; Stripe.js handles tokenization client-side.
 */
export function StripePaymentForm({
  clientSecret,
  publishableKey,
  returnUrl,
  holdText,
  onConfirmed,
  onDeclined,
}: StripePaymentFormProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stripe, setStripe] = useState<Stripe | null>(null);
  const [elements, setElements] = useState<StripeElements | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function setup(): Promise<void> {
      const stripeInstance = await getStripe(publishableKey);
      if (cancelled) return;
      if (!stripeInstance) {
        setLoadError(
          "Stripe is not configured. Set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY or ensure the backend returned a publishable_key.",
        );
        return;
      }
      const elementsInstance = stripeInstance.elements({ clientSecret });
      const paymentElement = elementsInstance.create("payment");
      if (containerRef.current) {
        paymentElement.mount(containerRef.current);
      }
      setStripe(stripeInstance);
      setElements(elementsInstance);
    }

    void setup();
    return () => {
      cancelled = true;
    };
  }, [clientSecret, publishableKey]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setError(null);
    const { error: confirmError } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: returnUrl },
      // 3-D Secure sends the browser to the bank and back to returnUrl; otherwise stay here.
      redirect: onConfirmed ? "if_required" : "always",
    });
    if (confirmError) {
      const type = (confirmError as { type?: string }).type;
      setError(confirmError.message ?? "Payment failed. Please check your card details.");
      setSubmitting(false);
      if (type === "card_error") onDeclined?.();
      return;
    }
    // Without a redirect, reaching this point means the card was accepted.
    onConfirmed?.();
    setSubmitting(false);
  }

  if (loadError) {
    return <p className="text-danger text-sm">{loadError}</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-fl-s">
      <div ref={containerRef} />
      {holdText ? <p data-testid="hold-text">{holdText}</p> : null}
      <Button type="submit" className="w-full" disabled={!stripe || !elements || submitting}>
        {submitting ? "Confirming…" : "Pay now"}
      </Button>
      {error ? <p className="text-danger text-sm">{error}</p> : null}
    </form>
  );
}
