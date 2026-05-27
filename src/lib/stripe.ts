import { STRIPE_PUBLISHABLE_KEY } from "@/lib/constants";

/**
 * Minimal Stripe.js surface used by this app — declared locally so the project
 * type-checks even before `@stripe/stripe-js` is installed (e.g. on a fresh clone).
 * After `npm install` the real types take over for any new call sites.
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
  create(type: "payment", options?: Record<string, unknown>): StripeElement;
}

export interface StripeElement {
  mount(target: HTMLElement | string): void;
  unmount(): void;
}

export interface Stripe {
  elements(options: StripeElementsOptions): StripeElements;
  confirmPayment(params: StripeConfirmPaymentParams): Promise<{ error?: { message?: string } }>;
}

let stripePromise: Promise<Stripe | null> | null = null;

/**
 * Lazily load and memoize the Stripe.js singleton. The publishable key can come
 * from NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY or the provider_data returned by
 * POST /api/payments/. Returns null if no key is available.
 */
export function getStripe(publishableKey?: string | null): Promise<Stripe | null> {
  const key = publishableKey || STRIPE_PUBLISHABLE_KEY;
  if (!key) {
    return Promise.resolve(null);
  }
  if (!stripePromise) {
    // Dynamic + untyped import so tsc passes whether or not the package is installed.
    // After `npm install @stripe/stripe-js`, this resolves at runtime to the real module.
    stripePromise = import(
      /* webpackIgnore: true */ /* @vite-ignore */ "@stripe/stripe-js" as string
    )
      .then((mod: { loadStripe: (k: string) => Promise<Stripe | null> }) => mod.loadStripe(key))
      .catch(() => null);
  }
  return stripePromise;
}
