import { STRIPE_PUBLISHABLE_KEY } from "@/lib/constants";

/**
 * Minimal Stripe.js surface used by this app — declared locally; Stripe.js
 * itself is loaded from js.stripe.com at runtime.
 */
export interface StripeAppearance {
  theme?: "stripe" | "night" | "flat";
}

export interface StripeElementsOptions {
  clientSecret?: string;
  appearance?: StripeAppearance;
}

export interface StripeConfirmPaymentParams {
  elements: StripeElements;
  confirmParams: { return_url: string };
  redirect?: "always" | "if_required";
}

export interface StripeElements {
  create(type: "payment" | "card", options?: Record<string, unknown>): StripeElement;
}

export interface StripeElement {
  mount(target: HTMLElement | string): void;
  unmount(): void;
}

export interface Stripe {
  elements(options?: StripeElementsOptions): StripeElements;
  /** A card typed into a card element becomes a payment method id; no card data reaches our server. */
  createPaymentMethod(params: {
    type: "card";
    card: StripeElement;
  }): Promise<{ paymentMethod?: { id: string }; error?: { message?: string } }>;
  confirmPayment(
    params: StripeConfirmPaymentParams,
  ): Promise<{ error?: { message?: string; type?: string } }>;
}

declare global {
  interface Window {
    Stripe?: (key: string) => Stripe;
  }
}

const STRIPE_JS = "https://js.stripe.com/v3";
let stripePromise: Promise<Stripe | null> | null = null;

function loadScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.Stripe) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${STRIPE_JS}"]`);
    const script = existing ?? document.createElement("script");
    script.addEventListener("load", () => resolve());
    script.addEventListener("error", () => reject(new Error("Stripe.js failed to load")));
    if (!existing) {
      script.src = STRIPE_JS;
      script.async = true;
      document.head.appendChild(script);
    }
  });
}

/**
 * Lazily load Stripe.js from js.stripe.com (Stripe requires loading it from there)
 * and memoize the instance. The key can come from NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
 * or the provider_data returned by POST /api/payments/. Returns null if no key.
 */
export function getStripe(publishableKey?: string | null): Promise<Stripe | null> {
  const key = publishableKey || STRIPE_PUBLISHABLE_KEY;
  if (!key) return Promise.resolve(null);
  if (!stripePromise) {
    stripePromise = loadScript()
      .then(() => (window.Stripe ? window.Stripe(key) : null))
      .catch(() => {
        stripePromise = null;
        return null;
      });
  }
  return stripePromise;
}
